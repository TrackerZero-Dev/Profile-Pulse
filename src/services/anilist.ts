
import { notify } from './notifications';

const ANILIST_API_URL = import.meta.env.DEV ? `${window.location.origin}/api/anilist` : 'https://graphql.anilist.co';
const CACHE_KEY_PREFIX = 'anilist_user_cache_v4_';
const CACHE_EXPIRY = 1000 * 60 * 10; // 10 minutes

const waitWithAbort = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });

const fetchWithRetry = async (url: string, options: RequestInit, retries = 3, signal?: AbortSignal): Promise<Response> => {
  for (let i = 0; i < retries; i++) {
    const response = await fetch(url, { ...options, signal });
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      // AniList usually returns Retry-After in seconds
      const waitTime = retryAfter ? (parseInt(retryAfter, 10) * 1000) + 1000 : 60000;
      const msg = `Rate limited (429). Waiting ${waitTime}ms before retrying...`;
      console.warn(msg);
      if (!signal?.aborted) {
        notify(msg, 'warning', Math.min(Math.max(waitTime, 4500), 10000));
      }
      await waitWithAbort(waitTime, signal);
      continue; // Retry the request
    }
    if (response.status >= 500) {
      const msg = `Server error (${response.status}). Retrying...`;
      console.warn(msg);
      if (!signal?.aborted) {
        notify(msg, 'warning', 3500);
      }
      await waitWithAbort(2000, signal);
      continue;
    }
    return response;
  }
  throw new Error('Max retries reached.');
};

export interface AnilistUser {
  id: number;
  name: string;
  avatar: {
    large: string;
    medium: string;
  };
  bannerImage: string | null;
  options?: {
    profileColor?: string;
  };
  siteUrl: string;
  mediaListOptions: {
    scoreFormat: 'POINT_100' | 'POINT_10_DECIMAL' | 'POINT_10' | 'POINT_5' | 'POINT_3';
  };
  statistics: {
    anime: {
      count: number;
      meanScore?: number;
      standardDeviation?: number;
      minutesWatched: number;
      episodesWatched: number;
      statuses?: Array<{ status: string; count: number }>;
      genres: Array<{ genre: string; count: number; minutesWatched: number }>;
      formats?: Array<{ format: string; count: number; minutesWatched: number }>;
      tags?: Array<{ tag: { name: string }; count: number; minutesWatched: number }>;
      studios: Array<{ studio: { name: string }; count: number; minutesWatched: number }>;
    } | null;
    manga: {
      count: number;
      meanScore?: number;
      chaptersRead: number;
      volumesRead: number;
      statuses?: Array<{ status: string; count: number }>;
      genres: Array<{ genre: string; count: number }>;
    } | null;
  };
  favourites: {
    anime: { nodes: Array<{ id: number; title: { english: string; romaji: string }; coverImage: { medium: string } }> };
    manga: { nodes: Array<{ id: number; title: { english: string; romaji: string }; coverImage: { medium: string } }> };
    characters: { nodes: Array<{ id: number; name: { full: string }; image: { medium: string } }> };
  };
}

export interface AnilistSearchResult {
  id: number;
  name: string;
  avatar: {
    medium: string;
  };
}

export interface MediaListEntry {
  status: string;
  score: number;
  progress: number;
  progressVolumes: number;
  repeat?: number;
  updatedAt: number;
  startedAt: {
    year: number;
    month: number;
    day: number;
  };
  completedAt: {
    year: number;
    month: number;
    day: number;
  };
  media: {
    id: number;
    type: string;
    title: {
      romaji: string;
      english: string;
    };
    coverImage: {
      large: string;
      medium: string;
    };
    bannerImage: string | null;
    format: string;
    isAdult?: boolean;
    episodes: number;
    duration: number;
    chapters: number;
    volumes: number;
    genres: string[];
    tags: { name: string; rank?: number }[];
    averageScore: number;
    startDate: {
      year: number;
    };
    studios: {
      nodes: { name: string; isAnimationStudio?: boolean }[];
    };
  };
}

