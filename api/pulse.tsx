import { ImageResponse } from '@vercel/og';
import { createClient } from '@supabase/supabase-js';
import React from 'react';

export const config = {
  runtime: 'edge',
};

// Initialize Supabase Client for Edge
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

// Direct CDN URLs for Fonts (Faster & More Reliable than scraping Google API)
// Using jsDelivr @fontsource packages
const FONT_CDN_MAP: Record<string, string> = {
  'bangers': 'https://cdn.jsdelivr.net/npm/@fontsource/bangers@5.0.8/files/bangers-latin-400-normal.woff',
  'creepster': 'https://cdn.jsdelivr.net/npm/@fontsource/creepster@5.0.8/files/creepster-latin-400-normal.woff',
  'dancing script': 'https://cdn.jsdelivr.net/npm/@fontsource/dancing-script@5.0.13/files/dancing-script-latin-700-normal.woff', // Bold for better readability
  'lobster': 'https://cdn.jsdelivr.net/npm/@fontsource/lobster@5.0.13/files/lobster-latin-400-normal.woff',
  'orbitron': 'https://cdn.jsdelivr.net/npm/@fontsource/orbitron@5.0.18/files/orbitron-latin-700-normal.woff', // Bold
  'vt323': 'https://cdn.jsdelivr.net/npm/@fontsource/vt323@5.0.8/files/vt323-latin-400-normal.woff',
  'courier new': 'https://cdn.jsdelivr.net/npm/@fontsource/courier-prime@5.0.8/files/courier-prime-latin-400-normal.woff',
  'verdana': 'https://cdn.jsdelivr.net/npm/@fontsource/open-sans@5.0.28/files/open-sans-latin-600-normal.woff', // Open Sans as generic sans
  'trebuchet ms': 'https://cdn.jsdelivr.net/npm/@fontsource/roboto@5.0.8/files/roboto-latin-500-normal.woff',
};

// Default Font Fallback
const DEFAULT_FONT_URL = FONT_CDN_MAP['verdana'];

// Helper: Fetch Font Buffer
async function loadFont(fontFamily: string): Promise<{ name: string, data: ArrayBuffer, style: 'normal', weight: 400 | 700 }> {
  const cleanName = fontFamily.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
  const url = FONT_CDN_MAP[cleanName] || DEFAULT_FONT_URL;
  
  try {
    const res = await fetch(url);
    if (res.status === 200) {
      const data = await res.arrayBuffer();
      return { name: cleanName, data, style: 'normal', weight: 400 };
    }
  } catch (e) {
    console.error(`Failed to load font ${cleanName}`, e);
  }
  
  // Last resort fallback fetch
  const fallback = await fetch(DEFAULT_FONT_URL);
  const data = await fallback.arrayBuffer();
  return { name: 'sans-fallback', data, style: 'normal', weight: 400 };
}

// Helper: Calculate approx width for layout
const getCharWeight = (char: string) => {
  if ("il.,:;!'|()[]{}`".includes(char)) return 0.5;
  if ("mwMW@%".includes(char)) return 1.2;
  if (/[A-Z]/.test(char)) return 0.9;
  if (/[0-9]/.test(char)) return 0.7; 
  return 0.7;
};

const calcWidth = (text: string, font: string) => {
   const fontSize = 11;
   let width = 0;
   for (const c of text) width += getCharWeight(c) * fontSize;
   
   // Font specific adjustments
   const lower = font.toLowerCase();
   if (lower.includes('orbitron')) width *= 1.1;
   else if (lower.includes('bangers')) width *= 0.9;
   else if (lower.includes('creepster')) width *= 1.1;
   
   return Math.ceil(width + 24); // Padding
};

