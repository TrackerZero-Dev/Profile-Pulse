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
  
  standalone?: boolean;

  // Raw SVG Content for Logos
  logos?: {
      leftStart?: string;
      leftEnd?: string;
      rightStart?: string;
      rightEnd?: string;
  };
}

// Font URL Mapping for CSS @import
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
  'press start 2p': 'family=Press+Start+2P',
  'courier new': 'family=Courier+Prime', 
  'verdana': 'family=Open+Sans', 
  'trebuchet ms': 'family=Roboto', 
};

// Robust System Fallbacks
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
  'press start 2p': "'Courier New', Courier, monospace",
  'courier new': "'Courier New', Courier, monospace",
  'verdana': "Verdana, Geneva, sans-serif",
  'trebuchet ms': "'Trebuchet MS', Helvetica, sans-serif",
};

// --- PRE-CALCULATED WIDTH MAPS (11px) ---
// These maps ensure pixel-perfect width calculation for badges generated on the server.
// Values represent the advance width in pixels for font-size: 11px.

type CharMap = Record<string, number>;

const BASE_WIDTHS_VERDANA: CharMap = {
  'a': 7, 'b': 7, 'c': 6, 'd': 7, 'e': 7, 'f': 4, 'g': 7, 'h': 7, 'i': 3, 'j': 4, 'k': 7, 'l': 3, 'm': 11, 'n': 7, 'o': 7, 'p': 7, 'q': 7, 'r': 5, 's': 6, 't': 4, 'u': 7, 'v': 7, 'w': 10, 'x': 7, 'y': 7, 'z': 6,
  'A': 8, 'B': 8, 'C': 8, 'D': 8, 'E': 7, 'F': 7, 'G': 9, 'H': 9, 'I': 4, 'J': 6, 'K': 8, 'L': 7, 'M': 10, 'N': 9, 'O': 9, 'P': 8, 'Q': 9, 'R': 8, 'S': 8, 'T': 7, 'U': 8, 'V': 8, 'W': 12, 'X': 8, 'Y': 7, 'Z': 7,
  '0': 7, '1': 7, '2': 7, '3': 7, '4': 7, '5': 7, '6': 7, '7': 7, '8': 7, '9': 7,
  '.': 3, ',': 3, ':': 3, ';': 3, '!': 3, '?': 6, "'": 3, '"': 5, '(': 4, ')': 4, '[': 4, ']': 4, '{': 4, '}': 4, '-': 4, '_': 6, '+': 7, '=': 7, '#': 7, '%': 11, '$': 7, '@': 12, '/': 5, '\\': 5, '*': 5, ' ': 4
};

