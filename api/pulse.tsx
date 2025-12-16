import { createClient } from '@supabase/supabase-js';
import { generateBadgeSvg, BadgeConfig } from '../services/badge';

export const config = {
  runtime: 'edge',
};

// Initialize Supabase Client for Edge
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

export default async function handler(req: Request) {
  const url = new URL(req.url);
  const user = url.searchParams.get('user');
  const debug = url.searchParams.get('debug') === 'true';

  if (!user) {
    return new Response('<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="100" height="20"><text x="50" y="14" text-anchor="middle" font-family="sans-serif" font-size="11" fill="red">Missing User</text></svg>', { 
        headers: { 'Content-Type': 'image/svg+xml' } 
    });
  }

  // 1. Supabase Logic (Hit Counter)
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const ua = req.headers.get('user-agent') || 'unknown';
  
  const msgUint8 = new TextEncoder().encode(`${ip}|${ua}|${supabaseKey}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  const { data: rowData, error } = await supabase.rpc('record_visit', { 
      p_username: user,
      p_ip_hash: hashHex
  });

  let pulseData = rowData;
  if (error || !rowData) {
       const { data: selectData } = await supabase.from('pulses').select('*').eq('username', user).single();
       pulseData = selectData;
  }

  // 2. Data Mapping (DB Row -> BadgeConfig)
  const label = pulseData?.label ?? 'Profile Views';
  const count = pulseData ? (pulseData.display_metric === 'visitors' ? (pulseData.unique_count || 0) : (pulseData.view_count || 0)) : 404;
  
  const badgeConfig: BadgeConfig = {
      label: pulseData ? label : 'User Not Found',
      count: count,
      style: pulseData?.style || 'flat',
      minDigits: pulseData?.min_digits || 0,
      
      leftColor: pulseData?.left_color || '#555555',
      rightColor: pulseData?.right_color || pulseData?.color || '#ef4444',
      leftTextColor: pulseData?.left_text_color || '#ffffff',
      rightTextColor: pulseData?.right_text_color || '#ffffff',
      
      renderLeft: pulseData?.render_left !== false,
      renderRight: pulseData?.render_right !== false,
      
      leftStyle: {
          fontFamily: pulseData?.left_font_family || 'Verdana',
          isBold: pulseData?.left_is_bold || false,
          isItalic: pulseData?.left_is_italic || false,
          isUnderline: pulseData?.left_is_underline || false,
          isStrikethrough: pulseData?.left_is_strikethrough || false,
      },
      rightStyle: {
          fontFamily: pulseData?.right_font_family || 'Verdana',
          isBold: pulseData?.right_is_bold !== false,
          isItalic: pulseData?.right_is_italic || false,
          isUnderline: pulseData?.right_is_underline || false,
          isStrikethrough: pulseData?.right_is_strikethrough || false,
      },
      
      // Critical: Tell generator to include XML headers and CSS imports
      standalone: true 
  };

  // 3. Generate SVG using the shared service
  const svgContent = generateBadgeSvg(badgeConfig);

  if (debug) {
      return new Response(JSON.stringify({ badgeConfig, pulseData, svgContent }, null, 2), {
          headers: { 'Content-Type': 'application/json' }
      });
  }

  return new Response(svgContent, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Content-Disposition': 'inline; filename="pulse.svg"',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Access-Control-Allow-Origin': '*'
    }
  });
}