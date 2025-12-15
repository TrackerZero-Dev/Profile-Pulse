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
  access_key: string;
  view_count: number;
  unique_count: number;
  // Legacy field
  color: string; 
  // Colors
  left_color?: string;
  right_color?: string;
  left_text_color?: string;
  right_text_color?: string;
  padding_x?: number;
  
  style: 'flat' | 'plastic';
  label: string;
  display_metric: 'views' | 'visitors';
  
  // Font & Layout Options
  left_font_family?: string;
  right_font_family?: string;
  left_font_size?: number;
  right_font_size?: number;
  left_font_weight?: string;
  right_font_weight?: string;
  left_text_align?: 'left' | 'center' | 'right';
  right_text_align?: 'left' | 'center' | 'right';
  render_left?: boolean;
  render_right?: boolean;

  owner_anilist_id?: number;
  created_at?: string;
}

// App State Interface
export interface PulseSettings {
  leftColor: string;
  rightColor: string;
  leftTextColor: string;
  rightTextColor: string;
  paddingX: number;
  style: 'flat' | 'plastic';
  label: string;
  displayMetric: 'views' | 'visitors';
  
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

export interface PulseData {
  user_id: string;
  view_count: number;
  unique_count: number;
  settings: PulseSettings;
  owner_anilist_id?: number;
  access_key?: string;
}

// Helper to map DB row to App State
export const mapRowToPulseData = (row: DB_Pulse): PulseData => ({
  user_id: row.username,
  view_count: row.view_count || 0,
  unique_count: row.unique_count || 0,
  owner_anilist_id: row.owner_anilist_id,
  access_key: row.access_key,
  settings: {
    // Colors
    rightColor: row.right_color || row.color || '#3db4f2',
    leftColor: row.left_color || '#555555',
    leftTextColor: row.left_text_color || '#ffffff',
    rightTextColor: row.right_text_color || '#ffffff',
    paddingX: row.padding_x || 0,
    style: row.style,
    label: row.label,
    displayMetric: row.display_metric || 'views',

    // New Font/Layout Defaults
    leftFontFamily: row.left_font_family || 'Verdana, Geneva, sans-serif',
    rightFontFamily: row.right_font_family || 'Verdana, Geneva, sans-serif',
    leftFontSize: row.left_font_size || 11,
    rightFontSize: row.right_font_size || 11,
    leftFontWeight: row.left_font_weight || 'normal',
    rightFontWeight: row.right_font_weight || 'bold',
    leftTextAlign: (row.left_text_align as any) || 'center',
    rightTextAlign: (row.right_text_align as any) || 'center',
    renderLeft: row.render_left !== false, // Default true
    renderRight: row.render_right !== false, // Default true
  }
});