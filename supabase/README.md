# Supabase Schema & Policies

This file documents the database schema, RPC functions, and Row Level Security (RLS) policies used in this project. It serves as a reference matching `supabase/schema.sql` and `supabase/migrations/20261204_daily_unique_visitors.sql`.

## Table: `pulses`

The `pulses` table stores the configuration and analytics data for each user's profile badge.

### Schema

| Column Name | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `username` | `text` | **Primary Key** | The unique AniList username (or custom name) for the badge. |
| `access_key` | `text` | Unique, Not Null | A randomly generated UUID used to authenticate updates to the badge. |
| `view_count` | `bigint` | Default: `0` | The cumulative total number of times the badge has been viewed. |
| `daily_unique_count` | `bigint` | Default: `0` | Unique visitors counted for the current day in `reset_timezone` (resets daily). |
| `daily_reset_date` | `date` | Default: UTC today | The local calendar date (`YYYY-MM-DD`) of the current `daily_unique_count` window. |
| `reset_timezone` | `text` | Default: `'UTC'` | The badge owner's chosen IANA timezone (e.g. `'UTC'`, `'Asia/Tokyo'`). |
| `owner_anilist_id` | `bigint` | Nullable, Indexed | The AniList ID of the user who created the badge (if logged in). |
| `created_at` | `timestamptz` | Default: `now()` | When the badge was created. |
| `last_updated` | `timestamptz` | Default: `now()` | Automatically updated via trigger whenever the row is modified. |

#### Configuration Fields (Settings)

| Column Name | Type | Description |
| :--- | :--- | :--- |
| `style` | `text` | Badge style (`flat` or `plastic`). |
| `primary_label` | `text` | The text displayed on the left side of the badge (State 1 in Cycle mode). Legacy alias: `label`. |
| `secondary_label` | `text` | The left label displayed for State 2 (`Daily Visitors`) in Cycle mode. Legacy alias: `second_label`. |
| `display_metric` | `text` | What to display on the right (`views`, `visitors` [Daily Visitors], or `cycle`). |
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

### Table: `pulse_visitors`

Stores ephemeral salted SHA-256 IP hashes scoped by `(username, ip_hash, visit_date)` to enforce once-per-day unique visitor counting without storing raw IP addresses.

| Column Name | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | **Primary Key** | Row UUID. |
| `username` | `text` | FK → `pulses(username)` ON DELETE CASCADE | Target badge username. |
| `ip_hash` | `text` | Not Null | Non-reversible SHA-256 hash of `ip + username`. |
| `visit_date` | `date` | Not Null | Local calendar date (`YYYY-MM-DD`) in the badge's `reset_timezone`. |
| `visited_at` | `timestamptz` | Default: `now()` | Timestamp of the visit (used to purge stale rows older than 36 hours). |

### RPC Function: `record_pulse_hit`

- **Signature**: `record_pulse_hit(p_username TEXT, p_ip_hash TEXT, p_local_date DATE)`
- **Security**: `SECURITY DEFINER`, executable only by `service_role`.
- **Behavior**: Locks the badge row, resets `daily_unique_count` to `0` if `daily_reset_date < p_local_date`, deduplicates `(username, ip_hash, p_local_date)`, atomically increments `view_count` (and `daily_unique_count` if new today), refreshes `last_updated`, and purges expired hashes.
- **No External Cron Required**: External midnight cron jobs (e.g. `TRUNCATE TABLE public.pulse_visitors`) must be disabled. Pruning is handled automatically inside `record_pulse_hit` on every hit without interfering with individual badge timezones.

---

## Table: `community_diet`

The `community_diet` table stores aggregated, anonymized genre watch time data for all users who opt-in to contribute to the AniWrapped Community Diet.

### Schema

| Column Name | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `year` | `text` | **Primary Key** | The year of the data (e.g., `'2023'`, `'2024'`, or `'all'`). |
| `genre_data` | `jsonb` | Default: `'{}'` | A JSON object storing the total minutes watched per genre (e.g., `{"Action": 5000, "Comedy": 2000}`). |
| `total_contributors` | `integer` | Default: `0` | The number of users who have contributed to this year's data. |
| `updated_at` | `timestamptz` | Default: `now()` | When the data was last updated. |

### RPC Function: `contribute_to_community_diet`

Since multiple users might contribute to the community diet simultaneously, a Postgres RPC (`SECURITY DEFINER`) safely increments the `genre_data` JSONB object and `total_contributors` count with row-level locking (`FOR UPDATE`).

---

## Row Level Security (RLS) Policies

1. **`pulses` & `pulse_visitors`**: RLS is enabled with **no public `SELECT`/`INSERT`/`UPDATE` policies**. All reads and mutations go exclusively through `/api/pulse` using `SUPABASE_SERVICE_ROLE_KEY`, preventing `access_key` or visitor hash exposure via the public browser anon key.
2. **`community_diet`**: Public `SELECT` is enabled (`Allow public read access to community_diet`), while mutations are restricted to the `contribute_to_community_diet` RPC.
