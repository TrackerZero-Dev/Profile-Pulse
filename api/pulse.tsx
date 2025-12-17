import { createClient } from '@supabase/supabase-js';
import { generateBadgeSvg } from '../services/badge';
import { fetchIconSvg } from '../services/icons';

export const config = { runtime: 'edge' };

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

// Define safe columns to fetch
const SAFE_COLUMNS = `
  username, view_count, unique_count, label, style, display_metric, min_digits,
  left_color, right_color, color, left_text_color, right_text_color,
  left_font_family, right_font_family,
  left_is_bold, left_is_italic, left_is_underline, left_is_strikethrough,
  right_is_bold, right_is_italic, right_is_underline, right_is_strikethrough,
  render_left, render_right,
  left_icon_start, left_icon_end, right_icon_start, right_icon_end
`;

export default async function handler(req: Request) {
  try {
      const url = new URL(req.url);
      let user = url.searchParams.get('user');

      // --- Helper to fetch all icons in parallel ---
      const resolveIcons = async (
          lStart?: string | null, lEnd?: string | null, 
          rStart?: string | null, rEnd?: string | null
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

      // -----------------------------------------------------------------------
      // STATIC PULSE LOGIC (No User Parameter)
      // -----------------------------------------------------------------------
      if (!user) {
        // ... (Static logic remains the same)
        const p = url.searchParams;
        const parseBool = (key: string, def: boolean) => {
            const val = p.get(key);
            if (val === 'true' || val === '1') return true;
            if (val === 'false' || val === '0') return false;
            return def;
        };
        const parseStr = (key: string, def: string) => p.get(key) || def;
        const parseIntVal = (key: string, def: number) => parseInt(p.get(key) || '') || def;

        const logos = await resolveIcons(
            p.get('lLogoStart'), p.get('lLogoEnd'), p.get('rLogoStart'), p.get('rLogoEnd')
        );

        const badgeConfig = {
            label: parseStr('label', 'Static Pulse'),
            count: parseStr('message', 'Badge'), 
            style: (parseStr('style', 'flat') as 'flat' | 'plastic'),
            leftColor: parseStr('leftColor', '#555555'),
            rightColor: parseStr('rightColor', '#3db4f2'),
            leftTextColor: parseStr('leftTextColor', '#ffffff'),
            rightTextColor: parseStr('rightTextColor', '#ffffff'),
            minDigits: parseIntVal('minDigits', 0),
            leftStyle: {
                fontFamily: parseStr('leftFont', 'Verdana, Geneva, sans-serif'),
                isBold: parseBool('leftBold', false),
                isItalic: parseBool('leftItalic', false),
                isUnderline: parseBool('leftUnderline', false),
                isStrikethrough: parseBool('leftStrikethrough', false)
            },
            rightStyle: {
                fontFamily: parseStr('rightFont', 'Verdana, Geneva, sans-serif'),
                isBold: parseBool('rightBold', true),
                isItalic: parseBool('rightItalic', false),
                isUnderline: parseBool('rightUnderline', false),
                isStrikethrough: parseBool('rightStrikethrough', false)
            },
            renderLeft: parseBool('renderLeft', true),
            renderRight: parseBool('renderRight', true),
            standalone: true,
            logos
        };

        const svgString = generateBadgeSvg(badgeConfig);
        const encoder = new TextEncoder();
        const svgBuffer = encoder.encode(svgString);

        return new Response(svgBuffer, {
          status: 200,
          headers: {
              'Content-Type': 'image/svg+xml',
              'Content-Length': svgBuffer.byteLength.toString(),
              'Cache-Control': 'public, max-age=31536000, immutable', 
              'Content-Disposition': 'inline; filename="pulse.svg"',
              'Vary': 'Accept-Encoding'
          }
        });
      }

      // -----------------------------------------------------------------------
      // DYNAMIC PULSE LOGIC (With User Parameter)
      // -----------------------------------------------------------------------

      user = user.replace(/\.svg$/i, '');

      // 1. Fetch Current Data
      const { data: pulseData, error: fetchError } = await supabase
          .from('pulses')
          .select(SAFE_COLUMNS)
          .eq('username', user)
          .single();

      if (fetchError || !pulseData) {
          // If user doesn't exist or error, return error badge
           const errorSvg = generateBadgeSvg({
              label: 'Error', count: '404', style: 'flat', leftColor: '#000', rightColor: '#f00', leftTextColor: '#fff', rightTextColor: '#fff', minDigits: 0,
              leftStyle: { fontFamily: 'sans-serif', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
              rightStyle: { fontFamily: 'sans-serif', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
              renderLeft: true, renderRight: true, standalone: true
          });
          return new Response(errorSvg, { status: 200, headers: { 'Content-Type': 'image/svg+xml' }});
      }

      // 2. Increment Logic (Cookies for Unique)
      const cookies = req.headers.get('cookie') || '';
      const visitedKey = `pulse_visited_${user}=true`;
      const isReturning = cookies.includes(visitedKey);

      const currentViews = pulseData.view_count || 0;
      const currentUnique = pulseData.unique_count || 0;

      // Always increment views, increment unique if no cookie
      const nextViews = currentViews + 1;
      const nextUnique = isReturning ? currentUnique : currentUnique + 1;

      // 3. Update DB
      // We perform the update asynchronously but await it to ensure no race conditions on read-after-write if high concurrency 
      // (though simple increment here is susceptible to race conditions without RPC/Atomic update, it is acceptable for this MVP).
      await supabase
        .from('pulses')
        .update({ view_count: nextViews, unique_count: nextUnique })
        .eq('username', user);

      // 4. Generate Badge with NEW numbers
      const label = pulseData.label ?? 'Profile Views';
      const count = pulseData.display_metric === 'visitors' ? nextUnique : nextViews;
      
      const logos = await resolveIcons(
        pulseData.left_icon_start,
        pulseData.left_icon_end,
        pulseData.right_icon_start,
        pulseData.right_icon_end
      );

      const badgeConfig = {
          label,
          count,
          style: pulseData.style || 'flat',
          leftColor: pulseData.left_color || '#555555',
          rightColor: pulseData.right_color || pulseData.color || '#ef4444',
          leftTextColor: pulseData.left_text_color || '#ffffff',
          rightTextColor: pulseData.right_text_color || '#ffffff',
          minDigits: pulseData.min_digits || 0,
          leftStyle: {
              fontFamily: pulseData.left_font_family || 'Verdana, Geneva, sans-serif',
              isBold: pulseData.left_is_bold || false,
              isItalic: pulseData.left_is_italic || false,
              isUnderline: pulseData.left_is_underline || false,
              isStrikethrough: pulseData.left_is_strikethrough || false
          },
          rightStyle: {
              fontFamily: pulseData.right_font_family || 'Verdana, Geneva, sans-serif',
              isBold: pulseData.right_is_bold !== false,
              isItalic: pulseData.right_is_italic || false,
              isUnderline: pulseData.right_is_underline || false,
              isStrikethrough: pulseData.right_is_strikethrough || false
          },
          renderLeft: pulseData.render_left !== false,
          renderRight: pulseData.render_right !== false,
          standalone: true,
          logos
      };

      const svgString = generateBadgeSvg(badgeConfig);
      const encoder = new TextEncoder();
      const svgBuffer = encoder.encode(svgString);

      const responseHeaders = new Headers({
          'Content-Type': 'image/svg+xml',
          'Content-Length': svgBuffer.byteLength.toString(),
          'Cache-Control': 'no-cache, no-store, must-revalidate', // Ensure fetch happens to increment
          'Content-Disposition': 'inline; filename="pulse.svg"',
          'Vary': 'Cookie'
      });

      // Set cookie if new visitor
      if (!isReturning) {
          // Max age 24 hours (86400 seconds)
          responseHeaders.append('Set-Cookie', `${visitedKey}; Max-Age=86400; Path=/; SameSite=Lax`);
      }

      return new Response(svgBuffer, {
          status: 200,
          headers: responseHeaders
      });

  } catch (err: any) {
      console.error('Edge Function Error', err);
      // Fallback Error SVG
      const errorSvg = generateBadgeSvg({
          label: 'Error', count: '!', style: 'flat', leftColor: '#000', rightColor: '#f00', leftTextColor: '#fff', rightTextColor: '#fff', minDigits: 0,
          leftStyle: { fontFamily: 'sans-serif', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
          rightStyle: { fontFamily: 'sans-serif', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
          renderLeft: true, renderRight: true, standalone: true
      });
      return new Response(errorSvg, { status: 200, headers: { 'Content-Type': 'image/svg+xml' }});
  }
}