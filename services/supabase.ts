import { createClient } from '@supabase/supabase-js';

// Manually augment ImportMeta to include env for Vite, fixing missing type definition errors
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

// Use placeholders if keys are missing to prevent immediate crash (white screen)
// The app will still fail to fetch data, but the UI will render.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder'
);

// Database Row Interface (Flat structure matching the table)
export interface DB_Pulse {
  username: string; // Primary Key
  access_key: string;
  view_count: number;
  unique_count: number;
  color: string;
  style: 'flat' | 'plastic';
  label: string;
  display_metric: 'views' | 'visitors';
  owner_anilist_id?: number;
  created_at?: string;
}

// App State Interface
export interface PulseSettings {
  color: string;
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
  access_key?: string; // Only available if user has permission
}

// Helper to map DB row to App State
export const mapRowToPulseData = (row: DB_Pulse): PulseData => ({
  user_id: row.username,
  view_count: row.view_count || 0,
  unique_count: row.unique_count || 0,
  owner_anilist_id: row.owner_anilist_id,
  access_key: row.access_key,
  settings: {
    color: row.color,
    style: row.style,
    label: row.label,
    displayMetric: row.display_metric || 'views'
  }
});