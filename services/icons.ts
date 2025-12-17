// services/icons.ts

const CDN_BASE = 'https://cdn.simpleicons.org';
const DATA_URL = 'https://raw.githubusercontent.com/simple-icons/simple-icons/develop/_data/simple-icons.json';

export interface SimpleIcon {
  title: string;
  slug: string;
  hex: string;
}

let iconCache: SimpleIcon[] | null = null;

export const fetchIconList = async (): Promise<SimpleIcon[]> => {
    if (iconCache) return iconCache;
    try {
        const res = await fetch(DATA_URL);
        if (!res.ok) throw new Error('Failed to fetch icons');
        const data = await res.json();
        // Normalize
        iconCache = data.map((i: any) => ({
            title: i.title,
            slug: i.slug || i.title.toLowerCase().replace(/[^a-z0-9]/g, ''), // Fallback slug generation
            hex: i.hex
        }));
        return iconCache || [];
    } catch (err) {
        console.error(err);
        return [];
    }
};

export const fetchIconSvg = async (slug: string, color: string = 'default'): Promise<string | null> => {
  if (!slug) return null;
  
  // Sanitize slug
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9+]/g, '');
  const cleanColor = color.replace('#', '');
  
  try {
    const url = `${CDN_BASE}/${cleanSlug}/${cleanColor}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.text();
  } catch (error) {
    console.error(`Failed to fetch icon: ${slug}`, error);
    return null;
  }
};