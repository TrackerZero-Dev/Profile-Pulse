# AniList GraphQL API Integration & Fetching Strategies

This document details how Profile Pulse queries the **AniList GraphQL API**, handles pagination, prevents rate limiting, and implements client-side caching.

---

## 1. API Endpoints & Request Handling

- **Production Endpoint**: `https://graphql.anilist.co`
- **Development Endpoint**: `/api/anilist` (Vite dev proxy avoiding browser CORS restrictions).
- **Transport**: HTTP `POST` with JSON bodies (`query` and `variables`).

### 1.1 Robust Retry Engine & User Notifications (`fetchWithRetry`)

AniList strictly enforces rate limits (90 requests per minute). Profile Pulse wraps all network queries in an abort-aware retry loop that surfaces real-time warning and error toast notifications to the UI whenever delays, retries, or fallback modes occur:

```typescript
const fetchWithRetry = async (url: string, options: RequestInit, retries = 3, signal?: AbortSignal): Promise<Response> => {
  for (let i = 0; i < retries; i++) {
    const response = await fetch(url, { ...options, signal });
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      const waitTime = retryAfter ? (parseInt(retryAfter, 10) * 1000) + 1000 : 60000;
      const msg = `Rate limited (429). Waiting ${waitTime}ms before retrying...`;
      if (!signal?.aborted) notify(msg, 'warning', Math.min(Math.max(waitTime, 4500), 10000));
      await waitWithAbort(waitTime, signal);
      continue;
    }
    if (response.status >= 500) {
      const msg = `Server error (${response.status}). Retrying...`;
      if (!signal?.aborted) notify(msg, 'warning', 3500);
      await waitWithAbort(2000, signal);
      continue;
    }
    return response;
  }
  throw new Error('Max retries reached.');
};
```

---

## 2. Core GraphQL Queries

### 2.1 User Profile Query (`USER_QUERY`)
Fetches user identity, avatar, banner, scoring format, favorites, and official aggregate statistics:
```graphql
query ($name: String) {
  User (name: $name) {
    id
    name
    avatar { large medium }
    bannerImage
    options { profileColor }
    siteUrl
    mediaListOptions { scoreFormat }
    favourites {
      anime (page: 1, perPage: 6) { nodes { id title { english romaji } coverImage { medium } } }
      manga (page: 1, perPage: 6) { nodes { id title { english romaji } coverImage { medium } } }
      characters (page: 1, perPage: 6) { nodes { id name { full } image { medium } } }
    }
    statistics {
      anime {
        count
        meanScore
        standardDeviation
        minutesWatched
        episodesWatched
        statuses { status count }
        genres (limit: 5, sort: COUNT_DESC) { genre count minutesWatched }
        formats (limit: 5, sort: COUNT_DESC) { format count minutesWatched }
        tags (limit: 20, sort: COUNT_DESC) { tag { name } count minutesWatched }
        studios (limit: 5, sort: COUNT_DESC) { studio { name } count minutesWatched }
      }
      manga {
        count
        meanScore
        chaptersRead
        volumesRead
        statuses { status count }
        genres (limit: 5, sort: COUNT_DESC) { genre count }
      }
    }
  }
}
```

### 2.2 Media List Collection (`LIST_QUERY`)
Fetches both Anime and Manga lists in a single fast network roundtrip using `MediaListCollection`:
```graphql
query ($userName: String) {
  anime: MediaListCollection(userName: $userName, type: ANIME) {
    lists {
      isCustomList
      entries {
        status score progress progressVolumes repeat updatedAt
        startedAt { year month day }
        completedAt { year month day }
        media {
          id type isAdult title { romaji english }
          coverImage { large medium } bannerImage format episodes duration chapters volumes genres
          startDate { year } tags { name rank } averageScore studios { nodes { name isAnimationStudio } }
        }
      }
    }
  }
  manga: MediaListCollection(userName: $userName, type: MANGA) {
    lists {
      isCustomList
      entries {
        status score progress progressVolumes repeat updatedAt
        startedAt { year month day }
        completedAt { year month day }
        media {
          id type isAdult title { romaji english }
          coverImage { large medium } bannerImage format episodes duration chapters volumes genres
          startDate { year } tags { name rank } averageScore studios { nodes { name isAnimationStudio } }
        }
      }
    }
  }
}
```

### 2.3 User Activities (`ACTIVITIES_QUERY`)
Fetches timestamped engagement logs across list updates, status posts, and messages:
```graphql
query ($userId: Int, $page: Int, $createdAt_greater: Int, $createdAt_lesser: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { hasNextPage }
    activities(userId: $userId, createdAt_greater: $createdAt_greater, createdAt_lesser: $createdAt_lesser, sort: ID_DESC) {
      ... on ListActivity {
        id type createdAt status progress likeCount
        likes { name }
        replies { user { name } }
        media { id format duration episodes chapters }
      }
      ... on TextActivity {
        id type createdAt likeCount
        likes { name }
        replies { user { name } }
      }
      ... on MessageActivity {
        id type createdAt likeCount
        likes { name }
        replies { user { name } }
        messenger { name }
      }
    }
  }
}
```

