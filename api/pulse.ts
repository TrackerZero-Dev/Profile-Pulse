// api/pulse.ts
import { createClient } from '@supabase/supabase-js';
import { generateBadgeSvg } from '../src/services/badge.js';
import { fetchIconSvg } from '../src/services/icons.js';

// Suppress Vercel's internal url.parse deprecation warning
const originalEmitWarning = process.emitWarning;
process.emitWarning = function(warning: any, ...args: any[]) {
  if (typeof warning === 'string' && warning.includes('url.parse')) return;
  if (warning && warning.name === 'DeprecationWarning' && warning.message?.includes('url.parse')) return;
  return originalEmitWarning.call(process, warning, ...args);
};

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

let supabase: any;
if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false }
  });
} else {
  console.error('[API /api/pulse] Missing Supabase environment variables. Please set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or VITE_SUPABASE_ANON_KEY).');
}

const BASE_SAFE_COLUMNS = `
  username, view_count, daily_unique_count, daily_reset_date, reset_timezone, last_updated,
  style, display_metric, animation_type, min_digits, cycle_interval,
  left_color, right_color, color, left_text_color, right_text_color,
  left_font_family, right_font_family,
  left_is_bold, left_is_italic, left_is_underline, left_is_strikethrough,
  right_is_bold, right_is_italic, right_is_underline, right_is_strikethrough,
  render_left, render_right,
  left_icon_start, left_icon_end, right_icon_start, right_icon_end
`;

const fetchPulseSingle = async (column: string, value: any, includeAccessKey = false) => {
  if (includeAccessKey) {
    return supabase.from('pulses').select('*').eq(column, value).single();
  }
  const res = await supabase.from('pulses').select(`${BASE_SAFE_COLUMNS}, primary_label, secondary_label`).eq(column, value).single();
  if (res.error?.code === '42703') {
    const resOld = await supabase.from('pulses').select(`${BASE_SAFE_COLUMNS}, label, second_label`).eq(column, value).single();
    if (resOld.error?.code === '42703') {
      return supabase.from('pulses').select(`${BASE_SAFE_COLUMNS}, label`).eq(column, value).single();
    }
    return resOld;
  }
  return res;
};

const getPrimaryLabel = (row: any): string => row?.primary_label ?? row?.label ?? 'Profile Views';
const getSecondaryLabel = (row: any): string => row?.secondary_label ?? row?.second_label ?? 'Daily Visitors';

const ALLOWED_STYLES = new Set(['flat', 'plastic']);
const ALLOWED_METRICS = new Set(['views', 'visitors', 'cycle']);
const ALLOWED_ANIMATIONS = new Set(['typing', 'terminal', 'fade', 'slide', 'zoom']);
const BOOLEAN_FIELDS = new Set([
  'left_is_bold', 'left_is_italic', 'left_is_underline', 'left_is_strikethrough',
  'right_is_bold', 'right_is_italic', 'right_is_underline', 'right_is_strikethrough',
  'render_left', 'render_right'
]);
const ICON_FIELDS = new Set([
  'left_icon_start', 'left_icon_end', 'right_icon_start', 'right_icon_end'
]);
const STRING_FIELDS = new Set([
  'color', 'right_color', 'left_color', 'left_text_color', 'right_text_color',
  'left_font_family', 'right_font_family'
]);

