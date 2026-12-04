const dataUrlCache = new Map<string, Promise<string | null>>();

const blobToDataUrl = (blob: Blob): Promise<string | null> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result && result.startsWith('data:') && result.length > 64) {
        resolve(result);
      } else {
        resolve(null);
      }
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
};

const fetchAsDataUrl = async (targetUrl: string): Promise<string | null> => {
  try {
    // Bypass any cached non-CORS response previously stored by non-CORS <img> tags (e.g. Home/Navbar/AniList)
    const response = await fetch(targetUrl, {
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob || blob.size === 0) return null;
    return await blobToDataUrl(blob);
  } catch {
    return null;
  }
};

/**
 * Resolves a remote image URL into a CORS-safe base64 data URL so it never fails
 * due to browser HTTP cache CORS collisions or taints canvas/SVG exports.
 */
export const resolveCorsDataUrl = (url?: string | null): Promise<string | null> => {
  if (!url) return Promise.resolve(null);
  if (url.startsWith('data:') || url.startsWith('blob:')) {
    return Promise.resolve(url);
  }

  const existing = dataUrlCache.get(url);
  if (existing) return existing;

  const promise = (async () => {
    const direct = await fetchAsDataUrl(url);
    if (direct) return direct;

    // Retry once with a cache-busting parameter in case an upstream edge cache served a non-CORS variant
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const separator = url.includes('?') ? '&' : '?';
      const busted = await fetchAsDataUrl(`${url}${separator}_pp_cors=1`);
      if (busted) return busted;
    }

    // Do not permanently cache failures so subsequent attempts can recover
    dataUrlCache.delete(url);
    return null;
  })();

  dataUrlCache.set(url, promise);
  return promise;
};
