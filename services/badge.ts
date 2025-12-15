// services/badge.ts

export interface BadgeConfig {
  label: string;
  count: number | string;
  style: 'flat' | 'plastic';
  leftColor: string;
  rightColor: string;
  leftTextColor: string;
  rightTextColor: string;
  paddingX: number;
  
  // New Options
  leftFontFamily: string;
  rightFontFamily: string;
  leftFontSize: number;
  rightFontSize: number;
  leftFontWeight: string;
  rightFontWeight: string;
  leftTextAlign: 'left' | 'center' | 'right';
  rightTextAlign: 'left' | 'center' | 'right';
  renderLeft: boolean;
  renderRight: boolean;
}

export const generateBadgeSvg = (config: BadgeConfig): string => {
  const { 
    label, count, style, 
    leftColor, rightColor, 
    leftTextColor, rightTextColor, 
    paddingX,
    leftFontFamily, rightFontFamily,
    leftFontSize, rightFontSize,
    leftFontWeight, rightFontWeight,
    leftTextAlign, rightTextAlign,
    renderLeft, renderRight
  } = config;
  
  const labelText = label || 'Profile Views';
  const countText = count.toString();
  
  // Calculate Base Widths using crude approximation based on font size
  // 0.6 is roughly the average aspect ratio of a character
  const charWidthLeft = leftFontSize * 0.65;
  const charWidthRight = rightFontSize * 0.65;
  
  const basePadding = 16 + (paddingX * 2); 
  
  let labelWidth = Math.round(labelText.length * charWidthLeft) + basePadding; 
  let countWidth = Math.round(countText.length * charWidthRight) + basePadding;

  // Handle Visibility
  if (!renderLeft) labelWidth = 0;
  if (!renderRight) countWidth = 0;
  
  // If both hidden, show something placeholder-ish (shouldn't happen in UI)
  if (!renderLeft && !renderRight) {
     labelWidth = 50;
  }

  const totalWidth = labelWidth + countWidth;
  const height = 20;

  // Helper to ensure # is present
  const fmtColor = (c: string) => c.startsWith('#') ? c : `#${c}`;

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  // Helper for Text Positioning
  const getTextProps = (
    text: string, 
    width: number, 
    align: string, 
    offset: number, 
    fontSize: number, 
    fontFamily: string, 
    fontWeight: string, 
    color: string,
    yOffset: number = 0,
    opacity: number = 1
  ) => {
      let x = 0;
      let anchor = 'middle';
      const sidePad = 6 + paddingX;

      if (align === 'left') {
          x = offset + sidePad;
          anchor = 'start';
      } else if (align === 'right') {
          x = offset + width - sidePad;
          anchor = 'end';
      } else {
          x = offset + (width / 2);
          anchor = 'middle';
      }
      
      // Vertical align adjustment
      const y = 10 + (fontSize * 0.3) + yOffset; // Rough centering + offset

      const opacityAttr = opacity < 1 ? `fill-opacity="${opacity}"` : '';

      return `<text x="${x}" y="${y}" fill="${color}" ${opacityAttr} text-anchor="${anchor}" font-family="${fontFamily}" font-weight="${fontWeight}" font-size="${fontSize}">${text}</text>`;
  };

  const leftTextElement = renderLeft ? getTextProps(labelText, labelWidth, leftTextAlign, 0, leftFontSize, leftFontFamily, leftFontWeight, lTxt) : '';
  const rightTextElement = renderRight ? getTextProps(countText, countWidth, rightTextAlign, labelWidth, rightFontSize, rightFontFamily, rightFontWeight, rTxt) : '';

  // Shadow Text (for plastic/legibility)
  // Passing yOffset=1 and opacity=0.3
  const leftShadow = renderLeft && style === 'plastic' ? getTextProps(labelText, labelWidth, leftTextAlign, 0, leftFontSize, leftFontFamily, leftFontWeight, '#010101', 1, 0.3) : '';
  const rightShadow = renderRight && style === 'plastic' ? getTextProps(countText, countWidth, rightTextAlign, labelWidth, rightFontSize, rightFontFamily, rightFontWeight, '#010101', 1, 0.3) : '';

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