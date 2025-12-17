// services/icons.ts

const CDN_BASE = 'https://cdn.simpleicons.org';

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