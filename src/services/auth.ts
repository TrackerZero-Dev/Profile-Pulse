
// services/auth.ts

// TODO: Replace with your Anilist Client ID
// You can get this from https://anilist.co/settings/developer
const CLIENT_ID = '33504'; 

// Temporary feature toggle
export const IS_LOGIN_ENABLED = false;

export const ANILIST_AUTH_URL = `https://anilist.co/api/v2/oauth/authorize?client_id=${CLIENT_ID}&response_type=token`;

export const getAuthTokenFromUrl = (): string | null => {
  if (!IS_LOGIN_ENABLED) return null;
  const hash = window.location.hash;
  if (!hash) return null;

  const params = new URLSearchParams(hash.substring(1)); // Remove the '#'
  return params.get('access_token');
};

export const clearAuthHash = () => {
  window.history.replaceState(null, '', window.location.pathname);
};

export const fetchAuthenticatedUser = async (token: string) => {
  if (!IS_LOGIN_ENABLED) return null;
  // We must fetch ALL data required by the Home view (statistics, favourites, etc.)
  // otherwise the app will crash when trying to render the dashboard.
  const query = `
    query {
      Viewer {
        id
        name
        avatar {
          large
          medium
        }
        bannerImage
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
    return data.data.Viewer;
  } catch (e) {
    console.error(e);
    return null;
  }
};
