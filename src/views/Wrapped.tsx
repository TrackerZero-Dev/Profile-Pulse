
import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchUserMediaList, fetchAnilistUser, searchAnilistUsers, fetchUserActivities, AnilistSearchResult, MediaListEntry, AnilistUser } from '../services/anilist';
import { WrappedStats, WrappedFocusMode, WrappedContentMode } from '../services/wrappedStats';
import { domToBlob } from 'modern-screenshot';
import { toBlob as htmlToImageToBlob } from 'html-to-image';
import { getEmbeddedFontCSS, preloadEmbeddedFonts } from '../utils/fontEmbedder';
import { Link } from 'react-router-dom';
import {
    CheckIcon,
    CloseIcon,
    FitScreenIcon,
    AnalyticsChartIcon,
    TemplateLayoutIcon,
    PaletteSwatchIcon,
    ImageFrameIcon,
    HeartContributionIcon,
    InfoCircleIcon,
    DownloadTrayIcon,
    SlidersTuneIcon
} from '../components/Icons';
import ColorPicker from '../components/ColorPicker';
import { dbService } from '../services/db';
import Template1 from '../components/Template1';
import Template2 from '../components/Template2';
import Template3 from '../components/Template3';
import Template4 from '../components/Template4';
import { get, set } from 'idb-keyval';
import { supabase } from '../services/supabase';
import { resolveCorsDataUrl } from '../utils/imageLoader';

// --- COLOR EXTRACTION ---
const extractDominantColor = async (imageUrl: string): Promise<string | null> => {
    const safeUrl = (await resolveCorsDataUrl(imageUrl)) || imageUrl;
    return new Promise((resolve) => {
        const img = new Image();
        if (!safeUrl.startsWith('data:') && !safeUrl.startsWith('blob:')) {
            img.crossOrigin = 'Anonymous';
        }
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            
            // Downscale for performance
            canvas.width = 50;
            canvas.height = 50;
            ctx.drawImage(img, 0, 0, 50, 50);
            
            try {
                const imageData = ctx.getImageData(0, 0, 50, 50).data;
                let r = 0, g = 0, b = 0, count = 0;
                
                for (let i = 0; i < imageData.length; i += 4) {
                    // Skip transparent/very dark/very light pixels
                    if (imageData[i+3] < 128) continue;
                    const brightness = (imageData[i] * 299 + imageData[i+1] * 587 + imageData[i+2] * 114) / 1000;
                    if (brightness < 20 || brightness > 240) continue;
                    
                    r += imageData[i];
                    g += imageData[i+1];
                    b += imageData[i+2];
                    count++;
                }
                
                if (count === 0) return resolve(null);
                
                r = Math.floor(r / count);
                g = Math.floor(g / count);
                b = Math.floor(b / count);
                
                // Convert to hex
                const hex = '#' + [r, g, b].map(x => {
                    const h = x.toString(16);
                    return h.length === 1 ? '0' + h : h;
                }).join('');
                
                resolve(hex);
            } catch (e) {
                resolve(null);
            }
        };
        img.onerror = () => resolve(null);
        img.src = safeUrl;
    });
};

