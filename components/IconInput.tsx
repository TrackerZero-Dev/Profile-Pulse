import React, { useState, useEffect, useRef } from 'react';
import { fetchIconList, SimpleIcon } from '../services/icons';

interface IconInputProps {
    label: string;
    value: string;
    onChange: (val: string) => void;
}

const IconInput: React.FC<IconInputProps> = ({ label, value, onChange }) => {
    const [suggestions, setSuggestions] = useState<SimpleIcon[]>([]);
    const [allIcons, setAllIcons] = useState<SimpleIcon[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [imgError, setImgError] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchIconList().then(setAllIcons);
    }, []);

    // Reset image error when value changes to try loading new slug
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
        filterSuggestions(val);
        setIsOpen(true);
    };

    const handleFocus = () => {
        if (allIcons.length > 0) {
            filterSuggestions(value);
            setIsOpen(true);
        }
    };

    const filterSuggestions = (val: string) => {
        const lowerVal = val.toLowerCase();
        if (!val) {
             setSuggestions([]); 
             return;
        }

        const filtered = allIcons
            .filter(i => i.title.toLowerCase().includes(lowerVal) || i.slug.includes(lowerVal))
            .sort((a, b) => {
                 const aExact = a.slug === lowerVal || a.title.toLowerCase() === lowerVal;
                 const bExact = b.slug === lowerVal || b.title.toLowerCase() === lowerVal;
                 if (aExact && !bExact) return -1;
                 if (!aExact && bExact) return 1;
                 return 0;
            })
            .slice(0, 50);
        setSuggestions(filtered);
    };

    const handleSelect = (slug: string) => {
        onChange(slug);
        setIsOpen(false);
    };

    return (
        <div className={`w-full relative ${isOpen ? 'z-50' : 'z-20'}`} ref={containerRef}>
            <label className="block text-xs font-bold text-gray-400 mb-1 uppercase">{label}</label>
            <div className="flex gap-2 relative">
                <input 
                    type="text" 
                    value={value} 
                    onChange={handleInput}
                    onFocus={handleFocus}
                    placeholder="e.g. anilist"
                    className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-anilist-blue transition-colors placeholder-gray-400"
                />
                 {value && !imgError && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none p-0.5 bg-white rounded-md shadow-sm border border-gray-100 flex items-center justify-center">
                       <img 
                           src={`https://cdn.simpleicons.org/${value.toLowerCase()}`} 
                           alt="" 
                           className="w-full h-full object-contain" 
                           onError={() => setImgError(true)} 
                        />
                    </div>
                )}
            </div>

            {isOpen && suggestions.length > 0 && (
                <div className="absolute top-full left-0 w-full mt-1 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-lg shadow-xl max-h-48 overflow-y-auto animate-fade-in">
                    {suggestions.map((icon) => (
                        <button
                            key={icon.slug}
                            onClick={() => handleSelect(icon.slug)}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-gray-100 dark:hover:bg-anilist-highlight transition-colors flex items-center gap-3 border-b border-gray-100 dark:border-gray-800 last:border-0"
                        >
                            <div className="w-5 h-5 p-0.5 bg-white rounded-md shadow-sm border border-gray-100 flex items-center justify-center flex-shrink-0">
                                <img 
                                    src={`https://cdn.simpleicons.org/${icon.slug}`} 
                                    className="w-full h-full object-contain" 
                                    alt="" 
                                    onError={(e) => e.currentTarget.style.opacity = '0'}
                                />
                            </div>
                            <span className="text-gray-700 dark:text-gray-200 truncate font-medium">{icon.title}</span>
                            <span className="text-gray-400 ml-auto text-[9px] opacity-50 font-mono">{icon.slug}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default IconInput;