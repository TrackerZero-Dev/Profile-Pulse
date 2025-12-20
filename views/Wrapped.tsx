
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchUserMediaList, fetchAnilistUser } from '../services/anilist';
import { processStats, WrappedStats } from '../services/wrappedStats';
import { toPng } from 'https://esm.sh/html-to-image@1.11.11';
import { CheckIcon, TrashIcon } from '../components/Icons';
import ColorPicker from '../components/ColorPicker';
import { dbService } from '../services/db';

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
    dark: { label: 'Dark', bg: '#0b1622', text: '#e5e7eb', accent: '#3db4f2', cardBg: '#151f2e', barBg: '#0b1622', barFill: '#3db4f2', border: '#151f2e' },
    light: { label: 'Light', bg: '#f5f7fa', text: '#5c728a', accent: '#3db4f2', cardBg: '#ffffff', barBg: '#edf1f5', barFill: '#3db4f2', border: '#edf1f5' },
    midnight: { label: 'Midnight', bg: '#000000', text: '#d1d5db', accent: '#c084fc', cardBg: '#111111', barBg: '#222222', barFill: '#a855f7', border: '#222222' },
    sunset: { label: 'Sunset', bg: '#2c0e0e', text: '#ffd7d7', accent: '#fb923c', cardBg: '#4a1c1c', barBg: '#5e2a2a', barFill: '#f97316', border: '#5e2a2a' },
    forest: { label: 'Forest', bg: '#051f12', text: '#dcfce7', accent: '#4ade80', cardBg: '#0a331e', barBg: '#051f12', barFill: '#22c55e', border: '#0a331e' },
    ocean: { label: 'Ocean', bg: '#082f49', text: '#e0f2fe', accent: '#22d3ee', cardBg: '#0c4a6e', barBg: '#082f49', barFill: '#06b6d4', border: '#0c4a6e' },
    candy: { label: 'Candy', bg: '#fdf2f8', text: '#831843', accent: '#ec4899', cardBg: '#fce7f3', barBg: '#ffffff', barFill: '#ec4899', border: '#fbcfe8' },
    cyber: { label: 'Cyber', bg: '#09090b', text: '#e4e4e7', accent: '#facc15', cardBg: '#18181b', barBg: '#000000', barFill: '#facc15', border: '#ca8a04' },
    royal: { label: 'Royal', bg: '#1e1b4b', text: '#eef2ff', accent: '#fcd34d', cardBg: '#312e81', barBg: '#1e1b4b', barFill: '#fbbf24', border: '#4338ca' },
    monochrome: { label: 'Mono', bg: '#171717', text: '#d4d4d4', accent: '#ffffff', cardBg: '#262626', barBg: '#404040', barFill: '#ffffff', border: '#404040' },
    retro: { label: 'Retro', bg: '#f5ebe0', text: '#6d597a', accent: '#d5bdaf', cardBg: '#e3d5ca', barBg: '#d6ccc2', barFill: '#b5838d', border: '#d5bdaf' },
    lavender: { label: 'Lavender', bg: '#f3e8ff', text: '#581c87', accent: '#9333ea', cardBg: '#ffffff', barBg: '#f3e8ff', barFill: '#c084fc', border: '#e9d5ff' }
};

// --- Icons ---
const MoveUpIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>;
const MoveDownIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>;
const WidthIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>;
const DragHandleIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-move"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>;
const ResizeHandleIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="cursor-se-resize opacity-50"><line x1="22" y1="2" x2="2" y2="22"></line><line x1="22" y1="12" x2="12" y2="22"></line></svg>;

// --- Components ---

interface CardSettings {
    variant: 'default' | 'poster' | 'minimal' | 'stat';
    opacity: number;
    bgColor?: string;
    textColor?: string;
}

interface WrappedCardProps {
    stats: WrappedStats;
    theme: ThemeConfig;
    width: 'full' | 'half' | 'custom';
    data: any;
    settings?: CardSettings;
}

