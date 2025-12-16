import { createClient } from '@supabase/supabase-js';

export const config = {
  runtime: 'edge',
};

// Initialize Supabase Client for Edge
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

// Font URL Mapping for CSS @import
const GOOGLE_FONTS_BASE = "https://fonts.googleapis.com/css2";
const FONT_MAP: Record<string, string> = {
  'bangers': 'family=Bangers',
  'creepster': 'family=Creepster',
  'dancing script': 'family=Dancing+Script:wght@400;700',
  'lobster': 'family=Lobster',
  'orbitron': 'family=Orbitron:wght@400;700',
  'vt323': 'family=VT323',
  'courier new': 'family=Courier+Prime', // Nearest Google Font equivalent
  'verdana': 'family=Open+Sans', // Fallback
  'trebuchet ms': 'family=Roboto', // Fallback
};

// --- Helper Functions (Mirrored from services/badge.ts) ---

const getCharWeight = (char: string) => {
  if ("il.,:;!'|()[]{}`".includes(char)) return 0.35;
  if ("mwMW@%".includes(char)) return 1.05;
  if (/[A-Z]/.test(char)) return 0.8;
  if (/[0-9]/.test(char)) return 0.65;
  if (char === ' ') return 0.3;
  return 0.6;
};

const calculateTextWidth = (text: string, fontMultiplier: number, fontSize: number, isBold: boolean) => {
  let totalWeight = 0;
  for (const char of text) totalWeight += getCharWeight(char);
  const boldMultiplier = isBold ? 1.12 : 1.0;
  return Math.round(totalWeight * fontSize * fontMultiplier * boldMultiplier);
};

const getFontMultiplier = (font: string) => {
  const lower = font.toLowerCase();
  if (lower.includes('orbitron')) return 1.05;
  if (lower.includes('bangers')) return 0.85;
  if (lower.includes('creepster')) return 1.1;
  if (lower.includes('vt323')) return 0.9;
  if (lower.includes('lobster')) return 0.9;
  if (lower.includes('dancing')) return 0.85;
  if (lower.includes('brush')) return 0.85;
  if (lower.includes('courier') || lower.includes('mono')) return 0.95; 
  if (lower.includes('impact')) return 0.85; 
  return 0.92;
};

// --- Main Handler ---

