// services/auth.ts

// TODO: Replace with your Anilist Client ID
// You can get this from https://anilist.co/settings/developer
const CLIENT_ID = '12345'; 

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
  const query = `
    query {
      Viewer {
        id
        name
        avatar {
          large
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