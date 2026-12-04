# The Pulse Hit Counter & Vector Badge Engine

This document details the **visitor tracking engine, cryptographic IP hashing, privacy-first 24-hour purge, and dynamic SVG badge rendering** operating behind The Pulse (`api/pulse.ts` and `src/services/badge.ts`).

---

## 1. Overview & Embedding

The Pulse enables AniList users to embed live, auto-updating SVG visitor counters directly onto their AniList profile descriptions and Markdown-enabled readmes:
```markdown
[![Profile Views](https://profilepulse-ani.vercel.app/api/pulse/TrackerZero)](https://profilepulse-ani.vercel.app)
```
- **Content-Type**: `image/svg+xml`
- **Cache-Control**: `no-cache, no-store, must-revalidate` (forces AniList/browsers to fetch fresh numbers on every profile load).

---

## 2. Visitor Counting & Cryptographic IP Hashing

### 2.1 View Metric Distinction
- **Total Views (`view_count`)**: Increments on **every** valid HTTP request to the user's badge URL.
- **Unique Visitors (`unique_count`)**: Increments **only once per 24 hours per unique IP address** for that username.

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
1. Client IP is extracted from `x-forwarded-for` or `x-real-ip`.
2. Salted with the target `username`: `hashIp(ip, username)`.
3. Converted to a non-reversible 64-character SHA-256 hexadecimal string.

### 2.3 24-Hour Rolling Purge
- Unique hashes are stored in the `pulse_visitors` table:
  ```sql
  CREATE TABLE public.pulse_visitors (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      username TEXT NOT NULL REFERENCES public.pulses(username) ON DELETE CASCADE,
      ip_hash TEXT NOT NULL,
      visited_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
      UNIQUE(username, ip_hash)
  );
  ```
- **Daily Cleanup**: Visitor hash rows are purged on a rolling 24-hour schedule. The accumulated `unique_count` persists permanently in `pulses`, while the 24-hour hash reset allows subsequent visits on subsequent days to count as new daily uniques.

---

## 3. Dynamic Vector SVG Generation (`src/services/badge.ts`)

Unlike naive badge generators that guess text width using character counts, Profile Pulse measures **true glyph geometry** using `opentype.js` and embedded fonts:

### 3.1 Precise Text Measurement
```typescript
const font = opentype.parse(fontBuffer);
const textWidth = font.getAdvanceWidth(text, fontSize);
```
- Ensures exact badge width regardless of custom font families (`Verdana`, `Courier New`, `Cinzel`, `Orbitron`, `Press Start 2P`, etc.).
- Guarantees zero text truncation or awkward extra padding.

### 3.2 Visual Styles
1. **Flat**: Clean, modern solid split pill with high-contrast text.
2. **Plastic**: Features an overlaid vertical linear gradient specular gloss:
   ```xml
   <linearGradient id="smooth" x2="0" y2="100%">
     <stop offset="0" stop-color="#fff" stop-opacity=".7"/>
     <stop offset=".1" stop-color="#aaa" stop-opacity=".1"/>
     <stop offset=".9" stop-color="#000" stop-opacity=".3"/>
     <stop offset="1" stop-color="#000" stop-opacity=".5"/>
   </linearGradient>
   ```

### 3.3 Animated Cycle Modes
Badges can alternate between two metrics (e.g., `Views: 4,820` and `Visitors: 1,940`) using pure CSS keyframe animations directly inside the SVG payload:
- **Typing**: Text reveals character-by-character with a blinking block cursor.
- **Terminal**: Monospace hacker prompt with command-line execution simulation.
- **Fade**: Smooth cross-fade between metric 1 and metric 2.
- **Slide**: Vertical roll transition.
- **Zoom**: Punchy scale-in pop transition.

---

## 4. Access Keys & Local Persistence

Dynamic Pulses can be created and managed without AniList account login using UUID-based access keys:
- **Creation (`POST /api/pulse`)**: Generates a random UUID `access_key` paired with the target AniList `username`.
- **Authenticated Updates (`PATCH /api/pulse`)**: Configuration edits require the `x-pulse-access-key` HTTP header, verified against the `pulses` table before updating sanitized styling/metric fields.
- **Local Browser Storage**: The active session key (`pulse_access_key`) and a device list of saved `{ username, accessKey, savedAt }` entries (`pulse_saved_tokens`) are persisted in `localStorage`, allowing automatic restoration and quick switching between saved Pulses on the same browser. Clearing application data in Settings wipes all locally stored keys.

