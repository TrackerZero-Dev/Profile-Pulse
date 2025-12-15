// services/badge.ts

// This mirrors the logic you will use in your Serverless Function
export const generateBadgeSvg = (
  label: string, 
  count: number | string, 
  color: string, 
  style: 'flat' | 'plastic' = 'flat'
): string => {
  const labelText = label || 'Profile Views';
  const countText = count.toString();
  
  // Approximate width calculation (Verdana 11px)
  // These multipliers are estimates. Server-side using vercel/og or strict font metrics is more precise,
  // but this is fast and sufficient for a preview.
  const labelWidth = Math.round(labelText.length * 7.5) + 20; 
  const countWidth = Math.round(countText.length * 8.5) + 20;
  const totalWidth = labelWidth + countWidth;
  
  const safeColor = color.replace('#', '');
  
  if (style === 'plastic') {
    return `
      <svg width="${totalWidth}" height="20" xmlns="http://www.w3.org/2000/svg">
        <linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
        <mask id="a"><rect width="${totalWidth}" height="20" rx="3" fill="#fff"/></mask>
        <g mask="url(#a)">
          <rect width="${labelWidth}" height="20" fill="#555"/>
          <rect x="${labelWidth}" width="${countWidth}" height="20" fill="#${safeColor}"/>
          <rect width="${totalWidth}" height="20" fill="url(#b)"/>
        </g>
        <g fill="#fff" text-anchor="middle" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11">
          <text x="${labelWidth / 2}" y="15" fill="#010101" fill-opacity=".3">${labelText}</text>
          <text x="${labelWidth / 2}" y="14">${labelText}</text>
          <text x="${labelWidth + (countWidth / 2)}" y="15" fill="#010101" fill-opacity=".3">${countText}</text>
          <text x="${labelWidth + (countWidth / 2)}" y="14">${countText}</text>
        </g>
      </svg>
    `;
  }

  // Flat Style
  return `
    <svg width="${totalWidth}" height="20" xmlns="http://www.w3.org/2000/svg">
      <g>
        <rect width="${labelWidth}" height="20" fill="#555"/>
        <rect x="${labelWidth}" width="${countWidth}" height="20" fill="#${safeColor}"/>
      </g>
      <g fill="#fff" text-anchor="middle" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11">
        <text x="${labelWidth / 2}" y="14">${labelText}</text>
        <text x="${labelWidth + (countWidth / 2)}" y="14">${countText}</text>
      </g>
    </svg>
  `;
};

export const encodeSvgToDataUrl = (svgString: string): string => {
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;
};
