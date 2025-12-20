import React, { useState, useEffect, useRef, useMemo } from 'react';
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

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            try {
                const icons = await fetchIconList();
                setAllIcons(icons);
            } catch (e) {
                console.error("Failed to load icon library", e);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, []);

    useEffect(() => {
        if (!isOpen) {
            setSuggestions([]);
            return;
        }
        if (allIcons.length === 0) return;

        const query = value.toLowerCase().trim();
        
        if (!query) {
             setSuggestions(allIcons.slice(0, 10)); 
             return;
        }

        const filtered = allIcons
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
                 
                 const aExact = aSlug === query || aTitle === query;
                 const bExact = bSlug === query || bTitle === query;
                 if (aExact && !bExact) return -1;
                 if (!aExact && bExact) return 1;
                 
                 const aStarts = aTitle.startsWith(query) || aSlug.startsWith(query);
                 const bStarts = bTitle.startsWith(query) || bSlug.startsWith(query);
                 if (aStarts && !bStarts) return -1;
                 if (!aStarts && bStarts) return 1;

                 return aTitle.length - bTitle.length;
            })
            .slice(0, 10);

        setSuggestions(filtered);
    }, [value, allIcons, isOpen]);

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
        setImgError(false);
        onChange(e.target.value);
        if (!isOpen) setIsOpen(true);
    };

    const handleSelect = (icon: SimpleIcon) => {
        onChange(icon.slug);
        setIsOpen(false);
    };

    const selectedIcon = useMemo(() => {
        if (!value) return null;
        const lower = value.toLowerCase().trim();
        if (allIcons.length === 0) return null;
        return allIcons.find(i => i.slug === lower || i.title.toLowerCase() === lower) || null;
    }, [value, allIcons]);

    const previewSlug = selectedIcon ? selectedIcon.slug : resolveSlug(value);

    const checkerboardStyle = {
        backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
        backgroundSize: '6px 6px',
        backgroundColor: '#eee'
    };

    return (
        <div className={`w-full relative ${isOpen ? 'z-50' : ''}`} ref={containerRef}>
            <label className="block text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">{label}</label>
            <div className="relative">
                <input 
                    type="text" 
                    value={value} 
                    onChange={handleInput}
                    onFocus={() => setIsOpen(true)}
                    placeholder={isLoading ? "Loading library..." : "e.g. anilist"}
                    className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-anilist-blue transition-all placeholder-gray-400 pr-10 shadow-sm"
                />
                 {previewSlug && value && (
                    <div 
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 pointer-events-none p-1.5 rounded-lg border border-gray-200 dark:border-gray-600 flex items-center justify-center overflow-hidden" 
                        style={checkerboardStyle}
                        aria-hidden="true"
                    >
                        {!imgError && (
                             <div 
                                className="w-full h-full"
                                style={{
                                    backgroundColor: selectedIcon ? `#${selectedIcon.hex}` : 'currentColor',
                                    WebkitMaskImage: `url(https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${encodeURIComponent(previewSlug)}.svg)`,
                                    maskImage: `url(https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${encodeURIComponent(previewSlug)}.svg)`,
                                    WebkitMaskRepeat: 'no-repeat',
                                    maskRepeat: 'no-repeat',
                                    WebkitMaskPosition: 'center',
                                    maskPosition: 'center',
                                    WebkitMaskSize: 'contain',
                                    maskSize: 'contain'
                                }}
                            />
                        )}
                        <img 
                           src={`https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${encodeURIComponent(previewSlug)}.svg`} 
                           onError={() => setImgError(true)}
                           onLoad={() => setImgError(false)}
                           className="hidden"
                           alt=""
                        />
                    </div>
                )}
            </div>

            {isOpen && (
                <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-2xl shadow-2xl overflow-hidden animate-fade-in z-50 max-h-64 overflow-y-auto no-scrollbar">
                    {isLoading && allIcons.length === 0 ? (
                        <div className="p-6 text-center">
                             <div className="w-5 h-5 border-2 border-anilist-blue border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                             <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Warming Up...</p>
                        </div>
                    ) : suggestions.length > 0 ? (
                        <div className="divide-y divide-gray-100 dark:divide-gray-800">
                            {suggestions.map((icon) => (
                                <button
                                    key={icon.slug}
                                    onClick={() => handleSelect(icon)}
                                    className="w-full text-left px-4 py-3 text-xs hover:bg-anilist-blue/5 dark:hover:bg-anilist-highlight transition-all flex items-center gap-4 group"
                                >
                                    <div className="w-8 h-8 p-1.5 rounded-lg border border-gray-200 dark:border-gray-600 flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110" style={checkerboardStyle}>
                                        <div 
                                            className="w-full h-full"
                                            style={{
                                                backgroundColor: `#${icon.hex}`,
                                                WebkitMaskImage: `url(https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${encodeURIComponent(icon.slug)}.svg)`,
                                                maskImage: `url(https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${encodeURIComponent(icon.slug)}.svg)`,
                                                WebkitMaskRepeat: 'no-repeat',
                                                maskRepeat: 'no-repeat',
                                                WebkitMaskPosition: 'center',
                                                maskPosition: 'center',
                                                WebkitMaskSize: 'contain',
                                                maskSize: 'contain'
                                            }}
                                        />
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-gray-800 dark:text-gray-200 font-bold group-hover:text-anilist-blue truncate">{icon.title}</span>
                                        <span className="text-[9px] text-gray-400 font-mono opacity-60 truncate">{icon.slug}</span>
                                    </div>
                                    <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500">#{icon.hex}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="p-6 text-center text-xs text-gray-400 italic">
                            No matching icons found for "{value}"
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default IconInput;