### 2.4 Activity Pagination Depth Limit & Sliding Time-Window (`fetchUserActivities`)
AniList limits `Page.activities` to **`50` entries per page** (`perPage: 50`) and enforces a **`5,000`-entry offset pagination ceiling** (`100` pages × `50` entries). Requesting `page: 101` or deeper fails with HTTP `400` (`Page depth exceeds maximum allowed`).

To support profiles with more than `5,000` activities in a period:
- **Sliding Time-Window Cursor**: At page `100` (`MAX_PAGES_PER_WINDOW = 100`)—or reactively if AniList returns a page-depth `400` error—`fetchUserActivities` sets `createdAt_lesser = currentWindowOldestTs + 1` and resets `page = 1` to continue walking backward through older logs.
- **ID Deduplication**: Activities include their unique `id` so overlapping timestamp boundaries between windows (and incremental IndexedDB merges) are deduplicated via `id:<id>`, falling back to a composite signature for legacy cached entries.
- **Condensed Error/Warning Toasts**: If an unrecoverable `400` or depth limit interrupts fetching, a concise warning toast notifies the user (e.g., `Activity limit (5,000) reached — some older logs were skipped.` or `Activity fetch stopped (400: <reason>). Stats may be partial.`) while still computing stats from collected data.

---

## 3. Dynamic Fetching Ladder (`fetchUserMediaList`)

Depending on profile size and network conditions, Profile Pulse employs a **dynamic fallback ladder**:

```
                       ┌─────────────────────────┐
                       │  fetchMethod === 'auto' │
                       └────────────┬────────────┘
                                    │
                                    ▼
                        Try fetchFull() [Fastest]
                       (Single MediaListCollection)
                                    │
                 ┌──────────────────┴──────────────────┐
                 │ Success                             │ Error (Payload Too Large / Timeout)
                 ▼                                     ▼
         Return All Entries                  Fallback to Chunked
                                            (3,000 items per page)
                                                       │
                                    ┌──────────────────┴──────────────────┐
                                    │ Success                             │ Error (Rate Limit / Memory)
                                    ▼                                     ▼
                            Return All Entries                   Fallback to Low-Limit
                                                                  (500 items per page)
```

---

## 4. Caching & Memory Optimization

1. **Session Storage (`sessionStorage`)**:
   - Cache key format: `anilist_user_cache_v4_<username>`
   - Cache TTL: **10 minutes** (`1000 * 60 * 10 ms`)
   - Bypassed whenever `Force fresh fetch` (`forceRefresh = true`) is enabled.
2. **IndexedDB Raw Cache (`idb-keyval`)**:
   - Cache key format: `wrapped_raw_<userId>` (schema `cacheVersion: 4`), storing stripped `list`, `activities`, and `cachedYears`.
   - **Strict Cache-First Behavior (No Background Fetching)**: When `Force fresh fetch` is **disabled** (`forceRefresh === false`) and valid cached data already covers the selected year (or `'all'`), AniWrapped computes stats directly from IndexedDB and returns immediately **without** performing any background `MediaListCollection` or `Activity` API requests.
   - **Incremental Year Coverage**: If `list` is already cached from another year and `Force fresh fetch` is disabled, switching to an uncached year reuses the cached media list and fetches only the missing year's `activities`.
   - **Force Fresh Fetch**: Enabling `Force fresh fetch` bypasses both `sessionStorage` and IndexedDB caches to pull a complete updated profile, media list, and activity log from AniList.
   - **Quick Mode (Skip Activity Logs)**: Enabling `Quick Mode` skips `ACTIVITIES_QUERY` entirely—requiring only `USER_QUERY` and `LIST_QUERY` (usually 2 requests total). When `Force fresh fetch` is off and a valid v4 `list` is cached, any year runs directly from the cached list without marking activity coverage (`cachedYears`) as complete for Full Mode.
3. **Memory Stripping Before Storage**:
   Raw GraphQL nodes contain extensive internal metadata. Before storing in IndexedDB/sessionStorage, entries and activities are mapped to an optimized schema containing only necessary fields (`id`, `type`, `isAdult`, `titles`, `status`, `progress`, `progressVolumes`, `repeat`, `scores`, `dates`, `genres`, `tags`, `studios`, `format`, and activity `id`/`createdAt`/`likes`/`replies`), reducing payload memory footprint by over **70%** while preserving deduplication keys.
4. **Web Worker Offloading (`wrappedWorker.ts`)**:
   All statistical sorting, per-mode aggregation, degeneracy weighting, and calendar calculations are executed on a background web worker thread, keeping the React UI thread completely free of frame drops during generation.