export default async function handler(req: Request) {
  const url = new URL(req.url);
  const user = url.searchParams.get('user');
  const debug = url.searchParams.get('debug') === 'true';

  if (!user) {
    return new Response('Missing user parameter', { status: 400 });
  }

  // --- 1. Supabase Logic (Record Visit) ---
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

  // Handle User Not Found
  if (!pulseData) {
      if (debug) return new Response(JSON.stringify({ error: 'User Not Found' }), { headers: { 'Content-Type': 'application/json' }});
      
      return new ImageResponse(
        (
          <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'sans-serif', fontSize: 11, borderRadius: 3 }}>
            User Not Found
          </div>
        ),
        { width: 90, height: 20 }
      );
  }

  // --- 2. Extract Settings ---
  const settings = {
      label: pulseData.label ?? 'Profile Views',
      count: pulseData.display_metric === 'visitors' ? (pulseData.unique_count || 0) : (pulseData.view_count || 0),
      style: pulseData.style || 'flat',
      minDigits: pulseData.min_digits || 0,
      
      leftColor: pulseData.left_color || '#555555',
      rightColor: pulseData.right_color || pulseData.color || '#3db4f2',
      leftTextColor: pulseData.left_text_color || '#ffffff',
      rightTextColor: pulseData.right_text_color || '#ffffff',
      
      leftFont: pulseData.left_font_family || 'Verdana',
      rightFont: pulseData.right_font_family || 'Verdana',

      renderLeft: pulseData.render_left !== false,
      renderRight: pulseData.render_right !== false,
      
      // We ignore bold/italic properties for now to keep the server logic simple and fast.
      // Satori supports them but mapping every variation requires fetching 4x font files.
      // We fetch "Normal 400" or "Bold 700" based on the font map defaults.
  };

  let countText = settings.count.toString();
  if (settings.minDigits > 1) {
      countText = countText.padStart(settings.minDigits, '0');
  }

  // --- 3. Load Fonts (Parallel) ---
  const fontRequests = new Set<string>();
  if (settings.renderLeft) fontRequests.add(settings.leftFont);
  if (settings.renderRight) fontRequests.add(settings.rightFont);
  
  const fonts = await Promise.all(Array.from(fontRequests).map(f => loadFont(f)));
  const validFonts = fonts.filter(f => f.data);

  // --- 4. Render with Satori ---
  const fontSize = 11;
  
  const leftW = settings.renderLeft ? calcWidth(settings.label, settings.leftFont) : 0;
  const rightW = settings.renderRight ? calcWidth(countText, settings.rightFont) : 0;
  const totalW = (leftW + rightW) || 50;

  const LeftComponent = () => (
     <div style={{
         display: 'flex',
         alignItems: 'center',
         justifyContent: 'center',
         backgroundColor: settings.leftColor,
         color: settings.leftTextColor,
         fontFamily: `"${settings.leftFont.split(',')[0].replace(/['"]/g, '').trim().toLowerCase()}"`,
         width: leftW,
         height: '100%',
         fontSize: fontSize,
     }}>
        {settings.label}
     </div>
  );

  const RightComponent = () => (
     <div style={{
         display: 'flex',
         alignItems: 'center',
         justifyContent: 'center',
         backgroundColor: settings.rightColor,
         color: settings.rightTextColor,
         fontFamily: `"${settings.rightFont.split(',')[0].replace(/['"]/g, '').trim().toLowerCase()}"`,
         width: rightW,
         height: '100%',
         fontSize: fontSize,
     }}>
        {countText}
     </div>
  );

  return new ImageResponse(
    (
      <div style={{ 
          display: 'flex', 
          width: totalW,
          height: 20, 
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'transparent'
      }}>
        <div style={{ 
            display: 'flex', 
            height: 20, 
            width: totalW,
            borderRadius: 3, 
            overflow: 'hidden',
            position: 'relative'
        }}>
            {settings.renderLeft && <LeftComponent />}
            {settings.renderRight && <RightComponent />}
            
            {settings.style === 'plastic' && (
                <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 100%)',
                }} />
            )}
        </div>
      </div>
    ),
    {
      width: totalW,
      height: 20,
      fonts: validFonts as any,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}