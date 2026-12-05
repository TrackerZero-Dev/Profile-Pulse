// services/badge.ts
import * as opentype from 'opentype.js';
import { FONTS_BASE64 } from './fonts.js';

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

const fontCache = new Map<string, opentype.Font | null>();

function base64ToArrayBuffer(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
}

const escapeXml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

export const getFont = (fontFamily: string, isBold: boolean): { font: opentype.Font | null, base64: string | null, mapKey: string } => {
    const cleanName = fontFamily.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
    const cacheKey = `${cleanName}-${isBold}`;

    let mapKey = cleanName;
    if (!FONTS_BASE64[cleanName]) {
        for (const key of Object.keys(FONTS_BASE64)) {
            if (cleanName.includes(key)) {
                mapKey = key;
                break;
            }
        }
    }

    if (!FONTS_BASE64[mapKey]) {
        mapKey = 'verdana';
    }

    const base64 = isBold ? FONTS_BASE64[mapKey].bold : FONTS_BASE64[mapKey].regular;

    if (fontCache.has(cacheKey)) {
        return { font: fontCache.get(cacheKey)!, base64, mapKey };
    }

    try {
        if (base64) {
            const buffer = base64ToArrayBuffer(base64);
            const font = opentype.parse(buffer);
            fontCache.set(cacheKey, font);
            return { font, base64, mapKey };
        }
    } catch (e) {
        console.error('Failed to parse font from base64:', e);
    }

    fontCache.set(cacheKey, null);
    return { font: null, base64: null, mapKey };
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

const formatIcon = (svgContent: string | undefined, x: number, y: number, color: string) => {
    if (!svgContent) return '';

    const contentMatch = svgContent.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
    if (!contentMatch) return '';

    let innerContent = contentMatch[1];

    // Strip potential script, foreignObject, embedded image, and event handlers
    innerContent = innerContent.replace(/<script[\s\S]*?<\/script>/gi, '');
    innerContent = innerContent.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
    innerContent = innerContent.replace(/<image[\s\S]*?>/gi, '');
    innerContent = innerContent.replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '');
    innerContent = innerContent.replace(/\s(xlink:)?href\s*=\s*(['"])[\s\S]*?\2/gi, '');
    innerContent = innerContent.replace(/fill\s*=\s*['"][^'"]*['"]/gi, '');
    innerContent = innerContent.replace(/style\s*=\s*['"][^'"]*fill:[^;]*;?[^'"]*['"]/gi, '');

    const iconSize = 14;
    const baseSize = 24;
    const scale = iconSize / baseSize;

    return `<g transform="translate(${x}, ${y}) scale(${scale})" fill="${escapeXml(color)}">${innerContent}</g>`;
};

export const generateBadgeSvg = async (config: BadgeConfig): Promise<string> => {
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

  const safeInterval = Math.min(20, Math.max(2, Number.isFinite(Number(cycleInterval)) ? Number(cycleInterval) : 5));
  const safeMinDigits = Math.min(10, Math.max(0, Number.isFinite(Number(minDigits)) ? Math.floor(Number(minDigits)) : 0));

  const leftFontData = getFont(leftStyle.fontFamily, leftStyle.isBold);
  const rightFontData = getFont(rightStyle.fontFamily, rightStyle.isBold);

  const leftFont = leftFontData.font;
  const rightFont = rightFontData.font;

  const getPaddedCount = (num: number | string) => {
    const txt = (num ?? 0).toString();
    return safeMinDigits > 1 ? txt.padStart(safeMinDigits, '0') : txt;
  };

  const rawLabel = (label ?? '').toString();
  const rawSecondLabel = (secondLabel ?? '').toString();
  const countText1 = getPaddedCount(count);
  const countText2 = isCycle ? getPaddedCount(secondCount ?? 0) : '';

  const calculateTextWidth = (text: string, font: opentype.Font | null, isBold: boolean): number => {
      if (!font) {
          return text.length * (fontSize * 0.6) + (isBold ? 2 : 0);
      }
      return font.getAdvanceWidth(text, fontSize);
  };

  const calcStateWidths = (lbl: string, val: string) => {
    const lTextW = calculateTextWidth(lbl, leftFont, leftStyle.isBold);
    let lContentW = lTextW;
    if (logos?.leftStart) lContentW += (iconSize + iconPadding);
    if (logos?.leftEnd) lContentW += (iconSize + iconPadding);
    const lW = renderLeft ? lContentW + (paddingX * 2) : 0;

    const rTextW = calculateTextWidth(val, rightFont, rightStyle.isBold);
    let rContentW = rTextW;
    if (logos?.rightStart) rContentW += (iconSize + iconPadding);
    if (logos?.rightEnd) rContentW += (iconSize + iconPadding);
    const rW = renderRight ? rContentW + (paddingX * 2) : 0;

    return { labelWidth: lW, countWidth: rW, leftTextWidth: lTextW, rightTextWidth: rTextW };
  };

  const state1 = calcStateWidths(rawLabel, countText1);
  const state2 = isCycle ? calcStateWidths(rawSecondLabel, countText2) : state1;

  const labelWidth = Math.max(state1.labelWidth, state2.labelWidth);
  const countWidth = Math.max(state1.countWidth, state2.countWidth);
  const totalWidth = labelWidth + countWidth;

  const fmtColor = (c: string, fallback: string) => {
    const trimmed = (c || '').trim();
    if (!trimmed) return fallback;
    if (trimmed === 'transparent') return 'transparent';
    if (/^[0-9a-fA-F]{3,8}$/.test(trimmed)) return `#${trimmed}`;
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
    if (/^(rgb|hsl)a?\(\s*[\d.\s,%-]+\)$/i.test(trimmed)) return trimmed;
    if (/^[a-zA-Z]{1,30}$/.test(trimmed)) return trimmed;
    return fallback;
  };

  const lBg = fmtColor(leftColor, '#555555');
  const rBg = fmtColor(rightColor, '#3db4f2');
  const lTxt = fmtColor(leftTextColor, '#ffffff');
  const rTxt = fmtColor(rightTextColor, '#ffffff');

  const getTextElement = (text: string, centerX: number, styleConfig: TextStyle, color: string, fontData: ReturnType<typeof getFont>, className?: string) => {
      const weight = styleConfig.isBold ? 'bold' : 'normal';
      const fontStyle = styleConfig.isItalic ? 'italic' : 'normal';

      const rawSafeFont = (fontData.mapKey || styleConfig.fontFamily.split(',')[0].replace(/['"]/g, '').trim()).replace(/[^a-zA-Z0-9 _-]/g, '') || 'Verdana';
      const fallback = SYSTEM_FALLBACKS[rawSafeFont.toLowerCase()] || 'sans-serif';

      let transform = '';
      if (styleConfig.isItalic) {
          transform = `transform="skewX(-15)" transform-origin="${centerX} 14"`;
      }

      let decorations = '';
      if (fontData.font && (styleConfig.isUnderline || styleConfig.isStrikethrough)) {
          const width = fontData.font.getAdvanceWidth(text, fontSize);
          if (styleConfig.isUnderline) {
              decorations += `<line x1="${centerX - width/2}" y1="16" x2="${centerX + width/2}" y2="16" stroke="${escapeXml(color)}" stroke-width="1" />`;
          }
          if (styleConfig.isStrikethrough) {
              decorations += `<line x1="${centerX - width/2}" y1="10" x2="${centerX + width/2}" y2="10" stroke="${escapeXml(color)}" stroke-width="1" />`;
          }
      }

      const textNode = `<text x="${centerX}" y="14" fill="${escapeXml(color)}" class="${escapeXml(className || '')}" text-anchor="middle" font-family="'${escapeXml(rawSafeFont)}', ${fallback}" font-weight="${weight}" font-style="${fontStyle}" font-size="${fontSize}" ${transform}>${escapeXml(text)}</text>`;

      return decorations ? `<g>${textNode}${decorations}</g>` : textNode;
  };

  const renderSide = (lbl: string, val: string, s: typeof state1, className: string) => {
    let group = `<g class="${escapeXml(className)}">`;
    if (renderLeft) {
        let cursorX = paddingX + (labelWidth - s.labelWidth) / 2;
        if (logos?.leftStart) {
            group += formatIcon(logos.leftStart, cursorX, logoY, lTxt);
            cursorX += (iconSize + iconPadding);
        }
        group += getTextElement(lbl, cursorX + (s.leftTextWidth / 2), leftStyle, lTxt, leftFontData);
        cursorX += s.leftTextWidth;
        if (logos?.leftEnd) group += formatIcon(logos.leftEnd, cursorX + iconPadding, logoY, lTxt);
    }
    if (renderRight) {
        let cursorX = labelWidth + paddingX + (countWidth - s.countWidth) / 2;
        if (logos?.rightStart) {
            group += formatIcon(logos.rightStart, cursorX, logoY, rTxt);
            cursorX += (iconSize + iconPadding);
        }
        group += getTextElement(val, cursorX + (s.rightTextWidth / 2), rightStyle, rTxt, rightFontData);
        cursorX += s.rightTextWidth;
        if (logos?.rightEnd) group += formatIcon(logos.rightEnd, cursorX + iconPadding, logoY, rTxt);
    }
    group += `</g>`;
    return group;
  };

  let cycleStyles = '';
  if (isCycle) {
      const charCount1 = Math.max(1, rawLabel.length + countText1.length);
      const charCount2 = Math.max(1, rawSecondLabel.length + countText2.length);
      if (animationType === 'typing') {
          cycleStyles = `
            @keyframes typing1 { 
                0% { clip-path: inset(0 100% 0 0); opacity: 1; }
                15%, 35% { clip-path: inset(0 0% 0 0); opacity: 1; }
                45%, 50% { clip-path: inset(0 100% 0 0); opacity: 1; }
                51%, 100% { opacity: 0; }
            }
            @keyframes typing2 { 
                0%, 50% { opacity: 0; clip-path: inset(0 100% 0 0); }
                55% { opacity: 1; clip-path: inset(0 100% 0 0); }
                65%, 85% { opacity: 1; clip-path: inset(0 0% 0 0); }
                95%, 100% { opacity: 1; clip-path: inset(0 100% 0 0); }
            }
            .state-1 { animation: typing1 ${safeInterval}s steps(${charCount1}) infinite; }
            .state-2 { animation: typing2 ${safeInterval}s steps(${charCount2}) infinite; }
          `;
      } else if (animationType === 'terminal') {
          cycleStyles = `
            @keyframes term1 {
                0% { clip-path: inset(0 100% 0 0); opacity: 1; }
                5%, 15%, 25% { opacity: 0.7; }
                10%, 20%, 30% { opacity: 1; }
                35% { clip-path: inset(0 0% 0 0); opacity: 1; }
                45% { clip-path: inset(0 100% 0 0); opacity: 1; }
                50%, 100% { opacity: 0; }
            }
            @keyframes term2 {
                0%, 50% { opacity: 0; clip-path: inset(0 100% 0 0); }
                55% { opacity: 1; clip-path: inset(0 100% 0 0); }
                60%, 70%, 80% { opacity: 0.7; }
                65%, 75%, 85% { opacity: 1; }
                90% { clip-path: inset(0 0% 0 0); opacity: 1; }
                95% { clip-path: inset(0 100% 0 0); opacity: 1; }
                100% { opacity: 1; }
            }
            @keyframes underscore { 
                0%, 48%, 52%, 100% { opacity: 0; }
                5%, 45%, 55%, 95% { opacity: 1; }
            }
            .state-1 { animation: term1 ${safeInterval}s steps(${charCount1}) infinite; }
            .state-2 { animation: term2 ${safeInterval}s steps(${charCount2}) infinite; }
            .cursor { animation: underscore ${safeInterval}s step-end infinite; }
          `;
      } else if (animationType === 'fade') {
          cycleStyles = `
            @keyframes fade1 { 0%, 40% { opacity: 1; } 50%, 100% { opacity: 0; } }
            @keyframes fade2 { 0%, 50% { opacity: 0; } 60%, 90% { opacity: 1; } 100% { opacity: 0; } }
            .state-1 { animation: fade1 ${safeInterval}s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
            .state-2 { animation: fade2 ${safeInterval}s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
          `;
      } else if (animationType === 'slide') {
          cycleStyles = `
            @keyframes slide1 { 
              0% { transform: translateY(0); opacity: 1; } 
              45% { transform: translateY(-10px); opacity: 0; } 
              50%, 100% { transform: translateY(10px); opacity: 0; } 
            }
            @keyframes slide2 { 
              0%, 50% { transform: translateY(10px); opacity: 0; } 
              60% { transform: translateY(0); opacity: 1; } 
              95% { transform: translateY(0); opacity: 1; } 
              100% { transform: translateY(-10px); opacity: 0; } 
            }
            .state-1 { animation: slide1 ${safeInterval}s cubic-bezier(0.34, 1.56, 0.64, 1) infinite; }
            .state-2 { animation: slide2 ${safeInterval}s cubic-bezier(0.34, 1.56, 0.64, 1) infinite; }
          `;
      } else if (animationType === 'zoom') {
          cycleStyles = `
            @keyframes zoom1 { 0% { transform: scale(1); opacity: 1; } 40% { transform: scale(0.9); opacity: 0; } 50%, 100% { transform: scale(1.1); opacity: 0; } }
            @keyframes zoom2 { 0%, 50% { transform: scale(1.1); opacity: 0; } 60% { transform: scale(1); opacity: 1; } 90% { transform: scale(1); opacity: 1; } 100% { transform: scale(0.9); opacity: 0; } }
            .state-1 { animation: zoom1 ${safeInterval}s cubic-bezier(0.4, 0, 0.2, 1) infinite; transform-origin: center; }
            .state-2 { animation: zoom2 ${safeInterval}s cubic-bezier(0.4, 0, 0.2, 1) infinite; transform-origin: center; }
          `;
      }
  }

  let fontFaces = '';
  const usedFonts = new Set<string>();

  if (leftFontData.base64 && !usedFonts.has(leftFontData.mapKey + leftStyle.isBold)) {
      usedFonts.add(leftFontData.mapKey + leftStyle.isBold);
      const weight = leftStyle.isBold ? 'bold' : 'normal';
      fontFaces += `@font-face { font-family: '${leftFontData.mapKey}'; src: url(data:font/woff;charset=utf-8;base64,${leftFontData.base64}) format('woff'); font-weight: ${weight}; font-style: normal; }\n`;
  }
  if (rightFontData.base64 && !usedFonts.has(rightFontData.mapKey + rightStyle.isBold)) {
      usedFonts.add(rightFontData.mapKey + rightStyle.isBold);
      const weight = rightStyle.isBold ? 'bold' : 'normal';
      fontFaces += `@font-face { font-family: '${rightFontData.mapKey}'; src: url(data:font/woff;charset=utf-8;base64,${rightFontData.base64}) format('woff'); font-weight: ${weight}; font-style: normal; }\n`;
  }

  // Unique per-badge IDs prevent mask/gradient collisions when multiple badges are embedded together
  const uid = Math.random().toString(36).slice(2, 8);
  const gradId = `pp-grad-${uid}`;
  const maskId = `pp-mask-${uid}`;

  const svg = `
    <svg width="${totalWidth}" height="${height}" viewBox="0 0 ${totalWidth} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          ${fontFaces}
          ${cycleStyles}
          text { text-rendering: geometricPrecision; }
          g { transform-box: fill-box; }
        </style>
        ${style === 'plastic' ? `
        <linearGradient id="${gradId}" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
        <mask id="${maskId}"><rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/></mask>` : ''}
      </defs>
      <g ${style === 'plastic' ? `mask="url(#${maskId})"` : ''}>
        ${renderLeft ? `<rect width="${labelWidth}" height="${height}" fill="${escapeXml(lBg)}"/>` : ''}
        ${renderRight ? `<rect x="${labelWidth}" width="${countWidth}" height="${height}" fill="${escapeXml(rBg)}"/>` : ''}
        ${style === 'plastic' ? `<rect width="${totalWidth}" height="${height}" fill="url(#${gradId})"/>` : ''}
      </g>
      ${renderSide(rawLabel, countText1, state1, isCycle ? 'state-1' : '')}
      ${isCycle ? renderSide(rawSecondLabel, countText2, state2, 'state-2') : ''}
      ${isCycle && animationType === 'terminal' ? `<text x="${totalWidth - 5}" y="14" fill="${escapeXml(rTxt)}" class="cursor" font-family="monospace" font-size="12">_</text>` : ''}
    </svg>
  `;

  const finalSvg = standalone ? `<?xml version="1.0" encoding="UTF-8"?>${svg.trim()}` : svg.trim();
  return finalSvg;
};