const USER_QUERY = `
query ($name: String) {
  User (name: $name) {
    id
    name
    avatar {
      large
      medium
    }
    bannerImage
    options {
      profileColor
    }
    siteUrl
    mediaListOptions {
      scoreFormat
    }
    favourites {
      anime (page: 1, perPage: 6) {
        nodes {
          id
          title { english romaji }
          coverImage { medium }
        }
      }
      manga (page: 1, perPage: 6) {
        nodes {
          id
          title { english romaji }
          coverImage { medium }
        }
      }
      characters (page: 1, perPage: 6) {
        nodes {
          id
          name { full }
          image { medium }
        }
      }
    }
    statistics {
      anime {
        count
        meanScore
        standardDeviation
        minutesWatched
        episodesWatched
        statuses {
          status
          count
        }
        genres (limit: 5, sort: COUNT_DESC) {
          genre
          count
          minutesWatched
        }
        formats (limit: 5, sort: COUNT_DESC) {
          format
          count
          minutesWatched
        }
        tags (limit: 20, sort: COUNT_DESC) {
          tag { name }
          count
          minutesWatched
        }
        studios (limit: 5, sort: COUNT_DESC) {
          studio { name }
          count
          minutesWatched
        }
      }
      manga {
        count
        meanScore
        chaptersRead
        volumesRead
        statuses {
          status
          count
        }
        genres (limit: 5, sort: COUNT_DESC) {
          genre
          count
        }
      }
    }
  }
}
`;

const SEARCH_QUERY = `
query ($search: String) {
  Page (perPage: 5) {
    users (search: $search) {
      id
      name
      avatar {
        medium
      }
    }
  }
}
`;

const LIST_QUERY = `
query ($userName: String) {
  anime: MediaListCollection(userName: $userName, type: ANIME) {
    lists {
      isCustomList
      entries {
        status
        score
        progress
        progressVolumes
        repeat
        updatedAt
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
        status
        score
        progress
        progressVolumes
        repeat
        updatedAt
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
`;

const CHUNKED_LIST_QUERY = `
query ($userId: Int, $page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo {
      hasNextPage
    }
    mediaList(userId: $userId) {
      status
      score
      progress
      progressVolumes
      repeat
      updatedAt
      startedAt {
        year
        month
        day
      }
      completedAt {
        year
        month
        day
      }
      media {
        id
        type
        isAdult
        title {
          romaji
          english
        }
        coverImage {
          large
          medium
        }
        bannerImage
        format
        episodes
        duration
        chapters
        volumes
        genres
        startDate {
          year
        }
        tags {
          name
          rank
        }
        averageScore
        studios {
          nodes {
            name
            isAnimationStudio
          }
        }
      }
    }
  }
}
`;

