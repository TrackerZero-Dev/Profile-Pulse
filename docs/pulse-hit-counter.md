# The Pulse Hit Counter & Vector Badge Engine

This document details the **daily unique visitor tracking engine, cryptographic IP hashing, timezone-aware midnight reset, atomic Postgres RPC, and dynamic SVG badge rendering** operating behind The Pulse (`api/pulse.ts`, `src/services/badge.ts`, and `src/services/icons.ts`).

---

## 1. Overview & Embedding

The Pulse enables AniList users to embed live, auto-updating SVG visitor counters directly onto their AniList profile descriptions and Markdown-enabled readmes:
```markdown
[![Profile Views](https://profilepulse-ani.vercel.app/api/pulse/TrackerZero)](https://profilepulse-ani.vercel.app)
```
- **Content-Type**: `image/svg+xml`
- **Dynamic Counter Caching**: `no-cache, no-store, must-revalidate` (forces AniList/browsers to fetch fresh counts on every profile load; `HEAD` requests return headers without incrementing counts).
- **Static Badge Caching**: `public, max-age=3600, s-maxage=86400` (static parameter-only badges are CDN-cacheable).

---

## 2. Visitor Counting & Cryptographic IP Hashing

### 2.1 View Metric Distinction
- **Total Views (`view_count`)**: Cumulative count that increments on **every** valid `GET` request to the user's badge URL.
- **Daily Visitors (`daily_unique_count`)**: Counts unique IP addresses **for the current calendar day** in the badge owner's configured `reset_timezone` (any valid IANA timezone, defaulting to `UTC`). Resets lazily to `0` on the first hit after midnight in that timezone.

### 2.2 Salted SHA-256 Hashing
To respect user privacy, raw IP addresses are **never** logged to the database or stored in plaintext:
```typescript
async function hashIp(ip: string, salt: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(ip + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
```
1. Client IP is extracted and trimmed from `x-forwarded-for` or `x-real-ip`.
2. Salted with the target `username`: `hashIp(ip, username)`.
3. Converted to a non-reversible 64-character SHA-256 hexadecimal string.

### 2.3 Atomic Daily Reset & Hash Cleanup (`record_pulse_hit`)
- Daily visitor hashes are deduplicated per `(username, ip_hash, visit_date)` in `public.pulse_visitors`:
  ```sql
  CREATE TABLE public.pulse_visitors (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      username TEXT NOT NULL REFERENCES public.pulses(username) ON DELETE CASCADE,
      ip_hash TEXT NOT NULL,
      visit_date DATE NOT NULL DEFAULT (timezone('utc', now())::date),
      visited_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
      UNIQUE(username, ip_hash, visit_date)
  );
  ```
- **Atomic RPC (`record_pulse_hit`)**: On each dynamic `GET`, `api/pulse.ts` computes the current `YYYY-MM-DD` date in the badge's `reset_timezone` and calls `record_pulse_hit(p_username, p_ip_hash, p_local_date)`:
  1. Locks the user's `pulses` row (`FOR UPDATE`) to prevent midnight rollover race conditions.
  2. Resets `daily_unique_count = 0` and updates `daily_reset_date` if `daily_reset_date < p_local_date`.
  3. Attempts `INSERT INTO pulse_visitors (username, ip_hash, visit_date) ON CONFLICT DO NOTHING`.
  4. Increments `view_count` (always), `daily_unique_count` (if the visitor is new today), and refreshes `last_updated`.
  5. Deletes prior-day hashes for that user (`visit_date < p_local_date`) and any stale hashes older than 36 hours.
- **No External Cron Needed**: Do not run a global `TRUNCATE TABLE public.pulse_visitors;` cron. Pruning is fully autonomous and timezone-safe within `record_pulse_hit`.

---

## 3. Dynamic Vector SVG Generation (`src/services/badge.ts`)

Unlike naive badge generators that guess text width using character counts, Profile Pulse measures **true glyph geometry** using `opentype.js` and embedded fonts:

### 3.1 Precise Text Measurement & XML Safety
```typescript
const font = opentype.parse(fontBuffer);
const textWidth = font.getAdvanceWidth(text, fontSize);
```
- Ensures exact badge width regardless of custom font families (`Verdana`, `Courier New`, `Cinzel`, `Orbitron`, `Press Start 2P`, etc.).
- All rendered labels, counts, colors, and font attributes are XML-escaped (`&`, `<`, `>`, `"`, `'`), and plastic gradient/mask IDs are scoped uniquely per render (`pp-grad-*` / `pp-mask-*`) so multiple badges never collide on the same profile page.
- Icon slugs are validated against `[a-z0-9-]+` and fetched from Simple Icons with strict request timeouts.

### 3.2 Visual Styles
1. **Flat**: Clean, modern solid split pill with high-contrast text.
2. **Plastic**: Features an overlaid vertical linear gradient specular gloss with rounded clip mask.

### 3.3 Animated Cycle Modes
Badges can alternate between two metrics (Total Views and Daily Visitors, with customizable State 1 `primary_label` and State 2 `secondary_label` defaulting to `'Daily Visitors'`) using pure CSS keyframe animations directly inside the SVG payload:
- **Typing**: Text reveals character-by-character with a blinking block cursor.
- **Terminal**: Monospace hacker prompt with command-line execution simulation.
- **Fade**: Smooth cross-fade between metric 1 and metric 2.
- **Slide**: Vertical roll transition.
- **Zoom**: Punchy scale-in pop transition.

---

## 4. Access Keys, Security & Local Persistence

Dynamic Pulses can be created and managed without AniList account login using UUID-based access keys:
- **Creation (`POST /api/pulse`)**: Generates a random UUID `access_key` paired with the trimmed AniList `username` and optional `reset_timezone`.
- **Authenticated Updates (`PATCH /api/pulse`)**: Configuration edits require the `x-pulse-access-key` HTTP header, verified against the `pulses` table before updating validated styling, metric, and IANA `reset_timezone` fields (refreshing `last_updated`).
- **Private Key Protection**: Public JSON lookups by `username` or `owner_id` strictly omit `access_key`, and database RLS restricts `pulses` and `pulse_visitors` reads/writes to the server-side `SUPABASE_SERVICE_ROLE_KEY`.
- **Local Browser Storage**: The active session key (`pulse_access_key`) and a device list of saved `{ username, accessKey, savedAt }` entries (`pulse_saved_tokens`) are persisted in `localStorage`, allowing automatic restoration and quick switching between saved Pulses on the same browser. Clearing application data in Settings wipes all locally stored keys.
