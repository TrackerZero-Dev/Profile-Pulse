// services/badge.ts

export interface TextStyle {
    fontFamily: string;
    isBold: boolean;
    isItalic: boolean;
    isUnderline: boolean;
    isStrikethrough: boolean;
}

export interface BadgeConfig {
  label: string;
  count: number | string;
  style: 'flat' | 'plastic';
  leftColor: string;
  rightColor: string;
  leftTextColor: string;
  rightTextColor: string;
  minDigits: number;
  
  leftStyle: TextStyle;
  rightStyle: TextStyle;
  
  renderLeft: boolean;
  renderRight: boolean;
  
  // New flag for Server-Side Generation
  standalone?: boolean;
}

// Font URL Mapping for CSS @import (Moved from api/pulse.tsx)
const GOOGLE_FONTS_BASE = "https://fonts.googleapis.com/css2";
const FONT_MAP: Record<string, string> = {
  'bangers': 'family=Bangers',
  'creepster': 'family=Creepster',
  'dancing script': 'family=Dancing+Script:wght@400;700',
  'lobster': 'family=Lobster',
  'orbitron': 'family=Orbitron:wght@400;700',
  'vt323': 'family=VT323',
  'chewy': 'family=Chewy',
  'cinzel': 'family=Cinzel:wght@400;700',
  'rye': 'family=Rye',
  'courier new': 'family=Courier+Prime', 
  'verdana': 'family=Open+Sans', 
  'trebuchet ms': 'family=Roboto', 
};

// Robust System Fallbacks for when external fonts are blocked (e.g. Github README, Anilist Bio)
const SYSTEM_FALLBACKS: Record<string, string> = {
  'bangers': "Impact, 'Comic Sans MS', sans-serif",
  'creepster': "Impact, Chiller, 'Comic Sans MS', cursive",
  'dancing script': "'Brush Script MT', 'Comic Sans MS', cursive",
  'lobster': "'Brush Script MT', 'Comic Sans MS', cursive",
  'orbitron': "Verdana, Arial, sans-serif",
  'vt323': "'Courier New', Courier, monospace",
  'chewy': "'Comic Sans MS', 'Marker Felt', sans-serif",
  'cinzel': "Georgia, serif",
  'rye': "Georgia, 'Times New Roman', serif",
  'courier new': "'Courier New', Courier, monospace",
  'verdana': "Verdana, Geneva, sans-serif",
  'trebuchet ms': "'Trebuchet MS', Helvetica, sans-serif",
};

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
  // Bold text is generally 10-15% wider
  const boldMultiplier = isBold ? 1.12 : 1.0;
  return Math.round(totalWeight * fontSize * fontMultiplier * boldMultiplier);
};

const getFontMultiplier = (font: string) => {
    const lower = font.toLowerCase();
    
    // Weird & Unique Fonts
    if (lower.includes('orbitron')) return 1.05; 
    if (lower.includes('bangers')) return 0.85; 
    if (lower.includes('creepster')) return 1.1; 
    if (lower.includes('vt323')) return 0.9; 
    if (lower.includes('lobster')) return 0.9; 
    if (lower.includes('dancing')) return 0.85; 
    if (lower.includes('chewy')) return 0.9; 
    if (lower.includes('cinzel')) return 0.95; 
    if (lower.includes('rye')) return 1.15; 
    
    // Standard Fallbacks
    if (lower.includes('courier') || lower.includes('mono') || lower.includes('console')) return 0.95; 
    if (lower.includes('impact')) return 0.85; 
    if (lower.includes('verdana')) return 1.0; 
    if (lower.includes('trebuchet')) return 0.9;
    
    return 0.92; // Default Sans
};

const generateFontCss = (fonts: string[]) => {
    const imports = new Set<string>();
    fonts.forEach(f => {
        const clean = f.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
        if (FONT_MAP[clean]) {
             // CRITICAL: Escape '&' to '&amp;' for valid XML embedding in SVG <style>
            const url = `${GOOGLE_FONTS_BASE}?${FONT_MAP[clean]}&display=block`.replace(/&/g, '&amp;');
            imports.add(url);
        }
    });
    return Array.from(imports).map(url => `@import url('${url}');`).join('\n');
};

