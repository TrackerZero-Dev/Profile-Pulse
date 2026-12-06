# Community Media Diet Architecture & Radar Math

This document explains how Profile Pulse calculates the **Media Diet radar chart**, aggregates anonymous watch time distributions across the community, and contrasts personal viewing habits with global anime landscape benchmarks.

---

## 1. Concept: Personal vs. Community Diet

Anime fans rarely watch genres in isolation. While one viewer may dedicate 60% of their time to **Romance** and **Slice of Life**, the broader community may lean heavily into **Action** and **Comedy**.

The **Media Diet** card overlays:
1. **You** (Cyan/Accent polygon): The percentage of your watch time spent in each genre.
2. **Community Diet** (Faint backdrop polygon): The normalized percentage of watch time across community benchmarks for that timeframe.

---

## 2. Baseline Distribution (`GLOBAL_GENRE_DISTRIBUTION`)

When viewing all-time records or current-year profiles where community contributions are compiling, Profile Pulse applies empirical genre distribution baselines derived strictly from the Kaggle dataset `calebmwelsh/anilist-anime-dataset`:

| Genre | Community Percentage | Genre | Community Percentage |
| :--- | :---: | :--- | :---: |
| **Action** | 17.18% | **Psychological** | 2.17% |
| **Comedy** | 14.28% | **Ecchi** | 1.75% |
| **Adventure** | 12.96% | **Sports** | 1.59% |
| **Fantasy** | 12.43% | **Thriller** | 1.08% |
| **Drama** | 11.29% | **Horror** | 0.74% |
| **Supernatural** | 7.57% | **Mecha** | 0.67% |
| **Romance** | 4.98% | **Music** | 0.50% |
| **Slice of Life** | 4.26% | **Mahou Shoujo** | 0.23% |
| **Sci-Fi** | 3.58% | **Hentai** | 0.09% |
| **Mystery** | 2.66% | — | — |

---

## 3. Supabase Community Aggregation

Users can opt in to contribute their anonymous genre watch times to the collective pool.

### 3.1 Database Schema (`community_diet` table)
```sql
CREATE TABLE public.community_diet (
    year TEXT PRIMARY KEY,               -- e.g. '2025', '2026', or 'all'
    genre_data JSONB DEFAULT '{}'::jsonb, -- JSON map of genre -> cumulative minutes
    total_contributors INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);
```

### 3.2 Atomic Merge Function (`contribute_to_community_diet`)
Contributions are merged atomically in PostgreSQL using row-level locking (`FOR UPDATE`) to prevent race conditions:
```sql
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
            updated_at = timezone('utc'::text, now())
        WHERE year = p_year;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 4. Radar Chart Geometry & SVG Rendering

The radar chart in Template 1 is rendered inside a clean 100 x 100 coordinate space with viewBox `-10 -10 120 120`.

### 4.1 Coordinate Mathematics
- **Center**: (x_0, y_0) = (50, 50)
- **Concentric Circles**: Radii at 10, 20, 30, and 40 coordinate units.
- **Radial Angles**:
  `theta_i = (2 * pi * i / N) - (pi / 2)`
  *(Starts directly at the top vertical axis and rotates clockwise).*
- **Point Projection**:
  `x_i = 50 + r_i * cos(theta_i)`, `y_i = 50 + r_i * sin(theta_i)`
- **Label Positions**: Positioned at r = 48 (slightly outside the outermost circle r = 40).

### 4.2 Layered Alpha & SVG Masking
To prevent muddy visual overlaps where both user and community diet polygons occupy the same genre slice, Template 1 utilizes an SVG `<mask id="community-mask">`:
```xml
<defs>
  <mask id="community-mask">
    <rect x="-10" y="-10" width="120" height="120" fill="white" />
    <polygon points="...anilistRadarPoints" fill="black" />
  </mask>
</defs>
<polygon points="...anilistRadarPoints" fill="white" opacity="0.1" />
<polygon points="...userRadarPoints" fill="accent" opacity="0.3" mask="url(#community-mask)" />
<polygon points="...userRadarPoints" fill="none" stroke="accent" stroke-width="1.5" />
```
This guarantees crisp, vibrant visual separation on both light and dark themes.
