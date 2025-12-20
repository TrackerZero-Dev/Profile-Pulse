
// services/icons.ts

const GITHUB_DATA_URL = 'https://raw.githubusercontent.com/simple-icons/simple-icons/develop/_data/simple-icons.json';
const ICON_BASE_URL = 'https://cdn.simpleicons.org';

export interface SimpleIcon {
  title: string;
  slug: string;
  hex: string;
}

const FALLBACK_ICONS: SimpleIcon[] = [
    { title: "Anilist", slug: "anilist", hex: "02A9FF" },
    { title: "GitHub", slug: "github", hex: "181717" },
    { title: "Twitter", slug: "twitter", hex: "1DA1F2" },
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
    { title: "Gmail", slug: "gmail", hex: "EA4335" }
];

let iconListCache: SimpleIcon[] = [...FALLBACK_ICONS];
const svgContentCache = new Map<string, string>();

// Helper to match Simple Icons slugification rules
const slugify = (title: string): string => {
    return title.toLowerCase()
        .replace(/\+/g, 'plus')
        .replace(/\./g, 'dot')
        .replace(/&/g, 'and')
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

export const fetchIconList = async (): Promise<SimpleIcon[]> => {
    // Try LocalStorage first
    try {
        const local = localStorage.getItem('simple_icons_cache');
        if (local) {
            const parsed = JSON.parse(local);
            // Cache valid for 7 days
            if (Date.now() - parsed.timestamp < 1000 * 60 * 60 * 24 * 7) {
                iconListCache = parsed.data;
                // Merge fallback if missing (basic dedupe)
                if (iconListCache.length < FALLBACK_ICONS.length) {
                     iconListCache = [...FALLBACK_ICONS, ...iconListCache];
                }
                return iconListCache;
            }
        }
    } catch (e) {
        console.warn('Failed to load icons from local storage');
    }

    // Fetch from Network
    try {
        const res = await fetch(GITHUB_DATA_URL);
        if (!res.ok) throw new Error('Failed to fetch icons');
        
        const data = await res.json();
        
        const freshList = data.map((i: any) => ({
            title: i.title,
            slug: i.slug || slugify(i.title), 
            hex: i.hex
        }));

        iconListCache = freshList;

        // Save to LocalStorage
        try {
            localStorage.setItem('simple_icons_cache', JSON.stringify({
                data: iconListCache,
                timestamp: Date.now()
            }));
        } catch (e) {
            // Quota exceeded
        }

        return iconListCache;
    } catch (err) {
        console.error("Icon fetch error, using fallback:", err);
        return iconListCache;
    }
};

// New helper to find the correct slug from the cache based on input text
export const resolveSlug = (query: string): string => {
    if (!query) return '';
    const lower = query.toLowerCase();
    
    // 1. Check cache
    if (iconListCache) {
        const exactMatch = iconListCache.find(i => i.slug === lower || i.title.toLowerCase() === lower);
        if (exactMatch) return exactMatch.slug;
    }

    // 2. Fallback to slugification
    return slugify(query);
};

export const fetchIconSvg = async (slug: string): Promise<string | null> => {
  if (!slug) return null;
  
  // Check memory cache
  if (svgContentCache.has(slug)) {
      return svgContentCache.get(slug)!;
  }

  const cleanSlug = encodeURIComponent(slug.toLowerCase());
  try {
    const url = `${ICON_BASE_URL}/${cleanSlug}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const text = await response.text();
    
    // Validate it looks like SVG
    if (text.includes('<svg')) {
        svgContentCache.set(slug, text);
        return text;
    }
    return null;
  } catch (error) {
    console.error(`Failed to fetch icon SVG: ${slug}`, error);
    return null;
  }
};
