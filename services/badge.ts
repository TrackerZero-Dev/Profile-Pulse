
// services/badge.ts
import { FONT_DATA, FONT_DATA_BOLD } from './fontData';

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
  secondaryCount?: string | number; // For carousel
  style: 'flat' | 'plastic' | 'gold';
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
  isCarousel?: boolean;
  logos?: {
      leftStart?: string;
      leftEnd?: string;
      rightStart?: string;
      rightEnd?: string;
  };
}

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

const calculateTextWidth = (text: string, fontFamily: string, isBold: boolean, fontSize: number): number => {
    if (!text) return 0;
    const rawName = (fontFamily || 'verdana').toLowerCase();
    let fontKey = 'verdana'; 
    for (const key of Object.keys(FONT_DATA)) {
        if (rawName.includes(key)) {
            fontKey = key;
            break;
        }
    }
    
    let metric = FONT_DATA[fontKey] || FONT_DATA['verdana'];
    let usingBoldMetric = false;
    if (isBold && FONT_DATA_BOLD[fontKey]) {
        metric = FONT_DATA_BOLD[fontKey];
        usingBoldMetric = true;
    }
    
    const upm = metric?.upm || 1000;
    const scale = fontSize / upm;
    let totalFontUnits = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        let w = metric?.widths?.[char];
        if (w === undefined) w = metric?.widths?.[char.toLowerCase()];
        if (w === undefined) w = metric?.defaultWidth || 400;
        totalFontUnits += w;
    }
    let pixelWidth = totalFontUnits * scale;
    if (isBold && !usingBoldMetric && fontKey !== 'vt323') pixelWidth = pixelWidth * 1.12;
    return Math.round(pixelWidth) || 1;
};

export const generateBadgeSvg = (config: BadgeConfig): string => {
  const { label, count, secondaryCount, style, leftColor, rightColor, leftTextColor, rightTextColor, minDigits, leftStyle, rightStyle, renderLeft, renderRight, standalone, isCarousel, logos } = config;
  
  const fmt = (c: any) => {
    let t = (c ?? 0).toString();
    return minDigits > 1 ? t.padStart(minDigits, '0') : t;
  }

  const primaryTxt = fmt(count);
  const secondaryTxt = secondaryCount !== undefined ? fmt(secondaryCount) : '';
  const labelText = label ?? 'Pulse';
  
  const fontSize = 11;
  const paddingX = 7;

  const leftTextWidth = calculateTextWidth(labelText, leftStyle?.fontFamily || 'Verdana', !!leftStyle?.isBold, fontSize);
  const labelWidth = renderLeft ? leftTextWidth + (paddingX * 2) : 0;
  
  const count1Width = calculateTextWidth(primaryTxt, rightStyle?.fontFamily || 'Verdana', !!rightStyle?.isBold, fontSize);
  const count2Width = secondaryTxt ? calculateTextWidth(secondaryTxt, rightStyle?.fontFamily || 'Verdana', !!rightStyle?.isBold, fontSize) : 0;
  const rightTextWidth = Math.max(count1Width, count2Width);
  const countWidth = renderRight ? rightTextWidth + (paddingX * 2) : 0;

  const totalWidth = Math.max(labelWidth + countWidth, 1);
  const height = 20;

  const getTextProps = (text: string, centerX: number, styleConfig: TextStyle, color: string, id?: string) => {
      const weight = styleConfig?.isBold ? 'bold' : 'normal';
      const rawFont = styleConfig?.fontFamily || 'Verdana';
      const font = rawFont.split(',')[0].replace(/['"]/g, '').trim();
      const fallback = SYSTEM_FALLBACKS[font.toLowerCase()] || 'sans-serif';
      return `<text ${id ? `id="${id}"` : ''} x="${centerX}" y="14" fill="${color}" text-anchor="middle" font-family="${font}, ${fallback}" font-weight="${weight}" font-size="${fontSize}">${text}</text>`;
  };

  const carouselCss = isCarousel ? `
    @keyframes carousel {
      0%, 45% { opacity: 1; transform: translateY(0); }
      50%, 95% { opacity: 0; transform: translateY(-5px); }
      100% { opacity: 1; }
    }
    @keyframes carouselInv {
      0%, 45% { opacity: 0; transform: translateY(5px); }
      50%, 95% { opacity: 1; transform: translateY(0); }
      100% { opacity: 0; }
    }
    #count1 { animation: carousel 10s infinite; }
    #count2 { animation: carouselInv 10s infinite; opacity: 0; }
  ` : '';

  const goldCss = style === 'gold' ? `
    @keyframes shine { 
        from { transform: translateX(-100%); } 
        to { transform: translateX(100%); } 
    }
    .gold-shine { animation: shine 3s infinite linear; }
  ` : '';

  let rightGroup = '';
  if (renderRight) {
      const textCenterX = labelWidth + (countWidth / 2);
      rightGroup += getTextProps(primaryTxt, textCenterX, rightStyle, rightTextColor, isCarousel ? 'count1' : undefined);
      if (isCarousel) rightGroup += getTextProps(secondaryTxt, textCenterX, rightStyle, rightTextColor, 'count2');
  }

  const svg = `
    <svg width="${totalWidth}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <style>${carouselCss}${goldCss}</style>
      <defs>
        <linearGradient id="plastic" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".7"/>
          <stop offset=".1" stop-color="#fff" stop-opacity=".1"/>
          <stop offset=".9" stop-color="#000" stop-opacity=".1"/>
          <stop offset="1" stop-color="#000" stop-opacity=".5"/>
        </linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#BF953F" />
          <stop offset="25%" stop-color="#FCF6BA" />
          <stop offset="50%" stop-color="#B38728" />
          <stop offset="75%" stop-color="#FBF5B7" />
          <stop offset="100%" stop-color="#AA771C" />
        </linearGradient>
      </defs>
      <rect width="${labelWidth}" height="${height}" fill="${leftColor || '#555'}"/>
      <rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${style === 'gold' ? 'url(#gold)' : (rightColor || '#3db4f2')}"/>
      ${style === 'plastic' ? `<rect width="${totalWidth}" height="${height}" fill="url(#plastic)"/>` : ''}
      <g>${renderLeft ? getTextProps(labelText, labelWidth/2, leftStyle, leftTextColor) : ''}</g>
      <g>${rightGroup}</g>
    </svg>
  `;

  return standalone ? `<?xml version="1.0" encoding="UTF-8"?>${svg}` : svg;
};
