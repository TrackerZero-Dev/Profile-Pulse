-- Supabase Schema for Profile Pulse
-- Run this in your Supabase SQL Editor for a fresh setup.

-- 1. Create the `pulses` table (Primary Key: username)
CREATE TABLE IF NOT EXISTS public.pulses (
    username TEXT PRIMARY KEY,
    access_key TEXT NOT NULL UNIQUE,
    view_count BIGINT NOT NULL DEFAULT 0,
    daily_unique_count BIGINT NOT NULL DEFAULT 0,
    daily_reset_date DATE NOT NULL DEFAULT (timezone('utc', now())::date),
    reset_timezone TEXT NOT NULL DEFAULT 'UTC',

    -- Legacy color field (optional, kept for backwards compatibility)
    color TEXT,

    -- Colors
    left_color TEXT DEFAULT '#555555',
    right_color TEXT DEFAULT '#3db4f2',
    left_text_color TEXT DEFAULT '#ffffff',
    right_text_color TEXT DEFAULT '#ffffff',

    -- Display Settings
    style TEXT DEFAULT 'flat',
    primary_label TEXT DEFAULT 'Profile Views',
    secondary_label TEXT DEFAULT 'Daily Visitors',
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pulses_owner_anilist_id ON public.pulses(owner_anilist_id);

-- Automatically refresh `last_updated` on row updates
CREATE OR REPLACE FUNCTION public.update_pulses_last_updated()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = timezone('utc', now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pulses_last_updated ON public.pulses;
CREATE TRIGGER trg_pulses_last_updated
BEFORE UPDATE ON public.pulses
FOR EACH ROW
EXECUTE FUNCTION public.update_pulses_last_updated();

-- 2. Create the `pulse_visitors` table (for daily unique visitor deduplication)
CREATE TABLE IF NOT EXISTS public.pulse_visitors (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username TEXT NOT NULL REFERENCES public.pulses(username) ON DELETE CASCADE,
    ip_hash TEXT NOT NULL,
    visit_date DATE NOT NULL DEFAULT (timezone('utc', now())::date),
    visited_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    UNIQUE(username, ip_hash, visit_date)
);

CREATE INDEX IF NOT EXISTS idx_pulse_visitors_visit_date ON public.pulse_visitors(visit_date);

-- 3. Atomic RPC for recording badge hits with lazy timezone-aware daily reset
CREATE OR REPLACE FUNCTION public.record_pulse_hit(
    p_username TEXT,
    p_ip_hash TEXT,
    p_local_date DATE DEFAULT (timezone('utc', now())::date)
)
RETURNS TABLE (
    view_count BIGINT,
    daily_unique_count BIGINT,
    daily_reset_date DATE,
    is_new_unique BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_views BIGINT;
    v_daily BIGINT;
    v_reset_date DATE;
    v_inserted_id UUID;
    v_is_new BOOLEAN := false;
BEGIN
    SELECT p.view_count, p.daily_unique_count, p.daily_reset_date
    INTO v_views, v_daily, v_reset_date
    FROM public.pulses p
    WHERE p.username = p_username
    FOR UPDATE;

    IF NOT FOUND THEN
        view_count := 0;
        daily_unique_count := 0;
        daily_reset_date := p_local_date;
        is_new_unique := false;
        RETURN NEXT;
        RETURN;
    END IF;

    IF v_reset_date IS NULL OR v_reset_date < p_local_date THEN
        v_daily := 0;
        v_reset_date := p_local_date;
    END IF;

    INSERT INTO public.pulse_visitors (username, ip_hash, visit_date)
    VALUES (p_username, p_ip_hash, p_local_date)
    ON CONFLICT (username, ip_hash, visit_date) DO NOTHING
    RETURNING id INTO v_inserted_id;

    IF v_inserted_id IS NOT NULL THEN
        v_is_new := true;
        v_daily := COALESCE(v_daily, 0) + 1;
    END IF;

    v_views := COALESCE(v_views, 0) + 1;

    UPDATE public.pulses
    SET view_count = v_views,
        daily_unique_count = COALESCE(v_daily, 0),
        daily_reset_date = v_reset_date,
        last_updated = timezone('utc', now())
    WHERE username = p_username;

    -- Remove expired visitor hashes for this user and any stale rows older than 36h
    DELETE FROM public.pulse_visitors
    WHERE (username = p_username AND visit_date < p_local_date)
       OR visited_at < (timezone('utc', now()) - INTERVAL '36 hours');

    RETURN QUERY SELECT v_views, COALESCE(v_daily, 0), v_reset_date, v_is_new;
END;
$$;

REVOKE ALL ON FUNCTION public.record_pulse_hit(TEXT, TEXT, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_pulse_hit(TEXT, TEXT, DATE) TO service_role;

-- 4. Row Level Security (RLS) Policies
-- All `pulses` and `pulse_visitors` reads/writes go through the server `/api/pulse` handler
-- using SUPABASE_SERVICE_ROLE_KEY so private `access_key` values and visitor hashes stay server-only.
ALTER TABLE public.pulses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pulse_visitors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to pulses" ON public.pulses;
DROP POLICY IF EXISTS "Allow public read access to pulse_visitors" ON public.pulse_visitors;

-- 5. Create the `community_diet` table
CREATE TABLE IF NOT EXISTS public.community_diet (
    year TEXT PRIMARY KEY, -- 'all' or specific year like '2023'
    genre_data JSONB DEFAULT '{}'::jsonb,
    total_contributors INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 6. Create an RPC function to safely increment genre data
CREATE OR REPLACE FUNCTION contribute_to_community_diet(p_year TEXT, p_genre_data JSONB)
RETURNS void AS $$
DECLARE
    v_current_data JSONB;
    v_new_data JSONB;
    v_key TEXT;
    v_val NUMERIC;
BEGIN
    SELECT genre_data INTO v_current_data FROM community_diet WHERE year = p_year FOR UPDATE;

    IF NOT FOUND THEN
        INSERT INTO community_diet (year, genre_data, total_contributors)
        VALUES (p_year, p_genre_data, 1);
    ELSE
        v_new_data := v_current_data;

        FOR v_key, v_val IN SELECT * FROM jsonb_each_text(p_genre_data)
        LOOP
            v_new_data := jsonb_set(
                v_new_data,
                ARRAY[v_key],
                to_jsonb(COALESCE((v_new_data->>v_key)::NUMERIC, 0) + v_val)
            );
        END LOOP;

        UPDATE community_diet
        SET genre_data = v_new_data,
            total_contributors = total_contributors + 1,
            updated_at = timezone('utc', now())
        WHERE year = p_year;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS on community_diet
ALTER TABLE public.community_diet ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public read access to community_diet
DROP POLICY IF EXISTS "Allow public read access to community_diet" ON public.community_diet;
DROP POLICY IF EXISTS "Allow public read" ON public.community_diet;
CREATE POLICY "Allow public read"
ON public.community_diet FOR SELECT
TO anon, authenticated
USING (true);
