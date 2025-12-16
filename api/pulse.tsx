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

// Font Mapping
const FONT_MAP: Record<string, string> = {
  'bangers': 'Bangers',
  'creepster': 'Creepster',
  'dancing script': 'Dancing+Script',
  'lobster': 'Lobster',
  'orbitron': 'Orbitron',
  'vt323': 'VT323',
  'courier new': 'Courier+Prime',
  'verdana': 'Open+Sans', 
  'trebuchet ms': 'Roboto',
};

// Fetch Font Helper
async function loadGoogleFont(fontFamily: string, text: string) {
  const cleanName = fontFamily.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
  const googleFont = FONT_MAP[cleanName] || 'Open+Sans';
  
  // Use text subsetting for optimization if possible, but standard fetch is safer for caching
  const url = `https://fonts.googleapis.com/css2?family=${googleFont}&text=${encodeURIComponent(text)}`;

  try {
    const css = await fetch(url, {
      headers: {
        // Request TTF/WOFF by simulating an older browser (IE11)
        'User-Agent': 'Mozilla/5.0 (Windows NT 6.1; Trident/7.0; rv:11.0) like Gecko',
      },
    }).then((res) => res.text());

    // Relaxed Regex to find the URL anywhere, handling local() sources or other CSS properties
    // Matches url('...') followed eventually by format('truetype') or similar
    // Added 'woff' to supported formats to be safe
    const resource = css.match(/url\((['"]?)(.+?)\1\)\s*format\(['"]?(opentype|truetype|woff)['"]?\)/);

    if (resource && resource[2]) {
      const response = await fetch(resource[2]);
      if (response.status === 200) {
        return await response.arrayBuffer();
      }
    }
    return null;
  } catch (e) {
    console.error(`Failed to load font ${fontFamily}`, e);
    return null;
  }
}

// Width Calculation Helper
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
   
   return Math.ceil(width + 24); // Increased padding (+24) to be safe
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
       // Fallback to simple select if RPC fails or user not found via RPC
       const { data: selectData } = await supabase.from('pulses').select('*').eq('username', user).single();
       pulseData = selectData;
  }

  if (!pulseData) {
      if (debug) {
         return new Response(JSON.stringify({ error: 'User Not Found', user, db_error: error }), { 
             headers: { 'Content-Type': 'application/json' }
         });
      }
      return new ImageResponse(
        (
          <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: '#e05d44', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'sans-serif', fontSize: 11 }}>
            User Not Found
          </div>
        ),
        { width: 90, height: 20 }
      );
  }

  // --- 2. Extract Settings ---
  // Fix: Use nullish coalescing (??) instead of OR (||) so empty string labels are respected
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
  };

  let countText = settings.count.toString();
  if (settings.minDigits > 1) {
      countText = countText.padStart(settings.minDigits, '0');
  }

  // --- 3. Load Fonts ---
  const fontRequests = new Set<string>();
  if (settings.renderLeft) fontRequests.add(settings.leftFont);
  if (settings.renderRight) fontRequests.add(settings.rightFont);
  
  const fontDebugLogs: any[] = [];

  const fontsData = await Promise.all(
    Array.from(fontRequests).map(async (font) => {
       try {
           const buffer = await loadGoogleFont(font, settings.label + countText + '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ');
           const cleanName = font.split(',')[0].replace(/['"]/g, '').trim();
           
           fontDebugLogs.push({ font, cleanName, loaded: !!buffer });
           
           return { name: cleanName, data: buffer, style: 'normal', weight: 400 };
       } catch (e: any) {
           fontDebugLogs.push({ font, error: e.message });
           return { name: 'sans-serif', data: null };
       }
    })
  );
  
  const validFonts = fontsData.filter(f => f.data !== null) as any[];

  // --- 4. Render with Satori ---
  const fontSize = 11;
  
  // Calculate dynamic widths
  const leftW = settings.renderLeft ? calcWidth(settings.label, settings.leftFont) : 0;
  const rightW = settings.renderRight ? calcWidth(countText, settings.rightFont) : 0;
  const totalW = (leftW + rightW) || 50;

  if (debug) {
      return new Response(JSON.stringify({
          status: 'debug_mode',
          user,
          ip_hash: hashHex,
          settings,
          calculated_width: totalW,
          fonts: fontDebugLogs,
          data: pulseData
      }, null, 2), {
          headers: { 'Content-Type': 'application/json' }
      });
  }

  const LeftComponent = () => (
     <div style={{
         display: 'flex',
         alignItems: 'center',
         justifyContent: 'center',
         backgroundColor: settings.leftColor,
         color: settings.leftTextColor,
         fontFamily: `"${settings.leftFont.split(',')[0].replace(/['"]/g, '').trim()}"`,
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
         fontFamily: `"${settings.rightFont.split(',')[0].replace(/['"]/g, '').trim()}"`,
         width: rightW,
         height: '100%',
         fontSize: fontSize,
     }}>
        {countText}
     </div>
  );

  return new ImageResponse(
    (
      <div style={{ display: 'flex', height: '100%', alignItems: 'center' }}>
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
      fonts: validFonts,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'image/png',
      },
    }
  );
}