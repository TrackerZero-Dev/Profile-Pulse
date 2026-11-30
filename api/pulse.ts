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

const SAFE_COLUMNS = `
  username, view_count, unique_count, label, style, display_metric, animation_type, min_digits, cycle_interval,
  left_color, right_color, color, left_text_color, right_text_color,
  left_font_family, right_font_family,
  left_is_bold, left_is_italic, left_is_underline, left_is_strikethrough,
  right_is_bold, right_is_italic, right_is_underline, right_is_strikethrough,
  render_left, render_right,
  left_icon_start, left_icon_end, right_icon_start, right_icon_end
`;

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
          const { username, owner_anilist_id } = body;
          if (!username) return res.status(400).send('Username required');
          
          const key = crypto.randomUUID();
          const { error } = await supabase.from('pulses').insert({ 
              username, 
              access_key: key, 
              style: 'flat', 
              label: 'Profile Views', 
              display_metric: 'views', 
              animation_type: 'typing', 
              owner_anilist_id, 
              cycle_interval: 5 
          });
          
          if (error) {
              console.error(`[API /api/pulse] POST Supabase error:`, error);
              if (error.code === '23505') return res.status(409).json({ error: 'User already has a Pulse' });
              return res.status(500).json({ error: error.message });
          }
          
          return res.status(200).json({ key });
      }

      if (req.method === 'PATCH') {
          const body = req.body || {};
          const accessKey = req.headers['x-pulse-access-key'];
          if (!accessKey) return res.status(401).json({ error: 'Unauthorized: Missing access key' });
          
          const { data: pulseData, error: fetchError } = await supabase.from('pulses').select('access_key').eq('access_key', accessKey).single();
          if (fetchError || !pulseData) {
              console.error(`[API /api/pulse] PATCH Unauthorized error:`, fetchError);
              return res.status(401).json({ error: `Unauthorized: Invalid access key. Details: ${fetchError?.message || 'Not found'}` });
          }
          
          const allowedFields = [
              'color', 'right_color', 'left_color', 'left_text_color', 'right_text_color',
              'min_digits', 'style', 'label', 'display_metric', 'animation_type', 'cycle_interval',
              'left_font_family', 'left_is_bold', 'left_is_italic', 'left_is_underline', 'left_is_strikethrough',
              'right_font_family', 'right_is_bold', 'right_is_italic', 'right_is_underline', 'right_is_strikethrough',
              'render_left', 'render_right', 'left_icon_start', 'left_icon_end', 'right_icon_start', 'right_icon_end'
          ];
          
          const sanitizedBody: any = {};
          for (const field of allowedFields) {
              if (body[field] !== undefined) {
                  sanitizedBody[field] = body[field];
              }
          }
          
          if (Object.keys(sanitizedBody).length === 0) {
              return res.status(400).json({ error: 'No valid fields to update' });
          }

          const { error: updateError } = await supabase.from('pulses').update(sanitizedBody).eq('access_key', accessKey);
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
          if (accessKey) {
              const { data, error } = await supabase.from('pulses').select('*').eq('access_key', accessKey).single();
              if (error || !data) {
                  console.error(`[API /api/pulse] GET JSON by accessKey error:`, error);
                  return res.status(404).json({ error: 'Not found' });
              }
              return res.status(200).json(data);
          } else if (ownerId) {
              const { data, error } = await supabase.from('pulses').select('*').eq('owner_anilist_id', ownerId).single();
              if (error || !data) {
                  console.error(`[API /api/pulse] GET JSON by ownerId error:`, error);
                  return res.status(404).json({ error: 'Not found' });
              }
              return res.status(200).json(data);
          } else if (user) {
              const { data, error } = await supabase.from('pulses').select('*').eq('username', user).single();
              if (error || !data) {
                  console.error(`[API /api/pulse] GET JSON by user error:`, error);
                  return res.status(404).json({ error: 'Not found' });
              }
              const { access_key, ...safeData } = data;
              return res.status(200).json(safeData);
          }
          console.warn(`[API /api/pulse] GET JSON missing parameters`);
          return res.status(400).json({ error: 'Missing parameters' });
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

      const cleanFont = (f: string) => f.split(',')[0].replace(/['"]/g, '').trim();

      if (!user || user === 'undefined' || user === 'static') {
        const p = req.query;
        
        if (Object.keys(p).length === 0 || (Object.keys(p).length === 1 && p.user) && (!user || user === 'undefined')) {
            const svg = await generateBadgeSvg({
                label: 'Profile Pulse', count: 'Online', style: 'flat',
                leftColor: '#151f2e', rightColor: '#3db4f2', leftTextColor: '#fff', rightTextColor: '#fff',
                minDigits: 0, leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false },
                rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
                renderLeft: true, renderRight: true, standalone: true
            });
            res.setHeader('Content-Type', 'image/svg+xml');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            return res.status(200).send(svg);
        }

        const parseBool = (key: string, def: boolean) => {
            const val = p[key];
            if (val === 'true' || val === '1') return true;
            if (val === 'false' || val === '0') return false;
            return def;
        };
        const parseStr = (key: string, def: string) => {
            const val = p[key];
            return val ? decodeURIComponent(val as string) : def;
        };
        const parseColor = (raw: string | null | undefined, def: string) => {
            if (!raw) return def;
            const val = decodeURIComponent(raw).trim();
            return /^[0-9a-fA-F]{3,8}$/.test(val) ? `#${val}` : val;
        };

        const lTextColor = parseColor(p.leftTextColor as string, '#ffffff');
        const rTextColor = parseColor(p.rightTextColor as string, '#ffffff');

        const logos = await resolveIcons(
            p.lIconS as string, p.lIconE as string, p.rIconS as string, p.rIconE as string
        );

        const svgString = await generateBadgeSvg({
            label: parseStr('label', 'Pulse'),
            count: parseStr('message', 'Badge'),
            style: (parseStr('style', 'flat') as 'flat' | 'plastic'),
            leftColor: parseColor(p.leftColor as string, '#555555'),
            rightColor: parseColor(p.rightColor as string, '#3db4f2'),
            leftTextColor: lTextColor,
            rightTextColor: rTextColor,
            minDigits: parseInt((p.minDigits as string) || '0'),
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
            secondLabel: parseStr('label2', 'Static'),
            secondCount: parseStr('message2', 'Badge'),
            animationType: (parseStr('anim', 'typing') as any),
            cycleInterval: parseInt((p.cycleInterval as string) || '5')
        });

        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Content-Disposition', 'inline; filename="badge.svg"');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        return res.status(200).send(svgString);
      }

      user = decodeURIComponent(user).replace(/\.svg$/i, '');
      const { data: pulseData, error: fetchError } = await supabase.from('pulses').select(SAFE_COLUMNS).eq('username', user).single();

      if (fetchError || !pulseData) {
          return res.status(404).send('User not found');
      }

      const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.headers['x-real-ip'] || '0.0.0.0';
      const ipHash = await hashIp(ip, user);
      
      const { data: existingVisit } = await supabase
        .from('pulse_visitors')
        .select('id')
        .eq('username', user)
        .eq('ip_hash', ipHash)
        .maybeSingle();

      const isNewUnique = !existingVisit;
      const nextViews = (pulseData.view_count || 0) + 1;
      const nextUnique = isNewUnique ? (pulseData.unique_count || 0) + 1 : (pulseData.unique_count || 0);

      const updatePayload: any = { view_count: nextViews };
      if (isNewUnique) {
          updatePayload.unique_count = nextUnique;
          await supabase.from('pulse_visitors').insert({ 
              username: user, 
              ip_hash: ipHash 
          });
      }
      await supabase.from('pulses').update(updatePayload).eq('username', user);

      const logos = await resolveIcons(
          pulseData.left_icon_start, pulseData.left_icon_end, pulseData.right_icon_start, pulseData.right_icon_end
      );
      
      const isCycle = pulseData.display_metric === 'cycle';

      const svgString = await generateBadgeSvg({
          label: isCycle ? 'Views' : (pulseData.label || 'Views'),
          count: pulseData.display_metric === 'visitors' ? nextUnique : nextViews,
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
          secondLabel: 'Visitors',
          secondCount: nextUnique,
          cycleInterval: pulseData.cycle_interval || 5
      });

      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Content-Disposition', 'inline; filename="badge.svg"');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.status(200).send(svgString);

  } catch (err: any) {
      console.error('[API /api/pulse] Unhandled error:', err);
      return res.status(500).send('Error generating pulse');
  }
}