const WIDTH_MAPS: Record<string, CharMap> = {
  // 1. Verdana (Standard)
  'verdana': BASE_WIDTHS_VERDANA,

  // 2. Orbitron (Wide Sci-Fi)
  'orbitron': {
    'a': 8, 'b': 8, 'c': 7, 'd': 8, 'e': 7, 'f': 6, 'g': 8, 'h': 8, 'i': 4, 'j': 5, 'k': 8, 'l': 4, 'm': 11, 'n': 8, 'o': 8, 'p': 8, 'q': 8, 'r': 6, 's': 7, 't': 6, 'u': 8, 'v': 8, 'w': 11, 'x': 8, 'y': 8, 'z': 7,
    'A': 9, 'B': 9, 'C': 9, 'D': 9, 'E': 8, 'F': 8, 'G': 9, 'H': 9, 'I': 5, 'J': 7, 'K': 9, 'L': 8, 'M': 11, 'N': 9, 'O': 10, 'P': 9, 'Q': 10, 'R': 9, 'S': 9, 'T': 8, 'U': 9, 'V': 9, 'W': 13, 'X': 9, 'Y': 9, 'Z': 8,
    '0': 8, '1': 6, '2': 8, '3': 8, '4': 8, '5': 8, '6': 8, '7': 8, '8': 8, '9': 8,
    ' ': 4, '.': 4, '-': 5
  },

  // 3. Bangers (Condensed Comic)
  'bangers': {
    'a': 6, 'b': 6, 'c': 6, 'd': 6, 'e': 5, 'f': 4, 'g': 6, 'h': 6, 'i': 3, 'j': 4, 'k': 6, 'l': 3, 'm': 8, 'n': 6, 'o': 6, 'p': 6, 'q': 6, 'r': 5, 's': 5, 't': 5, 'u': 6, 'v': 6, 'w': 8, 'x': 6, 'y': 6, 'z': 6,
    'A': 7, 'B': 7, 'C': 7, 'D': 7, 'E': 6, 'F': 5, 'G': 7, 'H': 7, 'I': 4, 'J': 5, 'K': 7, 'L': 5, 'M': 9, 'N': 7, 'O': 7, 'P': 7, 'Q': 7, 'R': 7, 'S': 6, 'T': 6, 'U': 7, 'V': 7, 'W': 10, 'X': 7, 'Y': 7, 'Z': 7,
    '0': 6, '1': 4, '2': 6, '3': 6, '4': 6, '5': 6, '6': 6, '7': 6, '8': 6, '9': 6,
    ' ': 3, '.': 3, '-': 4
  },

  // 4. Creepster (Very Wide Horror)
  'creepster': {
    'a': 9, 'b': 9, 'c': 8, 'd': 9, 'e': 8, 'f': 7, 'g': 9, 'h': 9, 'i': 5, 'j': 6, 'k': 9, 'l': 5, 'm': 13, 'n': 9, 'o': 9, 'p': 9, 'q': 9, 'r': 8, 's': 8, 't': 8, 'u': 9, 'v': 9, 'w': 13, 'x': 9, 'y': 9, 'z': 8,
    'A': 11, 'B': 10, 'C': 10, 'D': 10, 'E': 9, 'F': 8, 'G': 11, 'H': 10, 'I': 6, 'J': 8, 'K': 10, 'L': 9, 'M': 14, 'N': 10, 'O': 11, 'P': 10, 'Q': 11, 'R': 10, 'S': 9, 'T': 9, 'U': 10, 'V': 10, 'W': 14, 'X': 10, 'Y': 10, 'Z': 9,
    '0': 9, '1': 7, '2': 9, '3': 9, '4': 9, '5': 9, '6': 9, '7': 9, '8': 9, '9': 9,
    ' ': 5, '.': 4, '-': 6
  },

  // 5. VT323 (Pixel Monospace-ish)
  'vt323': {
    // Almost uniform width ~7-8px at 11px
    'default': 7, 'M': 8, 'W': 8, 'i': 4, 'l': 4, '.': 4, ' ': 5
  },

  // 6. Press Start 2P (Wide Pixel) - Very wide for its height
  'press start 2p': {
    // Typically fixed width 8px, but at 11px rendering, often closer to 9-10px
    'default': 9, ' ': 9, '.': 9, '-': 9
  },

  // 7. Cinzel (Wide Serif)
  'cinzel': {
    'a': 8, 'b': 8, 'c': 8, 'd': 8, 'e': 8, 'f': 7, 'g': 8, 'h': 8, 'i': 4, 'j': 5, 'k': 8, 'l': 4, 'm': 12, 'n': 8, 'o': 9, 'p': 8, 'q': 9, 'r': 7, 's': 7, 't': 7, 'u': 8, 'v': 8, 'w': 12, 'x': 8, 'y': 8, 'z': 7,
    'A': 9, 'B': 9, 'C': 9, 'D': 9, 'E': 8, 'F': 8, 'G': 10, 'H': 9, 'I': 5, 'J': 6, 'K': 9, 'L': 8, 'M': 12, 'N': 9, 'O': 10, 'P': 8, 'Q': 10, 'R': 9, 'S': 8, 'T': 8, 'U': 9, 'V': 9, 'W': 13, 'X': 9, 'Y': 8, 'Z': 8,
    '0': 8, '1': 6, '2': 8, '3': 8, '4': 8, '5': 8, '6': 8, '7': 8, '8': 8, '9': 8,
    ' ': 4, '.': 3, '-': 5
  },

  // 8. Chewy (Playful Condensed)
  'chewy': {
    'a': 6, 'b': 6, 'c': 6, 'd': 6, 'e': 6, 'f': 4, 'g': 6, 'h': 6, 'i': 3, 'j': 4, 'k': 6, 'l': 3, 'm': 8, 'n': 6, 'o': 6, 'p': 6, 'q': 6, 'r': 4, 's': 5, 't': 4, 'u': 6, 'v': 6, 'w': 8, 'x': 6, 'y': 6, 'z': 5,
    'A': 7, 'B': 7, 'C': 7, 'D': 7, 'E': 6, 'F': 6, 'G': 7, 'H': 7, 'I': 4, 'J': 5, 'K': 7, 'L': 6, 'M': 9, 'N': 7, 'O': 7, 'P': 7, 'Q': 7, 'R': 7, 'S': 6, 'T': 6, 'U': 7, 'V': 7, 'W': 10, 'X': 7, 'Y': 7, 'Z': 6,
    '0': 6, '1': 4, '2': 6, '3': 6, '4': 6, '5': 6, '6': 6, '7': 6, '8': 6, '9': 6,
    ' ': 3, '.': 3, '-': 4
  },

  // 9. Rye (Wide Western)
  'rye': {
    'a': 8, 'b': 8, 'c': 7, 'd': 8, 'e': 7, 'f': 5, 'g': 8, 'h': 8, 'i': 4, 'j': 5, 'k': 8, 'l': 4, 'm': 12, 'n': 8, 'o': 8, 'p': 8, 'q': 8, 'r': 6, 's': 7, 't': 6, 'u': 8, 'v': 8, 'w': 11, 'x': 8, 'y': 8, 'z': 7,
    'A': 10, 'B': 9, 'C': 9, 'D': 10, 'E': 9, 'F': 8, 'G': 10, 'H': 10, 'I': 6, 'J': 7, 'K': 10, 'L': 9, 'M': 13, 'N': 10, 'O': 10, 'P': 9, 'Q': 10, 'R': 10, 'S': 9, 'T': 9, 'U': 10, 'V': 10, 'W': 14, 'X': 10, 'Y': 9, 'Z': 9,
    '0': 9, '1': 6, '2': 8, '3': 8, '4': 8, '5': 8, '6': 8, '7': 8, '8': 8, '9': 8,
    ' ': 4, '.': 4, '-': 6
  },

  // 10. Lobster (Script)
  'lobster': {
    'a': 6, 'b': 6, 'c': 5, 'd': 6, 'e': 5, 'f': 4, 'g': 6, 'h': 6, 'i': 3, 'j': 3, 'k': 6, 'l': 3, 'm': 9, 'n': 6, 'o': 6, 'p': 6, 'q': 6, 'r': 4, 's': 5, 't': 4, 'u': 6, 'v': 6, 'w': 8, 'x': 6, 'y': 6, 'z': 5,
    'A': 8, 'B': 7, 'C': 7, 'D': 8, 'E': 7, 'F': 6, 'G': 8, 'H': 8, 'I': 4, 'J': 5, 'K': 7, 'L': 6, 'M': 10, 'N': 7, 'O': 8, 'P': 7, 'Q': 8, 'R': 7, 'S': 6, 'T': 7, 'U': 7, 'V': 7, 'W': 10, 'X': 7, 'Y': 7, 'Z': 6,
    '0': 6, '1': 4, '2': 6, '3': 6, '4': 6, '5': 6, '6': 6, '7': 6, '8': 6, '9': 6,
    ' ': 3, '.': 3, '-': 4
  },

  // 11. Dancing Script (Flowing)
  'dancing script': {
    'a': 6, 'b': 6, 'c': 5, 'd': 6, 'e': 5, 'f': 4, 'g': 6, 'h': 6, 'i': 3, 'j': 3, 'k': 6, 'l': 3, 'm': 9, 'n': 6, 'o': 6, 'p': 6, 'q': 6, 'r': 4, 's': 5, 't': 4, 'u': 6, 'v': 6, 'w': 8, 'x': 6, 'y': 6, 'z': 5,
    'A': 8, 'B': 7, 'C': 7, 'D': 8, 'E': 7, 'F': 6, 'G': 8, 'H': 8, 'I': 5, 'J': 6, 'K': 7, 'L': 6, 'M': 10, 'N': 8, 'O': 8, 'P': 7, 'Q': 8, 'R': 7, 'S': 6, 'T': 7, 'U': 7, 'V': 7, 'W': 10, 'X': 7, 'Y': 7, 'Z': 6,
    '0': 7, '1': 5, '2': 7, '3': 7, '4': 7, '5': 7, '6': 7, '7': 7, '8': 7, '9': 7,
    ' ': 3, '.': 3, '-': 4
  },

  // 12. Courier New (Monospace)
  'courier new': {
    'default': 9 // Fixed width at 11px usually 9px
  }
};