// Helper to parse hex to [r, g, b]
const parseHex = (hex: string): [number, number, number] => {
    let clean = hex.replace('#', '');
    if (clean.length === 3) {
        clean = clean.split('').map(c => c + c).join('');
    }
    const num = parseInt(clean.substring(0, 6), 16) || 0;
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

// Helper to blend foreground color into opaque dark base color (pure solid hex)
const blendColors = (fgHex: string, bgHex: string, ratio: number): string => {
    try {
        const [r1, g1, b1] = parseHex(fgHex);
        const [r2, g2, b2] = parseHex(bgHex);
        const r = Math.round(r1 * ratio + r2 * (1 - ratio));
        const g = Math.round(g1 * ratio + g2 * (1 - ratio));
        const b = Math.round(b1 * ratio + b2 * (1 - ratio));
        return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch {
        return bgHex;
    }
};

// --- Theme Definitions ---
interface ThemeConfig {
    label: string;
    bg: string;
    text: string;
    accent: string;
    cardBg: string;
    barBg: string;
    barFill: string;
    border: string;
}

const DEFAULT_THEMES: Record<string, ThemeConfig> = {
    dynamic: { label: 'Dynamic', bg: '#0b1622', text: '#e5e7eb', accent: '#3db4f2', cardBg: '#151f2e', barBg: '#0b1622', barFill: '#3db4f2', border: '#243447' },
    dark: { label: 'Dark', bg: '#0b1622', text: '#e5e7eb', accent: '#3db4f2', cardBg: '#151f2e', barBg: '#0b1622', barFill: '#3db4f2', border: '#243447' },
    light: { label: 'Light', bg: '#f5f7fa', text: '#1e293b', accent: '#0369a1', cardBg: '#ffffff', barBg: '#e2e8f0', barFill: '#0284c7', border: '#cbd5e1' },
    midnight: { label: 'Midnight', bg: '#000000', text: '#e5e7eb', accent: '#c084fc', cardBg: '#111111', barBg: '#222222', barFill: '#a855f7', border: '#262626' },
    sunset: { label: 'Sunset', bg: '#2c0e0e', text: '#ffe4e4', accent: '#fb923c', cardBg: '#4a1c1c', barBg: '#5e2a2a', barFill: '#f97316', border: '#6b2c2c' },
    forest: { label: 'Forest', bg: '#051f12', text: '#dcfce7', accent: '#4ade80', cardBg: '#0a331e', barBg: '#051f12', barFill: '#22c55e', border: '#144d30' },
    ocean: { label: 'Ocean', bg: '#082f49', text: '#e0f2fe', accent: '#22d3ee', cardBg: '#0c4a6e', barBg: '#082f49', barFill: '#06b6d4', border: '#155e75' },
    candy: { label: 'Candy', bg: '#fdf2f8', text: '#701238', accent: '#be185d', cardBg: '#fce7f3', barBg: '#ffffff', barFill: '#be185d', border: '#f9a8d4' },
    cyber: { label: 'Cyber', bg: '#09090b', text: '#f4f4f5', accent: '#facc15', cardBg: '#18181b', barBg: '#000000', barFill: '#facc15', border: '#a16207' },
    royal: { label: 'Royal', bg: '#1e1b4b', text: '#eef2ff', accent: '#fcd34d', cardBg: '#312e81', barBg: '#1e1b4b', barFill: '#fbbf24', border: '#4338ca' },
    monochrome: { label: 'Mono', bg: '#171717', text: '#e5e5e5', accent: '#ffffff', cardBg: '#262626', barBg: '#404040', barFill: '#ffffff', border: '#404040' },
    retro: { label: 'Retro', bg: '#f4e9d8', text: '#2d2420', accent: '#a83822', cardBg: '#fdf8f0', barBg: '#e6d5bc', barFill: '#a83822', border: '#d6c1a3' },
    lavender: { label: 'Lavender', bg: '#f3e8ff', text: '#3b0764', accent: '#7e22ce', cardBg: '#ffffff', barBg: '#ede9fe', barFill: '#7e22ce', border: '#d8b4fe' },
    matcha: { label: 'Matcha', bg: '#eef3ea', text: '#1b2e1f', accent: '#2f6f44', cardBg: '#fafcf8', barBg: '#dce6d5', barFill: '#2f6f44', border: '#c5d6ba' },
    sakura_noir: { label: 'Sakura Noir', bg: '#130d14', text: '#f8eef6', accent: '#f472b6', cardBg: '#1f1621', barBg: '#2d2030', barFill: '#f472b6', border: '#3d2a42' },
    nord: { label: 'Nordic Frost', bg: '#181e28', text: '#eceff4', accent: '#88c0d0', cardBg: '#232b38', barBg: '#2e3848', barFill: '#88c0d0', border: '#384457' },
    espresso: { label: 'Espresso', bg: '#18110d', text: '#f5ebe0', accent: '#f59e0b', cardBg: '#261b15', barBg: '#36261e', barFill: '#f59e0b', border: '#4a3529' },
    manga_ink: { label: 'Manga Ink', bg: '#f2f2ef', text: '#111111', accent: '#c81e1e', cardBg: '#ffffff', barBg: '#e4e4df', barFill: '#c81e1e', border: '#d4d4ce' },
    jade: { label: 'Jade Velvet', bg: '#081c1e', text: '#e6f6f5', accent: '#2dd4bf', cardBg: '#0f2b2e', barBg: '#163b3f', barFill: '#2dd4bf', border: '#1e4e54' },
    crimson: { label: 'Crimson Velvet', bg: '#16090d', text: '#fceef2', accent: '#fb7185', cardBg: '#251016', barBg: '#361821', barFill: '#fb7185', border: '#4a212e' },
    cobalt_paper: { label: 'Cobalt Paper', bg: '#eef2f9', text: '#0f172a', accent: '#1d4ed8', cardBg: '#ffffff', barBg: '#dde5f3', barFill: '#1d4ed8', border: '#c7d4eb' }
};

// --- CONSTANTS ---
export type WrappedTemplateMode = 'template_1' | 'template_2' | 'template_3' | 'template_4';

const TEMPLATE_DIMENSIONS: Record<WrappedTemplateMode, { width: number; height: number; label: string; aspect: string; summary: string }> = {
    template_1: { width: 1440, height: 1080, label: 'Template 1', aspect: '4:3 Desktop', summary: 'Full bento grid with top anime, genre curve & milestones' },
    template_2: { width: 1080, height: 1920, label: 'Template 2', aspect: '9:16 Story', summary: 'Vertical mobile poster for Reels, Stories & Discord' },
    template_3: { width: 1920, height: 1080, label: 'Template 3', aspect: '16:9 Cinema', summary: 'Widescreen desktop showcase with studio & score panels' },
    template_4: { width: 1024, height: 1024, label: 'Template 4', aspect: '1:1 Square', summary: 'Compact square summary built for X, Reddit & feeds' },
};

const FOCUS_MODES: { id: WrappedFocusMode; label: string; shortLabel: string; desc: string }[] = [
    { id: 'balanced', label: 'Balanced', shortLabel: 'Balanced', desc: 'Combines anime & manga highlights, genres, and totals' },
    { id: 'anime', label: 'Anime-Focused', shortLabel: 'Anime', desc: 'Dedicated anime watch time, studios, episodes & rankings' },
    { id: 'manga', label: 'Manga-Focused', shortLabel: 'Manga', desc: 'Chapters, volumes, reading pace, manga rankings & diet' },
];

const CONTENT_MODES: { id: WrappedContentMode; label: string; shortLabel: string; desc: string }[] = [
    { id: 'all', label: 'All Content', shortLabel: 'All', desc: 'Includes both SFW and NSFW (18+) titles together' },
    { id: 'sfw', label: 'SFW Only', shortLabel: 'SFW', desc: 'Excludes 18+ adult entries from stats, posters & charts' },
    { id: 'nsfw', label: 'NSFW Only', shortLabel: 'NSFW', desc: 'Showcases only 18+ adult anime & manga entries' },
];

const TemplateWireframe: React.FC<{ mode: WrappedTemplateMode; active: boolean }> = ({ mode, active }) => {
    const strokeClass = active ? 'border-anilist-blue/70 bg-anilist-blue/10' : 'border-gray-300 dark:border-gray-700 bg-gray-100/80 dark:bg-[#0b1622]/70';
    const blockClass = active ? 'bg-anilist-blue/35' : 'bg-gray-300/70 dark:bg-gray-700/70';
    const accentBlock = active ? 'bg-anilist-blue' : 'bg-gray-400/70 dark:bg-gray-600';

    if (mode === 'template_1') {
        return (
            <div className={`w-16 h-12 rounded-md border p-1 grid grid-cols-3 grid-rows-2 gap-1 transition-colors ${strokeClass}`}>
                <div className={`col-span-2 rounded-[2px] ${accentBlock}`} />
                <div className={`rounded-[2px] ${blockClass}`} />
                <div className={`rounded-[2px] ${blockClass}`} />
                <div className={`col-span-2 rounded-[2px] ${blockClass}`} />
            </div>
        );
    }
    if (mode === 'template_2') {
        return (
            <div className={`w-8 h-14 rounded-md border p-1 flex flex-col gap-1 transition-colors ${strokeClass}`}>
                <div className={`h-3 rounded-[2px] ${accentBlock}`} />
                <div className={`flex-1 rounded-[2px] ${blockClass}`} />
                <div className={`h-2.5 rounded-[2px] ${blockClass}`} />
            </div>
        );
    }
    if (mode === 'template_3') {
        return (
            <div className={`w-20 h-11 rounded-md border p-1 grid grid-cols-4 gap-1 transition-colors ${strokeClass}`}>
                <div className={`col-span-1 rounded-[2px] ${accentBlock}`} />
                <div className={`col-span-2 rounded-[2px] ${blockClass}`} />
                <div className={`col-span-1 rounded-[2px] ${blockClass}`} />
            </div>
        );
    }
    return (
        <div className={`w-12 h-12 rounded-md border p-1 grid grid-cols-2 grid-rows-2 gap-1 transition-colors ${strokeClass}`}>
            <div className={`rounded-[2px] ${accentBlock}`} />
            <div className={`rounded-[2px] ${blockClass}`} />
            <div className={`rounded-[2px] ${blockClass}`} />
            <div className={`rounded-[2px] ${blockClass}`} />
        </div>
    );
};

const Wrapped = () => {
    const { t, currentUser, showToast } = useApp();
    const [username, setUsername] = useState(currentUser?.name || '');
    const [year, setYear] = useState<number | 'all'>(new Date().getFullYear());
    const [generatedYear, setGeneratedYear] = useState<number | 'all'>(new Date().getFullYear());
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<WrappedStats | null>(null);
    const [mediaList, setMediaList] = useState<MediaListEntry[] | null>(null);
    const [userProfile, setUserProfile] = useState<AnilistUser | null>(null);
    
    // Community Diet State
    const [contributeToDiet, setContributeToDiet] = useState(false);
    const [showContributeModal, setShowContributeModal] = useState(false);
    const [communityDataSource, setCommunityDataSource] = useState<'anilist' | 'aniwrapped'>('anilist');
    
    // Layout & Focus Mode State
    const [mode, setMode] = useState<WrappedTemplateMode>('template_1');
    const [focusMode, setFocusMode] = useState<WrappedFocusMode>('balanced');
    const [contentMode, setContentMode] = useState<WrappedContentMode>('all');
    const [themeKey, setThemeKey] = useState<string>('dynamic');
    const [customTheme, setCustomTheme] = useState<ThemeConfig>(DEFAULT_THEMES.dark);
    const [dynamicThemeConfig, setDynamicThemeConfig] = useState<ThemeConfig>(DEFAULT_THEMES.dynamic);

    useEffect(() => {
        if (year === 'all' || year === new Date().getFullYear()) {
            setCommunityDataSource('anilist');
            setContributeToDiet(false);
        } else if (username) {
            const hasContributed = localStorage.getItem(`contributed_diet_${year}_${username}`);
            if (hasContributed) {
                setContributeToDiet(false);
            }
        }
    }, [year, username]);

    // Update dynamic theme when user profile changes
    useEffect(() => {
        const updateDynamicTheme = async () => {
            if (userProfile) {
                let accentColor = '#3db4f2'; // Default Anilist blue
                
                // Try to get color from Anilist profile options
                if (userProfile.options?.profileColor) {
                    const color = userProfile.options.profileColor;
                    const anilistColorMap: Record<string, string> = {
                        blue: '#3db4f2',
                        purple: '#c063ff',
                        green: '#4cca51',
                        orange: '#ef881a',
                        red: '#e13333',
                        pink: '#fc9dd6',
                        gray: '#677b94'
                    };
                    if (color.startsWith('#')) {
                        accentColor = color;
                    } else if (anilistColorMap[color]) {
                        accentColor = anilistColorMap[color];
                    }
                }

                // Try to extract dominant color from banner or avatar
                let dominantColor = null;
                if (userProfile.bannerImage) {
                    dominantColor = await extractDominantColor(userProfile.bannerImage);
                }
                if (!dominantColor && userProfile.avatar?.large) {
                    dominantColor = await extractDominantColor(userProfile.avatar.large);
                }

                // Composite dominant color onto standard dark base (#0b1622 / #151f2e) to generate 100% solid, opaque colors.
                // This ensures external app light/dark theme switches NEVER bleed through or alter the template canvas.
                const primaryTint = dominantColor || accentColor;
                const solidBg = blendColors(primaryTint, '#0b1622', 0.12);
                const solidCardBg = blendColors(primaryTint, '#151f2e', 0.18);
                const solidBorder = blendColors(primaryTint, '#151f2e', 0.28);
                
                setDynamicThemeConfig({
                    label: 'Dynamic',
                    bg: solidBg,
                    text: '#f3f4f6',
                    accent: accentColor,
                    cardBg: solidCardBg,
                    barBg: solidBg,
                    barFill: accentColor,
                    border: solidBorder
                });
            }
        };
        updateDynamicTheme();
    }, [userProfile]);
    // Search States
    const [suggestions, setSuggestions] = useState<AnilistSearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const [recentSearches, setRecentSearches] = useState<AnilistSearchResult[]>([]);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Scaling State for Mobile View
    const [fitToScreen, setFitToScreen] = useState(true);
    const [scale, setScale] = useState(1);

    const abortControllerRef = useRef<AbortController | null>(null);
    const workerRef = useRef<Worker | null>(null);

    const cardRef = useRef<HTMLDivElement>(null);
    const previewContainerRef = useRef<HTMLDivElement>(null);

    // Preload embedded fonts into memory as early as possible so downloads are instant with matching typography
    useEffect(() => {
        preloadEmbeddedFonts();
    }, []);

    // Calculate "Fit to Screen" Scale
    useEffect(() => {
        if (!fitToScreen) {
            setScale(1);
            return;
        }
        
        const handleResize = () => {
            if (previewContainerRef.current) {
                const parentWidth = previewContainerRef.current.clientWidth;
                const availableWidth = Math.max(300, parentWidth - 80);
                const w = TEMPLATE_DIMENSIONS[mode].width;
                const newScale = Math.min(1, availableWidth / w);
                setScale(newScale);
            }
        };

        handleResize();
        // Small delay to ensure DOM is updated after stats change
        const timer = setTimeout(handleResize, 100);
        
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
            clearTimeout(timer);
        };
    }, [fitToScreen, mode, stats]);

    useEffect(() => {
        if (currentUser) {
            setUsername(currentUser.name);
        }
        
        // Load settings and data
        const load = async () => {
            const savedCustomTheme = await dbService.getSetting<ThemeConfig>('custom_theme_config');
            const savedRecents = localStorage.getItem('recent_searches_wrapped');

            if (savedCustomTheme) {
                setCustomTheme(savedCustomTheme);
            }

            if (savedRecents) {
                setRecentSearches(JSON.parse(savedRecents));
            }
        };
        load();
    }, [currentUser]);

    // Auto-save Custom Theme
    useEffect(() => {
        if (themeKey === 'custom') {
            const timer = setTimeout(() => {
                dbService.setSetting('custom_theme_config', customTheme);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [customTheme, themeKey]);

    // Search Logic
    useEffect(() => {
        const timer = setTimeout(async () => {
            if (username.length >= 2 && isSearching) {
                const results = await searchAnilistUsers(username);
                setSuggestions(results);
                setShowDropdown(results.length > 0);
            } else {
                setSuggestions([]);
                setShowDropdown(false);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [username, isSearching]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        setUsername(e.target.value);
        setIsSearching(true);
    };

    const selectUser = (user: AnilistSearchResult) => {
        setUsername(user.name);
        setShowDropdown(false);
        setIsSearching(false);
        
        // Add to recents
        const newRecents = [user, ...recentSearches.filter(r => r.id !== user.id)].slice(0, 5);
        setRecentSearches(newRecents);
        localStorage.setItem('recent_searches_wrapped', JSON.stringify(newRecents));
    };

    const [forceRefresh, setForceRefresh] = useState(false);
    const [quickMode, setQuickMode] = useState(false);
    const [progressMsg, setProgressMsg] = useState('');
    const [fetchTime, setFetchTime] = useState<number | null>(null);
    const [hasContributed, setHasContributed] = useState(false);

    const processStatsWithWorker = (list: any[], currentYear: any, scoreFormat: string, activities: any[], username: string, communityDistribution?: Record<string, number>, userStatistics?: AnilistUser['statistics'], isQuickMode: boolean = false): Promise<any> => {
        return new Promise((resolve, reject) => {
            const worker = new Worker(new URL('../workers/wrappedWorker.ts', import.meta.url), { type: 'module' });
            workerRef.current = worker;
            worker.onmessage = (e) => {
                if (e.data.type === 'SUCCESS') {
                    resolve(e.data.stats);
                } else {
                    reject(new Error(e.data.error));
                }
                worker.terminate();
                workerRef.current = null;
            };
            worker.onerror = (e) => {
                reject(new Error(e.message));
                worker.terminate();
                workerRef.current = null;
            };
            worker.postMessage({ list, year: currentYear, scoreFormat, activities, username, communityDistribution, userStatistics, quickMode: isQuickMode });
        });
    };

    const fetchCommunityDiet = async (targetYear: number | 'all') => {
        if (communityDataSource !== 'aniwrapped' || targetYear === 'all') return undefined;
        try {
            const { data, error } = await supabase
                .from('community_diet')
                .select('genre_data')
                .eq('year', targetYear.toString())
                .single();
            
            if (error || !data || !data.genre_data) return undefined;
            
            const genreData = data.genre_data as Record<string, number>;
            const totalTime = Object.values(genreData).reduce((sum, val) => sum + val, 0);
            if (totalTime === 0) return undefined;
            
            const distribution: Record<string, number> = {};
            for (const [genre, time] of Object.entries(genreData)) {
                distribution[genre] = Math.round((time / totalTime) * 100);
            }
            return distribution;
        } catch (e) {
            console.error("Failed to fetch community diet:", e);
            showToast("Could not load AniWrapped community averages; using AniList baseline.", "warning");
            return undefined;
        }
    };

    const contributeCommunityDiet = async (targetYear: number | 'all', statsData: WrappedStats) => {
        if (!contributeToDiet || targetYear === 'all' || targetYear === new Date().getFullYear()) return;
        
        const contributedKey = `contributed_diet_${targetYear}_${username}`;
        if (localStorage.getItem(contributedKey)) return;
        
        try {
            const genreData: Record<string, number> = {};
            statsData.topGenres.forEach(g => {
                genreData[g.name] = g.timeWatched;
            });
            
            await supabase.rpc('contribute_to_community_diet', {
                p_year: targetYear.toString(),
                p_genre_data: genreData
            });
            
            localStorage.setItem(contributedKey, 'true');
            setHasContributed(true);
            showToast("Your data helped update the global AniWrapped averages!", "success");
        } catch (e) {
            console.error("Failed to contribute to community diet:", e);
            showToast("Could not submit Community Diet contribution.", "warning");
        }
    };

    const handleGenerate = async (targetName?: string, targetYear?: number | 'all') => {
        const userToFetch = targetName || username;
        if (!userToFetch.trim()) return;
        
        // Cancel any existing generation
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        if (workerRef.current) {
            workerRef.current.terminate();
            workerRef.current = null;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;

        setLoading(true);
        setHasContributed(false);
        setFetchTime(null);
        const startTime = performance.now();
        setProgressMsg('Fetching user profile...');
        setStats(null);
        setMediaList(null);
        setUserProfile(null);
        try {
            const userProfileData = await fetchAnilistUser(userToFetch, controller.signal, forceRefresh);
            if (!userProfileData) throw new Error("User not found. Please check the username.");

            // Eagerly resolve avatar and banner to CORS-safe data URLs in the background without blocking list fetch
            const rawAvatarUrl = userProfileData.avatar?.large || userProfileData.avatar?.medium;
            const rawBannerUrl = userProfileData.bannerImage;
            const hydratedUser: AnilistUser = { ...userProfileData };
            setUserProfile(hydratedUser);

            void Promise.all([
                resolveCorsDataUrl(rawAvatarUrl),
                resolveCorsDataUrl(rawBannerUrl),
            ]).then(([safeAvatar, safeBanner]) => {
                if (controller.signal.aborted) return;
                if (!safeAvatar && !safeBanner) return;
                setUserProfile((prev) => {
                    if (!prev || prev.id !== userProfileData.id) return prev;
                    return {
                        ...prev,
                        avatar: {
                            ...prev.avatar,
                            large: safeAvatar || prev.avatar.large,
                            medium: safeAvatar || prev.avatar.medium,
                        },
                        bannerImage: safeBanner || prev.bannerImage,
                    };
                });
            });
            
            const selectedYear = targetYear !== undefined ? targetYear : year;
            const currentYear = selectedYear === 'all' ? 'all' : Number(selectedYear);
            const cacheKey = `wrapped_raw_${userProfileData.id}`;
            
            let list: MediaListEntry[] = [];
            let activities: any[] = [];
            let cachedYears: (number | 'all')[] = [];
            let lastActivityTimestamp: number | undefined = undefined;
            
            const communityDistribution = await fetchCommunityDiet(currentYear);
            
            if (!forceRefresh) {
                setProgressMsg('Checking local cache...');
                const cachedData = await get(cacheKey);
                if (controller.signal.aborted) return;
                if (cachedData && cachedData.list) {
                    list = cachedData.list;
                    activities = cachedData.activities || [];
                    cachedYears = cachedData.cachedYears || [];
                    if (activities.length > 0) {
                        // Assuming activities are sorted by ID_DESC (newest first)
                        lastActivityTimestamp = activities[0].createdAt;
                    }
                    
                    // Check if cache uses the latest schema (includes averageScore, isAdult, repeat, and full activity metadata)
                    const hasAverageScore = list.some(e => e.media && 'averageScore' in e.media);
                    const hasIsAdult = list.some(e => e.media && 'isAdult' in e.media);
                    const isLatestCacheVersion = cachedData.cacheVersion === 4;
                    const canServeFromCache = quickMode
                        ? list.length > 0
                        : (cachedYears.includes(currentYear) || cachedYears.includes('all'));

                    // Strictly use local cache without background fetching when forceRefresh is off
                    if (canServeFromCache) {
                        if ((!hasAverageScore || !hasIsAdult || !isLatestCacheVersion) && list.length > 0) {
                            console.log("Old cache format detected. Refreshing schema for accurate AniList stats.");
                            list = [];
                            activities = [];
                            cachedYears = [];
                        } else {
                            setProgressMsg('Crunching the numbers from cache...');
                            const processed = await processStatsWithWorker(list, currentYear, userProfileData.mediaListOptions?.scoreFormat || 'POINT_100', quickMode ? [] : activities, userToFetch, communityDistribution, userProfileData.statistics, quickMode);
                            if (controller.signal.aborted) return;
                            
                            if (currentYear !== 'all' && processed.totalAnime === 0 && processed.mangaStats.totalManga === 0) {
                                throw new Error(`No anime or manga entries found for the year ${currentYear}.`);
                            }
                            
                            setStats(processed);
                            setGeneratedYear(currentYear);
                            setMediaList(list);
                            contributeCommunityDiet(currentYear, processed);
                            const endTime = performance.now();
                            setFetchTime(endTime - startTime);
                            return;
                        }
                    }
                }
            }
            
            // Initial fetch or forced refresh when cache is absent/bypassed or target year isn't cached yet
            let isNewData = false;
            
            if (list.length === 0 || forceRefresh) {
                setProgressMsg('Fetching media list...');
                list = await fetchUserMediaList(userProfileData.id, userProfileData.name, 'auto', (info) => {
                    if (typeof info === 'number') {
                        setProgressMsg(`Fetching media list (Page ${info})...`);
                        return;
                    }
                    const pageMatch = info.match(/Page\s+\d+/i);
                    setProgressMsg(pageMatch ? `Fetching media list (${pageMatch[0]})...` : 'Fetching media list...');
                }, controller.signal);
                
                if (!list || list.length === 0) {
                    throw new Error("No completed entries found for this user on AniList.");
                }
                isNewData = true;
            }
            
            // Skip ACTIVITIES_QUERY entirely when Quick Mode is active
            if (!quickMode) {
                const hasFullCacheForYear = cachedYears.includes('all') || cachedYears.includes(currentYear);
                const sinceTs = hasFullCacheForYear ? lastActivityTimestamp : undefined;
                const fetchYear = currentYear;
                
                setProgressMsg('Fetching activities...');
                const newActivities = await fetchUserActivities(userProfileData.id, fetchYear, (page) => {
                    setProgressMsg(`Fetching activities (Page ${page})...`);
                }, forceRefresh ? undefined : sinceTs, controller.signal);
                
                if (newActivities.length > 0) {
                    // Merge new activities with cached activities, avoiding duplicates
                    const getActivityKey = (a: any) =>
                        a.id !== undefined ? `id:${a.id}` : `${a.type}_${a.createdAt}_${a.media?.id || ''}_${a.status || ''}`;
                    const existingIds = new Set(activities.map(getActivityKey));
                    const uniqueNewActivities = newActivities.filter(a => !existingIds.has(getActivityKey(a)));
                    
                    if (uniqueNewActivities.length > 0) {
                        activities = [...uniqueNewActivities, ...activities];
                        // Sort by createdAt descending
                        activities.sort((a, b) => b.createdAt - a.createdAt);
                        isNewData = true;
                    }
                }
                
                // If we fetched a specific year, add it to cachedYears
                if (!cachedYears.includes(currentYear)) {
                    cachedYears.push(currentYear);
                    isNewData = true;
                }
                if (fetchYear === 'all' && !cachedYears.includes('all')) {
                    cachedYears.push('all');
                    isNewData = true;
                }
            }
            
            if (isNewData) {
                // Memory Optimization: Strip unused properties while keeping fields needed for accurate stats
                const optimizedList = list.map(e => ({
                    status: e.status,
                    score: e.score,
                    progress: e.progress,
                    progressVolumes: e.progressVolumes,
                    repeat: e.repeat,
                    updatedAt: e.updatedAt,
                    startedAt: e.startedAt,
                    completedAt: e.completedAt,
                    media: {
                        id: e.media.id,
                        type: e.media.type,
                        title: e.media.title,
                        coverImage: e.media.coverImage,
                        bannerImage: e.media.bannerImage,
                        format: e.media.format,
                        isAdult: e.media.isAdult,
                        episodes: e.media.episodes,
                        duration: e.media.duration,
                        chapters: e.media.chapters,
                        volumes: e.media.volumes,
                        genres: e.media.genres,
                        tags: e.media.tags,
                        averageScore: e.media.averageScore,
                        startDate: e.media.startDate,
                        studios: e.media.studios
                    }
                }));
                
                const optimizedActivities = activities.map(a => ({
                    id: a.id,
                    type: a.type,
                    createdAt: a.createdAt,
                    status: a.status,
                    progress: a.progress,
                    likeCount: a.likeCount,
                    likes: a.likes,
                    replies: a.replies,
                    messenger: a.messenger,
                    media: a.media ? {
                        id: a.media.id,
                        format: a.media.format,
                        duration: a.media.duration,
                        episodes: a.media.episodes,
                        chapters: a.media.chapters
                    } : undefined
                }));

                // Cache the optimized raw data
                await set(cacheKey, { cacheVersion: 4, list: optimizedList, activities: optimizedActivities, cachedYears, timestamp: Date.now() });
                if (controller.signal.aborted) return;
                list = optimizedList;
                activities = optimizedActivities;
            }

            setProgressMsg('Crunching the numbers...');
            const processed = await processStatsWithWorker(list, currentYear, userProfileData.mediaListOptions?.scoreFormat || 'POINT_100', quickMode ? [] : activities, userToFetch, communityDistribution, userProfileData.statistics, quickMode);
            if (controller.signal.aborted) return;
            
            if (currentYear !== 'all' && processed.totalAnime === 0 && processed.mangaStats.totalManga === 0) {
                throw new Error(`No anime or manga entries found for the year ${currentYear}.`);
            }
            
            setStats(processed);
            setGeneratedYear(currentYear);
            setMediaList(list);
            contributeCommunityDiet(currentYear, processed);
            
            const endTime = performance.now();
            setFetchTime(endTime - startTime);
        } catch (e: any) {
            if (e.name === 'AbortError' || e.message === 'Aborted') {
                console.log("Generation aborted by user.");
                return;
            }
            console.error("Wrapped Generation Error:", e);
            showToast(e.message || "Failed to fetch data. Please try again later.", "error");
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false);
                setProgressMsg('');
                abortControllerRef.current = null;
            }
        }
    };

    const handleCancel = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        if (workerRef.current) {
            workerRef.current.terminate();
            workerRef.current = null;
        }
        setLoading(false);
        setProgressMsg('');
        showToast("Generation cancelled", "info");
    };

    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadProgressMsg, setDownloadProgressMsg] = useState('');

    const handleDownload = async () => {
        if (!cardRef.current || isDownloading) return;
        const cardEl = cardRef.current;

        // Save original preview transformation styles
        const origTransform = cardEl.style.transform;
        const origTransition = cardEl.style.transition;
        const origMarginBottom = cardEl.style.marginBottom;
        const origMarginRight = cardEl.style.marginRight;

        try {
            setIsDownloading(true);
            setDownloadProgressMsg('Preparing layout and graphics...');

            // Temporarily unscale card to 1:1 native scale without any transition animation.
            // This is CRITICAL for true WYSIWYG:
            // When cardRef is scaled down in the preview viewport (fitToScreen), the browser's
            // font rasterizer applies subpixel rounding at the scaled size, which screenshot tools
            // freeze into inline pixel dimensions, causing text to wrap or truncate unnaturally on export.
            // Unscaling to 1:1 ensures all font metrics, text wraps, flex columns, and grid widths
            // are calculated at 100% natural design resolution.
            cardEl.style.transition = 'none';
            cardEl.style.transform = 'none';
            cardEl.style.marginBottom = '0px';
            cardEl.style.marginRight = '0px';
            // Force synchronous layout reflow at native dimensions
            void cardEl.offsetHeight;

            // 1. Wait for document fonts to be ready
            if (document.fonts) {
                await document.fonts.ready;
            }

            // 2. Fetch and inline web fonts as base64 data URLs to guarantee identical typography in exported image
            setDownloadProgressMsg('Embedding fonts...');
            const embeddedFontCSS = await getEmbeddedFontCSS();

            // 3. Pre-fetch images in card to ensure they are fully cached and decoded
            setDownloadProgressMsg('Preparing assets...');
            const images = Array.from(cardEl.querySelectorAll('img'));
            await Promise.all(images.map(async (img) => {
                if (!img.src) return;
                if (img.src.startsWith('data:') && img.complete && img.naturalWidth > 0) return;
                if (img.complete && img.naturalWidth > 0 && img.crossOrigin === 'anonymous') return;
                const safeDataUrl = await resolveCorsDataUrl(img.src);
                if (safeDataUrl) {
                    img.crossOrigin = null;
                    img.src = safeDataUrl;
                }
            }));

            const width = TEMPLATE_DIMENSIONS[mode].width;
            const height = TEMPLATE_DIMENSIONS[mode].height;

            setDownloadProgressMsg('Rendering high-quality image...');

            // Scan all text-bearing elements in cardEl at native 1:1 design scale:
            // Identify elements that rendered on exactly 1 line in the preview layout.
            // When DOM is cloned to SVG <foreignObject>, browser SVG font rasterizers
            // can compute subpixel widths slightly wider than in the main window.
            // By capturing which elements were 1-line in preview, we enforce 'white-space: nowrap'
            // on those exact elements in the cloned tree so they NEVER wrap to 2 lines on export.
            const allSourceElements = Array.from(cardEl.querySelectorAll<HTMLElement>('*'));
            const singleLineIndices = new Set<number>();

            allSourceElements.forEach((el, index) => {
                const text = el.textContent?.trim();
                if (!text) return;
                
                // Check if element has direct text nodes
                const hasDirectText = Array.from(el.childNodes).some(
                    n => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
                );
                
                if (hasDirectText) {
                    try {
                        const range = document.createRange();
                        range.selectNodeContents(el);
                        const rects = range.getClientRects();
                        // Exactly 1 line rendered on screen in preview
                        if (rects.length === 1) {
                            singleLineIndices.add(index);
                        }
                    } catch {
                        // ignore range selection error
                    }
                }
            });

            // Safe image fetcher: converts DOM images directly from memory or fetch into base64 data URLs.
            // This prevents cross-origin canvas tainting and stops empty/transparent renders.
            const fetchFn = async (url: string): Promise<string | false> => {
                if (!url) return false;
                if (url.startsWith('data:')) return url;

                // A. Check if the image is already rendered and complete in the DOM
                const domImg = Array.from(document.querySelectorAll<HTMLImageElement>('img')).find(
                    img => (img.src === url || img.currentSrc === url) && img.complete && img.naturalWidth > 0
                );
                if (domImg) {
                    try {
                        const canvas = document.createElement('canvas');
                        canvas.width = domImg.naturalWidth;
                        canvas.height = domImg.naturalHeight;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                            ctx.drawImage(domImg, 0, 0);
                            const dataUrl = canvas.toDataURL('image/png');
                            if (dataUrl && dataUrl.length > 200) {
                                return dataUrl;
                            }
                        }
                    } catch {
                        // In case of canvas taint, continue to network fetch
                    }
                }

                // B. Fetch over network bypassing any non-CORS browser cache entry and convert to Data URL
                const resolvedDataUrl = await resolveCorsDataUrl(url);
                if (resolvedDataUrl) {
                    return resolvedDataUrl;
                }

                // C. Transparent 1x1 fallback to prevent unhandled external links from breaking SVG foreignObject
                return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAAElFTkSuQmCC';
            };

            let blob: Blob | null = null;

            // Attempt 1: Modern Screenshot (Fast, low-memory DOM-to-Canvas capture with unscaled layout)
            try {
                blob = await domToBlob(cardEl, {
                    width,
                    height,
                    scale: 2, // 2x gives crisp, ultra-high-definition output
                    backgroundColor: activeTheme.bg || '#0b1622',
                    font: embeddedFontCSS ? {
                        cssText: embeddedFontCSS,
                    } : false,
                    features: {
                        copyScrollbar: false, // Prevents fake scrollbars or content shifting in export
                        removeControlCharacter: true,
                        removeAbnormalAttributes: true,
                        fixSvgXmlDecode: true,
                    },
                    onCreateForeignObjectSvg: (svg) => {
                        // Guarantee the embedded @font-face rules are injected directly into SVG style defs
                        if (embeddedFontCSS) {
                            const style = document.createElement('style');
                            style.textContent = embeddedFontCSS;
                            svg.insertBefore(style, svg.firstChild);
                        }
                    },
                    onCloneNode: (cloned) => {
                        if (!(cloned instanceof HTMLElement)) return;
                        const clonedElements = Array.from(cloned.querySelectorAll<HTMLElement>('*'));
                        
                        // 1. Lock elements that were 1-line in preview to nowrap so they never wrap to 2 lines
                        // and only apply the 2px subpixel buffer to non-flex single-line text elements
                        // (never to decorative dots, chart bars, or flex columns).
                        singleLineIndices.forEach((idx) => {
                            const target = clonedElements[idx];
                            if (target) {
                                target.style.whiteSpace = 'nowrap';
                                target.style.wordBreak = 'keep-all';
                                target.style.overflowWrap = 'normal';

                                if (
                                    target.style.width &&
                                    target.style.width.endsWith('px') &&
                                    (!target.style.flexGrow || target.style.flexGrow === '0') &&
                                    target.style.overflowX !== 'hidden'
                                ) {
                                    const currentW = parseFloat(target.style.width);
                                    if (currentW > 0 && currentW < width) {
                                        target.style.width = `${currentW + 2}px`;
                                    }
                                }
                            }
                        });
                    },
                    style: {
                        transform: 'none',
                        transformOrigin: 'top left',
                        margin: '0',
                        marginBottom: '0',
                        marginRight: '0',
                        fontFamily: "'Overpass', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                        fontVariantLigatures: 'none',
                        textRendering: 'geometricPrecision',
                    },
                    fetchFn,
                    fetch: {
                        bypassingCache: true,
                        requestInit: {
                            mode: 'cors',
                            credentials: 'omit',
                        },
                        placeholderImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAAElFTkSuQmCC'
                    },
                    progress: (current, total) => {
                        if (total > 0) {
                            const pct = Math.round((current / total) * 100);
                            setDownloadProgressMsg(`Rendering image (${pct}%)...`);
                        }
                    }
                });
            } catch (err) {
                console.warn('modern-screenshot failed, switching to fallback engine:', err);
                showToast('Primary export renderer hit an issue, switching to fallback engine...', 'warning');
            }

            // Attempt 2: Fallback Engine if modern-screenshot failed or returned an empty/blank blob
            if (!blob || blob.size < 1000) {
                setDownloadProgressMsg('Processing image with fallback engine...');
                blob = await htmlToImageToBlob(cardEl, {
                    width,
                    height,
                    pixelRatio: 2,
                    backgroundColor: activeTheme.bg || '#0b1622',
                    fontEmbedCSS: embeddedFontCSS,
                    style: {
                        transform: 'none',
                        transformOrigin: 'top left',
                        margin: '0',
                        marginBottom: '0',
                        marginRight: '0',
                        fontFamily: "'Overpass', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                        fontVariantLigatures: 'none',
                        textRendering: 'geometricPrecision',
                    },
                    cacheBust: true,
                });
            }

            if (!blob || blob.size < 1000) {
                throw new Error('Image generation produced an empty file. Please retry.');
            }

            setDownloadProgressMsg('Saving file...');
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = `${userProfile?.name || username}-aniwrapped-${generatedYear}-${focusMode}-${contentMode}-${mode}.png`;
            link.href = url;
            link.click();
            URL.revokeObjectURL(url);
            
            showToast("Download complete!", "success");
        } catch (e) {
            console.error(e);
            showToast(`Download failed: ${e instanceof Error ? e.message : 'Unknown error'}`, "error");
        } finally {
            setIsDownloading(false);
            setDownloadProgressMsg('');
            // Restore original preview transform and layout
            if (cardEl) {
                cardEl.style.transition = origTransition;
                cardEl.style.transform = origTransform;
                cardEl.style.marginBottom = origMarginBottom;
                cardEl.style.marginRight = origMarginRight;
            }
        }
    };

    const displayedStats = stats ? (stats.contentStats?.[contentMode] || stats) : null;
    const activeTheme = themeKey === 'custom' ? customTheme : (themeKey === 'dynamic' ? dynamicThemeConfig : DEFAULT_THEMES[themeKey]);
    const totalHeight = TEMPLATE_DIMENSIONS[mode].height;
    const currentWidth = TEMPLATE_DIMENSIONS[mode].width;

    return (
        <div className="min-h-[calc(100vh-73px)] w-full bg-gray-50 dark:bg-[#0b1622] flex flex-col py-8 px-4 transition-colors relative z-20">
            {/* Download Loading Overlay */}
            {isDownloading && (
                <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="w-16 h-16 border-4 border-anilist-blue border-t-transparent rounded-full animate-spin mb-6"></div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-widest mb-2">Generating Image</h2>
                    <p className="text-gray-300 font-medium animate-pulse">{downloadProgressMsg}</p>
                </div>
            )}

            {/* Header Area */}
            <div className={`w-full max-w-6xl mx-auto flex flex-col items-center transition-all duration-700 ${stats ? 'mb-8' : 'mb-16 mt-10 md:mt-20'}`}>
                <div className={`text-center transition-all duration-700 ${stats ? 'mb-6' : 'mb-10'}`}>
                    <div className={`${stats ? 'hidden' : 'inline-flex'} items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full text-[10px] font-black text-anilist-blue uppercase tracking-widest mb-6 border border-blue-100 dark:border-blue-900/50 shadow-sm animate-pulse-soft`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-anilist-blue animate-ping"></span>
                        Anilist Profile Wrapped
                    </div>
                    <h1 className={`${stats ? 'text-3xl md:text-4xl' : 'text-5xl md:text-7xl'} font-black text-gray-900 dark:text-white tracking-tight mb-3 leading-[0.98] transition-all text-balance`}>
                        {t('wrappedHero').split(' ')[0]} <span className="text-anilist-blue">AniWrapped</span>
                    </h1>
                    <p className={`${stats ? 'text-sm' : 'text-base md:text-lg'} text-gray-500 dark:text-gray-400 font-medium max-w-2xl mx-auto leading-relaxed`}>
                        Turn your AniList history into high-resolution infographics with deep watch stats, adaptive palettes, and export-ready poster templates.
                    </p>
                </div>

                <div className="relative w-full max-w-3xl" ref={dropdownRef}>
                    <div className="bg-white dark:bg-[#151f2e] p-2.5 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 flex flex-col md:flex-row gap-2.5 items-center justify-center z-20 relative">
                        <div className="relative w-full md:w-auto flex-1">
                            <input 
                                type="text" 
                                value={username} 
                                onChange={handleSearchInput} 
                                onFocus={() => { if (username.length >= 2 || recentSearches.length > 0) setShowDropdown(true); }}
                                placeholder={t('findUser')}
                                className="bg-gray-50 dark:bg-[#0b1622] text-gray-800 dark:text-white px-4 py-3 rounded-xl outline-none border border-gray-200/70 dark:border-gray-800 focus:border-anilist-blue w-full font-bold transition-all"
                            />
                            {/* Search Dropdown */}
                            {showDropdown && (
                                <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-[#151f2e] border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in">
                                    <div className="p-2 space-y-1">
                                        {suggestions.length > 0 ? (
                                            <>
                                                <div className="px-3 py-1 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('anilistResults')}</div>
                                                {suggestions.map(user => (
                                                    <button key={user.id} onClick={() => selectUser(user)} className="w-full flex items-center gap-4 p-3 hover:bg-anilist-blue/10 rounded-xl transition-all duration-300 group text-left">
                                                        <img src={user.avatar.medium} alt="" className="w-8 h-8 rounded-lg shadow-sm" />
                                                        <span className="font-bold text-gray-700 dark:text-gray-200 group-hover:text-anilist-blue">{user.name}</span>
                                                    </button>
                                                ))}
                                            </>
                                        ) : recentSearches.length > 0 && !isSearching ? (
                                            <>
                                                <div className="px-3 py-1 text-[9px] font-black text-gray-400 uppercase tracking-widest flex justify-between items-center">
                                                    <span>Recent</span>
                                                    <button onClick={() => { setRecentSearches([]); localStorage.removeItem('recent_searches_wrapped'); }} className="hover:text-red-500">Clear</button>
                                                </div>
                                                {recentSearches.map(user => (
                                                    <button key={user.id} onClick={() => selectUser(user)} className="w-full flex items-center gap-4 p-3 hover:bg-gray-100 dark:hover:bg-black/20 rounded-xl transition-all text-left">
                                                        <img src={user.avatar.medium} alt="" className="w-8 h-8 rounded-lg grayscale opacity-70" />
                                                        <span className="font-bold text-gray-500 dark:text-gray-400">{user.name}</span>
                                                    </button>
                                                ))}
                                            </>
                                        ) : (
                                            <div className="p-4 text-center text-xs text-gray-400">{isSearching ? t('userNotFound') : 'Type to search...'}</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <select 
                            value={year} 
                            onChange={(e) => {
                                const newYear = e.target.value === 'all' ? 'all' : parseInt(e.target.value);
                                setYear(newYear);
                            }}
                            className="bg-gray-100 dark:bg-[#0b1622] text-gray-800 dark:text-white px-4 py-3 rounded-xl outline-none border border-transparent focus:border-anilist-blue w-full md:w-32 font-bold cursor-pointer"
                        >
                            {Array.from({ length: new Date().getFullYear() - 2020 }, (_, i) => new Date().getFullYear() - i).map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                            <option value="all">{t('allTime')}</option>
                        </select>
                        <button 
                            onClick={loading ? handleCancel : () => handleGenerate()} 
                            disabled={!username}
                            className={`${loading ? 'bg-red-500 hover:bg-red-600' : 'bg-anilist-blue hover:bg-blue-500'} text-white px-8 py-3 rounded-xl font-black uppercase shadow-lg active:scale-95 transition-all w-full md:w-auto disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
                                    Cancel
                                </>
                            ) : t('generate')}
                        </button>
                    </div>
                    
                    {/* Force Refresh & Quick Mode Checkboxes & Progress */}
                    <div className="mt-4 flex flex-col items-center justify-center gap-3">
                        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                            <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
                                <input 
                                    type="checkbox" 
                                    checked={forceRefresh} 
                                    onChange={(e) => setForceRefresh(e.target.checked)}
                                    className="w-3.5 h-3.5 rounded border-gray-300 text-anilist-blue focus:ring-anilist-blue"
                                />
                                Force fresh fetch (Bypass local cache)
                                <span className="group relative ml-1 inline-flex items-center">
                                    <InfoCircleIcon size={14} className="opacity-60 hover:opacity-100 transition-opacity" />
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-gray-900 text-white text-[10px] rounded shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none text-center">
                                        We cache your raw AniList data locally to speed up generation and save API calls. Check this if your AniList profile has recently changed.
                                    </div>
                                </span>
                            </label>

                            <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
                                <input 
                                    type="checkbox" 
                                    checked={quickMode} 
                                    onChange={(e) => setQuickMode(e.target.checked)}
                                    className="w-3.5 h-3.5 rounded border-gray-300 text-anilist-blue focus:ring-anilist-blue"
                                />
                                Quick Mode (Skip activity logs)
                                <span className="group relative ml-1 inline-flex items-center">
                                    <InfoCircleIcon size={14} className="opacity-60 hover:opacity-100 transition-opacity" />
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2 bg-gray-900 text-white text-[10px] rounded shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none text-center">
                                        Skips fetching AniList activity history (typically 2 API requests total). Replaces social log stats with list-based insights.
                                    </div>
                                </span>
                            </label>
                        </div>
                        
                        {year !== 'all' && year !== new Date().getFullYear() && (
                            <div className="flex flex-col items-center gap-2 w-full max-w-xs">
                                <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
                                    <input 
                                        type="checkbox" 
                                        checked={contributeToDiet} 
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                const hasContributed = localStorage.getItem(`contributed_diet_${year}_${username}`);
                                                if (hasContributed) {
                                                    setShowContributeModal(true);
                                                    return;
                                                }
                                            }
                                            setContributeToDiet(e.target.checked);
                                        }}
                                        className="w-3.5 h-3.5 rounded border-gray-300 text-anilist-blue focus:ring-anilist-blue"
                                    />
                                    Contribute to Community Diet
                                    <Link to="/data" className="text-[10px] text-anilist-blue hover:underline ml-1">(Learn More)</Link>
                                </label>
                                
                                <div className="w-full mt-2">
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 text-center">Community Diet Source</label>
                                    <select 
                                        value={communityDataSource}
                                        onChange={(e) => setCommunityDataSource(e.target.value as any)}
                                        className="w-full bg-gray-100 dark:bg-[#0b1622] border border-transparent text-gray-800 dark:text-white text-xs rounded-lg focus:border-anilist-blue block p-2 transition-colors outline-none text-center font-bold"
                                    >
                                        <option value="anilist">AniList Global (Default)</option>
                                        <option value="aniwrapped">AniWrapped {year} Users</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {loading && progressMsg && (
                            <div className="text-xs font-bold text-anilist-blue animate-pulse">{progressMsg}</div>
                        )}
                        {!loading && fetchTime !== null && (
                            <div className="flex flex-col items-center gap-2">
                                <div className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-3 py-1.5 rounded-full border border-green-200 dark:border-green-800">
                                    Data fetched and processed in {(fetchTime / 1000).toFixed(2)} seconds.
                                </div>
                                {hasContributed && (
                                    <div className="text-[10px] font-bold text-anilist-blue bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800 animate-fade-in-up inline-flex items-center gap-1.5">
                                        <HeartContributionIcon size={14} />
                                        <span>Thank you for contributing to the AniWrapped Community Diet!</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Studio Capabilities & Format Strip — Disappears on stats */}
                {!stats && !loading && (
                    <div className="mt-16 w-full max-w-6xl space-y-14 animate-fade-in-up">
                        {/* Focus Mode Selector Strip */}
                        <div className="rounded-2xl border border-gray-200/90 dark:border-gray-800 bg-white/85 dark:bg-[#151f2e]/85 overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-200/80 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-bold tracking-tight text-gray-900 dark:text-white">AniWrapped Mode</span>
                                    <span className="text-xs text-gray-400 hidden sm:inline">·</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:inline">Choose what cards and stats your poster highlights</span>
                                </div>
                                <span className="text-xs font-mono text-anilist-blue">
                                    {FOCUS_MODES.find(f => f.id === focusMode)?.label} · {CONTENT_MODES.find(c => c.id === contentMode)?.label}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-200/80 dark:divide-gray-800">
                                {FOCUS_MODES.map((fm) => {
                                    const active = focusMode === fm.id;
                                    return (
                                        <button
                                            key={fm.id}
                                            type="button"
                                            onClick={() => setFocusMode(fm.id)}
                                            className={`p-5 text-left flex flex-col justify-between gap-2 transition-colors duration-150 ${active ? 'bg-blue-50/60 dark:bg-anilist-blue/10' : 'hover:bg-gray-50 dark:hover:bg-black/15'}`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className={`text-sm font-bold ${active ? 'text-anilist-blue' : 'text-gray-900 dark:text-white'}`}>
                                                    {fm.label}
                                                </span>
                                                {active && (
                                                    <span className="text-anilist-blue flex items-center gap-1 text-xs font-bold">
                                                        <CheckIcon size={14} />
                                                        <span>Active</span>
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{fm.desc}</p>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Secondary Content Filter Strip */}
                            <div className="border-t border-gray-200/80 dark:border-gray-800 bg-gray-50/60 dark:bg-black/15">
                                <div className="px-6 py-2.5 border-b border-gray-200/60 dark:border-gray-800/80 flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Content Rating</span>
                                    <span className="text-[11px] font-mono text-anilist-blue">
                                        {CONTENT_MODES.find(c => c.id === contentMode)?.label}
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-200/80 dark:divide-gray-800">
                                    {CONTENT_MODES.map((cm) => {
                                        const active = contentMode === cm.id;
                                        return (
                                            <button
                                                key={cm.id}
                                                type="button"
                                                onClick={() => setContentMode(cm.id)}
                                                className={`px-5 py-3.5 text-left flex flex-col justify-between gap-1.5 transition-colors duration-150 ${active ? 'bg-blue-50/70 dark:bg-anilist-blue/10' : 'hover:bg-white/70 dark:hover:bg-black/20'}`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className={`text-xs font-bold ${active ? 'text-anilist-blue' : 'text-gray-900 dark:text-white'}`}>
                                                        {cm.label}
                                                    </span>
                                                    {active && (
                                                        <span className="text-anilist-blue flex items-center gap-1 text-[11px] font-bold">
                                                            <CheckIcon size={13} />
                                                            <span>Active</span>
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">{cm.desc}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Interactive Output Format Selector Strip */}
                        <div className="rounded-2xl border border-gray-200/90 dark:border-gray-800 bg-white/85 dark:bg-[#151f2e]/85 overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-200/80 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-bold tracking-tight text-gray-900 dark:text-white">Output Layouts</span>
                                    <span className="text-xs text-gray-400 hidden sm:inline">·</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:inline">Pre-select a poster format before generating</span>
                                </div>
                                <span className="text-xs font-mono text-anilist-blue tabular-nums">
                                    {TEMPLATE_DIMENSIONS[mode].label} · {TEMPLATE_DIMENSIONS[mode].width}×{TEMPLATE_DIMENSIONS[mode].height}px
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-200/80 dark:divide-gray-800">
                                {(Object.entries(TEMPLATE_DIMENSIONS) as [WrappedTemplateMode, typeof TEMPLATE_DIMENSIONS[WrappedTemplateMode]][]).map(([key, tpl]) => {
                                    const active = mode === key;
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => setMode(key)}
                                            className={`p-5 text-left flex flex-col justify-between gap-4 transition-colors duration-150 ${active ? 'bg-blue-50/60 dark:bg-anilist-blue/10' : 'hover:bg-gray-50 dark:hover:bg-black/15'}`}
                                        >
                                            <div className="flex items-center justify-between w-full">
                                                <TemplateWireframe mode={key} active={active} />
                                                {active && (
                                                    <span className="text-anilist-blue flex items-center gap-1 text-xs font-bold">
                                                        <CheckIcon size={14} />
                                                        <span>Selected</span>
                                                    </span>
                                                )}
                                            </div>
                                            <div className="space-y-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className={`text-sm font-bold ${active ? 'text-anilist-blue' : 'text-gray-900 dark:text-white'}`}>
                                                        {tpl.label}
                                                    </span>
                                                    <span className="text-[11px] font-mono text-gray-400 tabular-nums">{tpl.aspect}</span>
                                                </div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{tpl.summary}</p>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Hairline-Divided Capabilities Flow (No Cards) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-gray-200/90 dark:border-gray-800 divide-y sm:divide-y-0 sm:divide-x divide-gray-200/90 dark:divide-gray-800">
                            {[
                                {
                                    index: '01',
                                    icon: <AnalyticsChartIcon size={20} />,
                                    title: 'AniWrapped Statistics',
                                    desc: 'Genre distribution, favorite studios, score curves, and watch-time milestones from your list.'
                                },
                                {
                                    index: '02',
                                    icon: <TemplateLayoutIcon size={20} />,
                                    title: 'Showcase Templates',
                                    desc: 'Four dedicated infographic compositions tuned for desktop, mobile stories, widescreen, and feeds.'
                                },
                                {
                                    index: '03',
                                    icon: <PaletteSwatchIcon size={20} />,
                                    title: 'Adaptive & Custom Themes',
                                    desc: 'Automatic dominant-color extraction from your profile banner plus 12 curated presets and custom hex.'
                                },
                                {
                                    index: '04',
                                    icon: <ImageFrameIcon size={20} />,
                                    title: '2× High-Res PNG Export',
                                    desc: 'Client-side rendering with embedded typography ready to share cleanly on Reddit, Discord, or X.'
                                }
                            ].map((item) => (
                                <div key={item.index} className="py-6 px-2 sm:px-6 flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-xs font-bold text-anilist-blue tabular-nums">{item.index}</span>
                                        <span className="text-anilist-blue">{item.icon}</span>
                                    </div>
                                    <h4 className="text-sm font-bold text-gray-900 dark:text-white tracking-tight">{item.title}</h4>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {stats && (
                <div className="w-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up items-start">
                    
                    {/* LEFT COLUMN (Settings on PC, 2nd on Mobile) */}
                    <div className="order-2 lg:order-1 lg:col-span-4 xl:col-span-3 space-y-6 relative z-30">
                        
                        {/* Template Switcher */}
                        <div className="bg-white dark:bg-[#151f2e] p-3 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl space-y-2">
                            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Select Template</label>
                            <div className="grid grid-cols-4 gap-1 p-1 bg-gray-50 dark:bg-black/20 rounded-2xl border border-gray-100 dark:border-gray-800">
                                {(Object.entries(TEMPLATE_DIMENSIONS) as [WrappedTemplateMode, typeof TEMPLATE_DIMENSIONS[WrappedTemplateMode]][]).map(([key, tpl], idx) => (
                                    <button
                                        key={key}
                                        onClick={() => setMode(key)}
                                        title={`${tpl.label} (${tpl.aspect})`}
                                        className={`py-2 px-1 rounded-xl text-xs font-black uppercase transition-all flex flex-col items-center justify-center gap-0.5 ${mode === key ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                                    >
                                        <span>T{idx + 1}</span>
                                        <span className={`text-[8px] font-semibold tracking-tighter ${mode === key ? 'text-white/85' : 'text-gray-400'}`}>{tpl.aspect.split(' ')[0]}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Focus Mode Switcher */}
                        <div className="bg-white dark:bg-[#151f2e] p-3 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl space-y-2.5">
                            <div className="flex items-center justify-between px-1">
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">AniWrapped Mode</label>
                                <span className="text-[10px] font-bold text-anilist-blue uppercase tracking-wider">
                                    {FOCUS_MODES.find(f => f.id === focusMode)?.shortLabel} · {CONTENT_MODES.find(c => c.id === contentMode)?.shortLabel}
                                </span>
                            </div>
                            <div className="grid grid-cols-3 gap-1 p-1 bg-gray-50 dark:bg-black/20 rounded-2xl border border-gray-100 dark:border-gray-800">
                                {FOCUS_MODES.map((fm) => (
                                    <button
                                        key={fm.id}
                                        onClick={() => setFocusMode(fm.id)}
                                        title={fm.desc}
                                        className={`py-2 px-1.5 rounded-xl text-[11px] font-black uppercase transition-all flex items-center justify-center text-center ${focusMode === fm.id ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                                    >
                                        <span>{fm.shortLabel}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="pt-0.5 space-y-1.5">
                                <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest px-1">Content Filter</label>
                                <div className="grid grid-cols-3 gap-1 p-1 bg-gray-50 dark:bg-black/20 rounded-2xl border border-gray-100 dark:border-gray-800">
                                    {CONTENT_MODES.map((cm) => (
                                        <button
                                            key={cm.id}
                                            onClick={() => setContentMode(cm.id)}
                                            title={cm.desc}
                                            className={`py-1.5 px-1.5 rounded-xl text-[11px] font-black uppercase transition-all flex items-center justify-center text-center ${contentMode === cm.id ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                                        >
                                            <span>{cm.shortLabel}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Layout & Export */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl space-y-5">
                            <div className="flex items-center justify-between">
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('layoutRatio')}</label>
                                <button 
                                    onClick={() => setFitToScreen(!fitToScreen)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wide transition-all border ${fitToScreen ? 'bg-anilist-blue text-white border-anilist-blue' : 'bg-gray-50 dark:bg-black/20 text-gray-500 border-gray-200 dark:border-gray-700 hover:text-anilist-blue'}`}
                                >
                                    <FitScreenIcon /> {fitToScreen ? 'Fit to Screen' : 'Actual Size'}
                                </button>
                            </div>

                            <button onClick={handleDownload} className="w-full bg-green-500 text-white py-3 rounded-xl font-bold uppercase shadow-lg hover:bg-green-600 active:scale-95 transition-all text-xs flex items-center justify-center gap-2">
                                <DownloadTrayIcon size={16} />
                                {t('downloadImage')}
                            </button>
                        </div>

                        {/* Themes */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl">
                            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">{t('theme')}</label>
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(46px,54px))] lg:grid-cols-4 gap-2 mb-4">
                                {(Object.entries(DEFAULT_THEMES)).map(([key, t]) => {
                                    const themeToDisplay = key === 'dynamic' ? dynamicThemeConfig : t;
                                    return (
                                    <button 
                                        key={key} 
                                        onClick={() => setThemeKey(key)}
                                        className={`aspect-square rounded-xl border-2 transition-all flex items-center justify-center relative overflow-hidden group ${themeKey === key ? 'border-anilist-blue ring-2 ring-anilist-blue/20' : 'border-transparent opacity-80 hover:opacity-100'}`}
                                        title={themeToDisplay.label}
                                    >
                                        <div className="grid grid-cols-2 w-full h-full">
                                            <div style={{ backgroundColor: themeToDisplay.bg }}></div>
                                            <div style={{ backgroundColor: themeToDisplay.cardBg }}></div>
                                            <div style={{ backgroundColor: themeToDisplay.accent }}></div>
                                            <div style={{ backgroundColor: themeToDisplay.text }}></div>
                                        </div>
                                        {themeKey === key && <div className="absolute inset-0 bg-black/20 flex items-center justify-center text-white"><CheckIcon /></div>}
                                    </button>
                                )})}
                                <button 
                                    onClick={() => {
                                        setCustomTheme(activeTheme);
                                        setThemeKey('custom');
                                    }}
                                    className={`aspect-square rounded-xl border-2 transition-all flex items-center justify-center relative overflow-hidden group ${themeKey === 'custom' ? 'border-anilist-blue ring-2 ring-anilist-blue/20' : 'border-gray-200 dark:border-gray-700 opacity-80 hover:opacity-100'}`}
                                    title="Custom Theme"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-pink-500 to-yellow-500"></div>
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center text-white"><SlidersTuneIcon size={18} /></div>
                                </button>
                            </div>

                            {themeKey === 'custom' && (
                                <div className="space-y-3 bg-gray-50 dark:bg-black/20 p-3 rounded-xl border border-gray-100 dark:border-white/5 animate-fade-in">
                                    <ColorPicker label="Background" color={customTheme.bg} onChange={c => setCustomTheme({...customTheme, bg: c, barBg: c})} />
                                    <ColorPicker label="Text Color" color={customTheme.text} onChange={c => setCustomTheme({...customTheme, text: c})} />
                                    <ColorPicker label="Accent Color" color={customTheme.accent} onChange={c => setCustomTheme({...customTheme, accent: c, barFill: c})} />
                                    <ColorPicker label="Card BG" color={customTheme.cardBg} onChange={c => setCustomTheme({...customTheme, cardBg: c, border: c})} />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN (Preview 1st on Mobile, 2nd on PC) */}
                    <div className="order-1 lg:order-2 lg:col-span-8 xl:col-span-9 overflow-x-auto pb-4 custom-scrollbar" ref={previewContainerRef}>
                        <div className={`${fitToScreen ? 'w-full flex justify-center' : 'w-max'} mx-auto px-4`}>
                            <div 
                                className="bg-gray-200 dark:bg-black/20 p-8 rounded-[3rem] border border-gray-300 dark:border-white/5 transition-all duration-300"
                                style={{
                                    width: fitToScreen ? 'auto' : 'auto',
                                    transform: fitToScreen ? 'none' : undefined,
                                    height: fitToScreen ? (totalHeight * scale) + 64 : 'auto' 
                                }}
                            >
                                <div 
                                    ref={cardRef} 
                                    className="relative transition-transform duration-300 shadow-2xl flex flex-col font-sans overflow-hidden flex-shrink-0 rounded-2xl"
                                    style={{ 
                                        backgroundColor: activeTheme.bg,
                                        color: activeTheme.text,
                                        fontFamily: "'Overpass', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                                        width: `${currentWidth}px`,
                                        height: `${totalHeight}px`,
                                        boxSizing: 'border-box',
                                        transform: fitToScreen ? `scale(${scale})` : 'none',
                                        transformOrigin: 'top left',
                                        marginBottom: fitToScreen ? `-${totalHeight * (1 - scale)}px` : 0,
                                        marginRight: fitToScreen ? `-${currentWidth * (1 - scale)}px` : 0,
                                        fontVariantLigatures: 'none',
                                        textRendering: 'geometricPrecision',
                                        WebkitFontSmoothing: 'antialiased'
                                    }}
                                >
                                    {/* Inner Content Wrapper */}
                                    <div className="relative w-full h-full z-10 flex-shrink-0">
                                        {mode === 'template_1' && displayedStats && userProfile && mediaList ? (
                                            <div className="w-[1440px] h-[1080px] flex-shrink-0">
                                                <Template1 stats={displayedStats} user={userProfile} entries={mediaList} year={generatedYear} theme={activeTheme} focusMode={focusMode} />
                                            </div>
                                        ) : mode === 'template_2' && displayedStats && userProfile && mediaList ? (
                                            <div className="w-[1080px] h-[1920px] flex-shrink-0">
                                                <Template2 stats={displayedStats} user={userProfile} entries={mediaList} year={generatedYear} theme={activeTheme} focusMode={focusMode} />
                                            </div>
                                        ) : mode === 'template_3' && displayedStats && userProfile && mediaList ? (
                                            <div className="w-[1920px] h-[1080px] flex-shrink-0">
                                                <Template3 stats={displayedStats} user={userProfile} entries={mediaList} year={generatedYear} theme={activeTheme} focusMode={focusMode} />
                                            </div>
                                        ) : mode === 'template_4' && displayedStats && userProfile && mediaList ? (
                                            <div className="w-[1024px] h-[1024px] flex-shrink-0">
                                                <Template4 stats={displayedStats} user={userProfile} entries={mediaList} year={generatedYear} theme={activeTheme} focusMode={focusMode} />
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {showContributeModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-[#0b1622] rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100 dark:border-anilist-highlight relative">
                        <button onClick={() => setShowContributeModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                            <CloseIcon size={20} />
                        </button>
                        <div className="text-center">
                            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-500 rounded-2xl border border-green-200/70 dark:border-green-800/40 flex items-center justify-center mx-auto mb-4">
                                <HeartContributionIcon size={30} />
                            </div>
                            <h3 className="text-2xl font-black text-gray-800 dark:text-white mb-2">Thank You!</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm leading-relaxed">
                                You have already contributed your data to the Community Diet for {year}. To ensure fair and accurate global averages, each user can only contribute once per year.
                            </p>
                            <button 
                                onClick={() => setShowContributeModal(false)}
                                className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors"
                            >
                                Got it!
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wrapped;