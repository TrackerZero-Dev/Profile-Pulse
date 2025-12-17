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

// --- PRE-CALCULATED WIDTH MAPS ---
// Based on Verdana 11px (The Standard Badge Font)
const CHAR_WIDTHS: Record<string, number> = {
  'a': 7, 'b': 7, 'c': 6, 'd': 7, 'e': 7, 'f': 4, 'g': 7, 'h': 7, 'i': 3, 'j': 4, 'k': 7, 'l': 3, 'm': 11, 
  'n': 7, 'o': 7, 'p': 7, 'q': 7, 'r': 5, 's': 6, 't': 4, 'u': 7, 'v': 7, 'w': 10, 'x': 7, 'y': 7, 'z': 6,
  'A': 8, 'B': 8, 'C': 8, 'D': 8, 'E': 7, 'F': 7, 'G': 9, 'H': 9, 'I': 4, 'J': 6, 'K': 8, 'L': 7, 'M': 10, 
  'N': 9, 'O': 9, 'P': 8, 'Q': 9, 'R': 8, 'S': 8, 'T': 7, 'U': 8, 'V': 8, 'W': 12, 'X': 8, 'Y': 7, 'Z': 7,
  '0': 7, '1': 7, '2': 7, '3': 7, '4': 7, '5': 7, '6': 7, '7': 7, '8': 7, '9': 7,
  '.': 3, ',': 3, ':': 3, ';': 3, '!': 3, '?': 6, "'": 3, '"': 5, '(': 4, ')': 4, '[': 4, ']': 4, '{': 4, '}': 4,
  '-': 4, '_': 6, '+': 7, '=': 7, '#': 7, '%': 11, '$': 7, '@': 12, '/': 5, '\\': 5, '*': 5, ' ': 4
};

// Scaling Factors for Custom Fonts relative to Verdana
const FONT_SCALES: Record<string, number> = {
  // Standard
  'verdana': 1.0,
  'arial': 1.0,
  'sans-serif': 1.0,
  
  // Custom Fonts (Tweaked for perfect padding)
  'orbitron': 1.1,      // Wide sci-fi
  'bangers': 0.85,      // Condensed comic
  'creepster': 1.15,    // Very wide horror
  'vt323': 0.9,         // Pixel
  'cinzel': 1.05,       // Wide serif
  'chewy': 0.9,         // Condensed playful
  'rye': 1.25,          // Very wide western
  'lobster': 0.95,      // Condensed script
  'dancing script': 0.9,// Condensed script
  'press start 2p': 0.85, // Pixelated wide, but characters are blocky. Often needs smaller size or wider box.
  'courier new': 1.0,   // Monospace
};

const calculateTextWidth = (text: string, fontFamily: string, isBold: boolean): number => {
    const fontName = fontFamily.toLowerCase();
    
    // 1. Handle Monospace Fonts (Fixed Width)
    if (fontName.includes('vt323')) return text.length * 8;
    if (fontName.includes('press start 2p')) return text.length * 9; // Wider pixel font
    if (fontName.includes('courier') || fontName.includes('mono')) return text.length * 9;

    // 2. Determine Scale Factor
    let scale = 1.0;
    for (const [key, value] of Object.entries(FONT_SCALES)) {
        if (fontName.includes(key)) {
            scale = value;
            break;
        }
    }

    // 3. Sum Character Widths
    let totalWidth = 0;
    for (const char of text) {
        // Fallback to 7px (average width) if char not in map
        const w = CHAR_WIDTHS[char] || 7;
        totalWidth += w;
    }

    // 4. Apply Scaling
    totalWidth = totalWidth * scale;

    // 5. Apply Bold Adjustment
    if (isBold) {
        totalWidth *= 1.12; 
    }

    return Math.round(totalWidth);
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