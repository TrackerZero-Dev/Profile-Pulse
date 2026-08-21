# Supabase Schema & Policies

This file documents the database schema and Row Level Security (RLS) policies used in this project. It serves as a reference to avoid misconceptions about the database structure.

## Table: `pulses`

The `pulses` table stores the configuration and analytics data for each user's profile badge.

### Schema

| Column Name | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `username` | `text` | **Primary Key** | The unique Anilist username (or custom name) for the badge. |
| `access_key` | `uuid` / `text` | Unique, Not Null | A randomly generated UUID used to authenticate updates to the badge. |
| `view_count` | `integer` | Default: `0` | The total number of times the badge has been viewed. |
| `unique_count` | `integer` | Default: `0` | The number of unique visitors (tracked via IP hashing). |
| `owner_anilist_id` | `integer` | Nullable | The Anilist ID of the user who created the badge (if logged in). |
| `created_at` | `timestamp` | Default: `now()` | When the badge was created. |
| `last_updated` | `timestamp` | Default: `now()` | When the badge was last updated. |

#### Configuration Fields (Settings)

| Column Name | Type | Description |
| :--- | :--- | :--- |
| `style` | `text` | Badge style (`flat` or `plastic`). |
| `label` | `text` | The text displayed on the left side of the badge. |
| `display_metric` | `text` | What to display on the right (`views`, `visitors`, or `cycle`). |
| `animation_type` | `text` | The animation style (`typing`, `terminal`, `fade`, `slide`, `zoom`). |
| `min_digits` | `integer` | Minimum number of digits to display (pads with zeros). |
| `cycle_interval` | `integer` | Time in seconds between cycles (if `display_metric` is `cycle`). |
| `left_color` | `text` | Background color for the left side. |
| `right_color` | `text` | Background color for the right side. |
| `color` | `text` | Legacy fallback for `right_color`. |
| `left_text_color` | `text` | Text color for the left side. |
| `right_text_color`| `text` | Text color for the right side. |
| `left_font_family`| `text` | Font family for the left side. |
| `right_font_family`| `text`| Font family for the right side. |
| `left_is_bold` | `boolean` | Bold formatting for the left side. |
| `left_is_italic` | `boolean` | Italic formatting for the left side. |
| `left_is_underline`| `boolean` | Underline formatting for the left side. |
| `left_is_strikethrough`| `boolean`| Strikethrough formatting for the left side. |
| `right_is_bold` | `boolean` | Bold formatting for the right side. |
| `right_is_italic` | `boolean` | Italic formatting for the right side. |
| `right_is_underline`| `boolean` | Underline formatting for the right side. |
| `right_is_strikethrough`| `boolean`| Strikethrough formatting for the right side. |
| `render_left` | `boolean` | Whether to render the left side of the badge. |
| `render_right` | `boolean` | Whether to render the right side of the badge. |
| `left_icon_start` | `text` | Slug for the icon at the start of the left side. |
| `left_icon_end` | `text` | Slug for the icon at the end of the left side. |
| `right_icon_start`| `text` | Slug for the icon at the start of the right side. |
| `right_icon_end` | `text` | Slug for the icon at the end of the right side. |

### Important Notes & Misconceptions

1. **No `id` Column:** The `pulses` table does **not** have a standard auto-incrementing `id` column. The primary key is `username`.
2. **Authentication:** Updates to a badge are authenticated using the `access_key` column, not by checking an `id`. The `access_key` is passed via the `x-pulse-access-key` header in `PATCH` requests.
3. **Tracking:** Unique visitors are tracked by hashing the visitor's IP address with a salt and storing it in a separate table (or handling it via Edge Functions depending on the implementation).

## Table: `community_diet`

The `community_diet` table stores aggregated, anonymized genre watch time data for all users who opt-in to contribute to the AniWrapped Community Diet.

### Schema

| Column Name | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `year` | `text` | **Primary Key** | The year of the data (e.g., `'2023'`, `'2024'`, or `'all'`). |
| `genre_data` | `jsonb` | Default: `'{}` | A JSON object storing the total minutes watched per genre (e.g., `{"Action": 5000, "Comedy": 2000}`). |
| `total_contributors` | `integer` | Default: `0` | The number of users who have contributed to this year's data. |
| `updated_at` | `timestamp` | Default: `now()` | When the data was last updated. |

### RPC Function: `contribute_to_community_diet`

Since multiple users might contribute to the community diet simultaneously, we use a Postgres RPC (Remote Procedure Call) function to safely increment the `genre_data` JSONB object and `total_contributors` count.

*   **Function Name:** `contribute_to_community_diet`
*   **Arguments:** `p_year` (text), `p_genre_data` (jsonb)
*   **Security:** `SECURITY DEFINER` (runs with the privileges of the user who created it, allowing it to bypass RLS for the specific update logic).

### Row Level Security (RLS) Policies

1. **Enable Read Access for Everyone:**
   - The community diet data needs to be publicly readable so the frontend can fetch the global averages.
   - `CREATE POLICY "Allow public read access to community_diet" ON community_diet FOR SELECT USING (true);`

2. **No Direct Insert/Update Access:**
   - To prevent malicious users from overwriting the entire `genre_data` object or manipulating the `total_contributors` count, direct `INSERT` and `UPDATE` access is **disabled** via RLS.
   - Instead, users must call the `contribute_to_community_diet` RPC function, which safely merges their contribution into the existing data.

---

### Row Level Security (RLS) Policies (Pulses)

*Note: The application currently uses the Supabase Service Role Key (or Anon Key with disabled RLS) in the Edge API routes (`/api/pulse.tsx`) to bypass RLS for server-side operations. If RLS is enabled in the future, the following policies should be applied:*

1. **Enable Read Access for Everyone:**
   - Badges need to be publicly viewable.
   - `CREATE POLICY "Allow public read access" ON pulses FOR SELECT USING (true);`

2. **Enable Insert Access for Everyone:**
   - Anyone can create a new badge.
   - `CREATE POLICY "Allow public insert access" ON pulses FOR INSERT WITH CHECK (true);`

3. **Enable Update Access via Access Key:**
   - Updates should only be allowed if the user knows the `access_key`.
   - *Since RLS cannot easily check headers directly, updates are handled securely via the `/api/pulse` Edge Function which verifies the `access_key` before performing the update using the Service Role Key.*
