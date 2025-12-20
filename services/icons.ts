// services/icons.ts

const GITHUB_DATA_URL = 'https://raw.githubusercontent.com/simple-icons/simple-icons/develop/_data/simple-icons.json';
const CDN_DATA_URL = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/_data/simple-icons.json';
const ICON_BASE_URL = 'https://cdn.simpleicons.org';

export interface SimpleIcon {
  title: string;
  slug: string;
  hex: string;
}

let iconCache: SimpleIcon[] | null = null;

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

const rgbToHex = (r: number, g: number, b: number) => {
  return ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};

const normalizeColorForCdn = (color: string): string => {
  if (!color) return 'default';
  if (color === 'transparent') return 'default'; // CDN doesn't support transparent, fallback to brand color
  
  const c = color.trim().toLowerCase();
  
  // Handle Hex
  if (c.startsWith('#')) return c.replace('#', '');
  
  // Handle RGB/RGBA
  const rgbMatch = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1]);
    const g = parseInt(rgbMatch[2]);
    const b = parseInt(rgbMatch[3]);
    return rgbToHex(r, g, b);
  }

  // Handle Named Colors (CDN supports most, pass through)
  return color;
};

export const fetchIconList = async (): Promise<SimpleIcon[]> => {
    if (iconCache) return iconCache;
    try {
        // Try GitHub Raw first
        let res = await fetch(GITHUB_DATA_URL);
        if (!res.ok) {
            // Fallback to JSDelivr
            res = await fetch(CDN_DATA_URL);
        }
        if (!res.ok) throw new Error('Failed to fetch icons');
        
        const data = await res.json();
        
        // Map and normalize
        iconCache = data.map((i: any) => ({
            title: i.title,
            slug: i.slug || slugify(i.title), // Use correct slugify logic
            hex: i.hex
        }));
        return iconCache || [];
    } catch (err) {
        console.error("Icon fetch error:", err);
        return [];
    }
};

export const fetchIconSvg = async (slug: string, color: string = 'default'): Promise<string | null> => {
  if (!slug) return null;
  
  // Clean slug but allow valid SimpleIcons characters
  const cleanSlug = encodeURIComponent(slug.toLowerCase());
  const cleanColor = normalizeColorForCdn(color);
  
  try {
    const url = `${ICON_BASE_URL}/${cleanSlug}/${cleanColor}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.text();
  } catch (error) {
    console.error(`Failed to fetch icon: ${slug}`, error);
    return null;
  }
};