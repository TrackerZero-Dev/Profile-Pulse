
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

  // Cycle Props
  isCycle?: boolean;
  animationType?: 'typing' | 'terminal' | 'fade' | 'slide' | 'zoom';
  secondLabel?: string;
  secondCount?: number | string;
  cycleInterval?: number;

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
    if (isBold && !usingBoldMetric) pixelWidth *= 1.1;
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
    isCycle, animationType = 'typing', secondLabel, secondCount, cycleInterval = 5,
    logos
  } = config;
  
  const fontSize = 11;
  const paddingX = 10;
  const iconSize = 14;
  const iconPadding = 3;
  const height = 20;
  const logoY = 3;

  const getPaddedCount = (num: number | string) => {
    const txt = num.toString();
    return minDigits > 1 ? txt.padStart(minDigits, '0') : txt;
  };

  const countText1 = getPaddedCount(count);
  const countText2 = isCycle ? getPaddedCount(secondCount || 0) : '';

  const calcStateWidths = (lbl: string, val: string) => {
    const lTextW = calculateTextWidth(lbl, leftStyle.fontFamily, leftStyle.isBold, fontSize);
    let lContentW = lTextW;
    if (logos?.leftStart) lContentW += (iconSize + iconPadding);
    if (logos?.leftEnd) lContentW += (iconSize + iconPadding);
    const lW = renderLeft ? lContentW + (paddingX * 2) : 0;

    const rTextW = calculateTextWidth(val, rightStyle.fontFamily, rightStyle.isBold, fontSize);
    let rContentW = rTextW;
    if (logos?.rightStart) rContentW += (iconSize + iconPadding);
    if (logos?.rightEnd) rContentW += (iconSize + iconPadding);
    const rW = renderRight ? rContentW + (paddingX * 2) : 0;

    return { labelWidth: lW, countWidth: rW, leftTextWidth: lTextW, rightTextWidth: rTextW };
  };

  const state1 = calcStateWidths(label, countText1);
  const state2 = isCycle ? calcStateWidths(secondLabel || '', countText2) : state1;

  const labelWidth = Math.max(state1.labelWidth, state2.labelWidth);
  const countWidth = Math.max(state1.countWidth, state2.countWidth);
  const totalWidth = labelWidth + countWidth;

  const fmtColor = (c: string) => {
    if (!c || c === 'transparent') return 'transparent';
    return c.startsWith('#') ? c : `#${c}`;
  };

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  const getTextElement = (text: string, centerX: number, styleConfig: TextStyle, color: string, className?: string) => {
      const weight = styleConfig.isBold ? 'bold' : 'normal';
      const style = styleConfig.isItalic ? 'italic' : 'normal';
      let decoration = '';
      if (styleConfig.isUnderline && styleConfig.isStrikethrough) decoration = 'underline line-through';
      else if (styleConfig.isUnderline) decoration = 'underline';
      else if (styleConfig.isStrikethrough) decoration = 'line-through';
      
      const safeFont = styleConfig.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
      const fallback = SYSTEM_FALLBACKS[safeFont.toLowerCase()] || 'sans-serif';
      
      return `<text x="${centerX}" y="14" fill="${color}" class="${className || ''}" text-decoration="${decoration}" text-anchor="middle" font-family="'${safeFont}', ${fallback}" font-weight="${weight}" font-style="${style}" font-size="${fontSize}">${text}</text>`;
  };

  const renderSide = (lbl: string, val: string, s: typeof state1, className: string) => {
    let group = `<g class="${className}">`;
    if (renderLeft) {
        let cursorX = paddingX; 
        if (logos?.leftStart) {
            group += formatIcon(logos.leftStart, cursorX, logoY, lTxt);
            cursorX += (iconSize + iconPadding);
        }
        group += getTextElement(lbl, cursorX + (s.leftTextWidth / 2), leftStyle, lTxt);
        cursorX += s.leftTextWidth;
        if (logos?.leftEnd) group += formatIcon(logos.leftEnd, cursorX + iconPadding, logoY, lTxt);
    }
    if (renderRight) {
        let cursorX = labelWidth + paddingX; 
        if (logos?.rightStart) {
            group += formatIcon(logos.rightStart, cursorX, logoY, rTxt);
            cursorX += (iconSize + iconPadding);
        }
        group += getTextElement(val, cursorX + (s.rightTextWidth / 2), rightStyle, rTxt);
        cursorX += s.rightTextWidth;
        if (logos?.rightEnd) group += formatIcon(logos.rightEnd, cursorX + iconPadding, logoY, rTxt);
    }
    group += `</g>`;
    return group;
  };

  // Character reveal logic using discrete steps for typing effect
  const charCount1 = (label.length + countText1.length) || 1;
  const charCount2 = ((secondLabel?.length || 0) + countText2.length) || 1;

  let cycleStyles = '';
  if (isCycle) {
      if (animationType === 'typing') {
          cycleStyles = `
            @keyframes typing1 { 
                0% { clip-path: inset(0 100% 0 0); opacity: 1; }
                15% { clip-path: inset(0 0% 0 0); opacity: 1; }
                35% { clip-path: inset(0 0% 0 0); opacity: 1; }
                45% { clip-path: inset(0 100% 0 0); opacity: 1; }
                50%, 100% { clip-path: inset(0 100% 0 0); opacity: 0; }
            }
            @keyframes typing2 { 
                0%, 50% { clip-path: inset(0 100% 0 0); opacity: 0; }
                55% { clip-path: inset(0 100% 0 0); opacity: 1; }
                65% { clip-path: inset(0 0% 0 0); opacity: 1; }
                85% { clip-path: inset(0 0% 0 0); opacity: 1; }
                95% { clip-path: inset(0 100% 0 0); opacity: 1; }
                100% { clip-path: inset(0 100% 0 0); opacity: 1; }
            }
            .state-1 { animation: typing1 ${cycleInterval}s steps(${charCount1}) infinite; }
            .state-2 { animation: typing2 ${cycleInterval}s steps(${charCount2}) infinite; }
          `;
      } else if (animationType === 'terminal') {
          // Terminal uses underscore logic via mask or pseudo-content?
          // Simplest CSS approach for SVG: animate clip-path with a 'block' element or just use typing with a specific blink
          cycleStyles = `
            @keyframes term1 {
                0% { clip-path: inset(0 100% 0 0); opacity: 1; }
                5%, 15%, 25% { opacity: 0.8; }
                10%, 20%, 30% { opacity: 1; }
                35% { clip-path: inset(0 0% 0 0); opacity: 1; }
                40% { clip-path: inset(0 100% 0 0); opacity: 1; }
                50%, 100% { clip-path: inset(0 100% 0 0); opacity: 0; }
            }
            @keyframes term2 {
                0%, 50% { clip-path: inset(0 100% 0 0); opacity: 0; }
                55% { clip-path: inset(0 100% 0 0); opacity: 1; }
                60%, 70%, 80% { opacity: 0.8; }
                65%, 75%, 85% { opacity: 1; }
                90% { clip-path: inset(0 0% 0 0); opacity: 1; }
                95% { clip-path: inset(0 100% 0 0); opacity: 1; }
                100% { clip-path: inset(0 100% 0 0); opacity: 1; }
            }
            @keyframes underscore { 
                0%, 50%, 100% { opacity: 0; }
                5%, 45%, 55%, 95% { opacity: 1; }
            }
            .state-1 { animation: term1 ${cycleInterval}s steps(${charCount1}) infinite; }
            .state-2 { animation: term2 ${cycleInterval}s steps(${charCount2}) infinite; }
            .cursor { animation: underscore ${cycleInterval}s infinite; }
          `;
      } else if (animationType === 'fade') {
          cycleStyles = `
            @keyframes fade1 { 0%, 40% { opacity: 1; } 50%, 100% { opacity: 0; } }
            @keyframes fade2 { 0%, 50% { opacity: 0; } 60%, 90% { opacity: 1; } 100% { opacity: 0; } }
            .state-1 { animation: fade1 ${cycleInterval}s infinite; }
            .state-2 { animation: fade2 ${cycleInterval}s infinite; }
          `;
      } else if (animationType === 'slide') {
          cycleStyles = `
            @keyframes slide1 { 0% { transform: translateY(0); opacity: 1; } 45% { transform: translateY(-20px); opacity: 0; } 50%, 100% { transform: translateY(20px); opacity: 0; } }
            @keyframes slide2 { 0%, 50% { transform: translateY(20px); opacity: 0; } 55% { transform: translateY(20px); opacity: 0; } 60% { transform: translateY(0); opacity: 1; } 95% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-20px); opacity: 0; } }
            .state-1 { animation: slide1 ${cycleInterval}s infinite cubic-bezier(0.4, 0, 0.2, 1); }
            .state-2 { animation: slide2 ${cycleInterval}s infinite cubic-bezier(0.4, 0, 0.2, 1); }
          `;
      } else if (animationType === 'zoom') {
          cycleStyles = `
            @keyframes zoom1 { 0% { transform: scale(1); opacity: 1; } 40% { transform: scale(1.2); opacity: 0; } 50%, 100% { transform: scale(0.8); opacity: 0; } }
            @keyframes zoom2 { 0%, 50% { transform: scale(0.8); opacity: 0; } 60% { transform: scale(1); opacity: 1; } 90% { transform: scale(1); opacity: 1; } 100% { transform: scale(1.2); opacity: 0; } }
            .state-1 { animation: zoom1 ${cycleInterval}s infinite; transform-origin: center; }
            .state-2 { animation: zoom2 ${cycleInterval}s infinite; transform-origin: center; }
          `;
      }
  }

  const fontCss = standalone ? generateFontCss([leftStyle.fontFamily, rightStyle.fontFamily]) : '';

  const svg = `
    <svg width="${totalWidth}" height="${height}" viewBox="0 0 ${totalWidth} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          ${fontCss}
          ${cycleStyles}
          text { text-rendering: geometricPrecision; }
          g { transform-box: fill-box; }
        </style>
        ${style === 'plastic' ? `
        <linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
        <mask id="a"><rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/></mask>` : ''}
      </defs>
      <g ${style === 'plastic' ? 'mask="url(#a)"' : ''}>
        ${renderLeft ? `<rect width="${labelWidth}" height="${height}" fill="${lBg}"/>` : ''}
        ${renderRight ? `<rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${rBg}"/>` : ''}
        ${style === 'plastic' ? `<rect width="${totalWidth}" height="${height}" fill="url(#b)"/>` : ''}
      </g>
      ${renderSide(label, countText1, state1, isCycle ? 'state-1' : '')}
      ${isCycle ? renderSide(secondLabel || '', countText2, state2, 'state-2') : ''}
      ${isCycle && animationType === 'terminal' ? `<text x="${totalWidth - 5}" y="14" fill="${rTxt}" class="cursor" font-family="monospace" font-size="12">_</text>` : ''}
    </svg>
  `;

  return standalone ? `<?xml version="1.0" encoding="UTF-8"?>${svg}` : svg;
};
