import { createClient } from '@supabase/supabase-js';

// TODO: REPLACE THESE WITH YOUR ACTUAL SUPABASE KEYS
// You can find these in Project Settings -> API
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface PulseSettings {
  color: string;
  style: 'flat' | 'plastic';
  label: string;
}

export interface PulseData {
  user_id: string;
  view_count: number;
  settings: PulseSettings;
  owner_anilist_id?: number;
}
