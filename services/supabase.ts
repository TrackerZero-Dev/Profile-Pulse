
import { createClient } from '@supabase/supabase-js';

declare global {
  interface ImportMeta {
    env: {
      [key: string]: string | undefined;
      VITE_SUPABASE_URL?: string;
      VITE_SUPABASE_ANON_KEY?: string;
    };
  }
}

// Safer environment variable access
const getEnv = (key: string) => {
    if (typeof process !== 'undefined' && process.env && process.env[key]) return process.env[key];
    if (import.meta.env && (import.meta.env as any)[key]) return (import.meta.env as any)[key];
    return undefined;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL') || getEnv('SUPABASE_URL') || 'https://placeholder.supabase.co';
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY') || getEnv('SUPABASE_ANON_KEY') || 'placeholder';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface DB_Pulse {
  username: string;
  access_key: string;
  view_count: number;
  unique_count: number;
  view_history?: number[]; // Last 7 days
  privacy_mode?: 'public' | 'unique' | 'ghost';
  
  left_color?: string;
  right_color?: string;
  left_text_color?: string;
  right_text_color?: string;
  color?: string; 

  style: 'flat' | 'plastic';
  label: string;
  display_metric: 'views' | 'visitors' | 'carousel';
  min_digits?: number;
  
  left_font_family?: string;
  right_font_family?: string;
  left_is_bold?: boolean;
  left_is_italic?: boolean;
  left_is_underline?: boolean;
  left_is_strikethrough?: boolean;
  right_is_bold?: boolean;
  right_is_italic?: boolean;
  right_is_underline?: boolean;
  right_is_strikethrough?: boolean;
  render_left?: boolean;
  render_right?: boolean;
  left_icon_start?: string;
  left_icon_end?: string;
  right_icon_start?: string;
  right_icon_end?: string;
  owner_anilist_id?: number;
}

export interface TextStyleConfig {
    isBold: boolean;
    isItalic: boolean;
    isUnderline: boolean;
    isStrikethrough: boolean;
    fontFamily: string;
}

export interface PulseSettings {
  leftColor: string;
  rightColor: string;
  leftTextColor: string;
  rightTextColor: string;
  style: 'flat' | 'plastic';
  label: string;
  displayMetric: 'views' | 'visitors' | 'carousel';
  minDigits: number;
  privacyMode: 'public' | 'unique' | 'ghost';
  leftStyle: TextStyleConfig;
  rightStyle: TextStyleConfig;
  renderLeft: boolean;
  renderRight: boolean;
  icons: {
    leftStart?: string;
    leftEnd?: string;
    rightStart?: string;
    rightEnd?: string;
  }
}

export interface PulseData {
  user_id: string;
  view_count: number;
  unique_count: number;
  view_history: number[];
  settings: PulseSettings;
  owner_anilist_id?: number;
  access_key?: string;
}

export const mapRowToPulseData = (row: DB_Pulse): PulseData => ({
  user_id: row.username,
  view_count: row.view_count || 0,
  unique_count: row.unique_count || 0,
  view_history: row.view_history || [12, 19, 3, 5, 2, 3, 7], // Fallback mock for fresh accounts
  owner_anilist_id: row.owner_anilist_id,
  access_key: row.access_key,
  settings: {
    rightColor: row.right_color || row.color || '#3db4f2',
    leftColor: row.left_color || '#555555',
    leftTextColor: row.left_text_color || '#ffffff',
    rightTextColor: row.right_text_color || '#ffffff',
    style: row.style,
    label: row.label,
    displayMetric: row.display_metric || 'views',
    minDigits: row.min_digits || 0,
    privacyMode: row.privacy_mode || 'unique',
    leftStyle: {
        fontFamily: row.left_font_family || 'Verdana',
        isBold: row.left_is_bold || false,
        isItalic: row.left_is_italic || false,
        isUnderline: row.left_is_underline || false,
        isStrikethrough: row.left_is_strikethrough || false
    },
    rightStyle: {
        fontFamily: row.right_font_family || 'Verdana',
        isBold: row.right_is_bold !== false,
        isItalic: row.right_is_italic || false,
        isUnderline: row.right_is_underline || false,
        isStrikethrough: row.right_is_strikethrough || false
    },
    renderLeft: row.render_left !== false,
    renderRight: row.render_right !== false,
    icons: {
      leftStart: row.left_icon_start,
      leftEnd: row.left_icon_end,
      rightStart: row.right_icon_start,
      rightEnd: row.right_icon_end
    }
  }
});
