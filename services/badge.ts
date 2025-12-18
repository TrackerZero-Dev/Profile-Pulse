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
        if (i > 0 && metric.kerning) {
            const prev = text[i - 1];
            const pair = prev + char;
            const kern = metric.kerning[pair];
            if (kern) totalFontUnits += kern;
        }
    }

    let pixelWidth = totalFontUnits * scale;
    const isFixed = fontKey === 'vt323' || fontKey === 'press start 2p';
    if (isBold && !usingBoldMetric && !isFixed) {
        pixelWidth = pixelWidth * 1.12;
    }
    return Math.round(pixelWidth);
};

const generateFontCss = (fonts: string[]) => {
    const imports = new Set<string>();
    fonts.forEach(f => {
        const clean = f.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
        let mapKey = clean;
        if (!FONT_MAP[clean]) {
             for (const key of Object.keys(FONT_MAP)) {
                if (clean.includes(key)) {
                    mapKey = key;
                    break;
                }
            }
        }
        if (FONT_MAP[mapKey]) {
            const url = `${GOOGLE_FONTS_BASE}?${FONT_MAP[mapKey]}&display=block`.replace(/&/g, '&amp;');
            imports.add(url);
        }
    });
    return Array.from(imports).map(url => `@import url('${url}');`).join('\n');
};

const formatIcon = (svgContent: string | undefined, x: number, y: number, color?: string) => {
    if (!svgContent) return '';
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
  const paddingUnit = fontSize * 0.6; 
  const paddingX = Math.round(paddingUnit * 1.5); 
  const iconSize = 14;
  const iconPadding = 3;

  const leftTextWidth = calculateTextWidth(labelText, leftStyle.fontFamily, leftStyle.isBold, fontSize);
  let leftContentWidth = leftTextWidth;
  if (logos?.leftStart) leftContentWidth += (iconSize + iconPadding);
  if (logos?.leftEnd) leftContentWidth += (iconSize + iconPadding);
  let labelWidth = leftContentWidth + (paddingX * 2);
  
  const rightTextWidth = calculateTextWidth(countText, rightStyle.fontFamily, rightStyle.isBold, fontSize);
  let rightContentWidth = rightTextWidth;
  if (logos?.rightStart) rightContentWidth += (iconSize + iconPadding);
  if (logos?.rightEnd) rightContentWidth += (iconSize + iconPadding);
  let countWidth = rightContentWidth + (paddingX * 2);

  if (!renderLeft) labelWidth = 0;
  if (!renderRight) countWidth = 0;
  if (!renderLeft && !renderRight) labelWidth = 50; 

  const totalWidth = labelWidth + countWidth;
  const height = 20;
  const logoY = 3;

  const fmtColor = (c: string) => {
    if (!c || c === 'transparent') return 'transparent';
    const trimmed = c.trim();
    // Only prepend # if it looks like a naked hex code (3, 4, 6, or 8 chars of hex only)
    if (/^[0-9a-fA-F]{3,8}$/.test(trimmed)) return '#' + trimmed;
    return trimmed;
  };

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  const getTextProps = (text: string, centerX: number, styleConfig: TextStyle, color: string, opacity: number = 1) => {
      const anchor = 'middle';
      const y = 14; 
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

  let leftGroup = '';
  if (renderLeft) {
      let cursorX = paddingX; 
      if (logos?.leftStart) {
          leftGroup += formatIcon(logos.leftStart, cursorX, logoY, lTxt);
          cursorX += (iconSize + iconPadding);
      }
      const textCenterX = cursorX + (leftTextWidth / 2);
      leftGroup += getTextProps(labelText, textCenterX, leftStyle, lTxt);
      if (style === 'plastic') {
          leftGroup += getTextProps(labelText, textCenterX, leftStyle, '#010101', 0.3); 
      }
      cursorX += leftTextWidth;
      if (logos?.leftEnd) {
          cursorX += iconPadding;
          leftGroup += formatIcon(logos.leftEnd, cursorX, logoY, lTxt);
      }
  }

  let rightGroup = '';
  if (renderRight) {
      let cursorX = labelWidth + paddingX; 
      if (logos?.rightStart) {
          rightGroup += formatIcon(logos.rightStart, cursorX, logoY, rTxt);
          cursorX += (iconSize + iconPadding);
      }
      const textCenterX = cursorX + (rightTextWidth / 2);
      rightGroup += getTextProps(countText, textCenterX, rightStyle, rTxt);
      if (style === 'plastic') {
          rightGroup += getTextProps(countText, textCenterX, rightStyle, '#010101', 0.3); 
      }
      cursorX += rightTextWidth;
      if (logos?.rightEnd) {
          cursorX += iconPadding;
          rightGroup += formatIcon(logos.rightEnd, cursorX, logoY, rTxt);
      }
  }

  let bgRects = '';
  if (renderLeft) bgRects += `<rect width="${labelWidth}" height="${height}" fill="${lBg}"/>`;
  if (renderRight) bgRects += `<rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${rBg}"/>`;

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