export const generateBadgeSvg = (config: BadgeConfig): string => {
  const { 
    label, count, style, 
    leftColor, rightColor, 
    leftTextColor, rightTextColor, 
    minDigits,
    leftStyle, rightStyle,
    renderLeft, renderRight,
    standalone
  } = config;
  
  const labelText = label ?? 'Profile Views';
  let countText = count.toString();
  
  if (minDigits > 1) {
      countText = countText.padStart(minDigits, '0');
  }
  
  const fontSize = 11;
  const leftMultiplier = getFontMultiplier(leftStyle.fontFamily);
  const rightMultiplier = getFontMultiplier(rightStyle.fontFamily);

  const leftTextWidth = calculateTextWidth(labelText, leftMultiplier, fontSize, leftStyle.isBold);
  const rightTextWidth = calculateTextWidth(countText, rightMultiplier, fontSize, rightStyle.isBold);

  const paddingUnit = fontSize * 0.6; 
  const paddingX = Math.round(paddingUnit * 1.5); 

  let labelWidth = leftTextWidth + (paddingX * 2);
  let countWidth = rightTextWidth + (paddingX * 2);

  // Handle Visibility
  if (!renderLeft) labelWidth = 0;
  if (!renderRight) countWidth = 0;
  
  if (!renderLeft && !renderRight) {
     labelWidth = 50; // Fallback
  }

  const totalWidth = labelWidth + countWidth;
  const height = 20;

  const fmtColor = (c: string) => c.startsWith('#') ? c : `#${c}`;

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  // Helper for Text Generation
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
      const y = 14; // Centered vertically
      const opacityAttr = opacity < 1 ? `fill-opacity="${opacity}"` : '';
      
      const weight = styleConfig.isBold ? 'bold' : 'normal';
      const style = styleConfig.isItalic ? 'italic' : 'normal';
      
      let decoration = '';
      if (styleConfig.isUnderline && styleConfig.isStrikethrough) decoration = 'underline line-through';
      else if (styleConfig.isUnderline) decoration = 'underline';
      else if (styleConfig.isStrikethrough) decoration = 'line-through';
      
      const decorationAttr = decoration ? `text-decoration="${decoration}"` : '';
      
      const safeFont = styleConfig.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
      const fallback = SYSTEM_FALLBACKS[safeFont.toLowerCase()] || 'sans-serif';
      
      // Ensure primary font is quoted if it has spaces
      const primary = safeFont.includes(' ') ? `'${safeFont}'` : safeFont;

      return `<text x="${x}" y="${y}" fill="${color}" ${opacityAttr} ${decorationAttr} text-anchor="${anchor}" font-family="${primary}, ${fallback}" font-weight="${weight}" font-style="${style}" font-size="${fontSize}">${text}</text>`;
  };

  const leftTextElement = renderLeft ? getTextProps(labelText, labelWidth, 0, leftStyle, lTxt) : '';
  const rightTextElement = renderRight ? getTextProps(countText, countWidth, labelWidth, rightStyle, rTxt) : '';

  const leftShadow = renderLeft && style === 'plastic' ? getTextProps(labelText, labelWidth, 0, leftStyle, '#010101', 1, 0.3) : '';
  const rightShadow = renderRight && style === 'plastic' ? getTextProps(countText, countWidth, labelWidth, rightStyle, '#010101', 1, 0.3) : '';

  let bgRects = '';
  if (renderLeft) bgRects += `<rect width="${labelWidth}" height="${height}" fill="${lBg}"/>`;
  if (renderRight) bgRects += `<rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${rBg}"/>`;

  // --- Standalone Logic (Server Side) ---
  const xmlHeader = standalone ? '<?xml version="1.0" encoding="UTF-8"?>' : '';
  const xmlns = standalone ? 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"' : 'xmlns="http://www.w3.org/2000/svg"';
  
  let styles = '';
  if (standalone) {
      const fontCss = generateFontCss([
          renderLeft ? leftStyle.fontFamily : '',
          renderRight ? rightStyle.fontFamily : ''
      ].filter(Boolean));
      styles = `
        <defs>
            <style>
                ${fontCss}
                text { text-rendering: geometricPrecision; }
            </style>
            ${style === 'plastic' ? `<linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
            <mask id="a"><rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/></mask>` : ''}
        </defs>
      `;
  } else if (style === 'plastic') {
      // Client-side plastic defs (simplified)
      styles = `
        <defs>
            <linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
            <mask id="a"><rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/></mask>
        </defs>
      `;
  }

  // --- Assembly ---
  
  let content = '';
  if (style === 'plastic') {
      content = `
        ${styles}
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
      `;
  } else {
      content = `
        ${styles}
        <g>${bgRects}</g>
        <g>
            ${leftTextElement}
            ${rightTextElement}
        </g>
      `;
  }

  return `${xmlHeader}<svg width="${totalWidth}" height="${height}" ${xmlns}>${content}</svg>`;
};

export const encodeSvgToDataUrl = (svgString: string): string => {
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;
};