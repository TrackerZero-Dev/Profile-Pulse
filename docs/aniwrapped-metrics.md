# AniWrapped Metrics & Calculation Reference

This document outlines the **exact algorithms, mathematical formulas, and data normalization rules** used to compute every field in `WrappedStats` (`src/services/wrappedStats.ts` and `src/workers/wrappedWorker.ts`).

---

## 1. Data Cleaning & Preparation

### 1.1 Media Entry Deduplication
AniList allows users to create custom lists (e.g., "Favorites", "Rewatching"), meaning the same anime or manga ID can appear multiple times in the raw list payload.
- **Rule**: Entries are deduplicated into a unique `Map<number, MediaListEntry>` keyed by `entry.media.id`.
- **Precedence Order**:
  1. Non-`PLANNING` entries always take precedence over `PLANNING` entries.
  2. If status is equal, entries with higher progress (`entry.progress > 0`) take precedence.
  3. If progress is equal, entries with a score (`entry.score > 0`) take precedence.

### 1.2 Watched vs. Unwatched Filtering
To match AniList's official profile totals, purely unwatched titles on custom planning lists are excluded from active statistics:
```typescript
const isWatchedEntry = (e: MediaListEntry) =>
  e.status !== 'PLANNING' || (e.progress || 0) > 0 || (e.progressVolumes || 0) > 0;
```

### 1.3 Scope & Year Filtering
AniWrapped supports two temporal scopes:
- **`year === 'all'`**: All watched entries across the user's entire account history.
- **`year === <number>` (e.g., 2026)**:
  An entry is included in the year if **any** of the following criteria are met:
  1. `entry.completedAt.year === year`
  2. `entry.startedAt.year === year`
  3. The user logged an activity for this media ID during the calendar year (between `Jan 1 00:00:00 UTC` and `Dec 31 23:59:59 UTC`).

---

## 2. Core Volume & Time Metrics

### 2.1 Total Anime & Total Manga
- **Year Scope**: Count of filtered unique `ANIME` and `MANGA` entries.
- **All Time Scope**: If AniList official `userStatistics` is present, `totalAnime` and `totalManga` synchronize with `userStatistics.anime.count` and `userStatistics.manga.count` to match the user's AniList profile header.

### 2.2 Watch Duration (Minutes & Hours)
- **Episodes Watched per Media**:
  `WatchedEps = (entry.progress || 0) + entry.repeat * (entry.media.episodes || entry.progress || 0)`
- **Total Minutes**:
  `TotalMinutes = sum(WatchedEps * (entry.media.duration || 24))`
- **Hours Watched** (displayed in Templates 2, 3, and 4):
  `HoursWatched = round(TotalMinutes / 60)`
- **Days Watched Equivalency** (Template 1):
  `DaysWatchedEquiv = TotalMinutes / 1440` *(formatted to 1 decimal place)*

### 2.3 Days Active (Distinction from Duration)
> **Key Clarity**: `totalDays` represents the **number of distinct calendar days on which the user engaged with AniList** (updating lists, posting statuses, or sending messages), **NOT** the continuous watch duration.

- **Calculation**: Every user activity timestamp (`createdAt * 1000`) is converted to a UTC date string `YYYY-MM-DD`.
- **Formula**:
  `DaysActive = |activeDaysSet|`
- **Display**:
  - Year Scope: `184 Days Active / 365`
  - All Time Scope: `184 Days Active`

---

## 3. Ratings, Mean Score & Standard Deviation

AniList supports five scoring formats:
1. `POINT_100` (0–100 integer)
2. `POINT_10_DECIMAL` (0.0–10.0 with 1 decimal)
3. `POINT_10` (0–10 integer)
4. `POINT_5` (1–5 stars)
5. `POINT_3` (1–3 smileys: 1 = :(, 2 = :|, 3 = :))

### 3.1 Mean Score (`avgScore`)
Calculated exclusively across entries where `score > 0` (unrated entries are never counted as 0):
`mu = (1 / N_rated) * sum(score_i)`
Formatted to 2 decimal places (e.g., `8.03` or `80.32`).

### 3.2 Standard Deviation (`scoreStdDev`)
Measures score dispersion (how strictly or variably the user scores relative to their mean):

