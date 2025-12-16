import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl!, supabaseKey!);

// --- SVG Generation Logic ---

interface TextStyle {
    fontFamily: string;
    isBold: boolean;
    isItalic: boolean;
    isUnderline: boolean;
    isStrikethrough: boolean;
}

interface BadgeConfig {
  label: string;
  count: number | string;
  style: string;
  leftColor: string;
  rightColor: string;
  leftTextColor: string;
  rightTextColor: string;
  minDigits: number;
  
  leftStyle: TextStyle;
  rightStyle: TextStyle;
  
  renderLeft: boolean;
  renderRight: boolean;
}

// Heuristic for character width relative to font size (1em)
const getCharWeight = (char: string): number => {
  if ("il.,:;!'|()[]{}`".includes(char)) return 0.35; // Narrow
  if ("mwMW@%".includes(char)) return 1.05; // Wide
  if (/[A-Z]/.test(char)) return 0.8; // Uppercase standard
  if (/[0-9]/.test(char)) return 0.65; // Numbers
  if (char === ' ') return 0.3; // Space
  return 0.6; // Lowercase standard
};

const calculateTextWidth = (text: string, fontMultiplier: number, fontSize: number, isBold: boolean): number => {
  let totalWeight = 0;
  for (const char of text) {
    totalWeight += getCharWeight(char);
  }
  const boldMultiplier = isBold ? 1.12 : 1.0;
  return Math.round(totalWeight * fontSize * fontMultiplier * boldMultiplier);
};

const generateSvg = (config: BadgeConfig): string => {
  const { 
    label, count, style, 
    leftColor, rightColor, 
    leftTextColor, rightTextColor, 
    minDigits,
    leftStyle, rightStyle,
    renderLeft, renderRight
  } = config;
  
  const labelText = label || 'Profile Views';
  let countText = count.toString();
  
  if (minDigits > 1) {
      countText = countText.padStart(minDigits, '0');
  }
  
  const fontSize = 11;
  
  // Smart Font Width Multiplier
  const getFontMultiplier = (font: string) => {
      const lower = font.toLowerCase();
      
      // Weird & Unique Fonts
      if (lower.includes('orbitron')) return 1.05; 
      if (lower.includes('bangers')) return 0.85; 
      if (lower.includes('creepster')) return 1.1; 
      if (lower.includes('vt323')) return 0.9; 
      if (lower.includes('lobster')) return 0.9; 
      if (lower.includes('dancing')) return 0.85; 
      
      // Legacy / Standard
      if (lower.includes('courier') || lower.includes('mono') || lower.includes('console')) return 0.95; 
      if (lower.includes('impact')) return 0.85; 
      if (lower.includes('verdana')) return 1.0; 
      if (lower.includes('trebuchet')) return 0.9;
      
      return 0.92;
  };
  
  const leftMultiplier = getFontMultiplier(leftStyle.fontFamily);
  const rightMultiplier = getFontMultiplier(rightStyle.fontFamily);

  const leftTextWidth = calculateTextWidth(labelText, leftMultiplier, fontSize, leftStyle.isBold);
  const rightTextWidth = calculateTextWidth(countText, rightMultiplier, fontSize, rightStyle.isBold);

  // Padding Logic: 1.5 * Average Char Width on both ends
  const paddingUnit = fontSize * 0.6; 
  const paddingX = Math.round(paddingUnit * 1.5); 

  let labelWidth = leftTextWidth + (paddingX * 2);
  let countWidth = rightTextWidth + (paddingX * 2);

  if (!renderLeft) labelWidth = 0;
  if (!renderRight) countWidth = 0;
  if (!renderLeft && !renderRight) labelWidth = 50;

  const totalWidth = labelWidth + countWidth;
  const height = 20;
  
  const fmtColor = (c: string) => c.startsWith('#') ? c : `#${c}`;

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  const getTextProps = (
    text: string, 
    width: number, 
    offset: number, 
    styleConfig: TextStyle, 
    color: string,
    yOffset: number = 0,
    opacity: number = 1
  ) => {
      const x = offset + (width / 2);
      const anchor = 'middle';
      
      const y = 10 + (fontSize * 0.3) + yOffset;
      const opacityAttr = opacity < 1 ? `fill-opacity="${opacity}"` : '';

      const weight = styleConfig.isBold ? 'bold' : 'normal';
      const style = styleConfig.isItalic ? 'italic' : 'normal';
      
      let decoration = '';
      if (styleConfig.isUnderline && styleConfig.isStrikethrough) decoration = 'underline line-through';
      else if (styleConfig.isUnderline) decoration = 'underline';
      else if (styleConfig.isStrikethrough) decoration = 'line-through';
      
      const decorationAttr = decoration ? `text-decoration="${decoration}"` : '';
      
      const safeFont = styleConfig.fontFamily;

      return `<text x="${x}" y="${y}" fill="${color}" ${opacityAttr} ${decorationAttr} text-anchor="${anchor}" font-family="${safeFont}" font-weight="${weight}" font-style="${style}" font-size="${fontSize}">${text}</text>`;
  };

  const leftTextElement = renderLeft ? getTextProps(labelText, labelWidth, 0, leftStyle, lTxt) : '';
  const rightTextElement = renderRight ? getTextProps(countText, countWidth, labelWidth, rightStyle, rTxt) : '';

  const leftShadow = renderLeft && style === 'plastic' ? getTextProps(labelText, labelWidth, 0, leftStyle, '#010101', 1, 0.3) : '';
  const rightShadow = renderRight && style === 'plastic' ? getTextProps(countText, countWidth, labelWidth, rightStyle, '#010101', 1, 0.3) : '';

  let bgRects = '';
  if (renderLeft) {
      bgRects += `<rect width="${labelWidth}" height="${height}" fill="${lBg}"/>`;
  }
  if (renderRight) {
      bgRects += `<rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${rBg}"/>`;
  }

  if (style === 'plastic') {
    return `
      <svg width="${totalWidth}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
        <mask id="a"><rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/></mask>
        <g mask="url(#a)">
          ${bgRects}
          <rect width="${totalWidth}" height="${height}" fill="url(#b)"/>
        </g>
        <g>
          ${leftShadow}
          ${leftTextElement}
          ${rightShadow}
          ${rightTextElement}
        </g>
      </svg>
    `;
  }

  return `
    <svg width="${totalWidth}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <g>
        ${bgRects}
      </g>
      <g>
        ${leftTextElement}
        ${rightTextElement}
      </g>
    </svg>
  `;
};

