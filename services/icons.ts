
// services/icons.ts
import { dbService } from './db';

const DATA_URL = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/_data/simple-icons.json';
const ICON_BASE_URL = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons';

export interface SimpleIcon {
  title: string;
  slug: string;
  hex: string;
}

let iconListCache: SimpleIcon[] = [];
const svgContentCache = new Map<string, string>();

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

export const fetchIconList = async (): Promise<SimpleIcon[]> => {
    if (iconListCache.length > 0) return iconListCache;

    try {
        const cached = await dbService.getIconCache();
        // Valid for 7 days
        if (cached && Date.now() - cached.timestamp < 1000 * 60 * 60 * 24 * 7 && cached.data && cached.data.length > 0) {
            iconListCache = cached.data;
            return iconListCache;
        }
    } catch (e) {}

    try {
        const res = await fetch(DATA_URL);
        if (!res.ok) throw new Error('Failed to fetch icon metadata');
        
        const rawData = await res.json();
        const iconsArray = rawData.icons || [];
        
        iconListCache = iconsArray.map((i: any) => ({
            title: i.title,
            slug: i.slug || slugify(i.title), 
            hex: i.hex
        }));

        await dbService.setIconCache(iconListCache);
        return iconListCache;
    } catch (err) {
        console.error('Icon metadata fetch error:', err);
        return iconListCache;
    }
};

export const resolveSlug = (query: string): string => {
    if (!query) return '';
    const lower = query.toLowerCase().trim();
    // Try exact slug or exact title match
    const exactMatch = iconListCache.find(i => i.slug === lower || i.title.toLowerCase() === lower);
    return exactMatch ? exactMatch.slug : slugify(query);
};

export const fetchIconSvg = async (slug: string): Promise<string | null> => {
  if (!slug) return null;
  if (svgContentCache.has(slug)) return svgContentCache.get(slug)!;

  const cleanSlug = encodeURIComponent(slug.toLowerCase().trim());
  try {
    const url = `${ICON_BASE_URL}/${cleanSlug}.svg`;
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
