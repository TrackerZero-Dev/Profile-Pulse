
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
  isCarousel?: boolean;
  logos?: {
      leftStart?: string;
      leftEnd?: string;
      rightStart?: string;
      rightEnd?: string;
  };
}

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
  'courier new': 'family=Courier+Prime:wght@400;700', 
  'verdana': 'family=Open+Sans:wght@400;700', 
  'trebuchet ms': 'family=Roboto:wght@400;700', 
};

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
    const rawName = fontFamily.toLowerCase();
    let fontKey = 'verdana'; 
    for (const key of Object.keys(FONT_DATA)) {
        if (rawName.includes(key)) {
            fontKey = key;
            break;
        }
    }
    let metric = FONT_DATA[fontKey];
    let usingBoldMetric = false;
    if (isBold && FONT_DATA_BOLD[fontKey]) {
        metric = FONT_DATA_BOLD[fontKey];
        usingBoldMetric = true;
    }
    const scale = fontSize / metric.upm;
    let totalFontUnits = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        let w = metric.widths[char];
        if (w === undefined) w = metric.widths[char.toLowerCase()];
        if (w === undefined) w = metric.defaultWidth;
        totalFontUnits += w;
    }
    let pixelWidth = totalFontUnits * scale;
    if (isBold && !usingBoldMetric && fontKey !== 'vt323') pixelWidth = pixelWidth * 1.12;
    return Math.round(pixelWidth);
};

const formatIcon = (svgContent: string | undefined, x: number, y: number, color?: string) => {
    if (!svgContent) return '';
    const contentMatch = svgContent.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
    const content = contentMatch ? contentMatch[1] : svgContent;
    return `<svg x="${x}" y="${y}" width="14" height="14" viewBox="0 0 24 24" fill="${color || 'currentColor'}">${content}</svg>`;
};

export const generateBadgeSvg = (config: BadgeConfig): string => {
  const { label, count, secondaryCount, style, leftColor, rightColor, leftTextColor, rightTextColor, minDigits, leftStyle, rightStyle, renderLeft, renderRight, standalone, isCarousel, logos } = config;
  
  const fmt = (c: any) => {
    let t = c.toString();
    return minDigits > 1 ? t.padStart(minDigits, '0') : t;
  }

  const primaryTxt = fmt(count);
  const secondaryTxt = secondaryCount ? fmt(secondaryCount) : '';
  const labelText = label ?? 'Pulse';
  
  const fontSize = 11;
  const paddingX = 7;
  const iconSize = 14;
  const iconPadding = 3;

  const leftTextWidth = calculateTextWidth(labelText, leftStyle.fontFamily, leftStyle.isBold, fontSize);
  let leftContentWidth = leftTextWidth;
  if (logos?.leftStart) leftContentWidth += (iconSize + iconPadding);
  if (logos?.leftEnd) leftContentWidth += (iconSize + iconPadding);
  const labelWidth = renderLeft ? leftContentWidth + (paddingX * 2) : 0;
  
  const count1Width = calculateTextWidth(primaryTxt, rightStyle.fontFamily, rightStyle.isBold, fontSize);
  const count2Width = secondaryTxt ? calculateTextWidth(secondaryTxt, rightStyle.fontFamily, rightStyle.isBold, fontSize) : 0;
  const rightTextWidth = Math.max(count1Width, count2Width);
  
  let rightContentWidth = rightTextWidth;
  if (logos?.rightStart) rightContentWidth += (iconSize + iconPadding);
  if (logos?.rightEnd) rightContentWidth += (iconSize + iconPadding);
  const countWidth = renderRight ? rightContentWidth + (paddingX * 2) : 0;

  const totalWidth = labelWidth + countWidth;
  const height = 20;

  const getTextProps = (text: string, centerX: number, styleConfig: TextStyle, color: string, id?: string) => {
      const weight = styleConfig.isBold ? 'bold' : 'normal';
      const font = styleConfig.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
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

  let rightGroup = '';
  if (renderRight) {
      let cursorX = labelWidth + paddingX;
      if (logos?.rightStart) cursorX += (iconSize + iconPadding);
      const textCenterX = cursorX + (rightTextWidth / 2);
      rightGroup += getTextProps(primaryTxt, textCenterX, rightStyle, rightTextColor, isCarousel ? 'count1' : undefined);
      if (isCarousel) rightGroup += getTextProps(secondaryTxt, textCenterX, rightStyle, rightTextColor, 'count2');
  }

  const svg = `
    <svg width="${totalWidth}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <style>${carouselCss}</style>
      <rect width="${labelWidth}" height="${height}" fill="${leftColor}"/>
      <rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${rightColor}"/>
      <g>${renderLeft ? getTextProps(labelText, labelWidth/2, leftStyle, leftTextColor) : ''}</g>
      <g>${rightGroup}</g>
    </svg>
  `;

  return standalone ? `<?xml version="1.0" encoding="UTF-8"?>${svg}` : svg;
};
