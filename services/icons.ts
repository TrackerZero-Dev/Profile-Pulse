
// services/icons.ts

// Primary and Backup sources for the icon metadata
const DATA_URLS = [
    'https://raw.githubusercontent.com/simple-icons/simple-icons/develop/_data/simple-icons.json',
    'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@develop/_data/simple-icons.json'
];

const ICON_BASE_URL = 'https://cdn.simpleicons.org';

export interface SimpleIcon {
  title: string;
  slug: string;
  hex: string;
}

// Expanded fallback list to ensure usability even if external fetch fails completely
const FALLBACK_ICONS: SimpleIcon[] = [
    { title: "Anilist", slug: "anilist", hex: "02A9FF" },
    { title: "GitHub", slug: "github", hex: "181717" },
    { title: "X", slug: "x", hex: "000000" },
    { title: "Discord", slug: "discord", hex: "5865F2" },
    { title: "YouTube", slug: "youtube", hex: "FF0000" },
    { title: "Twitch", slug: "twitch", hex: "9146FF" },
    { title: "React", slug: "react", hex: "61DAFB" },
    { title: "TypeScript", slug: "typescript", hex: "3178C6" },
    { title: "JavaScript", slug: "javascript", hex: "F7DF1E" },
    { title: "Vercel", slug: "vercel", hex: "000000" },
    { title: "Supabase", slug: "supabase", hex: "3ECF8E" },
    { title: "Node.js", slug: "nodedotjs", hex: "339933" },
    { title: "MyAnimeList", slug: "myanimelist", hex: "2E51A2" },
    { title: "Spotify", slug: "spotify", hex: "1DB954" },
    { title: "Steam", slug: "steam", hex: "000000" },
    { title: "Ko-fi", slug: "kofi", hex: "FF5E5B" },
    { title: "Patreon", slug: "patreon", hex: "FF424D" },
    { title: "Instagram", slug: "instagram", hex: "E4405F" },
    { title: "Reddit", slug: "reddit", hex: "FF4500" },
    { title: "Gmail", slug: "gmail", hex: "EA4335" },
    { title: "Bluesky", slug: "bluesky", hex: "0285FF" },
    { title: "Netflix", slug: "netflix", hex: "E50914" },
    { title: "Crunchyroll", slug: "crunchyroll", hex: "F47521" },
    { title: "Prime Video", slug: "primevideo", hex: "00A8E1" },
    { title: "Hulu", slug: "hulu", hex: "1CE783" },
    { title: "HBO Max", slug: "hbomax", hex: "380085" },
    { title: "Disney+", slug: "disneyplus", hex: "113CCF" }
];

let iconListCache: SimpleIcon[] = [...FALLBACK_ICONS];
const svgContentCache = new Map<string, string>();

// Helper to match Simple Icons slugification rules
const slugify = (title: string): string => {
    return title.toLowerCase()
        .replace(/\+/g, 'plus')
        .replace(/^\./, 'dot-')
        .replace(/\.$/, '-dot')
        .replace(/\./g, 'dot')
        .replace(/&/g, 'and')
        .replace(/#/g, 'sharp')
        .replace(/đ/g, 'd')
        .replace(/ħ/g, 'h')
        .replace(/ı/g, 'i')
        .replace(/ĸ/g, 'k')
        .replace(/ŀ/g, 'l')
        .replace(/ł/g, 'l')
        .replace(/ß/g, 'ss')
        .replace(/ŧ/g, 't')
        .replace(/[^a-z0-9]/g, '');
};

const CACHE_KEY = 'simple_icons_cache_v3';

export const fetchIconList = async (): Promise<SimpleIcon[]> => {
    try {
        const local = localStorage.getItem(CACHE_KEY);
        if (local) {
            const parsed = JSON.parse(local);
            const isValidTime = Date.now() - parsed.timestamp < 1000 * 60 * 60 * 24 * 7;
            if (isValidTime && parsed.data && parsed.data.length > 500) {
                iconListCache = parsed.data;
                return iconListCache;
            }
        }
    } catch (e) {}

    for (const url of DATA_URLS) {
        try {
            const res = await fetch(url);
            if (!res.ok) continue;
            
            const rawData = await res.json();
            // Official simple-icons.json has an "icons" property which is the array
            const iconsArray = Array.isArray(rawData) ? rawData : (rawData.icons || []);
            
            if (!Array.isArray(iconsArray) || iconsArray.length === 0) continue;

            const freshList = iconsArray.map((i: any) => ({
                title: i.title,
                slug: i.slug || slugify(i.title), 
                hex: i.hex
            }));

            if (freshList.length < 500) continue;

            iconListCache = freshList;

            try {
                localStorage.setItem(CACHE_KEY, JSON.stringify({
                    data: iconListCache,
                    timestamp: Date.now()
                }));
            } catch (e) {}

            return iconListCache;
        } catch (err) {
            console.warn(`Failed to fetch icons from ${url}`, err);
        }
    }

    if (iconListCache.length <= FALLBACK_ICONS.length) {
        iconListCache = [...FALLBACK_ICONS];
    }
    return iconListCache;
};

export const resolveSlug = (query: string): string => {
    if (!query) return '';
    const lower = query.toLowerCase();
    const exactMatch = iconListCache.find(i => i.slug === lower || i.title.toLowerCase() === lower);
    return exactMatch ? exactMatch.slug : slugify(query);
};

export const fetchIconSvg = async (slug: string): Promise<string | null> => {
  if (!slug) return null;
  if (svgContentCache.has(slug)) return svgContentCache.get(slug)!;

  const cleanSlug = encodeURIComponent(slug.toLowerCase());
  try {
    const url = `${ICON_BASE_URL}/${cleanSlug}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const text = await response.text();
    if (text.includes('<svg')) {
        svgContentCache.set(slug, text);
        return text;
    }
    return null;
  } catch (error) {
    return null;
  }
};