#### All Time Scope:
Fetched directly from AniList's official GraphQL statistic `User.statistics.anime.standardDeviation` (stored on a 100-point scale) and converted into the user's native scoring scale:
- `POINT_10_DECIMAL` or `POINT_10`: `sigma_native = sigma_AL / 10`
- `POINT_5`: `sigma_native = sigma_AL / 20`
- `POINT_3`: `sigma_native = (sigma_AL / 100) * 3`
- `POINT_100`: `sigma_native = sigma_AL`

#### Year Scope:
Calculated using the population standard deviation formula over rated entries for that year:
`sigma = sqrt((1 / N_rated) * sum((score_i - mu)^2))`
- Formatted to **1 decimal place** for `POINT_100` (e.g., `6.3`).
- Formatted to **2 decimal places** for `POINT_10`, `POINT_5`, and `POINT_3` (e.g., `0.63`).

---

## 4. Degeneracy Score & Title

Measures the cultural and lewdness index of the user's media diet based on genre and tag affiliations (where tag rank $> 50$).

### 4.1 Weight Table
| Theme / Tag | Weight | Category |
| :--- | :---: | :--- |
| `Hentai` | **+100** | Mature |
| `Tentacles`, `Incest` | **+80** | Mature |
| `Ahegao`, `Mind Break`, `BDSM` | **+60** | Mature |
| `Ecchi` | **+50** | Suggestive |
| `Large Breasts`, `Flat Chest`, `Yaoi`, `Yuri`, `Boys' Love`, `Girls' Love` | **+40** | Suggestive |
| `Nudity`, `Panties` | **+30** | Suggestive |
| `Harem`, `Reverse Harem` | **+20** | Suggestive |
| `Gore` | **+10** | Content Warning |
| `Slice of Life`, `CGDCT` | **-10** | Wholesome |
| `Iyashikei`, `Family` | **-20** | Wholesome |
| `Kids`, `Educational` | **-30** | Wholesome |

### 4.2 Score Normalization
`RawScore = sum(weight * mediaCount)`
`NormalizedDegeneracy = RawScore / max(1, totalAnime + totalManga)`

### 4.3 Classification Tiers
| Normalized Score | Degeneracy Title |
| :--- | :--- |
| `> 15.0` | **Absolute Degenerate** |
| `> 5.0 and <= 15.0` | **Cultured** |
| `> 1.0 and <= 5.0` | **Mildly Lewd** |
| `>= -1.0 and <= 1.0` | **Neutral** |
| `>= -5.0 and < -1.0` | **Innocent** |
| `< -5.0` | **Pure Soul** |

---

## 5. Persona Title Decision Tree

AniWrapped generates a custom persona headline based on watch patterns and primary genre:

```text
Total Anime > 100 (Yearly) ───► "The Binge Machine"
Total Anime > 500 (All Time) ─► "The Otaku Legend"
Primary Genre:
  • Action ──────────────────► "The Adrenaline Junkie"
  • Romance ─────────────────► "The Hopeless Romantic"
  • Fantasy ─────────────────► "The Isekai Traveler"
  • Slice of Life ───────────► "The Chill Vibes"
  • Drama ───────────────────► "The Emotional Wreck"
  • Comedy ──────────────────► "The Laugh Track"
  • Sci-Fi ──────────────────► "The Futurist"
  • Mystery ─────────────────► "The Detective"
  • Horror ──────────────────► "The Fearless"
  • Psychological ───────────► "The Mind Gamer"
  • Sports ──────────────────► "The MVP"
Fallback ────────────────────► "The Anime Fan"
```

---

## 6. Time Equivalency Milestones

Translates raw watch hours into relatable real-world accomplishments:

| Watch Hours | Generated Headline |
| :--- | :--- |
| `> 17,520h` | *You spent over two years' worth of time watching anime.* |
| `> 8,760h` | *You spent over a year's worth of time watching anime.* |
| `> 5,000h` | *You could have earned a bachelor's degree in this time.* |
| `> 3,240h` | *You could have walked across the entire United States in this time.* |
| `> 2,000h` | *You could have mastered a complex musical instrument.* |
| `> 1,000h` | *You could have learned a new language to fluency.* |
| `> 500h` | *You could have earned a private pilot's license.* |
| `> 300h` | *You could have walked from Paris to Berlin.* |
| `> 200h` | *You could have read the entire Harry Potter series N times.* |
| `> 100h` | *You could have watched every episode of Game of Thrones N times.* |
| `> 72h` | *You could have flown to the moon and back N times.* |
| `> 48h` | *You could have run N marathons.* |
| `> 24h` | *You could have driven across the country.* |
| `> 11.4h` | *You could have watched the Lord of the Rings extended trilogy N times.* |
| `> 5h` | *You could have flown from New York to London.* |
| `> 0h` | *You could have watched N full movies.* |

