import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

// Initialize Supabase Client
// Note: Vercel injects VITE_ prefixed env vars, but standard vars are better for backend.
// We fallback to VITE_ vars if standard ones aren't present.
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl!, supabaseKey!);

// --- SVG Generation Logic (Duplicated from frontend to run standalone) ---

interface BadgeConfig {
  label: string;
  count: number | string;
  style: string;
  leftColor: string;
  rightColor: string;
  leftTextColor: string;
  rightTextColor: string;
  paddingX: number;
}

const generateSvg = (config: BadgeConfig): string => {
  const { label, count, style, leftColor, rightColor, leftTextColor, rightTextColor, paddingX } = config;
  
  const labelText = label || 'Profile Views';
  const countText = count.toString();
  
  // Base padding + dynamic padding
  const basePadding = 20 + (paddingX * 2); 
  
  // Approximate width calculation (Verdana 11px)
  const labelWidth = Math.round(labelText.length * 7.5) + basePadding; 
  const countWidth = Math.round(countText.length * 8.5) + basePadding;
  const totalWidth = labelWidth + countWidth;
  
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

  // Flat Style (Default)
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

// --- Main Request Handler ---

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // 1. Parse Query Parameters
  const { 
    user, 
    style, 
    bg_left, 
    bg_right, 
    text_left, 
    text_right, 
    px, 
    theme, // 'theme' is alias for style in this context if style not provided
    label
  } = req.query;

  const username = Array.isArray(user) ? user[0] : user;

  if (!username) {
    res.status(400).send('Missing user parameter');
    return;
  }

  try {
    // 2. Increment Count in Database (RPC call)
    // We try to call the stored procedure. 
    const { data: rowData, error } = await supabase.rpc('increment_view_count', { username_param: username });

    let pulseData = rowData;

    // Fallback: If RPC fails (e.g., function not created yet), try standard select (no increment)
    // This ensures the badge at least loads even if counting is broken.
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
      // Return a "New" badge if user doesn't exist yet
      const errorSvg = generateSvg({
          label: 'Profile Pulse',
          count: 'Not Found',
          style: 'flat',
          leftColor: '#555555',
          rightColor: '#e74c3c', // Red
          leftTextColor: '#fff',
          rightTextColor: '#fff',
          paddingX: 0
      });
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      res.send(errorSvg);
      return;
    }

    // 3. Determine Styles
    // Logic: URL Params > Database Settings > Defaults
    const config: BadgeConfig = {
      label: (Array.isArray(label) ? label[0] : label) || pulseData.label || 'Profile Views',
      count: pulseData.view_count || 0,
      
      style: (Array.isArray(style) ? style[0] : style) || 
             (Array.isArray(theme) ? theme[0] : theme) || 
             pulseData.style || 'flat',
      
      leftColor: (Array.isArray(bg_left) ? bg_left[0] : bg_left) || pulseData.left_color || '#555555',
      rightColor: (Array.isArray(bg_right) ? bg_right[0] : bg_right) || pulseData.right_color || pulseData.color || '#3db4f2',
      
      leftTextColor: (Array.isArray(text_left) ? text_left[0] : text_left) || pulseData.left_text_color || '#ffffff',
      rightTextColor: (Array.isArray(text_right) ? text_right[0] : text_right) || pulseData.right_text_color || '#ffffff',
      
      paddingX: parseInt((Array.isArray(px) ? px[0] : px) || pulseData.padding_x?.toString() || '0')
    };

    // 4. Generate SVG
    const svg = generateSvg(config);

    // 5. Send Response
    res.setHeader('Content-Type', 'image/svg+xml');
    // Prevent caching so the counter updates on refresh
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(svg);

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).send('Internal Server Error');
  }
}