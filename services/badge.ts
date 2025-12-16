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
  // Bold text is generally 10-15% wider
  const boldMultiplier = isBold ? 1.12 : 1.0;
  return Math.round(totalWeight * fontSize * fontMultiplier * boldMultiplier);
};

export const generateBadgeSvg = (config: BadgeConfig): string => {
  const { 
    label, count, style, 
    leftColor, rightColor, 
    leftTextColor, rightTextColor, 
    minDigits,
    leftStyle, rightStyle,
    renderLeft, renderRight
  } = config;
  
  // Fix: Use nullish coalescing to allow empty string labels
  const labelText = label ?? 'Profile Views';
  let countText = count.toString();
  
  // Handle Min Digits
  if (minDigits > 1) {
      countText = countText.padStart(minDigits, '0');
  }
  
  // Fixed standard font size for badges
  const fontSize = 11;
  
  // Smart Font Width Multiplier (Base scale factor for the font family)
  // Updated for new Unique Fonts
  const getFontMultiplier = (font: string) => {
      const lower = font.toLowerCase();
      
      // Weird & Unique Fonts
      if (lower.includes('orbitron')) return 1.05; // Wide tech font
      if (lower.includes('bangers')) return 0.85; // Condensed comic
      if (lower.includes('creepster')) return 1.1; // Wide horror
      if (lower.includes('vt323')) return 0.9; // Pixel monospace-ish
      if (lower.includes('lobster')) return 0.9; // Script
      if (lower.includes('dancing')) return 0.85; // Thin script
      if (lower.includes('brush')) return 0.85; // Brush script
      
      // Standard Fallbacks
      if (lower.includes('courier') || lower.includes('mono') || lower.includes('console')) return 0.95; 
      if (lower.includes('impact')) return 0.85; 
      if (lower.includes('verdana')) return 1.0; 
      if (lower.includes('trebuchet')) return 0.9;
      
      return 0.92; // Default Sans
  };
  
  const leftMultiplier = getFontMultiplier(leftStyle.fontFamily);
  const rightMultiplier = getFontMultiplier(rightStyle.fontFamily);

  const leftTextWidth = calculateTextWidth(labelText, leftMultiplier, fontSize, leftStyle.isBold);
  const rightTextWidth = calculateTextWidth(countText, rightMultiplier, fontSize, rightStyle.isBold);

  // Padding Logic: 1.5 * Average Char Width on both ends.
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

  // Shadow Text (for plastic style)
  const leftShadow = renderLeft && style === 'plastic' ? getTextProps(labelText, labelWidth, 0, leftStyle, '#010101', 1, 0.3) : '';
  const rightShadow = renderRight && style === 'plastic' ? getTextProps(countText, countWidth, labelWidth, rightStyle, '#010101', 1, 0.3) : '';

  // Background Rects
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

  // Flat Style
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

export const encodeSvgToDataUrl = (svgString: string): string => {
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;
};