---

## 7. Top Anime & Manga Ranking (Composite Score)

To avoid naive ties where multiple entries have a rating of `10/10` or `100/100`, AniWrapped uses a **weighted composite algorithm**:

1. **Base Score Normalization** (`S_base`):
   - Converted to a 100-point equivalent based on `userScoreFormat`.
   - If unrated (`score === 0`), progress is used as a fallback.
2. **Format Adjustments**:
   - `TV`, `MOVIE`, `MANGA`: `+5` points
   - `SPECIAL`, `MUSIC`, `OVA`: `-5` points
3. **Hot Take Deviation Bonus**:
   `Delta_AL = (S_base - entry.media.averageScore) / 2`
   *(Rewarding titles you champion well above community consensus).*
4. **Rewatch Penalty**:
   `-10 * (entry.repeat || 0)`
   *(Gives fresh first-time completions higher priority).*
5. **Tiebreaker**: Higher progress (`progress`) breaks any remaining score ties.

---

## 8. Hottest Take

Identifies the title where the user's rating diverges most dramatically from the community consensus:
1. Filters for completed/watched anime with both a user score and an AniList `averageScore` (0–100).
2. Converts user score to 100-point scale: `S_100`.
3. Computes signed difference:
   `diff = S_100 - averageScore`
4. Selects the title with the maximum absolute difference: `max(|diff|)`.

---

## 9. First & Last Anime Watched

Identifies the first and last title engaged within the selected year or all-time scope using a 3-tier date candidate hierarchy:

1. **Candidate Timestamps**:
   - `startedAt` date (converted to epoch ms)
   - `completedAt` date (converted to epoch ms)
   - Earliest / Latest watch activity timestamp (`createdAt * 1000` from `ListActivity` where status indicates watching or progress)
2. **First Watched**: Smallest timestamp amongst candidates (fallback: `updatedAt`).
3. **Last Watched**: Largest timestamp amongst candidates (fallback: `updatedAt`).

---

## 10. Longest & Oldest Anime Watched

Identifies landmark anime completions in the user's viewing history:
1. **Longest Anime**:
   - Filters for completed anime entries within the active scope (`year === 'all'` or completed in `year`).
   - Selects the entry with the maximum total episode count (`entry.media.episodes`).
   - **Display Rule**: Always shows the total episode count (`entry.media.episodes`, falling back to `entry.progress` if unavailable) across all scopes (both all-time and specific year views).
2. **Oldest Anime**:
   - Filters for completed anime entries with a valid release start year (`entry.media.startDate.year`).
   - Selects the entry with the earliest release year (`Math.min(startDate.year)`).
   - Displays title and release year.

---

## 11. Social Insights & Biggest Fan

Aggregated from user activities (`TEXT`, `MESSAGE`, and `ANIME_LIST`/`MANGA_LIST`):
- **Most Active Day**: Date string (`YYYY-MM-DD`) with the highest cumulative viewing duration from logged list activities.
- **Status Posts Made**: Count of activities of type `TEXT`.
- **Messages Received**: Count of activities of type `MESSAGE`.
- **Total Likes**: Sum of `likeCount` across all user activities.
- **Biggest Fan**: The non-self user with the highest engagement score:
  `FanScore = (1 * Likes) + (3 * Replies) + (5 * DirectMessages)`

---

## 12. Media Diet & Radar Geometry (Dynamic Scaling)

Evaluates watch time by genre and maps the data to a multi-axis polygon:
- **Genre Time**: Sum of `(episodes * duration)` for all titles tagged with that genre.
- **Genre Percentage**: Relative percentage of user's total genre watch time.
- **Dynamic Max Percentage Normalization**:
  `maxPercentage = max(all user genre percentages, all community genre percentages)`
  Ensures that the highest percentage genre (user or community) scales to touch the boundary (`radius = 40`), eliminating empty space inside the chart area.
- **Radar Math**:
  `theta_i = (2 * pi * i / N) - (pi / 2)`
  `r_i = min((percentage_i / maxPercentage) * 40, 40)`
  `x_i = 50 + r_i * cos(theta_i)`
  `y_i = 50 + r_i * sin(theta_i)`
  *(Centered at (50, 50) inside a 100 x 100 coordinate system).*
