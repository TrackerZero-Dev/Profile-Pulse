import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

// Initialize Supabase Client
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl!, supabaseKey!);

// --- SVG Generation Logic ---

interface BadgeConfig {
  label: string;
  count: number | string;
  style: string;
  leftColor: string;
  rightColor: string;
  leftTextColor: string;
  rightTextColor: string;
  paddingX: number;
  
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

const generateSvg = (config: BadgeConfig): string => {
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
  
  // Character width approximation
  const charWidthLeft = leftFontSize * 0.65;
  const charWidthRight = rightFontSize * 0.65;
  
  const basePadding = 16 + (paddingX * 2); 
  
  let labelWidth = Math.round(labelText.length * charWidthLeft) + basePadding; 
  let countWidth = Math.round(countText.length * charWidthRight) + basePadding;

  if (!renderLeft) labelWidth = 0;
  if (!renderRight) countWidth = 0;

  // Fallback if both hidden
  if (!renderLeft && !renderRight) {
      labelWidth = 50;
  }

  const totalWidth = labelWidth + countWidth;
  const height = 20;
  
  const fmtColor = (c: string) => c.startsWith('#') ? c : `#${c}`;

  const lBg = fmtColor(leftColor);
  const rBg = fmtColor(rightColor);
  const lTxt = fmtColor(leftTextColor);
  const rTxt = fmtColor(rightTextColor);

  // Text Position Helper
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
      
      const y = 10 + (fontSize * 0.3) + yOffset;
      const opacityAttr = opacity < 1 ? `fill-opacity="${opacity}"` : '';

      return `<text x="${x}" y="${y}" fill="${color}" ${opacityAttr} text-anchor="${anchor}" font-family="${fontFamily}" font-weight="${fontWeight}" font-size="${fontSize}">${text}</text>`;
  };

  const leftTextElement = renderLeft ? getTextProps(labelText, labelWidth, leftTextAlign, 0, leftFontSize, leftFontFamily, leftFontWeight, lTxt) : '';
  const rightTextElement = renderRight ? getTextProps(countText, countWidth, rightTextAlign, labelWidth, rightFontSize, rightFontFamily, rightFontWeight, rTxt) : '';

  // Shadow Text
  const leftShadow = renderLeft && style === 'plastic' ? getTextProps(labelText, labelWidth, leftTextAlign, 0, leftFontSize, leftFontFamily, leftFontWeight, '#010101', 1, 0.3) : '';
  const rightShadow = renderRight && style === 'plastic' ? getTextProps(countText, countWidth, rightTextAlign, labelWidth, rightFontSize, rightFontFamily, rightFontWeight, '#010101', 1, 0.3) : '';

  // Rects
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

const generateVisitorHash = (req: VercelRequest): string => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  const data = `${ip}|${ua}|${supabaseKey}`;
  return crypto.createHash('sha256').update(data).digest('hex');
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { user } = req.query;
  const username = Array.isArray(user) ? user[0] : user;

  if (!username) {
    res.status(400).send('Missing user parameter');
    return;
  }

  try {
    const visitorHash = generateVisitorHash(req);

    const { data: rowData, error } = await supabase.rpc('record_visit', { 
      p_username: username,
      p_ip_hash: visitorHash
    });

    let pulseData = rowData;

    if (error || !rowData) {
       console.warn('RPC failed or returned null, falling back to select', error);
       const { data: selectData } = await supabase
        .from('pulses')
        .select('*')
        .eq('username', username)
        .single();
       pulseData = selectData;
    }

    if (!pulseData) {
       // ... Error SVG generation (omitted for brevity, assume standard 404 badge) ...
       const errorSvg = generateSvg({
          label: 'Profile Pulse', count: 'Not Found', style: 'flat',
          leftColor: '#555555', rightColor: '#e74c3c', leftTextColor: '#fff', rightTextColor: '#fff',
          paddingX: 0,
          leftFontFamily: 'Verdana', rightFontFamily: 'Verdana',
          leftFontSize: 11, rightFontSize: 11,
          leftFontWeight: 'normal', rightFontWeight: 'bold',
          leftTextAlign: 'center', rightTextAlign: 'center',
          renderLeft: true, renderRight: true
      });
      res.setHeader('Content-Type', 'image/svg+xml');
      res.send(errorSvg);
      return;
    }

    const displayMetric = pulseData.display_metric || 'views';
    const displayCount = displayMetric === 'visitors' ? (pulseData.unique_count || 0) : (pulseData.view_count || 0);

    const config: BadgeConfig = {
      label: pulseData.label || 'Profile Views',
      count: displayCount,
      
      style: pulseData.style || 'flat',
      
      leftColor: pulseData.left_color || '#555555',
      rightColor: pulseData.right_color || pulseData.color || '#3db4f2',
      leftTextColor: pulseData.left_text_color || '#ffffff',
      rightTextColor: pulseData.right_text_color || '#ffffff',
      paddingX: pulseData.padding_x || 0,
      
      // New Settings
      leftFontFamily: pulseData.left_font_family || 'Verdana, Geneva, sans-serif',
      rightFontFamily: pulseData.right_font_family || 'Verdana, Geneva, sans-serif',
      leftFontSize: pulseData.left_font_size || 11,
      rightFontSize: pulseData.right_font_size || 11,
      leftFontWeight: pulseData.left_font_weight || 'normal',
      rightFontWeight: pulseData.right_font_weight || 'bold',
      leftTextAlign: pulseData.left_text_align || 'center',
      rightTextAlign: pulseData.right_text_align || 'center',
      renderLeft: pulseData.render_left !== false,
      renderRight: pulseData.render_right !== false
    };

    const svg = generateSvg(config);

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(svg);

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).send('Internal Server Error');
  }
}