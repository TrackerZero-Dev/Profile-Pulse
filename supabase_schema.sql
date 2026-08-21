-- Supabase Schema for Profile Pulse
-- Run this in your Supabase SQL Editor

-- 1. Create the `pulses` table
CREATE TABLE IF NOT EXISTS public.pulses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    access_key TEXT NOT NULL UNIQUE,
    view_count BIGINT DEFAULT 0,
    unique_count BIGINT DEFAULT 0,
    
    -- Legacy color field (optional, kept for backwards compatibility)
    color TEXT,
    
    -- Colors
    left_color TEXT DEFAULT '#555555',
    right_color TEXT DEFAULT '#3db4f2',
    left_text_color TEXT DEFAULT '#ffffff',
    right_text_color TEXT DEFAULT '#ffffff',
    
    -- Display Settings
    style TEXT DEFAULT 'flat',
    label TEXT DEFAULT 'Profile Views',
    display_metric TEXT DEFAULT 'views',
    animation_type TEXT DEFAULT 'typing',
    min_digits INTEGER DEFAULT 0,
    cycle_interval INTEGER DEFAULT 5,
    
    -- Fonts
    left_font_family TEXT DEFAULT 'Verdana',
    right_font_family TEXT DEFAULT 'Verdana',
    
    -- Formatting Booleans
    left_is_bold BOOLEAN DEFAULT false,
    left_is_italic BOOLEAN DEFAULT false,
    left_is_underline BOOLEAN DEFAULT false,
    left_is_strikethrough BOOLEAN DEFAULT false,
    
    right_is_bold BOOLEAN DEFAULT true,
    right_is_italic BOOLEAN DEFAULT false,
    right_is_underline BOOLEAN DEFAULT false,
    right_is_strikethrough BOOLEAN DEFAULT false,
    
    render_left BOOLEAN DEFAULT true,
    render_right BOOLEAN DEFAULT true,
    
    -- Icons (Slugs)
    left_icon_start TEXT,
    left_icon_end TEXT,
    right_icon_start TEXT,
    right_icon_end TEXT,
    
    owner_anilist_id BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create the `pulse_visitors` table (for unique views tracking)
CREATE TABLE IF NOT EXISTS public.pulse_visitors (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username TEXT NOT NULL REFERENCES public.pulses(username) ON DELETE CASCADE,
    ip_hash TEXT NOT NULL,
    visited_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(username, ip_hash)
);

-- 3. Row Level Security (RLS) Policies

-- Enable RLS on both tables
ALTER TABLE public.pulses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pulse_visitors ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public read access to pulses (needed for generating badges)
CREATE POLICY "Allow public read access to pulses" 
ON public.pulses FOR SELECT 
USING (true);

-- Policy: Allow public read access to pulse_visitors (needed for unique view checks)
CREATE POLICY "Allow public read access to pulse_visitors" 
ON public.pulse_visitors FOR SELECT 
USING (true);

-- Note: Inserts and Updates are handled by the Vercel Edge Function (/api/pulse)
-- which uses the SUPABASE_SERVICE_ROLE_KEY to safely bypass RLS.
-- Therefore, we DO NOT need to allow public inserts/updates here.
-- This prevents malicious users from updating view counts directly from the browser.

-- (Optional) If you want to allow authenticated users to manage their own pulses directly from the frontend:
-- CREATE POLICY "Users can update their own pulses"
-- ON public.pulses FOR UPDATE
-- USING (auth.uid() = owner_anilist_id::text::uuid); -- (Requires Supabase Auth integration)

-- 4. Create the `community_diet` table
CREATE TABLE IF NOT EXISTS public.community_diet (
    year TEXT PRIMARY KEY, -- 'all' or specific year like '2023'
    genre_data JSONB DEFAULT '{}'::jsonb,
    total_contributors INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 5. Create an RPC function to safely increment genre data
CREATE OR REPLACE FUNCTION contribute_to_community_diet(p_year TEXT, p_genre_data JSONB)
RETURNS void AS $$
DECLARE
    v_current_data JSONB;
    v_new_data JSONB;
    v_key TEXT;
    v_val NUMERIC;
BEGIN
    -- Try to select the existing row and lock it for update
    SELECT genre_data INTO v_current_data FROM community_diet WHERE year = p_year FOR UPDATE;

    IF NOT FOUND THEN
        -- If it doesn't exist, insert it
        INSERT INTO community_diet (year, genre_data, total_contributors)
        VALUES (p_year, p_genre_data, 1);
    ELSE
        -- If it exists, merge the data
        v_new_data := v_current_data;
        
        FOR v_key, v_val IN SELECT * FROM jsonb_each_text(p_genre_data)
        LOOP
            v_new_data := jsonb_set(
                v_new_data,
                ARRAY[v_key],
                to_jsonb(COALESCE((v_new_data->>v_key)::NUMERIC, 0) + v_val)
            );
        END LOOP;

        -- Update the row with the merged data
        UPDATE community_diet
        SET genre_data = v_new_data,
            total_contributors = total_contributors + 1,
            updated_at = timezone('utc'::text, now())
        WHERE year = p_year;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS on community_diet
ALTER TABLE public.community_diet ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public read access to community_diet
CREATE POLICY "Allow public read access to community_diet" 
ON public.community_diet FOR SELECT 
USING (true);

-- Note: Inserts and Updates to community_diet are handled by the SECURITY DEFINER RPC function `contribute_to_community_diet`.
-- This allows users to increment the data without having direct INSERT/UPDATE access to the table, preventing malicious overwrites.