const isValidTimeZone = (tz: string): boolean => {
  if (!tz || typeof tz !== 'string' || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
};

const getLocalDateForTimezone = (timeZone?: string | null): string => {
  const safeTz = timeZone && isValidTimeZone(timeZone) ? timeZone : 'UTC';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
};

const getEffectiveDailyCount = (row: any): number => {
  const count = Number(row?.daily_unique_count || 0);
  if (!row?.daily_reset_date) return count;
  const today = getLocalDateForTimezone(row.reset_timezone);
  return row.daily_reset_date < today ? 0 : count;
};

async function hashIp(ip: string, salt: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(ip + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  if (!supabase) {
    return res.status(500).json({ error: 'Server misconfiguration: Missing database credentials' });
  }
  try {
      if (req.method === 'POST') {
          const body = req.body || {};
          const rawUsername = typeof body.username === 'string' ? body.username.trim() : '';
          if (!rawUsername || rawUsername.length > 64) {
              return res.status(400).json({ error: 'Valid username required (1-64 characters)' });
          }

          const resetTimezone = typeof body.reset_timezone === 'string' && isValidTimeZone(body.reset_timezone.trim())
              ? body.reset_timezone.trim()
              : 'UTC';
          const ownerAniListId = Number.isInteger(body.owner_anilist_id) && body.owner_anilist_id > 0
              ? body.owner_anilist_id
              : null;

          const key = crypto.randomUUID();
          const initialPulse: Record<string, any> = {
              username: rawUsername,
              access_key: key,
              style: 'flat',
              primary_label: 'Profile Views',
              secondary_label: 'Daily Visitors',
              display_metric: 'views',
              animation_type: 'typing',
              owner_anilist_id: ownerAniListId,
              cycle_interval: 5,
              view_count: 0,
              daily_unique_count: 0,
              daily_reset_date: getLocalDateForTimezone(resetTimezone),
              reset_timezone: resetTimezone
          };

          let { error } = await supabase.from('pulses').insert(initialPulse);
          if (error && error.code === '42703') {
              delete initialPulse.primary_label;
              delete initialPulse.secondary_label;
              initialPulse.label = 'Profile Views';
              initialPulse.second_label = 'Daily Visitors';
              const retry = await supabase.from('pulses').insert(initialPulse);
              error = retry.error;
          }

          if (error) {
              console.error(`[API /api/pulse] POST Supabase error:`, error);
              if (error.code === '23505') return res.status(409).json({ error: 'User already has a Pulse' });
              return res.status(500).json({ error: error.message });
          }

          return res.status(200).json({ key });
      }

      if (req.method === 'PATCH') {
          const body = req.body || {};
          const accessKey = typeof req.headers['x-pulse-access-key'] === 'string' ? req.headers['x-pulse-access-key'].trim() : '';
          if (!accessKey) return res.status(401).json({ error: 'Unauthorized: Missing access key' });

          const { data: pulseData, error: fetchError } = await supabase
              .from('pulses')
              .select('access_key')
              .eq('access_key', accessKey)
              .single();
          if (fetchError || !pulseData) {
              console.error(`[API /api/pulse] PATCH Unauthorized error:`, fetchError);
              return res.status(401).json({ error: 'Unauthorized: Invalid access key' });
          }

          const sanitizedBody: Record<string, any> = {};

          if (body.style !== undefined) {
              if (!ALLOWED_STYLES.has(body.style)) return res.status(400).json({ error: 'Invalid badge style' });
              sanitizedBody.style = body.style;
          }
          if (body.display_metric !== undefined) {
              if (!ALLOWED_METRICS.has(body.display_metric)) return res.status(400).json({ error: 'Invalid display metric' });
              sanitizedBody.display_metric = body.display_metric;
          }
          if (body.animation_type !== undefined) {
              if (!ALLOWED_ANIMATIONS.has(body.animation_type)) return res.status(400).json({ error: 'Invalid animation type' });
              sanitizedBody.animation_type = body.animation_type;
          }

          const rawPrimary = body.primary_label !== undefined ? body.primary_label : body.label;
          if (rawPrimary !== undefined) {
              if (typeof rawPrimary !== 'string') return res.status(400).json({ error: 'Invalid primary_label' });
              sanitizedBody.primary_label = rawPrimary.trim().slice(0, 80);
          }

          const rawSecondary = body.secondary_label !== undefined ? body.secondary_label : body.second_label;
          if (rawSecondary !== undefined) {
              if (typeof rawSecondary !== 'string') return res.status(400).json({ error: 'Invalid secondary_label' });
              sanitizedBody.secondary_label = rawSecondary.trim().slice(0, 80);
          }

          if (body.min_digits !== undefined) {
              const parsed = Number(body.min_digits);
              if (!Number.isFinite(parsed)) return res.status(400).json({ error: 'Invalid min_digits' });
              sanitizedBody.min_digits = Math.min(10, Math.max(0, Math.floor(parsed)));
          }
          if (body.cycle_interval !== undefined) {
              const parsed = Number(body.cycle_interval);
              if (!Number.isFinite(parsed)) return res.status(400).json({ error: 'Invalid cycle_interval' });
              sanitizedBody.cycle_interval = Math.min(20, Math.max(2, Math.floor(parsed)));
          }
          if (body.reset_timezone !== undefined) {
              const tz = typeof body.reset_timezone === 'string' ? body.reset_timezone.trim() : '';
              if (!isValidTimeZone(tz)) return res.status(400).json({ error: 'Invalid IANA timezone' });
              sanitizedBody.reset_timezone = tz;
          }

          for (const field of BOOLEAN_FIELDS) {
              if (body[field] !== undefined) {
                  if (typeof body[field] !== 'boolean') return res.status(400).json({ error: `Invalid boolean for ${field}` });
                  sanitizedBody[field] = body[field];
              }
          }

          for (const field of STRING_FIELDS) {
              if (body[field] !== undefined) {
                  if (typeof body[field] !== 'string') return res.status(400).json({ error: `Invalid string for ${field}` });
                  sanitizedBody[field] = body[field].trim().slice(0, 100);
              }
          }

          for (const field of ICON_FIELDS) {
              if (body[field] !== undefined) {
                  if (body[field] === null || body[field] === '') {
                      sanitizedBody[field] = null;
                  } else if (typeof body[field] === 'string') {
                      const slug = body[field].trim().toLowerCase();
                      if (!/^[a-z0-9-]+$/.test(slug) || slug.length > 80) {
                          return res.status(400).json({ error: `Invalid icon slug for ${field}` });
                      }
                      sanitizedBody[field] = slug;
                  } else {
                      return res.status(400).json({ error: `Invalid icon value for ${field}` });
                  }
              }
          }

          if (Object.keys(sanitizedBody).length === 0) {
              return res.status(400).json({ error: 'No valid fields to update' });
          }

          sanitizedBody.last_updated = new Date().toISOString();

          let { error: updateError } = await supabase.from('pulses').update(sanitizedBody).eq('access_key', accessKey);
          if (updateError && updateError.code === '42703') {
              const fallbackBody = { ...sanitizedBody };
              if ('primary_label' in fallbackBody) {
                  fallbackBody.label = fallbackBody.primary_label;
                  delete fallbackBody.primary_label;
              }
              if ('secondary_label' in fallbackBody) {
                  fallbackBody.second_label = fallbackBody.secondary_label;
                  delete fallbackBody.secondary_label;
              }
              const retry = await supabase.from('pulses').update(fallbackBody).eq('access_key', accessKey);
              updateError = retry.error;
          }

          if (updateError) {
              console.error(`[API /api/pulse] PATCH update error:`, updateError);
              return res.status(500).json({ error: `Database error: ${updateError.message}` });
          }

          return res.status(200).json({ success: true });
      }

      let user = req.query.user;
      const format = req.query.format;
      const accessKey = req.query.key;
      const ownerId = req.query.owner_id;

      if (format === 'json') {
          if (typeof accessKey === 'string' && accessKey.trim() && accessKey.length <= 128) {
              const { data, error } = await fetchPulseSingle('access_key', accessKey.trim(), true);
              if (error || !data) {
                  console.error(`[API /api/pulse] GET JSON by accessKey error:`, error);
                  return res.status(404).json({ error: 'Not found' });
              }
              const primary = getPrimaryLabel(data);
              const secondary = getSecondaryLabel(data);
              return res.status(200).json({
                  ...data,
                  primary_label: primary,
                  secondary_label: secondary,
                  label: primary,
                  second_label: secondary,
                  daily_unique_count: getEffectiveDailyCount(data)
              });
          } else if (ownerId) {
              const parsedOwnerId = Number(ownerId);
              if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
                  return res.status(400).json({ error: 'Invalid owner_id' });
              }
              const { data, error } = await fetchPulseSingle('owner_anilist_id', parsedOwnerId, false);
              if (error || !data) {
                  console.error(`[API /api/pulse] GET JSON by ownerId error:`, error);
                  return res.status(404).json({ error: 'Not found' });
              }
              const primary = getPrimaryLabel(data);
              const secondary = getSecondaryLabel(data);
              const { access_key, ...safeData } = data;
              return res.status(200).json({
                  ...safeData,
                  primary_label: primary,
                  secondary_label: secondary,
                  label: primary,
                  second_label: secondary,
                  daily_unique_count: getEffectiveDailyCount(data)
              });
          } else if (typeof user === 'string' && user.trim() && user.length <= 64) {
              const cleanUser = user.trim();
              const { data, error } = await fetchPulseSingle('username', cleanUser, false);
              if (error || !data) {
                  console.error(`[API /api/pulse] GET JSON by user error:`, error);
                  return res.status(404).json({ error: 'Not found' });
              }
              const primary = getPrimaryLabel(data);
              const secondary = getSecondaryLabel(data);
              const { access_key, ...safeData } = data;
              return res.status(200).json({
                  ...safeData,
                  primary_label: primary,
                  secondary_label: secondary,
                  label: primary,
                  second_label: secondary,
                  daily_unique_count: getEffectiveDailyCount(data)
              });
          }
          console.warn(`[API /api/pulse] GET JSON missing parameters`);
          return res.status(400).json({ error: 'Missing or invalid parameters' });
      }

      const resolveIcons = async (
          lStart?: string | null, lEnd?: string | null, rStart?: string | null, rEnd?: string | null
      ) => {
          const promises = [
              lStart ? fetchIconSvg(lStart) : Promise.resolve(undefined),
              lEnd ? fetchIconSvg(lEnd) : Promise.resolve(undefined),
              rStart ? fetchIconSvg(rStart) : Promise.resolve(undefined),
              rEnd ? fetchIconSvg(rEnd) : Promise.resolve(undefined),
          ];
          const [ls, le, rs, re] = await Promise.all(promises);
          return { leftStart: ls || undefined, leftEnd: le || undefined, rightStart: rs || undefined, rightEnd: re || undefined };
      };

      const cleanFont = (f: string) => f.split(',')[0].replace(/['"]/g, '').trim().slice(0, 50);

      if (!user || user === 'undefined' || user === 'static') {
        const p = req.query;

        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Content-Disposition', 'inline; filename="badge.svg"');
        res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');

        if (req.method === 'HEAD') {
            return res.status(200).end();
        }

        if (Object.keys(p).length === 0 || (Object.keys(p).length === 1 && p.user) && (!user || user === 'undefined')) {
            const svg = await generateBadgeSvg({
                label: 'Profile Pulse', count: 'Online', style: 'flat',
                leftColor: '#151f2e', rightColor: '#3db4f2', leftTextColor: '#fff', rightTextColor: '#fff',
                minDigits: 0, leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false },
                rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
                renderLeft: true, renderRight: true, standalone: true
            });
            return res.status(200).send(svg);
        }

        const parseBool = (key: string, def: boolean) => {
            const val = p[key];
            if (val === 'true' || val === '1') return true;
            if (val === 'false' || val === '0') return false;
            return def;
        };
        const parseStr = (key: string, def: string, maxLen = 100) => {
            const val = p[key];
            if (!val) return def;
            try {
                return decodeURIComponent(String(val)).slice(0, maxLen);
            } catch {
                return String(val).slice(0, maxLen);
            }
        };
        const parseColor = (raw: string | null | undefined, def: string) => {
            if (!raw) return def;
            let val = String(raw).trim();
            try { val = decodeURIComponent(val).trim(); } catch {}
            if (val.length > 32) return def;
            if (val === 'transparent') return 'transparent';
            if (/^[0-9a-fA-F]{3,8}$/.test(val)) return `#${val}`;
            if (/^#[0-9a-fA-F]{3,8}$/.test(val)) return val;
            if (/^(rgb|hsl)a?\(\s*[\d.\s,%-]+\)$/i.test(val)) return val;
            if (/^[a-zA-Z]{1,30}$/.test(val)) return val;
            return def;
        };

        const lTextColor = parseColor(p.leftTextColor as string, '#ffffff');
        const rTextColor = parseColor(p.rightTextColor as string, '#ffffff');

        const logos = await resolveIcons(
            p.lIconS as string, p.lIconE as string, p.rIconS as string, p.rIconE as string
        );

        const svgString = await generateBadgeSvg({
            label: parseStr('primary_label', parseStr('label', 'Pulse')),
            count: parseStr('message', 'Badge'),
            style: (ALLOWED_STYLES.has(parseStr('style', 'flat')) ? parseStr('style', 'flat') : 'flat') as 'flat' | 'plastic',
            leftColor: parseColor(p.leftColor as string, '#555555'),
            rightColor: parseColor(p.rightColor as string, '#3db4f2'),
            leftTextColor: lTextColor,
            rightTextColor: rTextColor,
            minDigits: parseInt((p.minDigits as string) || '0', 10) || 0,
            leftStyle: {
                fontFamily: cleanFont(parseStr('leftFont', 'Verdana')),
                isBold: parseBool('leftBold', false),
                isItalic: parseBool('leftItalic', false),
                isUnderline: parseBool('leftUnderline', false),
                isStrikethrough: parseBool('leftStrike', false)
            },
            rightStyle: {
                fontFamily: cleanFont(parseStr('rightFont', 'Verdana')),
                isBold: parseBool('rightBold', true),
                isItalic: parseBool('rightItalic', false),
                isUnderline: parseBool('rightUnderline', false),
                isStrikethrough: parseBool('rightStrike', false)
            },
            renderLeft: parseBool('renderLeft', true),
            renderRight: parseBool('renderRight', true),
            standalone: true,
            logos,
            isCycle: parseBool('isCycle', false),
            secondLabel: parseStr('secondary_label', parseStr('label2', 'Static')),
            secondCount: parseStr('message2', 'Badge'),
            animationType: (ALLOWED_ANIMATIONS.has(parseStr('anim', 'typing')) ? parseStr('anim', 'typing') : 'typing') as any,
            cycleInterval: parseInt((p.cycleInterval as string) || '5', 10) || 5
        });

        return res.status(200).send(svgString);
      }

      user = decodeURIComponent(user).replace(/\.svg$/i, '').trim();
      const { data: pulseData, error: fetchError } = await fetchPulseSingle('username', user, false);

      if (fetchError || !pulseData) {
          return res.status(404).send('User not found');
      }

      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Content-Disposition', 'inline; filename="badge.svg"');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

      if (req.method === 'HEAD') {
          return res.status(200).end();
      }

      const forwarded = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0].trim() : '';
      const realIp = typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'].trim() : '';
      const ip = forwarded || realIp || '0.0.0.0';
      const ipHash = await hashIp(ip, user);
      const localDate = getLocalDateForTimezone(pulseData.reset_timezone);

      const { data: rpcRows, error: rpcError } = await supabase.rpc('record_pulse_hit', {
          p_username: user,
          p_ip_hash: ipHash,
          p_local_date: localDate
      });

      if (rpcError) {
          console.error('[API /api/pulse] record_pulse_hit RPC error:', rpcError);
          return res.status(500).send('Database error updating pulse');
      }

      const hitResult = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
      const nextViews = Number(hitResult?.view_count ?? (pulseData.view_count || 0) + 1);
      const nextDailyUnique = Number(hitResult?.daily_unique_count ?? getEffectiveDailyCount(pulseData));

      const logos = await resolveIcons(
          pulseData.left_icon_start, pulseData.left_icon_end, pulseData.right_icon_start, pulseData.right_icon_end
      );

      const isCycle = pulseData.display_metric === 'cycle';

      const svgString = await generateBadgeSvg({
          label: getPrimaryLabel(pulseData),
          count: pulseData.display_metric === 'visitors' ? nextDailyUnique : nextViews,
          style: pulseData.style || 'flat',
          leftColor: pulseData.left_color || '#555555',
          rightColor: pulseData.right_color || '#3db4f2',
          leftTextColor: pulseData.left_text_color || '#ffffff',
          rightTextColor: pulseData.right_text_color || '#ffffff',
          minDigits: pulseData.min_digits || 0,
          leftStyle: {
              fontFamily: cleanFont(pulseData.left_font_family || 'Verdana'),
              isBold: pulseData.left_is_bold || false,
              isItalic: pulseData.left_is_italic || false,
              isUnderline: pulseData.left_is_underline || false,
              isStrikethrough: pulseData.left_is_strikethrough || false
          },
          rightStyle: {
              fontFamily: cleanFont(pulseData.right_font_family || 'Verdana'),
              isBold: pulseData.right_is_bold !== false,
              isItalic: pulseData.right_is_italic || false,
              isUnderline: pulseData.right_is_underline || false,
              isStrikethrough: pulseData.right_is_strikethrough || false
          },
          renderLeft: pulseData.render_left !== false,
          renderRight: pulseData.render_right !== false,
          standalone: true,
          logos,
          isCycle,
          animationType: pulseData.animation_type || 'typing',
          secondLabel: getSecondaryLabel(pulseData),
          secondCount: nextDailyUnique,
          cycleInterval: pulseData.cycle_interval || 5
      });

      return res.status(200).send(svgString);

  } catch (err: any) {
      console.error('[API /api/pulse] Unhandled error:', err);
      return res.status(500).send('Error generating pulse');
  }
}