export default async function handler(req: Request) {
  const url = new URL(req.url);
  const user = url.searchParams.get('user');
  const debug = url.searchParams.get('debug') === 'true';

  if (!user) {
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="20"><text x="50" y="14" text-anchor="middle" font-family="sans-serif" font-size="11" fill="red">Missing User</text></svg>', { 
        headers: { 'Content-Type': 'image/svg+xml' } 
    });
  }

  // 1. Supabase Logic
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

  // 2. Settings Extraction
  const settings = {
      label: pulseData?.label ?? 'Profile Views',
      count: pulseData ? (pulseData.display_metric === 'visitors' ? (pulseData.unique_count || 0) : (pulseData.view_count || 0)) : 0,
      style: pulseData?.style || 'flat',
      minDigits: pulseData?.min_digits || 0,
      
      leftColor: pulseData?.left_color || '#555555',
      rightColor: pulseData?.right_color || pulseData?.color || '#ef4444',
      leftTextColor: pulseData?.left_text_color || '#ffffff',
      rightTextColor: pulseData?.right_text_color || '#ffffff',
      
      leftFont: pulseData?.left_font_family || 'Verdana',
      rightFont: pulseData?.right_font_family || 'Verdana',

      leftIsBold: pulseData?.left_is_bold || false,
      leftIsItalic: pulseData?.left_is_italic || false,
      leftIsUnderline: pulseData?.left_is_underline || false,
      leftIsStrikethrough: pulseData?.left_is_strikethrough || false,

      rightIsBold: pulseData?.right_is_bold !== false,
      rightIsItalic: pulseData?.right_is_italic || false,
      rightIsUnderline: pulseData?.right_is_underline || false,
      rightIsStrikethrough: pulseData?.right_is_strikethrough || false,

      renderLeft: pulseData?.render_left !== false,
      renderRight: pulseData?.render_right !== false,
  };

  if (!pulseData) {
      settings.label = "User Not Found";
      settings.count = 404;
  }

  // 3. SVG Generation
  const fontSize = 11;
  let countText = settings.count.toString();
  if (settings.minDigits > 1) countText = countText.padStart(settings.minDigits, '0');

  // Widths
  const leftMult = getFontMultiplier(settings.leftFont);
  const rightMult = getFontMultiplier(settings.rightFont);

  const leftTextWidth = calculateTextWidth(settings.label, leftMult, fontSize, settings.leftIsBold);
  const rightTextWidth = calculateTextWidth(countText, rightMult, fontSize, settings.rightIsBold);

  const paddingUnit = fontSize * 0.6; 
  const paddingX = Math.round(paddingUnit * 1.5); 

  let labelWidth = settings.renderLeft ? leftTextWidth + (paddingX * 2) : 0;
  let countWidth = settings.renderRight ? rightTextWidth + (paddingX * 2) : 0;
  
  // Fallback width if empty
  if (!labelWidth && !countWidth) labelWidth = 50;

  const totalWidth = labelWidth + countWidth;
  const height = 20;

  // Font Import Logic
  const fontsToImport = new Set<string>();
  const addFont = (f: string) => {
      const clean = f.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
      if (FONT_MAP[clean]) fontsToImport.add(`${GOOGLE_FONTS_BASE}?${FONT_MAP[clean]}&display=block`);
  };
  if (settings.renderLeft) addFont(settings.leftFont);
  if (settings.renderRight) addFont(settings.rightFont);

  const fontCss = Array.from(fontsToImport).map(url => `@import url('${url}');`).join('\n');

  // Helper for Text Elements
  const renderText = (text: string, w: number, xOff: number, color: string, font: string, bold: boolean, italic: boolean, underline: boolean, strike: boolean, shadow: boolean) => {
      const x = xOff + (w / 2);
      const y = 14; // Centered vertically for 20px height usually around 13-15px
      
      const decoration = [underline && 'underline', strike && 'line-through'].filter(Boolean).join(' ');
      
      const props = `
        x="${x}" y="${y}" 
        fill="${color}" 
        text-anchor="middle" 
        font-family="${font}, sans-serif" 
        font-weight="${bold ? 'bold' : 'normal'}" 
        font-style="${italic ? 'italic' : 'normal'}" 
        font-size="${fontSize}"
        ${decoration ? `text-decoration="${decoration}"` : ''}
        ${shadow ? 'fill-opacity="0.3"' : ''}
      `;
      return `<text ${props}>${text}</text>`;
  };

  const fmtColor = (c: string) => c.startsWith('#') ? c : `#${c}`;

  const svgContent = `
    <svg width="${totalWidth}" height="${height}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
      <defs>
        <style>
          ${fontCss}
          text { text-rendering: geometricPrecision; }
        </style>
        <linearGradient id="g" x2="0" y2="100%">
          <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
          <stop offset="1" stop-opacity=".1"/>
        </linearGradient>
        <mask id="m">
          <rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/>
        </mask>
      </defs>

      <g mask="url(#m)">
        ${settings.renderLeft ? `<rect width="${labelWidth}" height="${height}" fill="${fmtColor(settings.leftColor)}"/>` : ''}
        ${settings.renderRight ? `<rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${fmtColor(settings.rightColor)}"/>` : ''}
        ${settings.style === 'plastic' ? `<rect width="${totalWidth}" height="${height}" fill="url(#g)"/>` : ''}
      </g>

      <g>
        ${settings.renderLeft && settings.style === 'plastic' ? renderText(settings.label, labelWidth, 0, '#010101', settings.leftFont, settings.leftIsBold, settings.leftIsItalic, settings.leftIsUnderline, settings.leftIsStrikethrough, true) : ''}
        ${settings.renderLeft ? renderText(settings.label, labelWidth, 0, fmtColor(settings.leftTextColor), settings.leftFont, settings.leftIsBold, settings.leftIsItalic, settings.leftIsUnderline, settings.leftIsStrikethrough, false) : ''}
        
        ${settings.renderRight && settings.style === 'plastic' ? renderText(countText, countWidth, labelWidth, '#010101', settings.rightFont, settings.rightIsBold, settings.rightIsItalic, settings.rightIsUnderline, settings.rightIsStrikethrough, true) : ''}
        ${settings.renderRight ? renderText(countText, countWidth, labelWidth, fmtColor(settings.rightTextColor), settings.rightFont, settings.rightIsBold, settings.rightIsItalic, settings.rightIsUnderline, settings.rightIsStrikethrough, false) : ''}
      </g>
    </svg>
  `;

  if (debug) {
      return new Response(JSON.stringify({ settings, pulseData, svgContent }, null, 2), {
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