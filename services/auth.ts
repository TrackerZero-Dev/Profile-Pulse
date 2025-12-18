
// services/auth.ts

// TODO: Replace with your Anilist Client ID
// You can get this from https://anilist.co/settings/developer
const CLIENT_ID = '12345'; 

export const ANILIST_AUTH_URL = `https://anilist.co/api/v2/oauth/authorize?client_id=${CLIENT_ID}&response_type=token`;

export const getAuthTokenFromUrl = (): string | null => {
  const hash = window.location.hash;
  if (!hash) return null;

  const params = new URLSearchParams(hash.substring(1)); // Remove the '#'
  return params.get('access_token');
};

export const clearAuthHash = () => {
  window.history.replaceState(null, '', window.location.pathname);
};

export const fetchAuthenticatedUser = async (token: string) => {
  const query = `
    query {
      Viewer {
        id
        name
        avatar {
          large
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

  try {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ query })
    });
    
    const data = await response.json();
    if (data.errors) {
        console.error("Auth Fetch Errors:", data.errors);
        return null;
    }
    return data.data.Viewer;
  } catch (e) {
    console.error(e);
    return null;
  }
};
