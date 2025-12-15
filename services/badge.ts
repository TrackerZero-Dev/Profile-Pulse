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
}

export const generateBadgeSvg = (config: BadgeConfig): string => {
  const { label, count, style, leftColor, rightColor, leftTextColor, rightTextColor, paddingX } = config;
  
  const labelText = label || 'Profile Views';
  const countText = count.toString();
  
  // Approximate width calculation (Verdana 11px)
  // Adding paddingX to the base padding
  const basePadding = 20 + (paddingX * 2); 
  
  const labelWidth = Math.round(labelText.length * 7.5) + basePadding; 
  const countWidth = Math.round(countText.length * 8.5) + basePadding;
  const totalWidth = labelWidth + countWidth;
  
  // Sanitize colors (remove # if present for generic use, but keep for fill)
  // Helper to ensure # is present
  const fmtColor = (c: string) => c.startsWith('#') ? c : `#${c}`;

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  if (style === 'plastic') {
    return `
      <svg width="${totalWidth}" height="20" xmlns="http://www.w3.org/2000/svg">
        <linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
        <mask id="a"><rect width="${totalWidth}" height="20" rx="3" fill="#fff"/></mask>
        <g mask="url(#a)">
          <rect width="${labelWidth}" height="20" fill="${lBg}"/>
          <rect x="${labelWidth}" width="${countWidth}" height="20" fill="${rBg}"/>
          <rect width="${totalWidth}" height="20" fill="url(#b)"/>
        </g>
        <g text-anchor="middle" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11">
          <text x="${labelWidth / 2}" y="15" fill="#010101" fill-opacity=".3">${labelText}</text>
          <text x="${labelWidth / 2}" y="14" fill="${lTxt}">${labelText}</text>
          <text x="${labelWidth + (countWidth / 2)}" y="15" fill="#010101" fill-opacity=".3">${countText}</text>
          <text x="${labelWidth + (countWidth / 2)}" y="14" fill="${rTxt}">${countText}</text>
        </g>
      </svg>
    `;
  }

  // Flat Style
  return `
    <svg width="${totalWidth}" height="20" xmlns="http://www.w3.org/2000/svg">
      <g>
        <rect width="${labelWidth}" height="20" fill="${lBg}"/>
        <rect x="${labelWidth}" width="${countWidth}" height="20" fill="${rBg}"/>
      </g>
      <g text-anchor="middle" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11">
        <text x="${labelWidth / 2}" y="14" fill="${lTxt}">${labelText}</text>
        <text x="${labelWidth + (countWidth / 2)}" y="14" fill="${rTxt}">${countText}</text>
      </g>
    </svg>
  `;
};

export const encodeSvgToDataUrl = (svgString: string): string => {
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;
};