const renderers: Record<string, React.FC<WrappedCardProps>> = {
    header: ({ data, theme, width, settings }) => (
        <div className={`flex flex-col justify-center ${width === 'half' ? 'items-center text-center' : 'items-start'} p-6 h-full w-full`} style={{ color: settings?.textColor || theme.text }}>
            <h2 className="text-4xl font-black uppercase tracking-tighter leading-none mb-2">
                {data.year === 'all' ? 'All Time' : data.year}
                <br/>
                <span style={{ color: theme.accent }}>Wrapped</span>
            </h2>
            {data.showUser && <p className="text-lg font-bold opacity-60">@{data.username}</p>}
        </div>
    ),
    persona: ({ stats, theme, width, settings }) => (
        <div className={`flex flex-col justify-center ${width === 'half' ? 'items-center text-center' : 'items-end text-right'} p-6 h-full w-full`}>
            <div className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-2" style={{ color: settings?.textColor || theme.text }}>Profile Pulse</div>
            <div className="text-sm font-bold px-4 py-2 rounded-xl inline-block shadow-sm border border-black/5" style={{ backgroundColor: theme.barBg, color: theme.accent }}>
                {stats.personaTitle}
            </div>
        </div>
    ),
    hero: ({ stats, theme, settings }) => (
        <div className={`rounded-3xl p-6 border flex flex-col justify-center items-center text-center h-full w-full shadow-sm relative overflow-hidden`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            {settings?.variant === 'poster' && stats.topAnime && (
                <>
                    <img src={stats.topAnime.media.bannerImage || stats.topAnime.media.coverImage.large} className="absolute inset-0 w-full h-full object-cover opacity-20 blur-sm" alt="" crossOrigin="anonymous"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                </>
            )}
            <div className={`relative z-10 ${settings?.variant === 'poster' ? 'text-white' : ''}`}>
                <div className="text-7xl font-black tracking-tighter mb-2" style={{ color: settings?.variant === 'poster' ? 'white' : theme.accent }}>{stats.totalDays}</div>
                <div className="text-xs font-bold uppercase tracking-widest opacity-60" style={{ color: settings?.variant === 'poster' ? 'rgba(255,255,255,0.7)' : (settings?.textColor || theme.text) }}>Days Watched</div>
                <div className="flex gap-8 mt-6 w-full justify-center">
                    <div className="text-center">
                        <div className="text-2xl font-bold" style={{ color: settings?.variant === 'poster' ? 'white' : (settings?.textColor || theme.text) }}>{stats.totalAnime}</div>
                        <div className="text-[10px] uppercase opacity-50 font-bold tracking-wider" style={{ color: settings?.variant === 'poster' ? 'rgba(255,255,255,0.7)' : (settings?.textColor || theme.text) }}>Anime</div>
                    </div>
                    <div className="w-px opacity-10" style={{ backgroundColor: theme.text }}></div>
                    <div className="text-center">
                        <div className="text-2xl font-bold" style={{ color: settings?.variant === 'poster' ? 'white' : (settings?.textColor || theme.text) }}>{stats.totalEpisodes}</div>
                        <div className="text-[10px] uppercase opacity-50 font-bold tracking-wider" style={{ color: settings?.variant === 'poster' ? 'rgba(255,255,255,0.7)' : (settings?.textColor || theme.text) }}>Episodes</div>
                    </div>
                </div>
            </div>
        </div>
    ),
    genres: ({ stats, theme, settings }) => (
        <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="text-xs font-black uppercase tracking-widest opacity-50 mb-5" style={{ color: settings?.textColor || theme.text }}>Top Genres</div>
            <div className="space-y-4">
                {stats.topGenres.slice(0, 5).map((g, i) => (
                    <div key={g.name} className="relative">
                        <div className="flex justify-between text-xs font-bold mb-1.5" style={{ color: settings?.textColor || theme.text }}>
                            <span className="flex items-center gap-2">
                                <span className={`text-[10px] opacity-40 w-3`}>{i+1}</span> 
                                {g.name}
                            </span>
                            <span className="opacity-60">{g.count}</span>
                        </div>
                        <div className={`w-full h-2 rounded-full overflow-hidden`} style={{ backgroundColor: theme.barBg }}>
                            <div className={`h-full rounded-full`} style={{ width: `${g.percentage}%`, backgroundColor: theme.barFill }}></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    ),
    studios: ({ stats, theme, settings }) => (
        <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="text-xs font-black uppercase tracking-widest opacity-50 mb-5" style={{ color: settings?.textColor || theme.text }}>Top Studios</div>
            <div className="space-y-3">
                {stats.topStudios.slice(0, 5).map((s, i) => (
                    <div key={s.name} className="flex justify-between items-center text-xs font-bold border-b pb-2 last:border-0 last:pb-0" style={{ borderColor: theme.barBg, color: settings?.textColor || theme.text }}>
                        <span className="flex items-center gap-3">
                            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black" style={{ backgroundColor: theme.barBg, color: theme.text }}>{i+1}</span>
                            <span className="truncate max-w-[140px]">{s.name}</span>
                        </span>
                        <span style={{ color: theme.accent }}>{s.count}</span>
                    </div>
                ))}
            </div>
        </div>
    ),
    formats: ({ stats, theme, settings }) => (
        <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="text-xs font-black uppercase tracking-widest opacity-50 mb-5" style={{ color: settings?.textColor || theme.text }}>Formats</div>
            <div className="flex flex-col gap-3">
                {stats.topFormats.slice(0, 3).map((f, i) => (
                    <div key={f.name} className="flex items-center gap-3">
                        <div className="w-12 text-[10px] font-bold uppercase opacity-60 text-right" style={{ color: settings?.textColor || theme.text }}>{f.name}</div>
                        <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ backgroundColor: theme.barBg }}>
                            <div className="h-full rounded-full" style={{ width: `${(f.count / stats.totalAnime) * 100}%`, backgroundColor: theme.barFill }}></div>
                        </div>
                        <div className="w-8 text-xs font-bold" style={{ color: theme.accent }}>{f.count}</div>
                    </div>
                ))}
            </div>
        </div>
    ),
    top_anime: ({ stats, theme, width, settings }) => {
        const getScoreDisplay = () => {
            if (!stats.topAnime) return '';
            const s = stats.topAnime.score;
            if (stats.userScoreFormat === 'POINT_10' || stats.userScoreFormat === 'POINT_10_DECIMAL') return `${s}/10`;
            if (stats.userScoreFormat === 'POINT_5') return `${s}/5`;
            if (stats.userScoreFormat === 'POINT_3') return s === 3 ? 'Wait' : (s >= 2 ? 'Like' : 'Dislike');
            return `${s}`; // Default 100
        };

        const isPoster = settings?.variant === 'poster';

        return stats.topAnime ? (
            <div className={`rounded-3xl p-5 border flex gap-5 h-full w-full items-center shadow-sm relative overflow-hidden group`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
                {isPoster && <img src={stats.topAnime.media.coverImage.large} className="absolute inset-0 w-full h-full object-cover opacity-100" alt="" crossOrigin="anonymous"/>}
                {isPoster && <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>}
                {!isPoster && <div className={`absolute inset-0 opacity-5 transition-opacity`} style={{ backgroundColor: theme.barFill }}></div>}
                
                {!isPoster && <img src={stats.topAnime.media.coverImage.large} className="w-24 h-36 object-cover rounded-2xl shadow-md flex-shrink-0 z-10" alt="" crossOrigin="anonymous" />}
                
                <div className={`flex flex-col ${isPoster ? 'justify-end p-4 h-full w-full' : 'justify-center py-2'} z-10 min-w-0 pr-2`}>
                    {!isPoster && <div className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-2" style={{ color: settings?.textColor || theme.text }}>Highest Rated</div>}
                    <div className={`font-black leading-tight mb-3 line-clamp-2 ${width === 'full' ? 'text-2xl' : 'text-xl'}`} style={{ color: isPoster ? 'white' : (settings?.textColor || theme.text) }}>{stats.topAnime.media.title.english || stats.topAnime.media.title.romaji}</div>
                    <div className="flex items-center gap-3">
                        <div className={`inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-white font-black text-sm shadow-sm`} style={{ backgroundColor: theme.barFill }}>
                            {getScoreDisplay()}
                        </div>
                    </div>
                </div>
            </div>
        ) : <div className={`rounded-3xl p-6 border h-full w-full flex items-center justify-center opacity-50 text-xs`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border, color: settings?.textColor || theme.text }}>No Data</div>
    },
    score_dist: ({ stats, theme, settings }) => (
        <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="flex justify-between items-end mb-6">
                <div className="text-xs font-black uppercase tracking-widest opacity-50" style={{ color: settings?.textColor || theme.text }}>Score Dist.</div>
                <div className="text-[10px] font-bold opacity-60 px-2 py-1 rounded" style={{ backgroundColor: theme.barBg, color: theme.text }}>Avg: <span style={{ color: theme.accent }}>{stats.avgScore}</span></div>
            </div>
            <div className="flex items-end justify-between h-32 gap-1.5">
                {[1,2,3,4,5,6,7,8,9,10].map(score => {
                    const count = stats.scoreDistribution[score] || 0;
                    const max = Math.max(...(Object.values(stats.scoreDistribution) as number[]), 1);
                    const height = max > 0 ? Math.max((count / max) * 100, 5) : 5; 
                    return (
                        <div key={score} className="flex flex-col items-center flex-1 gap-2 group">
                            <div className="w-full relative h-full flex items-end">
                                <div className={`w-full rounded-md transition-opacity`} style={{ height: `${height}%`, backgroundColor: theme.barFill, opacity: 0.8 }}></div>
                            </div>
                            <span className="text-[9px] font-bold opacity-40" style={{ color: settings?.textColor || theme.text }}>{score}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
};

type CardId = 'header' | 'hero' | 'genres' | 'studios' | 'top_anime' | 'score_dist' | 'persona' | 'formats';

interface CardConfig {
    id: CardId;
    visible: boolean;
    width: 'full' | 'half'; 
}

interface CustomLayoutItem {
    id: string; // Unique ID
    type: CardId;
    x: number; // Grid Column (0-11)
    y: number; // Grid Row
    w: number; // Width in cols
    h: number; // Height in rows (approx 60px per row)
    settings: CardSettings;
}

const MoveButton = ({ onClick, dir, disabled }: { onClick: () => void, dir: 'up' | 'down', disabled: boolean }) => (
    <button onClick={onClick} disabled={disabled} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-30 disabled:cursor-not-allowed text-gray-500 dark:text-gray-400">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={dir === 'down' ? 'rotate-180' : ''}>
            <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
    </button>
);

const Wrapped = () => {
    const { t, currentUser, showToast } = useApp();
    const [username, setUsername] = useState(currentUser?.name || '');
    const [year, setYear] = useState<number | 'all'>(new Date().getFullYear());
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<WrappedStats | null>(null);
    
    // Layout State
    const [mode, setMode] = useState<'standard' | 'custom'>('standard');
    const [themeKey, setThemeKey] = useState<string>('dark');
    const [customTheme, setCustomTheme] = useState<ThemeConfig>(DEFAULT_THEMES.dark);
    const [aspectRatio, setAspectRatio] = useState<'portrait' | 'square' | 'landscape'>('portrait');
    const [showUser, setShowUser] = useState(true);
    const [bgImage, setBgImage] = useState<string | null>(null);
    
    // Standard Mode Cards
    const [cards, setCards] = useState<CardConfig[]>([
        { id: 'header', visible: true, width: 'half' },
        { id: 'persona', visible: true, width: 'half' },
        { id: 'hero', visible: true, width: 'full' },
        { id: 'genres', visible: true, width: 'full' },
        { id: 'top_anime', visible: true, width: 'full' },
        { id: 'studios', visible: true, width: 'full' },
        { id: 'formats', visible: true, width: 'full' },
        { id: 'score_dist', visible: false, width: 'full' }
    ]);

    // Custom Grid Mode Data
    const [customLayout, setCustomLayout] = useState<CustomLayoutItem[]>([]);
    const [activeCardId, setActiveCardId] = useState<string | null>(null); // For card settings modal

    // Drag State
    const [dragItem, setDragItem] = useState<{ id: string, startX: number, startY: number, initX: number, initY: number } | null>(null);
    const [resizeItem, setResizeItem] = useState<{ id: string, startX: number, startY: number, initW: number, initH: number } | null>(null);

    const cardRef = useRef<HTMLDivElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (currentUser) {
            setUsername(currentUser.name);
        }
        // Load custom layout from DB
        const load = async () => {
            const saved = await dbService.getSetting<CustomLayoutItem[]>('wrapped_layout');
            if (saved) setCustomLayout(saved);
            else {
                // Initial Default Custom Layout
                setCustomLayout([
                    { id: 'c1', type: 'header', x: 0, y: 0, w: 12, h: 4, settings: { variant: 'default', opacity: 1 } },
                    { id: 'c2', type: 'hero', x: 0, y: 4, w: 6, h: 5, settings: { variant: 'default', opacity: 1 } },
                    { id: 'c3', type: 'genres', x: 6, y: 4, w: 6, h: 5, settings: { variant: 'default', opacity: 1 } },
                ]);
            }
        };
        load();
    }, [currentUser]);

    // Auto-save Custom Layout
    useEffect(() => {
        if (customLayout.length > 0) {
            const timer = setTimeout(() => {
                dbService.setSetting('wrapped_layout', customLayout);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [customLayout]);

    const handleGenerate = async () => {
        if (!username.trim()) return;
        setLoading(true);
        setStats(null);
        try {
            const userProfile = await fetchAnilistUser(username);
            if (!userProfile) throw new Error("User not found");
            
            const list = await fetchUserMediaList(username);
            const processed = processStats(list, year as any, userProfile.mediaListOptions.scoreFormat);
            setStats(processed);
        } catch (e) {
            showToast("Failed to fetch data. Check username.", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async () => {
        if (!cardRef.current) return;
        try {
            const scale = 2;
            const node = cardRef.current;
            const style = { transform: 'scale(1)', transformOrigin: 'top left' };
            const param = { 
                cacheBust: true, 
                pixelRatio: scale, 
                style,
                width: node.offsetWidth,
                height: node.offsetHeight 
            };
            
            const dataUrl = await toPng(node, param as any);
            const link = document.createElement('a');
            link.download = `${username}-aniwrapped-${year}-${mode}.png`;
            link.href = dataUrl;
            link.click();
        } catch (e) {
            console.error(e);
            showToast("Download failed", "error");
        }
    };

    const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => setBgImage(ev.target?.result as string);
            reader.readAsDataURL(file);
        }
    };

    // --- Standard Mode Logic ---
    const moveCard = (index: number, dir: 'up' | 'down') => {
        const newCards = [...cards];
        if (dir === 'up' && index > 0) {
            [newCards[index], newCards[index - 1]] = [newCards[index - 1], newCards[index]];
        } else if (dir === 'down' && index < newCards.length - 1) {
            [newCards[index], newCards[index + 1]] = [newCards[index + 1], newCards[index]];
        }
        setCards(newCards);
    };

    const toggleCard = (index: number) => {
        const newCards = [...cards];
        newCards[index].visible = !newCards[index].visible;
        setCards(newCards);
    };

    const toggleWidth = (index: number) => {
        const newCards = [...cards];
        newCards[index].width = newCards[index].width === 'full' ? 'half' : 'full';
        setCards(newCards);
    };

    // --- Custom Grid Logic ---
    const COL_WIDTH = 1000 / 12; // Base logic width
    const ROW_HEIGHT = 60;

    const addCustomCard = (type: CardId) => {
        const id = `c_${Date.now()}`;
        // Find first empty row simplistically
        let y = 0;
        // Collision simple check could go here, but free placement is requested
        setCustomLayout([...customLayout, { 
            id, type, x: 0, y, w: 4, h: 4, 
            settings: { variant: 'default', opacity: 1 } 
        }]);
    };

    const removeCustomCard = (id: string) => {
        setCustomLayout(prev => prev.filter(c => c.id !== id));
        if (activeCardId === id) setActiveCardId(null);
    };

    const updateCardSetting = (id: string, key: keyof CardSettings, val: any) => {
        setCustomLayout(prev => prev.map(c => c.id === id ? { ...c, settings: { ...c.settings, [key]: val } } : c));
    };

    // Drag Handlers
    const handlePointerDown = (e: React.PointerEvent, item: CustomLayoutItem, type: 'drag' | 'resize') => {
        e.stopPropagation();
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        if (type === 'drag') {
            setDragItem({ id: item.id, startX, startY, initX: item.x, initY: item.y });
        } else {
            setResizeItem({ id: item.id, startX, startY, initW: item.w, initH: item.h });
        }
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (dragItem) {
            const dx = (e.clientX - dragItem.startX) / (gridRef.current?.offsetWidth || 1000) * 12; // Scale delta to cols
            const dy = (e.clientY - dragItem.startY) / ROW_HEIGHT;
            
            const newX = Math.round(dragItem.initX + dx);
            const newY = Math.round(dragItem.initY + dy);

            // Clamp
            const clampedX = Math.max(0, Math.min(11, newX));
            const clampedY = Math.max(0, newY);

            setCustomLayout(prev => prev.map(c => c.id === dragItem.id ? { ...c, x: clampedX, y: clampedY } : c));
        }
        if (resizeItem) {
            const dx = (e.clientX - resizeItem.startX) / (gridRef.current?.offsetWidth || 1000) * 12;
            const dy = (e.clientY - resizeItem.startY) / ROW_HEIGHT;

            const newW = Math.max(2, Math.round(resizeItem.initW + dx));
            const newH = Math.max(2, Math.round(resizeItem.initH + dy));

            setCustomLayout(prev => prev.map(c => c.id === resizeItem.id ? { ...c, w: newW, h: newH } : c));
        }
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        setDragItem(null);
        setResizeItem(null);
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    };

    // ----------------------

    const activeTheme = themeKey === 'custom' ? customTheme : DEFAULT_THEMES[themeKey];

    const getGridClass = (width: 'full' | 'half') => {
        return width === 'full' ? 'col-span-2' : 'col-span-1';
    };

    const containerStyle = {
        width: aspectRatio === 'portrait' ? '500px' : (aspectRatio === 'landscape' ? '800px' : '600px'),
        minHeight: aspectRatio === 'portrait' ? '800px' : (aspectRatio === 'landscape' ? '450px' : '600px'),
    };

    const customContainerStyle = {
        width: '1000px', // Fixed logic width, scaled via transform
        minHeight: '800px'
    };

    return (
        <div className="min-h-[calc(100vh-73px)] w-full bg-gray-50 dark:bg-[#0b1622] flex flex-col py-8 px-4 transition-colors">
            
            {/* Header Area */}
            <div className="w-full max-w-7xl mx-auto mb-8 flex flex-col items-center">
                <div className="text-center mb-8">
                    <h1 className="text-5xl font-black text-gray-800 dark:text-white tracking-tighter uppercase mb-2">{t('wrappedHero')}</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-medium">{t('wrappedSub')}</p>
                </div>

                <div className="bg-white dark:bg-[#151f2e] p-6 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row gap-4 items-center justify-center w-full max-w-3xl">
                    <input 
                        type="text" 
                        value={username} 
                        onChange={(e) => setUsername(e.target.value)} 
                        placeholder={t('findUser')}
                        className="bg-gray-100 dark:bg-[#0b1622] text-gray-800 dark:text-white px-4 py-3 rounded-xl outline-none border border-transparent focus:border-anilist-blue w-full md:w-48 font-bold"
                    />
                    <select 
                        value={year} 
                        onChange={(e) => setYear(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
                        className="bg-gray-100 dark:bg-[#0b1622] text-gray-800 dark:text-white px-4 py-3 rounded-xl outline-none border border-transparent focus:border-anilist-blue w-full md:w-32 font-bold cursor-pointer"
                    >
                        <option value={2025}>2025</option>
                        <option value={2024}>2024</option>
                        <option value={2023}>2023</option>
                        <option value={2022}>2022</option>
                        <option value={2021}>2021</option>
                        <option value="all">{t('allTime')}</option>
                    </select>
                    <button 
                        onClick={handleGenerate} 
                        disabled={loading || !username}
                        className="bg-anilist-blue text-white px-8 py-3 rounded-xl font-black uppercase shadow-lg hover:bg-blue-500 active:scale-95 transition-all w-full md:w-auto disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div> : t('generate')}
                    </button>
                </div>
            </div>

            {stats && (
                <div className="w-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up items-start">
                    
                    {/* LEFT COLUMN: SETTINGS */}
                    <div className="lg:col-span-4 xl:col-span-3 space-y-6">
                        
                        {/* Mode Switcher */}
                        <div className="bg-white dark:bg-[#151f2e] p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-lg flex">
                            <button onClick={() => setMode('standard')} className={`flex-1 py-3 rounded-xl text-xs font-black uppercase transition-all ${mode === 'standard' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>Standard</button>
                            <button onClick={() => setMode('custom')} className={`flex-1 py-3 rounded-xl text-xs font-black uppercase transition-all ${mode === 'custom' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>Custom Grid</button>
                        </div>

                        {/* Layout & Export */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl space-y-5">
                            {mode === 'standard' && (
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Layout Ratio</label>
                                    <div className="flex bg-gray-100 dark:bg-[#0b1622] p-1 rounded-xl">
                                        {(['portrait', 'square', 'landscape'] as const).map(r => (
                                            <button key={r} onClick={() => setAspectRatio(r)} className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${aspectRatio === r ? 'bg-white dark:bg-[#151f2e] text-anilist-blue shadow-sm' : 'text-gray-500'}`}>
                                                {r}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {mode === 'custom' && (
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Canvas Background</label>
                                    <div className="flex gap-2">
                                        <label className="flex-1 cursor-pointer bg-gray-100 dark:bg-[#0b1622] p-3 rounded-xl text-center text-xs font-bold hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
                                            Upload Image
                                            <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
                                        </label>
                                        {bgImage && <button onClick={() => setBgImage(null)} className="p-3 bg-red-100 text-red-500 rounded-xl"><TrashIcon size={16}/></button>}
                                    </div>
                                </div>
                            )}
                            
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-gray-600 dark:text-gray-300">Show Username</span>
                                <button onClick={() => setShowUser(!showUser)} className={`w-10 h-5 rounded-full relative transition-colors ${showUser ? 'bg-anilist-blue' : 'bg-gray-300 dark:bg-gray-700'}`}>
                                    <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-transform ${showUser ? 'left-6' : 'left-1'}`} />
                                </button>
                            </div>
                            <button onClick={handleDownload} className="w-full bg-green-500 text-white py-3 rounded-xl font-bold uppercase shadow-lg hover:bg-green-600 active:scale-95 transition-all text-xs flex items-center justify-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                                {t('downloadImage')}
                            </button>
                        </div>

                        {/* Themes */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl">
                            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Theme</label>
                            <div className="grid grid-cols-4 gap-2 mb-4">
                                {(Object.entries(DEFAULT_THEMES)).map(([key, t]) => (
                                    <button 
                                        key={key} 
                                        onClick={() => setThemeKey(key)}
                                        className={`aspect-square rounded-xl border-2 transition-all flex items-center justify-center relative overflow-hidden group ${themeKey === key ? 'border-anilist-blue ring-2 ring-anilist-blue/20' : 'border-transparent opacity-80 hover:opacity-100'}`}
                                        title={t.label}
                                    >
                                        <div className="absolute inset-0" style={{ backgroundColor: t.bg }}></div>
                                        <div className="absolute bottom-0 right-0 w-1/2 h-1/2 rounded-tl-lg" style={{ backgroundColor: t.cardBg }}></div>
                                        {themeKey === key && <div className="absolute inset-0 bg-black/20 flex items-center justify-center text-white"><CheckIcon /></div>}
                                    </button>
                                ))}
                                <button 
                                    onClick={() => setThemeKey('custom')}
                                    className={`aspect-square rounded-xl border-2 transition-all flex items-center justify-center relative overflow-hidden group ${themeKey === 'custom' ? 'border-anilist-blue ring-2 ring-anilist-blue/20' : 'border-gray-200 dark:border-gray-700 opacity-80 hover:opacity-100'}`}
                                    title="Custom Theme"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-pink-500 to-yellow-500"></div>
                                    <div className="absolute inset-0 bg-black/10 flex items-center justify-center text-white font-bold text-xs">?</div>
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

                        {/* Layout Managers */}
                        {mode === 'standard' ? (
                            <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl">
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Layout Manager</label>
                                <div className="space-y-2">
                                    {cards.map((card, idx) => (
                                        <div key={card.id} className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${card.visible ? 'bg-gray-50 dark:bg-black/20 border-gray-100 dark:border-gray-700' : 'opacity-50 border-transparent'}`}>
                                            <button onClick={() => toggleCard(idx)} className={`p-1.5 rounded-lg ${card.visible ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/20' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                                                <CheckIcon />
                                            </button>
                                            <span className="text-xs font-bold flex-1 capitalize text-gray-700 dark:text-gray-300">{card.id.replace('_', ' ')}</span>
                                            <div className="flex gap-1 items-center">
                                                <button onClick={() => toggleWidth(idx)} className="text-[9px] font-black uppercase text-gray-400 hover:text-anilist-blue bg-white dark:bg-gray-800 rounded px-2 py-1 border border-gray-100 dark:border-gray-700 w-10 text-center" title="Toggle Width">
                                                    {card.width === 'full' ? 'FULL' : 'HALF'}
                                                </button>
                                                <div className="flex flex-col gap-0.5">
                                                    <MoveButton onClick={() => moveCard(idx, 'up')} dir="up" disabled={idx === 0} />
                                                    <MoveButton onClick={() => moveCard(idx, 'down')} dir="down" disabled={idx === cards.length - 1} />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl">
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Toolbox</label>
                                <p className="text-[10px] text-gray-400 mb-3">Click to add cards to grid. Drag cards to move. Corner to resize.</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.keys(renderers).map((key) => (
                                        <button key={key} onClick={() => addCustomCard(key as CardId)} className="p-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-anilist-blue hover:text-white transition-colors capitalize">
                                            + {key.replace('_', ' ')}
                                        </button>
                                    ))}
                                </div>
                                {activeCardId && (
                                    <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800 animate-fade-in">
                                        <label className="block text-[10px] font-black text-anilist-blue uppercase tracking-widest mb-3">Card Settings</label>
                                        {(() => {
                                            const activeItem = customLayout.find(c => c.id === activeCardId);
                                            if (!activeItem) return null;
                                            return (
                                                <div className="space-y-3">
                                                    <div>
                                                        <label className="text-[9px] font-bold text-gray-400 uppercase">Variant</label>
                                                        <div className="flex gap-1 mt-1">
                                                            {(['default', 'poster', 'minimal', 'stat'] as const).map(v => (
                                                                <button 
                                                                    key={v} 
                                                                    onClick={() => updateCardSetting(activeCardId, 'variant', v)} 
                                                                    className={`flex-1 py-1 rounded text-[9px] font-bold uppercase border ${activeItem.settings?.variant === v ? 'bg-anilist-blue text-white border-anilist-blue' : 'border-gray-200 dark:border-gray-700 text-gray-500'}`}
                                                                >
                                                                    {v}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label className="text-[9px] font-bold text-gray-400 uppercase">Opacity</label>
                                                        <input 
                                                            type="range" min="0" max="1" step="0.1" 
                                                            value={activeItem.settings?.opacity ?? 1} 
                                                            onChange={e => updateCardSetting(activeCardId, 'opacity', parseFloat(e.target.value))}
                                                            className="w-full h-1 mt-2 accent-anilist-blue" 
                                                        />
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <ColorPicker label="Card BG" color={activeItem.settings?.bgColor || ''} onChange={c => updateCardSetting(activeCardId, 'bgColor', c)} />
                                                        <ColorPicker label="Text" color={activeItem.settings?.textColor || ''} onChange={c => updateCardSetting(activeCardId, 'textColor', c)} />
                                                    </div>
                                                    <button onClick={() => removeCustomCard(activeCardId)} className="w-full mt-2 bg-red-50 text-red-500 py-2 rounded-lg text-xs font-bold hover:bg-red-500 hover:text-white transition-all">Remove Card</button>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: PREVIEW CANVAS */}
                    <div className="lg:col-span-8 xl:col-span-9 flex justify-center sticky top-24 overflow-x-auto">
                        <div className="w-full bg-gray-200 dark:bg-black/20 p-4 md:p-8 rounded-[3rem] border border-gray-300 dark:border-white/5 flex justify-center items-start min-h-[800px] overflow-hidden">
                            <div 
                                ref={cardRef} 
                                className={`relative transition-all duration-500 shadow-2xl flex flex-col font-sans origin-top`}
                                style={{ 
                                    backgroundColor: activeTheme.bg,
                                    color: activeTheme.text,
                                    backgroundImage: bgImage ? `url(${bgImage})` : undefined,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                    ...(mode === 'standard' ? containerStyle : customContainerStyle),
                                    padding: '2.5rem',
                                    transform: mode === 'custom' ? 'scale(0.85)' : 'none' // Slight scale for editor view
                                }}
                            >
                                {/* Background Pattern */}
                                {!bgImage && <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>}
                                <div className="absolute top-0 right-0 w-[500px] h-[500px] opacity-5 blur-3xl rounded-full -translate-y-1/2 translate-x-1/3" style={{ background: `linear-gradient(to bottom right, ${activeTheme.accent}, transparent)` }}></div>
                                
                                {mode === 'standard' ? (
                                    /* STANDARD GRID */
                                    <div className="relative z-10 grid grid-cols-2 gap-4">
                                        {cards.filter(c => c.visible).map((card) => {
                                            const Component = renderers[card.id];
                                            if (!Component) return null;
                                            return (
                                                <div key={card.id} className={`${getGridClass(card.width)} min-h-[120px]`}>
                                                    <Component 
                                                        stats={stats} 
                                                        theme={activeTheme} 
                                                        width={card.width} 
                                                        data={{ username, year, showUser }} 
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    /* CUSTOM BENTO GRID */
                                    <div 
                                        className="relative w-full h-[1000px]" 
                                        ref={gridRef}
                                        onPointerMove={handlePointerMove}
                                        onPointerUp={handlePointerUp}
                                        onPointerLeave={handlePointerUp}
                                    >
                                        {customLayout.map(item => {
                                            const Component = renderers[item.type];
                                            const isDragging = dragItem?.id === item.id;
                                            const isResizing = resizeItem?.id === item.id;
                                            
                                            // Grid math
                                            const pxX = (item.x / 12) * 100;
                                            const pxY = item.y * ROW_HEIGHT;
                                            const pxW = (item.w / 12) * 100;
                                            const pxH = item.h * ROW_HEIGHT;

                                            return (
                                                <div 
                                                    key={item.id}
                                                    className={`absolute transition-shadow ${activeCardId === item.id ? 'z-50 ring-2 ring-anilist-blue' : 'z-10'}`}
                                                    style={{
                                                        left: `${pxX}%`,
                                                        top: `${pxY}px`,
                                                        width: `${pxW}%`,
                                                        height: `${pxH}px`,
                                                        padding: '5px',
                                                        touchAction: 'none',
                                                        opacity: item.settings.opacity,
                                                        transition: isDragging || isResizing ? 'none' : 'all 0.2s ease-out'
                                                    }}
                                                    onPointerDown={() => setActiveCardId(item.id)}
                                                >
                                                    <div className="w-full h-full relative group">
                                                        <Component 
                                                            stats={stats} 
                                                            theme={activeTheme} 
                                                            width="custom" 
                                                            data={{ username, year, showUser }}
                                                            settings={item.settings}
                                                        />
                                                        
                                                        {/* Controls Overlay */}
                                                        <div className={`absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ${isDragging ? 'opacity-100' : ''}`}>
                                                            <div 
                                                                className="p-1.5 bg-white text-black rounded-lg shadow cursor-move"
                                                                onPointerDown={(e) => handlePointerDown(e, item, 'drag')}
                                                            >
                                                                <DragHandleIcon />
                                                            </div>
                                                        </div>
                                                        
                                                        {/* Resize Handle */}
                                                        <div 
                                                            className="absolute bottom-2 right-2 p-1 bg-white text-black rounded-full shadow cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity"
                                                            onPointerDown={(e) => handlePointerDown(e, item, 'resize')}
                                                        >
                                                            <ResizeHandleIcon />
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {/* Grid Helper Lines (only when dragging) */}
                                        {(dragItem || resizeItem) && (
                                            <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: `linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px)`, backgroundSize: `${100/12}% ${ROW_HEIGHT}px` }}></div>
                                        )}
                                    </div>
                                )}

                                {/* Footer */}
                                <div className="mt-8 text-center opacity-30 text-[10px] font-black uppercase tracking-[0.3em] relative z-10">
                                    Generated by Profile Pulse
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wrapped;
