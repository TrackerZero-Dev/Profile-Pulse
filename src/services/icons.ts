// services/icons.ts
const DATA_URL = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/_data/simple-icons.json';
const ICON_BASE_URL = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons';
const VALID_SLUG_REGEX = /^[a-z0-9-]+$/i;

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

const fetchWithTimeout = async (url: string, timeoutMs: number): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
};

export const fetchIconList = async (): Promise<SimpleIcon[]> => {
    if (iconListCache.length > 0) return iconListCache;

    try {
        const res = await fetchWithTimeout(DATA_URL, 5000);
        if (!res.ok) throw new Error('Failed to fetch icon metadata');

        const rawData = await res.json();
        const iconsArray = Array.isArray(rawData) ? rawData : (rawData.icons || []);

        iconListCache = iconsArray.map((i: any) => ({
            title: i.title,
            slug: i.slug || slugify(i.title),
            hex: i.hex
        }));

        return iconListCache;
    } catch (err) {
        console.error('Icon metadata fetch error:', err);
        return [];
    }
};

export const resolveSlug = (query: string): string => {
    if (!query) return '';
    if (iconListCache.length === 0) return slugify(query);
    const lower = query.toLowerCase().trim();
    const exactMatch = iconListCache.find(i => i.slug === lower || i.title.toLowerCase() === lower);
    return exactMatch ? exactMatch.slug : slugify(query);
};

export const fetchIconSvg = async (slug: string): Promise<string | null> => {
  if (!slug) return null;
  const normalizedSlug = slug.toLowerCase().trim();
  if (!VALID_SLUG_REGEX.test(normalizedSlug)) return null;
  if (svgContentCache.has(normalizedSlug)) return svgContentCache.get(normalizedSlug)!;

  try {
    const url = `${ICON_BASE_URL}/${encodeURIComponent(normalizedSlug)}.svg`;
    const response = await fetchWithTimeout(url, 2500);
    if (!response.ok) return null;
    const text = await response.text();
    if (text.includes('<svg')) {
        svgContentCache.set(normalizedSlug, text);
        return text;
    }
    return null;
  } catch {
    return null;
  }
};