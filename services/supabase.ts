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
  // New granular fields
  left_color?: string;
  right_color?: string;
  left_text_color?: string;
  right_text_color?: string;
  padding_x?: number;
  
  style: 'flat' | 'plastic';
  label: string;
  display_metric: 'views' | 'visitors';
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
    // Default to existing color if specific right_color is missing
    rightColor: row.right_color || row.color || '#3db4f2',
    leftColor: row.left_color || '#555555',
    leftTextColor: row.left_text_color || '#ffffff',
    rightTextColor: row.right_text_color || '#ffffff',
    paddingX: row.padding_x || 0,
    style: row.style,
    label: row.label,
    displayMetric: row.display_metric || 'views'
  }
});