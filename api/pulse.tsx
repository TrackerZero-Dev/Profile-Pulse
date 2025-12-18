// api/pulse.tsx
import { createClient } from '@supabase/supabase-js';
import { generateBadgeSvg } from '../services/badge';
import { fetchIconSvg } from '../services/icons';

export const config = { runtime: 'edge' };

// Prioritize the Service Role Key for backend operations
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase configuration in environment variables.");
}

// Create a high-privilege client that bypasses RLS
const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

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

export default async function handler(req: Request) {
  try {
      const url = new URL(req.url);
      let user = url.searchParams.get('user');

      const resolveIcons = async (lStart?: string | null, lEnd?: string | null, rStart?: string | null, rEnd?: string | null) => {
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

      // STATIC PULSE LOGIC
      // If no user is provided, or user is 'static', treat it as a customizable static badge
      if (!user || user === 'undefined' || user === 'static') {
        const p = url.searchParams;
        
        // If it's a completely bare request (no params at all), return a "System Healthy" badge
        if (p.entries().next().done && (!user || user === 'undefined')) {
            const svg = generateBadgeSvg({
                label: 'Profile Pulse', count: 'Online', style: 'flat',
                leftColor: '#151f2e', rightColor: '#3db4f2', leftTextColor: '#fff', rightTextColor: '#fff',
                minDigits: 0, leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false },
                rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
                renderLeft: true, renderRight: true, standalone: true
            });
            return new Response(svg, { status: 200, headers: { 'Content-Type': 'image/svg+xml' } });
        }

        const parseBool = (key: string, def: boolean) => {
            const val = p.get(key);
            if (val === 'true' || val === '1') return true;
            if (val === 'false' || val === '0') return false;
            return def;
        };
        const parseStr = (key: string, def: string) => {
            const val = p.get(key);
            return val ? decodeURIComponent(val) : def;
        };
        const parseColor = (raw: string | null, def: string) => {
            if (!raw) return def;
            const val = decodeURIComponent(raw).trim();
            return /^[0-9a-fA-F]{3,8}$/.test(val) ? `#${val}` : val;
        };

        const logos = await resolveIcons(p.get('lIconS'), p.get('lIconE'), p.get('rIconS'), p.get('rIconE'));

        const svgString = generateBadgeSvg({
            label: parseStr('label', 'Pulse'),
            count: parseStr('message', 'Badge'),
            style: (parseStr('style', 'flat') as 'flat' | 'plastic'),
            leftColor: parseColor(p.get('leftColor'), '#555555'),
            rightColor: parseColor(p.get('rightColor'), '#3db4f2'),
            leftTextColor: parseColor(p.get('leftTextColor'), '#ffffff'),
            rightTextColor: parseColor(p.get('rightTextColor'), '#ffffff'),
            minDigits: parseInt(p.get('minDigits') || '0'),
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
            logos
        });

        return new Response(svgString, {
          status: 200,
          headers: {
              'Content-Type': 'image/svg+xml',
              'Cache-Control': 'public, max-age=3600',
              'Content-Disposition': 'inline; filename="badge.svg"'
          }
        });
      }

      // DYNAMIC PULSE LOGIC
      user = decodeURIComponent(user).replace(/\.svg$/i, '');
      const { data: pulseData, error: fetchError } = await supabase.from('pulses').select(SAFE_COLUMNS).eq('username', user).single();

      if (fetchError || !pulseData) {
          return new Response('User not found', { status: 404 });
      }

      // 1. Get Visitor IP
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || req.headers.get('x-real-ip') || '0.0.0.0';
      const ipHash = await hashIp(ip, user);
      
      // 2. Check for unique visit in last 24 hours
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: existingVisit } = await supabase
        .from('pulse_visitors')
        .select('id')
        .eq('username', user)
        .eq('ip_hash', ipHash)
        .gt('created_at', twentyFourHoursAgo)
        .maybeSingle();

      const isNewUnique = !existingVisit;
      const nextViews = (pulseData.view_count || 0) + 1;
      const nextUnique = isNewUnique ? (pulseData.unique_count || 0) + 1 : (pulseData.unique_count || 0);

      // 3. Update Counts and Log Visitor if new
      const updatePayload: any = { view_count: nextViews };
      if (isNewUnique) {
          updatePayload.unique_count = nextUnique;
          await supabase.from('pulse_visitors').insert({ 
              username: user, 
              ip_hash: ipHash 
          });
      }
      await supabase.from('pulses').update(updatePayload).eq('username', user);

      const logos = await resolveIcons(pulseData.left_icon_start, pulseData.left_icon_end, pulseData.right_icon_start, pulseData.right_icon_end);
      const isCycle = pulseData.display_metric === 'cycle';

      const svgString = generateBadgeSvg({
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

      return new Response(svgString, {
          status: 200,
          headers: {
              'Content-Type': 'image/svg+xml',
              'Cache-Control': 'no-cache, no-store, must-revalidate'
          }
      });

  } catch (err: any) {
      return new Response('Error generating pulse', { status: 500 });
  }
}