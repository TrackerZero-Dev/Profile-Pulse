import { createClient } from '@supabase/supabase-js';

// Manually augment ImportMeta to include env for Vite
declare global {
  interface ImportMeta {
    env: {
      [key: string]: string | undefined;
      VITE_SUPABASE_URL?: string;
      VITE_SUPABASE_ANON_KEY?: string;
    };
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Supabase Environment Variables are missing! Make sure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.");
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
);

// Database Row Interface
export interface DB_Pulse {
  username: string; // Primary Key
  access_key?: string;
  view_count: number;
  daily_unique_count: number;
  daily_reset_date?: string;
  reset_timezone?: string;
  last_updated?: string;

  // Colors
  left_color?: string;
  right_color?: string;
  left_text_color?: string;
  right_text_color?: string;

  // Legacy fields fallback
  color?: string;

  style: 'flat' | 'plastic';
  primary_label?: string;
  secondary_label?: string;
  label?: string;
  second_label?: string;
  display_metric: 'views' | 'visitors' | 'cycle';
  animation_type?: 'typing' | 'terminal' | 'fade' | 'slide' | 'zoom';
  min_digits?: number;
  cycle_interval?: number;

  // Fonts
  left_font_family?: string;
  right_font_family?: string;

  // Formatting Booleans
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

  // Icons (Slugs)
  left_icon_start?: string;
  left_icon_end?: string;
  right_icon_start?: string;
  right_icon_end?: string;

  owner_anilist_id?: number;
  created_at?: string;
}

// App State Interface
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
  primaryLabel: string;
  secondaryLabel: string;
  label: string;
  secondLabel: string;
  displayMetric: 'views' | 'visitors' | 'cycle';
  animationType: 'typing' | 'terminal' | 'fade' | 'slide' | 'zoom';
  minDigits: number;
  cycleInterval: number;
  resetTimezone: string;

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
  daily_unique_count: number;
  daily_reset_date?: string;
  last_updated?: string;
  settings: PulseSettings;
  owner_anilist_id?: number;
  access_key?: string;
}

export const getLocalDateString = (timeZone: string = 'UTC'): string => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  }
};

export const getEffectiveDailyCount = (
  dailyCount: number | undefined,
  dailyResetDate?: string,
  resetTimezone: string = 'UTC'
): number => {
  if (!dailyCount) return 0;
  if (!dailyResetDate) return dailyCount;
  const today = getLocalDateString(resetTimezone);
  return dailyResetDate < today ? 0 : dailyCount;
};

// Helper to map DB row to App State
export const mapRowToPulseData = (row: DB_Pulse): PulseData => {
  const resetTimezone = row.reset_timezone || 'UTC';
  const primaryLabel = row.primary_label ?? row.label ?? 'Profile Views';
  const secondaryLabel = row.secondary_label ?? row.second_label ?? 'Daily Visitors';

  return {
    user_id: row.username,
    view_count: row.view_count || 0,
    daily_unique_count: getEffectiveDailyCount(row.daily_unique_count, row.daily_reset_date, resetTimezone),
    daily_reset_date: row.daily_reset_date,
    last_updated: row.last_updated,
    owner_anilist_id: row.owner_anilist_id,
    access_key: row.access_key,
    settings: {
      // Colors
      rightColor: row.right_color || row.color || '#3db4f2',
      leftColor: row.left_color || '#555555',
      leftTextColor: row.left_text_color || '#ffffff',
      rightTextColor: row.right_text_color || '#ffffff',
      style: row.style,
      primaryLabel,
      secondaryLabel,
      label: primaryLabel,
      secondLabel: secondaryLabel,
      displayMetric: row.display_metric || 'views',
      animationType: row.animation_type || 'typing',
      minDigits: row.min_digits || 0,
      cycleInterval: row.cycle_interval || 5,
      resetTimezone,

      leftStyle: {
          fontFamily: row.left_font_family || 'Verdana',
          isBold: row.left_is_bold || false,
          isItalic: row.left_is_italic || false,
          isUnderline: row.left_is_underline || false,
          isStrikethrough: row.left_is_strikethrough || false
      },
      rightStyle: {
          fontFamily: row.right_font_family || 'Verdana',
          isBold: row.right_is_bold !== false, // Default true for right side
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
  };
};