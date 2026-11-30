/**
 * Font Embedder Utility
 * Pre-fetches Google Web Fonts (Overpass) and inlines the font binary files
 * as base64 data URLs inside the @font-face rules.
 * 
 * This is crucial for SVG <foreignObject> rendering to HTML <canvas>:
 * Browsers run SVG images in a sandboxed context where external font HTTP requests
 * are strictly blocked. Inlining the fonts as base64 data URLs ensures the exported
 * image renders with the exact same typography and font weights as seen in the live preview.
 */

let cachedFontCSS: string | null = null;
let fontFetchPromise: Promise<string> | null = null;

export async function getEmbeddedFontCSS(): Promise<string> {
    if (cachedFontCSS) {
        return cachedFontCSS;
    }
    if (fontFetchPromise) {
        return fontFetchPromise;
    }

    fontFetchPromise = (async () => {
        try {
            // Fetch Google Fonts CSS for Overpass covering all weights used in AniWrapped
            const cssUrl = 'https://fonts.googleapis.com/css2?family=Overpass:wght@300;400;500;600;700;800;900&display=swap';
            const res = await fetch(cssUrl, {
                mode: 'cors',
                credentials: 'omit',
            });
            if (!res.ok) {
                console.warn(`[fontEmbedder] Failed to fetch font stylesheet: ${res.status}`);
                return '';
            }

            let cssText = await res.text();

            // Find all unique font binary URLs (typically hosted on fonts.gstatic.com)
            const urlRegex = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g;
            const matches = Array.from(new Set(Array.from(cssText.matchAll(urlRegex), m => m[1])));

            if (matches.length === 0) {
                cachedFontCSS = cssText;
                return cssText;
            }

            // Download all font files in parallel and convert each to a base64 data URL
            const fontDataList = await Promise.all(
                matches.map(async (url) => {
                    try {
                        const fontRes = await fetch(url, {
                            mode: 'cors',
                            credentials: 'omit',
                        });
                        if (!fontRes.ok) return { url, dataUrl: null };
                        const blob = await fontRes.blob();
                        const dataUrl = await new Promise<string>((resolve, reject) => {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                                let res = (reader.result as string) || '';
                                if (res.startsWith('data:application/octet-stream')) {
                                    res = res.replace('data:application/octet-stream', 'data:font/woff2');
                                }
                                resolve(res);
                            };
                            reader.onerror = reject;
                            reader.readAsDataURL(blob);
                        });
                        return { url, dataUrl };
                    } catch (err) {
                        console.warn(`[fontEmbedder] Failed to inline font: ${url}`, err);
                        return { url, dataUrl: null };
                    }
                })
            );

            // Enforce font-display: block so SVG rendering waits for the embedded font instead of using fallback metrics
            cssText = cssText.replace(/font-display:\s*swap;/g, 'font-display: block;');

            // Replace each font file URL with its base64 data URL
            for (const { url, dataUrl } of fontDataList) {
                if (dataUrl) {
                    cssText = cssText.split(url).join(dataUrl);
                }
            }

            cachedFontCSS = cssText;
            return cachedFontCSS;
        } catch (error) {
            console.warn('[fontEmbedder] Error embedding fonts:', error);
            return '';
        } finally {
            fontFetchPromise = null;
        }
    })();

    return fontFetchPromise;
}

/**
 * Preload the embedded fonts in background so export is instant.
 */
export function preloadEmbeddedFonts(): void {
    if (!cachedFontCSS && !fontFetchPromise) {
        getEmbeddedFontCSS().catch(() => {});
    }
}
