# AniList GraphQL API Integration & Fetching Strategies

This document details how Profile Pulse queries the **AniList GraphQL API**, handles pagination, prevents rate limiting, and implements client-side caching.

---

## 1. API Endpoints & Request Handling

- **Production Endpoint**: `https://graphql.anilist.co`
- **Development Endpoint**: `/api/anilist` (Vite dev proxy avoiding browser CORS restrictions).
- **Transport**: HTTP `POST` with JSON bodies (`query` and `variables`).

### 1.1 Robust Retry Engine (`fetchWithRetry`)
AniList strictly enforces rate limits (90 requests per minute). Profile Pulse wraps all network queries in an automatic retry loop:
```typescript
const fetchWithRetry = async (url: string, options: RequestInit, retries = 3, signal?: AbortSignal): Promise<Response> => {
  for (let i = 0; i < retries; i++) {
    const response = await fetch(url, { ...options, signal });
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      const waitTime = retryAfter ? (parseInt(retryAfter, 10) * 1000) + 1000 : 60000;
      await new Promise(resolve => setTimeout(resolve, waitTime));
      continue;
    }
    if (response.status >= 500) {
      await new Promise(resolve => setTimeout(resolve, 2000));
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
          id type title { romaji english }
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
          id type title { romaji english }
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
        type createdAt status progress likeCount
        likes { name }
        replies { user { name } }
        media { id duration episodes chapters }
      }
      ... on TextActivity {
        type createdAt likeCount
        likes { name }
        replies { user { name } }
      }
      ... on MessageActivity {
        type createdAt likeCount
        likes { name }
        replies { user { name } }
        messenger { name }
      }
    }
  }
}
```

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
2. **Memory Stripping Before Storage**:
   Raw GraphQL nodes contain extensive internal metadata. Before storing in IndexedDB/sessionStorage, entries are mapped to an optimized schema containing only necessary fields (id, type, titles, status, progress, repeat, scores, dates, genres, tags, studios, format), reducing payload memory footprint by over **70%**.
3. **Web Worker Offloading (`wrappedWorker.ts`)**:
   All statistical sorting, degeneracy weighting, and calendar calculations are executed on a background web worker thread, keeping the React UI thread completely free of frame drops during generation.
