import { createClient } from '@supabase/supabase-js';
import { generateBadgeSvg } from '../services/badge';

export const config = { runtime: 'edge' };

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

// Define safe columns to fetch to avoid leaking sensitive data like access_key
const SAFE_COLUMNS = `
  username, view_count, unique_count, label, style, display_metric, min_digits,
  left_color, right_color, color, left_text_color, right_text_color,
  left_font_family, right_font_family,
  left_is_bold, left_is_italic, left_is_underline, left_is_strikethrough,
  right_is_bold, right_is_italic, right_is_underline, right_is_strikethrough,
  render_left, render_right
`;

export default async function handler(req: Request) {
  try {
      const url = new URL(req.url);
      let user = url.searchParams.get('user');

      if (!user) {
        return new Response('Missing User', { status: 400 });
      }

      // Sanitize User: Strip .svg extension if present.
      // This ensures that /api/pulse/User and /api/pulse/User.svg both resolve to 'User'.
      user = user.replace(/\.svg$/i, '');

      // 1. Supabase Logic (Hit Counter)
      // Edge runtime: get headers from req.headers
      const ip = req.headers.get('x-forwarded-for') || 'unknown';
      const ua = req.headers.get('user-agent') || 'unknown';
      
      // Calculate hash but do not log it
      const msgUint8 = new TextEncoder().encode(`${ip}|${ua}|${supabaseKey}`);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

      let pulseData;
      
      // Try RPC first (server-side function, we trust it to increment but we sanitize usage)
      const { data: rowData, error } = await supabase.rpc('record_visit', { 
          p_username: user,
          p_ip_hash: hashHex
      });

      pulseData = rowData;
      
      // Fallback or just read if RPC fails or returns null
      if (error || !rowData) {
          // Explicitly select only safe columns to avoid pulling access_key into memory/logs
          const { data: selectData } = await supabase
            .from('pulses')
            .select(SAFE_COLUMNS)
            .eq('username', user)
            .single();
          pulseData = selectData;
      }

      // 2. Prepare Config
      const label = pulseData?.label ?? 'Profile Views';
      const count = pulseData ? (pulseData.display_metric === 'visitors' ? (pulseData.unique_count || 0) : (pulseData.view_count || 0)) : 404;
      const minDigits = pulseData?.min_digits || 0;

      const leftFont = pulseData?.left_font_family || 'Verdana, Geneva, sans-serif';
      const rightFont = pulseData?.right_font_family || 'Verdana, Geneva, sans-serif';

      const badgeConfig = {
          label,
          count,
          style: pulseData?.style || 'flat',
          leftColor: pulseData?.left_color || '#555555',
          rightColor: pulseData?.right_color || pulseData?.color || '#ef4444',
          leftTextColor: pulseData?.left_text_color || '#ffffff',
          rightTextColor: pulseData?.right_text_color || '#ffffff',
          minDigits,
          leftStyle: {
              fontFamily: leftFont,
              isBold: pulseData?.left_is_bold || false,
              isItalic: pulseData?.left_is_italic || false,
              isUnderline: pulseData?.left_is_underline || false,
              isStrikethrough: pulseData?.left_is_strikethrough || false
          },
          rightStyle: {
              fontFamily: rightFont,
              isBold: pulseData?.right_is_bold !== false,
              isItalic: pulseData?.right_is_italic || false,
              isUnderline: pulseData?.right_is_underline || false,
              isStrikethrough: pulseData?.right_is_strikethrough || false
          },
          renderLeft: pulseData?.render_left !== false,
          renderRight: pulseData?.render_right !== false,
          standalone: true // Important for direct SVG response
      };

      // 3. Generate SVG String
      const svgString = generateBadgeSvg(badgeConfig);

      // 4. Return SVG
      return new Response(svgString, {
          status: 200,
          headers: {
              'Content-Type': 'image/svg+xml',
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              // Hints to the browser/proxy that this is a file named 'pulse.svg', ignoring the API route extension
              'Content-Disposition': 'inline; filename="pulse.svg"'
          }
      });
  } catch (err: any) {
      console.error('Edge Function Error'); // Don't log the full error object to avoid leaking sensitive info
      
      // Fallback SVG
      return new Response(generateBadgeSvg({
          label: 'Error',
          count: '!',
          style: 'flat',
          leftColor: '#000',
          rightColor: '#f00',
          leftTextColor: '#fff',
          rightTextColor: '#fff',
          minDigits: 0,
          leftStyle: { fontFamily: 'sans-serif', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
          rightStyle: { fontFamily: 'sans-serif', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
          renderLeft: true,
          renderRight: true,
          standalone: true
      }), {
          status: 200,
          headers: { 
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Content-Disposition': 'inline; filename="error.svg"'
          }
      });
  }
}