const generateVisitorHash = (req: VercelRequest): string => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  const data = `${ip}|${ua}|${supabaseKey}`;
  return crypto.createHash('sha256').update(data).digest('hex');
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { user } = req.query;
  const username = Array.isArray(user) ? user[0] : user;

  if (!username) {
    res.status(400).send('Missing user parameter');
    return;
  }

  try {
    const visitorHash = generateVisitorHash(req);

    const { data: rowData, error } = await supabase.rpc('record_visit', { 
      p_username: username,
      p_ip_hash: visitorHash
    });

    let pulseData = rowData;

    if (error || !rowData) {
       const { data: selectData } = await supabase
        .from('pulses')
        .select('*')
        .eq('username', username)
        .single();
       pulseData = selectData;
    }

    if (!pulseData) {
       res.setHeader('Content-Type', 'image/svg+xml');
       res.send(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="20"><rect width="90" height="20" fill="#e05d44"/><text x="45" y="14" fill="#fff" text-anchor="middle" font-family="Verdana" font-size="11">User Not Found</text></svg>`);
       return;
    }

    const displayMetric = pulseData.display_metric || 'views';
    const displayCount = displayMetric === 'visitors' ? (pulseData.unique_count || 0) : (pulseData.view_count || 0);

    const config: BadgeConfig = {
      label: pulseData.label || 'Profile Views',
      count: displayCount,
      
      style: pulseData.style || 'flat',
      minDigits: pulseData.min_digits || 0,
      
      leftColor: pulseData.left_color || '#555555',
      rightColor: pulseData.right_color || pulseData.color || '#3db4f2',
      leftTextColor: pulseData.left_text_color || '#ffffff',
      rightTextColor: pulseData.right_text_color || '#ffffff',
      
      leftStyle: {
          fontFamily: pulseData.left_font_family || 'Verdana, Geneva, sans-serif',
          isBold: pulseData.left_is_bold === true,
          isItalic: pulseData.left_is_italic === true,
          isUnderline: pulseData.left_is_underline === true,
          isStrikethrough: pulseData.left_is_strikethrough === true
      },
      rightStyle: {
          fontFamily: pulseData.right_font_family || 'Verdana, Geneva, sans-serif',
          isBold: pulseData.right_is_bold !== false,
          isItalic: pulseData.right_is_italic === true,
          isUnderline: pulseData.right_is_underline === true,
          isStrikethrough: pulseData.right_is_strikethrough === true
      },

      renderLeft: pulseData.render_left !== false,
      renderRight: pulseData.render_right !== false
    };

    const svg = generateSvg(config);

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(svg);

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).send('Internal Server Error');
  }
}