const calculateTextWidth = (text: string, fontFamily: string, isBold: boolean): number => {
    // 1. Normalize font name
    const rawName = fontFamily.toLowerCase();
    let fontKey = 'verdana'; // Default

    for (const key of Object.keys(WIDTH_MAPS)) {
        if (rawName.includes(key)) {
            fontKey = key;
            break;
        }
    }

    const map = WIDTH_MAPS[fontKey];
    const defaultWidth = map['default'] || map['a'] || 7;

    // 2. Sum Character Widths
    let totalWidth = 0;
    for (const char of text) {
        // Direct lookup -> fallback to uppercase/lowercase variant -> fallback to default
        let w = map[char];
        if (w === undefined) w = map[char.toLowerCase()];
        if (w === undefined) w = map[char.toUpperCase()];
        if (w === undefined) w = defaultWidth;
        totalWidth += w;
    }

    // 3. Apply Bold Adjustment
    // Pixel fonts and Monospace usually don't get wider with bold in SVG, they just get thicker strokes.
    // We only apply spread to standard variable width fonts.
    const isFixed = fontKey === 'courier new' || fontKey === 'vt323' || fontKey === 'press start 2p';
    
    if (isBold && !isFixed) {
        totalWidth = Math.round(totalWidth * 1.12);
    }

    return totalWidth;
};

