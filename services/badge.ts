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

export const generateBadgeSvg = (config: BadgeConfig): string => {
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
  
  // Handle Min Digits
  if (minDigits > 1) {
      countText = countText.padStart(minDigits, '0');
  }
  
  // Fixed standard font size for badges
  const fontSize = 11;
  const paddingX = 4; // Reduced padding for tighter look

  // Smart Font Width Multiplier
  const getFontMultiplier = (font: string) => {
      const lower = font.toLowerCase();
      if (lower.includes('impact')) return 0.52; // Very condensed
      if (lower.includes('courier') || lower.includes('mono') || lower.includes('console')) return 0.61; // Monospace is wide
      if (lower.includes('verdana')) return 0.62; // Verdana is wide
      if (lower.includes('brush')) return 0.5; // Script is narrow
      if (lower.includes('comic')) return 0.58;
      if (lower.includes('georgia')) return 0.58;
      if (lower.includes('copperplate')) return 0.6;
      return 0.58; // Default sans-serif average
  };

  const getCharWidth = (font: string, isBold: boolean) => {
      const base = fontSize * getFontMultiplier(font);
      return isBold ? base * 1.15 : base;
  };
  
  let labelWidth = Math.round(labelText.length * getCharWidth(leftStyle.fontFamily, leftStyle.isBold)) + (paddingX * 2) + 2; 
  let countWidth = Math.round(countText.length * getCharWidth(rightStyle.fontFamily, rightStyle.isBold)) + (paddingX * 2) + 2;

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
      // Center alignment logic is hardcoded now as requested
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
      
      // Use font family exactly as passed (now validated to use single quotes if needed)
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