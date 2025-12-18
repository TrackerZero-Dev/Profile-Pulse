
import { createClient } from '@supabase/supabase-js';
import { generateBadgeSvg } from '../services/badge';
import { fetchIconSvg } from '../services/icons';

export const config = { runtime: 'edge' };

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl!, supabaseKey!, {
  auth: { persistSession: false }
});

export default async function handler(req: Request) {
  try {
      const url = new URL(req.url);
      let user = url.searchParams.get('user');
      user = user ? decodeURIComponent(user).replace(/\.svg$/i, '') : 'static';

      const { data: pulseData } = await supabase.from('pulses').select('*').eq('username', user).single();

      if (!pulseData) return new Response('Not Found', { status: 404 });

      // Privacy Logic
      const mode = pulseData.privacy_mode || 'unique';
      let nextViews = pulseData.view_count || 0;
      let nextUnique = pulseData.unique_count || 0;

      if (mode !== 'ghost') {
          const cookies = req.headers.get('cookie') || '';
          const visitedKey = `pulse_v_${user}`;
          const isReturning = cookies.includes(visitedKey);
          
          nextViews += 1;
          if (!isReturning) nextUnique += 1;

          // Background update
          supabase.from('pulses').update({ view_count: nextViews, unique_count: nextUnique }).eq('username', user);
      }

      const svgString = generateBadgeSvg({
          label: pulseData.label ?? 'Pulse',
          count: pulseData.display_metric === 'visitors' ? nextUnique : nextViews,
          secondaryCount: nextUnique,
          isCarousel: pulseData.display_metric === 'carousel',
          style: pulseData.style || 'flat',
          leftColor: pulseData.left_color || '#555',
          rightColor: pulseData.right_color || '#3db4f2',
          leftTextColor: pulseData.left_text_color || '#fff',
          rightTextColor: pulseData.right_text_color || '#fff',
          minDigits: pulseData.min_digits || 0,
          leftStyle: { fontFamily: pulseData.left_font_family || 'Verdana', isBold: !!pulseData.left_is_bold, isItalic: !!pulseData.left_is_italic, isUnderline: !!pulseData.left_is_underline, isStrikethrough: !!pulseData.left_is_strikethrough },
          rightStyle: { fontFamily: pulseData.right_font_family || 'Verdana', isBold: pulseData.right_is_bold !== false, isItalic: !!pulseData.right_is_italic, isUnderline: !!pulseData.right_is_underline, isStrikethrough: !!pulseData.right_is_strikethrough },
          renderLeft: pulseData.render_left !== false,
          renderRight: pulseData.render_right !== false,
          standalone: true
      });

      return new Response(svgString, {
        headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'no-cache, no-store, must-revalidate'
        }
      });
  } catch (err) {
      return new Response('Error', { status: 500 });
  }
}