const generateFontCss = (fonts: string[]) => {
    const imports = new Set<string>();
    fonts.forEach(f => {
        const clean = f.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
        if (FONT_MAP[clean]) {
            const url = `${GOOGLE_FONTS_BASE}?${FONT_MAP[clean]}&display=block`.replace(/&/g, '&amp;');
            imports.add(url);
        }
    });
    return Array.from(imports).map(url => `@import url('${url}');`).join('\n');
};

const formatIcon = (svgContent: string | undefined, x: number, y: number, color?: string) => {
    if (!svgContent) return '';
    
    // Improved Regex to handle multiline SVG tags
    // Extracts content between <svg ...> and </svg>
    const contentMatch = svgContent.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
    const content = contentMatch ? contentMatch[1] : svgContent;

    return `
      <svg x="${x}" y="${y}" width="14" height="14" viewBox="0 0 24 24" fill="${color || 'currentColor'}">
        ${content}
      </svg>
    `;
};

export const generateBadgeSvg = (config: BadgeConfig): string => {
  const { 
    label, count, style, 
    leftColor, rightColor, 
    leftTextColor, rightTextColor, 
    minDigits,
    leftStyle, rightStyle,
    renderLeft, renderRight,
    standalone,
    logos
  } = config;
  
  const labelText = label ?? 'Profile Views';
  let countText = count.toString();
  
  if (minDigits > 1) {
      countText = countText.padStart(minDigits, '0');
  }
  
  const fontSize = 11;
  const paddingUnit = fontSize * 0.6; // ~6.6px
  const paddingX = Math.round(paddingUnit * 1.5); // ~10px padding
  const iconSize = 14;
  const iconPadding = 3;

  // --- Calculate Left Side Width ---
  const leftTextWidth = calculateTextWidth(labelText, leftStyle.fontFamily, leftStyle.isBold);
  let leftContentWidth = leftTextWidth;
  
  // Add icon widths
  if (logos?.leftStart) leftContentWidth += (iconSize + iconPadding);
  if (logos?.leftEnd) leftContentWidth += (iconSize + iconPadding);
  
  // Total Left Block Width
  let labelWidth = leftContentWidth + (paddingX * 2);
  
  // --- Calculate Right Side Width ---
  const rightTextWidth = calculateTextWidth(countText, rightStyle.fontFamily, rightStyle.isBold);
  let rightContentWidth = rightTextWidth;

  if (logos?.rightStart) rightContentWidth += (iconSize + iconPadding);
  if (logos?.rightEnd) rightContentWidth += (iconSize + iconPadding);

  // Total Right Block Width
  let countWidth = rightContentWidth + (paddingX * 2);

  // Handle Visibility
  if (!renderLeft) labelWidth = 0;
  if (!renderRight) countWidth = 0;
  
  if (!renderLeft && !renderRight) {
     labelWidth = 50; // Fallback
  }

  const totalWidth = labelWidth + countWidth;
  const height = 20;
  const logoY = 3; // (20 - 14) / 2

  const fmtColor = (c: string) => c.startsWith('#') ? c : `#${c}`;

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  // Helper for Text Generation
  const getTextProps = (
    text: string, 
    centerX: number,
    styleConfig: TextStyle, 
    color: string,
    opacity: number = 1
  ) => {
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
      const primary = safeFont.includes(' ') ? `'${safeFont}'` : safeFont;

      return `<text x="${centerX}" y="${y}" fill="${color}" ${opacityAttr} ${decorationAttr} text-anchor="${anchor}" font-family="${primary}, ${fallback}" font-weight="${weight}" font-style="${style}" font-size="${fontSize}">${text}</text>`;
  };

  // --- Render Elements ---
  let leftGroup = '';
  if (renderLeft) {
      let cursorX = paddingX; // Start inside padding
      
      // Left Icon Start
      if (logos?.leftStart) {
          leftGroup += formatIcon(logos.leftStart, cursorX, logoY, lTxt);
          cursorX += (iconSize + iconPadding);
      }

      // Text
      const textCenterX = cursorX + (leftTextWidth / 2);
      leftGroup += getTextProps(labelText, textCenterX, leftStyle, lTxt);
      if (style === 'plastic') {
          leftGroup += getTextProps(labelText, textCenterX, leftStyle, '#010101', 0.3); // Shadow
      }
      cursorX += leftTextWidth;

      // Left Icon End
      if (logos?.leftEnd) {
          cursorX += iconPadding;
          leftGroup += formatIcon(logos.leftEnd, cursorX, logoY, lTxt);
      }
  }

  let rightGroup = '';
  if (renderRight) {
      let cursorX = labelWidth + paddingX; // Start after left block + padding
      
      // Right Icon Start
      if (logos?.rightStart) {
          rightGroup += formatIcon(logos.rightStart, cursorX, logoY, rTxt);
          cursorX += (iconSize + iconPadding);
      }

      // Text
      const textCenterX = cursorX + (rightTextWidth / 2);
      rightGroup += getTextProps(countText, textCenterX, rightStyle, rTxt);
      if (style === 'plastic') {
          rightGroup += getTextProps(countText, textCenterX, rightStyle, '#010101', 0.3); // Shadow
      }
      cursorX += rightTextWidth;

       // Right Icon End
      if (logos?.rightEnd) {
          cursorX += iconPadding;
          rightGroup += formatIcon(logos.rightEnd, cursorX, logoY, rTxt);
      }
  }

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
      styles = `
        <defs>
            <linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
            <mask id="a"><rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/></mask>
        </defs>
      `;
  }

  let content = '';
  if (style === 'plastic') {
      content = `
        ${styles}
        <g mask="url(#a)">
          ${bgRects}
          <rect width="${totalWidth}" height="${height}" fill="url(#b)"/>
        </g>
        <g>
          ${leftGroup}
          ${rightGroup}
        </g>
      `;
  } else {
      content = `
        ${styles}
        <g>${bgRects}</g>
        <g>
            ${leftGroup}
            ${rightGroup}
        </g>
      `;
  }

  return `${xmlHeader}<svg width="${totalWidth}" height="${height}" ${xmlns}>${content}</svg>`;
};

export const encodeSvgToDataUrl = (svgString: string): string => {
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;
};
