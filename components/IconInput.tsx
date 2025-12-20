
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { fetchIconList, SimpleIcon, resolveSlug } from '../services/icons';

interface IconInputProps {
    label: string;
    value: string;
    onChange: (val: string) => void;
}

const IconInput: React.FC<IconInputProps> = ({ label, value, onChange }) => {
    const [suggestions, setSuggestions] = useState<SimpleIcon[]>([]);
    const [allIcons, setAllIcons] = useState<SimpleIcon[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [imgError, setImgError] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Refined High-relevance filtering
    const filterSuggestions = useCallback((val: string, iconsList: SimpleIcon[]) => {
        const query = val.toLowerCase().trim();
        
        if (!query) {
             setSuggestions(iconsList.slice(0, 10)); 
             return;
        }

        const filtered = iconsList
            .filter(i => {
                const title = i.title.toLowerCase();
                const slug = i.slug.toLowerCase();
                return title.includes(query) || slug.includes(query);
            })
            .sort((a, b) => {
                 const aTitle = a.title.toLowerCase();
                 const bTitle = b.title.toLowerCase();
                 const aSlug = a.slug.toLowerCase();
                 const bSlug = b.slug.toLowerCase();
                 
                 // 1. Exact match priority
                 const aExact = aSlug === query || aTitle === query;
                 const bExact = bSlug === query || bTitle === query;
                 if (aExact && !bExact) return -1;
                 if (!aExact && bExact) return 1;
                 
                 // 2. Starts with query priority
                 const aStarts = aTitle.startsWith(query) || aSlug.startsWith(query);
                 const bStarts = bTitle.startsWith(query) || bSlug.startsWith(query);
                 if (aStarts && !bStarts) return -1;
                 if (!aStarts && bStarts) return 1;

                 // 3. Length priority (shorter matches first)
                 if (aTitle.length !== bTitle.length) return aTitle.length - bTitle.length;

                 return aTitle.localeCompare(bTitle);
            })
            .slice(0, 10);

        setSuggestions(filtered);
    }, []);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            const icons = await fetchIconList();
            setAllIcons(icons);
            setIsLoading(false);
            // Immediately filter if there is an existing value
            if (value) filterSuggestions(value, icons);
        };
        load();
    }, [filterSuggestions, value]);

    useEffect(() => {
        setImgError(false);
    }, [value]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        onChange(val);
        filterSuggestions(val, allIcons);
        setIsOpen(true);
    };

    const handleFocus = () => {
        filterSuggestions(value, allIcons);
        setIsOpen(true);
    };

    const handleSelect = (slug: string) => {
        onChange(slug);
        setIsOpen(false);
    };

    const previewSlug = useMemo(() => {
        if (!value) return '';
        const lower = value.toLowerCase().trim();
        const found = allIcons.find(i => i.slug === lower || i.title.toLowerCase() === lower);
        return found ? found.slug : resolveSlug(value);
    }, [value, allIcons]);

    const contrastPattern = {
        backgroundImage: 'linear-gradient(45deg, #ddd 25%, transparent 25%), linear-gradient(-45deg, #ddd 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ddd 75%), linear-gradient(-45deg, transparent 75%, #ddd 75%)',
        backgroundSize: '8px 8px',
        backgroundColor: '#eee'
    };

    return (
        <div className={`w-full relative ${isOpen ? 'z-[100]' : 'z-20'}`} ref={containerRef}>
            <label className="block text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">{label}</label>
            <div className="flex gap-2 relative">
                <input 
                    type="text" 
                    value={value} 
                    onChange={handleInput}
                    onFocus={handleFocus}
                    placeholder={isLoading && allIcons.length === 0 ? "Loading..." : "Search icons..."}
                    className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-anilist-blue transition-all placeholder-gray-400 pr-10"
                />
                 {previewSlug && !imgError && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 pointer-events-none p-1.5 rounded-lg shadow-inner border border-gray-200 dark:border-gray-600 flex items-center justify-center overflow-hidden" style={contrastPattern}>
                       <img 
                           src={`https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${encodeURIComponent(previewSlug)}.svg`} 
                           alt="" 
                           className="w-full h-full object-contain" 
                           onError={() => setImgError(true)}
                           crossOrigin="anonymous"
                        />
                    </div>
                )}
            </div>

            {isOpen && (
                <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-2xl shadow-2xl overflow-hidden animate-fade-in z-[110]">
                    {isLoading && allIcons.length === 0 ? (
                        <div className="p-4 text-center text-[10px] font-bold text-gray-400 animate-pulse uppercase tracking-widest">
                            Syncing Library...
                        </div>
                    ) : suggestions.length > 0 ? (
                        <div className="divide-y divide-gray-100 dark:divide-gray-800">
                            {suggestions.map((icon) => (
                                <button
                                    key={icon.slug}
                                    onClick={() => handleSelect(icon.slug)}
                                    className="w-full text-left px-4 py-3 text-xs hover:bg-anilist-blue/5 dark:hover:bg-anilist-highlight transition-all flex items-center gap-4 group"
                                >
                                    <div className="w-8 h-8 p-1.5 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600 flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110" style={contrastPattern}>
                                        <img 
                                            src={`https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${encodeURIComponent(icon.slug)}.svg`} 
                                            className="w-full h-full object-contain" 
                                            alt="" 
                                            loading="lazy"
                                            onError={(e) => e.currentTarget.style.opacity = '0'}
                                            crossOrigin="anonymous"
                                        />
                                    </div>
                                    <div className="flex flex-col overflow-hidden">
                                        <span className="text-gray-800 dark:text-gray-200 font-bold group-hover:text-anilist-blue truncate">{icon.title}</span>
                                        <span className="text-[10px] text-gray-400 font-mono opacity-60 truncate">{icon.slug}</span>
                                    </div>
                                    <div className="ml-auto flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: `#${icon.hex}` }}></div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="p-6 text-center text-xs text-gray-400 italic">
                            No icons found for "{value}"
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default IconInput;