export const fetchAnilistUser = async (username: string, signal?: AbortSignal, forceRefresh: boolean = false): Promise<AnilistUser | null> => {
  const cacheKey = `${CACHE_KEY_PREFIX}${username.toLowerCase()}`;
  const cached = !forceRefresh ? sessionStorage.getItem(cacheKey) : null;
  
  if (cached) {
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp < CACHE_EXPIRY) {
      return data;
    }
  }

  try {
    const response = await fetchWithRetry(ANILIST_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        query: USER_QUERY,
        variables: { name: username }
      })
    }, 3, signal);

    if (!response.ok) {
      if (response.status === 404) return null;
      if (response.status === 403) throw new Error("This user's profile is private.");
      throw new Error(`Anilist API Error: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.errors) {
      console.error("Anilist GraphQL Errors:", data.errors);
      notify(data.errors[0]?.message || 'AniList returned a profile query error.', 'error');
      return null;
    }

    const user = data.data.User;
    if (user) {
      sessionStorage.setItem(cacheKey, JSON.stringify({ data: user, timestamp: Date.now() }));
    }

    return user;
  } catch (error) {
    console.error("Failed to fetch user:", error);
    throw error;
  }
};

export const searchAnilistUsers = async (searchTerm: string): Promise<AnilistSearchResult[]> => {
  if (!searchTerm || searchTerm.length < 2) return [];
  try {
    const response = await fetchWithRetry(ANILIST_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        query: SEARCH_QUERY,
        variables: { search: searchTerm }
      })
    });

    if (!response.ok) return [];
    const data = await response.json();
    return data.data.Page.users || [];
  } catch (error) {
    console.error("Failed to search users:", error);
    return [];
  }
};

export const fetchUserMediaList = async (userId: number, username: string, fetchMethod: 'auto' | 'no_limit' | 'low_limit' | 'high_limit', onProgress?: (info: string | number) => void, signal?: AbortSignal): Promise<MediaListEntry[]> => {
  const fetchFull = async () => {
    if (onProgress) onProgress('Fetching all at once (Fastest)...');
    const response = await fetchWithRetry(ANILIST_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ query: LIST_QUERY, variables: { userName: username } })
    }, 3, signal);

    if (!response.ok) {
        if (response.status === 403) throw new Error("This user's list is private.");
        if (response.status === 404) throw new Error("User list not found.");
        throw new Error(`Failed to fetch media list: ${response.statusText}`);
    }
    const data = await response.json();
    if (data.errors) throw new Error(data.errors[0].message);

    const animeCollection = data.data.anime;
    const mangaCollection = data.data.manga;
    let allEntries: MediaListEntry[] = [];
    const seenMediaIds = new Set<number>();

    const appendCollectionLists = (lists: any[]) => {
      // Process standard lists before custom lists so canonical status entries win on deduplication
      const ordered = [
        ...lists.filter((l: any) => !l.isCustomList),
        ...lists.filter((l: any) => l.isCustomList)
      ];
      for (const list of ordered) {
        if (!list.entries) continue;
        for (const entry of list.entries) {
          const mediaId = entry?.media?.id;
          if (mediaId !== undefined) {
            if (seenMediaIds.has(mediaId)) continue;
            seenMediaIds.add(mediaId);
          }
          allEntries.push(entry);
        }
      }
    };

    if (animeCollection && animeCollection.lists) {
        appendCollectionLists(animeCollection.lists);
    }
    if (mangaCollection && mangaCollection.lists) {
        appendCollectionLists(mangaCollection.lists);
    }
    return allEntries;
  };

  const fetchChunked = async (perPage: number) => {
    let allEntries: MediaListEntry[] = [];
    let page = 1;
    let hasNextPage = true;

    while (hasNextPage) {
      if (signal?.aborted) throw new Error('Aborted');
      if (onProgress) onProgress(`Fetching ${perPage}/page (Page ${page})...`);
      const response = await fetchWithRetry(ANILIST_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ query: CHUNKED_LIST_QUERY, variables: { userId, page, perPage } })
      }, 3, signal);

      if (!response.ok) {
        if (response.status === 403) throw new Error("This user's list is private.");
        if (response.status === 404) throw new Error("User list not found.");
        throw new Error(`Failed to fetch media list: ${response.statusText}`);
      }
      
      const data = await response.json();
      if (data.errors) throw new Error(data.errors[0].message);

      const pageData = data.data.Page;
      if (pageData && pageData.mediaList) {
        allEntries = [...allEntries, ...pageData.mediaList.filter((e: any) => e !== null)];
      }
      
      hasNextPage = pageData?.pageInfo?.hasNextPage || false;
      page++;
      
      if (hasNextPage) await new Promise(resolve => setTimeout(resolve, 300));
    }
    return allEntries;
  };

  if (fetchMethod === 'no_limit') {
    try { return await fetchFull(); } catch (error) { console.error("Failed to fetch user list:", error); throw error; }
  } else if (fetchMethod === 'high_limit') {
    try { return await fetchChunked(4000); } catch (error) { console.error("Failed to fetch user list:", error); throw error; }
  } else if (fetchMethod === 'low_limit') {
    try { return await fetchChunked(500); } catch (error) { console.error("Failed to fetch user list:", error); throw error; }
  } else {
    // Auto (Dynamic Fallback)
    try {
      return await fetchFull();
    } catch (error: any) {
      if (signal?.aborted || error?.name === 'AbortError' || error?.message === 'Aborted') throw error;
      if (error.message.includes('private') || error.message.includes('not found')) throw error;
      console.warn("Fast fetch failed, falling back to 3000/page...", error);
      notify('Fast list fetch failed, switching to chunked mode (3,000/page)...', 'warning');
      try {
        return await fetchChunked(3000);
      } catch (error2: any) {
        if (signal?.aborted || error2?.name === 'AbortError' || error2?.message === 'Aborted') throw error2;
        console.warn("3000/page fetch failed, falling back to 500/page...", error2);
        notify('3,000/page fetch failed, falling back to 500/page...', 'warning');
        return await fetchChunked(500);
      }
    }
  }
};

export interface Activity {
  id?: number;
  type: string;
  createdAt: number;
  status?: string;
  progress?: string;
  likeCount?: number;
  likes?: { name: string }[];
  replies?: { user?: { name: string } }[];
  messenger?: { name: string };
  media?: {
    id: number;
    format?: string;
    duration?: number;
    episodes?: number;
    chapters?: number;
  };
}

const ACTIVITIES_QUERY = `
query ($userId: Int, $page: Int, $createdAt_greater: Int, $createdAt_lesser: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo {
      hasNextPage
    }
    activities(userId: $userId, createdAt_greater: $createdAt_greater, createdAt_lesser: $createdAt_lesser, sort: ID_DESC) {
      ... on ListActivity {
        id
        type
        createdAt
        status
        progress
        likeCount
        likes { name }
        replies { user { name } }
        media {
          id
          format
          duration
          episodes
          chapters
        }
      }
      ... on TextActivity {
        id
        type
        createdAt
        likeCount
        likes { name }
        replies { user { name } }
      }
      ... on MessageActivity {
        id
        type
        createdAt
        likeCount
        likes { name }
        replies { user { name } }
        messenger { name }
      }
    }
  }
}
`;

export const fetchUserActivities = async (userId: number, year: number | 'all', onProgress?: (page: number) => void, sinceTimestamp?: number, signal?: AbortSignal): Promise<Activity[]> => {
  const MAX_PAGES_PER_WINDOW = 100; // AniList enforces a 5,000-entry Page depth cap (100 pages * 50 perPage)
  const allActivities: Activity[] = [];
  const seenKeys = new Set<string>();
  const getKey = (a: Activity) =>
    a.id !== undefined ? `id:${a.id}` : `${a.type}_${a.createdAt}_${a.media?.id || ''}_${a.status || ''}`;

  let page = 1;
  let totalPagesFetched = 0;
  let hasNextPage = true;

  let createdAt_greater = sinceTimestamp;
  let createdAt_lesser: number | undefined = undefined;
  let currentWindowOldestTs: number | undefined = undefined;
  let windowRetriedAfter400 = false;

  if (year !== 'all') {
    const yearStart = Math.floor(new Date(year, 0, 1).getTime() / 1000);
    createdAt_greater = sinceTimestamp ? Math.max(sinceTimestamp, yearStart) : yearStart;
    createdAt_lesser = Math.floor(new Date(year + 1, 0, 1).getTime() / 1000);

    // If the sinceTimestamp is already past the end of the requested year, there are no new activities to fetch for this year.
    if (createdAt_greater >= createdAt_lesser) {
      return [];
    }
  }

  const trySlideWindow = (): boolean => {
    if (currentWindowOldestTs === undefined) return false;
    const nextLesser =
      createdAt_lesser !== undefined && currentWindowOldestTs + 1 >= createdAt_lesser
        ? currentWindowOldestTs
        : currentWindowOldestTs + 1;

    if (createdAt_lesser !== undefined && nextLesser >= createdAt_lesser) return false;
    if (createdAt_greater !== undefined && nextLesser <= createdAt_greater) return false;

    createdAt_lesser = nextLesser;
    page = 1;
    currentWindowOldestTs = undefined;
    return true;
  };

  try {
    while (hasNextPage) {
      if (signal?.aborted) throw new Error('Aborted');
      totalPagesFetched++;
      if (onProgress) onProgress(totalPagesFetched);

      const response = await fetchWithRetry(ANILIST_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          query: ACTIVITIES_QUERY,
          variables: { userId, page, createdAt_greater, createdAt_lesser }
        })
      }, 3, signal);

      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        const apiErrMsg: string = errJson?.errors?.[0]?.message || '';
        const isDepthLimit = response.status === 400 && /page depth|5000/i.test(apiErrMsg);

        if (isDepthLimit && !windowRetriedAfter400 && trySlideWindow()) {
          windowRetriedAfter400 = true;
          await waitWithAbort(300, signal);
          continue;
        }

        console.error(`AniList API returned ${response.status} ${response.statusText}`, apiErrMsg);
        if (!signal?.aborted) {
          if (isDepthLimit) {
            notify('Activity limit (5,000) reached — some older logs were skipped.', 'warning');
          } else if (response.status === 400) {
            const shortReason = apiErrMsg ? apiErrMsg.replace(/\s+/g, ' ').slice(0, 65) : 'Bad request';
            notify(`Activity fetch stopped (400: ${shortReason}). Stats may be partial.`, 'warning');
          } else {
            notify(`Activity fetch stopped (${response.status}). Stats may be partial.`, 'warning');
          }
        }
        break;
      }

      windowRetriedAfter400 = false;

      let json;
      try {
        json = await response.json();
      } catch (e) {
        console.error('Failed to parse AniList response:', e);
        if (!signal?.aborted) notify('Could not read activity response — stats may be partial.', 'warning');
        break;
      }

      if (json.errors) {
        const gqlMsg: string = json.errors[0]?.message || '';
        const isDepthLimit = /page depth|5000/i.test(gqlMsg);
        if (isDepthLimit && !windowRetriedAfter400 && trySlideWindow()) {
          windowRetriedAfter400 = true;
          await waitWithAbort(300, signal);
          continue;
        }
        console.error('AniList API Error fetching activities:', json.errors);
        if (!signal?.aborted) {
          const shortReason = gqlMsg ? gqlMsg.replace(/\s+/g, ' ').slice(0, 65) : 'API error';
          notify(`Activity fetch stopped (${shortReason}). Stats may be partial.`, 'warning');
        }
        break;
      }

      const pageData = json.data?.Page;
      const newActivities: Activity[] = pageData?.activities ? pageData.activities.filter((a: any) => a !== null) : [];

      for (const act of newActivities) {
        if (currentWindowOldestTs === undefined || act.createdAt < currentWindowOldestTs) {
          currentWindowOldestTs = act.createdAt;
        }
        const key = getKey(act);
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          allActivities.push(act);
        }
      }

      // If we fetched activities older than our sinceTimestamp, we can stop
      if (sinceTimestamp && newActivities.length > 0) {
        const oldestInPage = newActivities[newActivities.length - 1].createdAt;
        if (oldestInPage <= sinceTimestamp) {
          hasNextPage = false;
          break;
        }
      }

      hasNextPage = pageData?.pageInfo?.hasNextPage || false;
      if (!hasNextPage) break;

      // Slide cursor window before hitting AniList's 5,000-entry Page depth limit (page 101)
      if (page >= MAX_PAGES_PER_WINDOW) {
        if (!trySlideWindow()) {
          if (!signal?.aborted) {
            notify('Activity limit reached — some older logs were skipped.', 'warning');
          }
          break;
        }
      } else {
        page++;
      }

      // Add a small delay to respect rate limits
      await waitWithAbort(300, signal);
    }
    return allActivities;
  } catch (error: any) {
    if (signal?.aborted || error?.name === 'AbortError' || error?.message === 'Aborted') {
      throw error;
    }
    console.error('Error fetching AniList activities:', error);
    notify('Activity fetch interrupted — partial stats may be shown.', 'warning');
    return allActivities;
  }
};
