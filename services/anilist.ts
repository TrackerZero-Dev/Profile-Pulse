const ANILIST_API_URL = 'https://graphql.anilist.co';

export interface AnilistUser {
  id: number;
  name: string;
  avatar: {
    large: string;
    medium: string;
  };
  bannerImage: string | null;
  siteUrl: string;
  statistics: {
    anime: {
      count: number;
      minutesWatched: number;
      episodesWatched: number;
    };
    manga: {
      count: number;
      chaptersRead: number;
      volumesRead: number;
    };
  };
}

export interface AnilistSearchResult {
  id: number;
  name: string;
  avatar: {
    medium: string;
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
    siteUrl
    statistics {
      anime {
        count
        minutesWatched
        episodesWatched
      }
      manga {
        count
        chaptersRead
        volumesRead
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

export const fetchAnilistUser = async (username: string): Promise<AnilistUser | null> => {
  try {
    const response = await fetch(ANILIST_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        query: USER_QUERY,
        variables: { name: username }
      })
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Anilist API Error: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.errors) {
      console.error("Anilist GraphQL Errors:", data.errors);
      return null;
    }

    return data.data.User;
  } catch (error) {
    console.error("Failed to fetch user:", error);
    throw error;
  }
};

export const searchAnilistUsers = async (searchTerm: string): Promise<AnilistSearchResult[]> => {
  if (!searchTerm || searchTerm.length < 2) return [];
  try {
    const response = await fetch(ANILIST_API_URL, {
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