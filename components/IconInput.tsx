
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

    const filterSuggestions = useCallback((val: string, iconsList: SimpleIcon[]) => {
        const lowerVal = val.toLowerCase();
        
        if (!val) {
             setSuggestions(iconsList.slice(0, 50)); 
             return;
        }

        const filtered = iconsList
            .filter(i => i.title.toLowerCase().includes(lowerVal) || i.slug.includes(lowerVal))
            .sort((a, b) => {
                 const aExact = a.slug === lowerVal || a.title.toLowerCase() === lowerVal;
                 const bExact = b.slug === lowerVal || b.title.toLowerCase() === lowerVal;
                 if (aExact && !bExact) return -1;
                 if (!aExact && bExact) return 1;
                 
                 const aStart = a.title.toLowerCase().startsWith(lowerVal) || a.slug.startsWith(lowerVal);
                 const bStart = b.title.toLowerCase().startsWith(lowerVal) || b.slug.startsWith(lowerVal);
                 if (aStart && !bStart) return -1;
                 if (!aStart && bStart) return 1;

                 return 0;
            })
            .slice(0, 50);
        setSuggestions(filtered);
    }, []);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            const icons = await fetchIconList();
            setAllIcons(icons);
            setIsLoading(false);
            // If the user already started typing, refresh suggestions now that we have the full list
            if (value || isOpen) {
                filterSuggestions(value, icons);
            }
        };
        load();
    }, [filterSuggestions]);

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
        if (allIcons.length > 0) {
            const found = allIcons.find(i => i.slug === value.toLowerCase() || i.title.toLowerCase() === value.toLowerCase());
            if (found) return found.slug;
        }
        return resolveSlug(value);
    }, [value, allIcons]);

    const contrastPattern = {
        backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
        backgroundSize: '6px 6px',
        backgroundColor: '#f0f0f0'
    };

    return (
        <div className={`w-full relative ${isOpen ? 'z-[100]' : 'z-20'}`} ref={containerRef}>
            <label className="block text-xs font-bold text-gray-400 mb-1 uppercase">{label}</label>
            <div className="flex gap-2 relative">
                <input 
                    type="text" 
                    value={value} 
                    onChange={handleInput}
                    onFocus={handleFocus}
                    placeholder={isLoading && allIcons.length < 100 ? "Loading library..." : "e.g. anilist"}
                    className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-anilist-blue transition-colors placeholder-gray-400"
                />
                 {previewSlug && !imgError && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 pointer-events-none p-1 rounded-md shadow-sm border border-gray-200 dark:border-gray-600 flex items-center justify-center overflow-hidden" style={contrastPattern}>
                       <img 
                           src={`https://cdn.simpleicons.org/${encodeURIComponent(previewSlug)}`} 
                           alt="" 
                           className="w-full h-full object-contain" 
                           onError={() => setImgError(true)}
                           crossOrigin="anonymous"
                        />
                    </div>
                )}
            </div>

            {isOpen && (
                <div className="absolute top-full left-0 w-full mt-1 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-lg shadow-xl max-h-48 overflow-y-auto animate-fade-in custom-scrollbar">
                    {isLoading && allIcons.length < 100 ? (
                        <div className="p-3 text-center text-xs text-gray-400 italic">
                            Fetching SimpleIcons library...
                        </div>
                    ) : suggestions.length > 0 ? (
                        suggestions.map((icon) => (
                            <button
                                key={icon.slug}
                                onClick={() => handleSelect(icon.slug)}
                                className="w-full text-left px-3 py-2 text-xs hover:bg-gray-100 dark:hover:bg-anilist-highlight transition-colors flex items-center gap-3 border-b border-gray-100 dark:border-gray-800 last:border-0"
                            >
                                <div className="w-6 h-6 p-1 rounded-md shadow-sm border border-gray-200 dark:border-gray-600 flex items-center justify-center flex-shrink-0" style={contrastPattern}>
                                    <img 
                                        src={`https://cdn.simpleicons.org/${encodeURIComponent(icon.slug)}`} 
                                        className="w-full h-full object-contain" 
                                        alt="" 
                                        onError={(e) => e.currentTarget.style.opacity = '0'}
                                        crossOrigin="anonymous"
                                    />
                                </div>
                                <span className="text-gray-700 dark:text-gray-200 truncate font-medium">{icon.title}</span>
                                <span className="text-gray-400 ml-auto text-[9px] opacity-50 font-mono">{icon.slug}</span>
                            </button>
                        ))
                    ) : (
                        <div className="p-3 text-center text-xs text-gray-400">
                            {isLoading ? "Searching library..." : "No matching icons found."}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default IconInput;
