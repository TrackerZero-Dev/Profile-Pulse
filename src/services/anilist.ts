
const ANILIST_API_URL = import.meta.env.DEV ? `${window.location.origin}/api/anilist` : 'https://graphql.anilist.co';
const CACHE_KEY_PREFIX = 'anilist_user_cache_v4_';
const CACHE_EXPIRY = 1000 * 60 * 10; // 10 minutes

const fetchWithRetry = async (url: string, options: RequestInit, retries = 3, signal?: AbortSignal): Promise<Response> => {
  for (let i = 0; i < retries; i++) {
    const response = await fetch(url, { ...options, signal });
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      // AniList usually returns Retry-After in seconds
      const waitTime = retryAfter ? (parseInt(retryAfter) * 1000) + 1000 : 60000; 
      console.warn(`Rate limited (429). Waiting ${waitTime}ms before retrying...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      continue; // Retry the request
    }
    if (response.status >= 500) {
      console.warn(`Server error (${response.status}). Retrying...`);
      await new Promise(resolve => setTimeout(resolve, 2000));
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
        status
        score
        progress
        progressVolumes
        repeat
        updatedAt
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

export const fetchAnilistUser = async (username: string, signal?: AbortSignal): Promise<AnilistUser | null> => {
  const cacheKey = `${CACHE_KEY_PREFIX}${username.toLowerCase()}`;
  const cached = sessionStorage.getItem(cacheKey);
  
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
      if (error.message.includes('private') || error.message.includes('not found')) throw error;
      console.warn("Fast fetch failed, falling back to 3000/page...", error);
      try {
        return await fetchChunked(3000);
      } catch (error2: any) {
        console.warn("3000/page fetch failed, falling back to 500/page...", error2);
        return await fetchChunked(500);
      }
    }
  }
};

export interface Activity {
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
        type
        createdAt
        status
        progress
        likeCount
        likes { name }
        replies { user { name } }
        media {
          id
          duration
          episodes
          chapters
        }
      }
      ... on TextActivity {
        type
        createdAt
        likeCount
        likes { name }
        replies { user { name } }
      }
      ... on MessageActivity {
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
  let allActivities: Activity[] = [];
  let page = 1;
  let hasNextPage = true;
  
  let createdAt_greater = sinceTimestamp;
  let createdAt_lesser = undefined;
  
  if (year !== 'all') {
    const yearStart = Math.floor(new Date(year, 0, 1).getTime() / 1000);
    createdAt_greater = sinceTimestamp ? Math.max(sinceTimestamp, yearStart) : yearStart;
    createdAt_lesser = Math.floor(new Date(year + 1, 0, 1).getTime() / 1000);
    
    // If the sinceTimestamp is already past the end of the requested year, there are no new activities to fetch for this year.
    if (createdAt_greater >= createdAt_lesser) {
        return [];
    }
  }

  try {
    // Fetch until no more pages, relying on fetchWithRetry for rate limits
    while (hasNextPage) {
      if (signal?.aborted) throw new Error('Aborted');
      if (onProgress) onProgress(page);
      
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
        console.error(`AniList API returned ${response.status} ${response.statusText}`);
        break;
      }

      let json;
      try {
        json = await response.json();
      } catch (e) {
        console.error('Failed to parse AniList response:', e);
        break;
      }
      
      if (json.errors) {
        console.error('AniList API Error fetching activities:', json.errors);
        break;
      }

      const pageData = json.data.Page;
      if (pageData && pageData.activities) {
        const newActivities = pageData.activities.filter((a: any) => a !== null);
        allActivities = [...allActivities, ...newActivities];
        
        // If we fetched activities older than our sinceTimestamp, we can stop
        if (sinceTimestamp && newActivities.length > 0) {
            const oldestInPage = newActivities[newActivities.length - 1].createdAt;
            if (oldestInPage <= sinceTimestamp) {
                hasNextPage = false;
                break;
            }
        }
      }
      
      hasNextPage = pageData?.pageInfo?.hasNextPage || false;
      page++;
      
      // Add a small delay to respect rate limits
      if (hasNextPage) {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }
    return allActivities;
  } catch (error) {
    console.error('Error fetching AniList activities:', error);
    return allActivities;
  }
};
