
import { createClient } from '@supabase/supabase-js';
import { generateBadgeSvg } from '../services/badge';
import { Resvg } from '@resvg/resvg-js';
import { Buffer } from 'node:buffer';

// Switched to Node.js runtime (default) to support native modules like @resvg/resvg-js
// export const config = { runtime: 'edge' }; 

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

// Font Caching
const fontCache = new Map<string, ArrayBuffer>();

const GOOGLE_FONT_MAP: Record<string, string> = {
  'Orbitron': 'Orbitron:wght@400;700',
  'Bangers': 'Bangers',
  'Creepster': 'Creepster',
  'VT323': 'VT323',
  'Lobster': 'Lobster',
  'Dancing Script': 'Dancing Script:wght@400;700',
  'Courier New': 'Courier Prime:wght@400;700',
  'Verdana': 'Open Sans:wght@400;600;700',
  'Trebuchet MS': 'Roboto:wght@400;700'
};

async function fetchFont(familyConfig: string): Promise<ArrayBuffer | null> {
  const cleanName = familyConfig.split(',')[0].replace(/['"]/g, '').trim();
  if (fontCache.has(cleanName)) return fontCache.get(cleanName)!;

  let googleFont = GOOGLE_FONT_MAP[cleanName];
  if (!googleFont) {
    const key = Object.keys(GOOGLE_FONT_MAP).find(k => cleanName.includes(k));
    googleFont = key ? GOOGLE_FONT_MAP[key] : 'Open Sans:wght@400;700';
  }

  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${googleFont}`;
    // Fetch CSS with a User-Agent that triggers TTF/OTF if possible (older browsers)
    // resvg has better support for TTF
    const css = await (await fetch(cssUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 6.1; WOW64; rv:40.0) Gecko/20100101 Firefox/40.1' } 
    })).text();
    
    const resource = css.match(/src: url\((.+)\) format\('(opentype|truetype|woff|woff2)'\)/);
    
    if (resource && resource[1]) {
      const res = await fetch(resource[1]);
      const buffer = await res.arrayBuffer();
      fontCache.set(cleanName, buffer);
      return buffer;
    }
  } catch (e) {
    console.error(`Failed to load font ${cleanName}`, e);
  }
  return null;
}

export default async function handler(req: any, res: any) {
  // Parsing URL for Vercel Node Runtime (req.url is relative or full depending on environment, usually we need full base for URL ctor)
  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host;
  const url = new URL(req.url, `${protocol}://${host}`);
  const user = url.searchParams.get('user');

  if (!user) {
    res.status(400).send('Missing User');
    return;
  }

  // 1. Supabase Logic (Hit Counter)
  const ip = (req.headers['x-forwarded-for'] as string) || 'unknown';
  const ua = (req.headers['user-agent'] as string) || 'unknown';
  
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
      // Pass standalone: false to prevent @import generation, since we inject buffers directly
      standalone: false 
  };

  // 3. Generate SVG String
  const svgString = generateBadgeSvg(badgeConfig);

  // 4. Load Fonts
  const fontsToLoad = new Set<string>();
  if (badgeConfig.renderLeft) fontsToLoad.add(leftFont);
  if (badgeConfig.renderRight) fontsToLoad.add(rightFont);

  const fontBuffers: Buffer[] = [];
  await Promise.all(Array.from(fontsToLoad).map(async (f) => {
      const buffer = await fetchFont(f);
      if (buffer) fontBuffers.push(Buffer.from(buffer));
  }));

  try {
      // 5. Render PNG with Resvg
      const resvg = new Resvg(svgString, {
          font: {
              fontFiles: fontBuffers,
              loadSystemFonts: false, 
              defaultFontFamily: 'sans-serif'
          },
          fitTo: { mode: 'original' } // Use SVG width/height
      });

      const pngData = resvg.render();
      const pngBuffer = pngData.asPng();

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.status(200).send(pngBuffer);

  } catch (err) {
      console.error('Resvg Error:', err);
      res.status(500).send('Error generating badge image');
  }
}
