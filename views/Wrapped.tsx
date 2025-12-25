
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { fetchUserMediaList, fetchAnilistUser, searchAnilistUsers, AnilistSearchResult } from '../services/anilist';
import { processStats, WrappedStats } from '../services/wrappedStats';
import { toPng } from 'html-to-image';
import { CheckIcon, TrashIcon, SettingsIcon, CloseIcon, CopyIcon } from '../components/Icons';
import ColorPicker from '../components/ColorPicker';
import Dropdown from '../components/Dropdown';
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

const BASE_WIDTH = 1080;
const PADDING = 30;
const GRID_WIDTH = BASE_WIDTH - (PADDING * 2);
const GRID_COLS = 12;
const UNIT_SIZE = GRID_WIDTH / GRID_COLS;

const LAYOUT_SPECS = {
    portrait: { rows: 18, label: 'Portrait (3:5)' },
    square: { rows: 12, label: 'Square (1:1)' },
    landscape: { rows: 9, label: 'Landscape (3:2)' }
};

const CARD_SPECS: Record<string, { fullH: number, halfH: number }> = {
    header: { fullH: 2, halfH: 2 },
    persona: { fullH: 2, halfH: 2 },
    hero: { fullH: 4, halfH: 4 },
    top_anime: { fullH: 4, halfH: 4 },
    genres: { fullH: 4, halfH: 4 },
    studios: { fullH: 4, halfH: 4 },
    score_dist: { fullH: 4, halfH: 4 },
    formats: { fullH: 3, halfH: 3 }
};

// --- Icons ---
const DragHandleIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-move"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>;
const ResizeHandleIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="cursor-se-resize opacity-50"><line x1="22" y1="2" x2="2" y2="22"></line><line x1="22" y1="12" x2="12" y2="22"></line></svg>;

// --- Helper Interfaces ---

interface CardSettings {
    variant: 'default' | 'poster' | 'minimal' | 'stat';
    chartType?: 'bar' | 'pie' | 'doughnut' | 'list' | 'line';
    opacity: number;
    bgColor?: string;
    textColor?: string;
    alignment?: 'left' | 'center' | 'right';
}

// Added missing interface fix
interface CustomLayoutItem {
    id: string;
    type: 'header' | 'persona' | 'hero' | 'top_anime' | 'genres' | 'studios' | 'score_dist' | 'formats';
    x: number;
    y: number;
    w: number;
    h: number;
    settings: CardSettings;
}

interface WrappedCardProps {
    stats: WrappedStats;
    theme: ThemeConfig;
    width: 'full' | 'half' | 'third' | 'quarter' | 'custom';
    data: any;
    settings?: CardSettings;
}

const getFlexAlign = (align?: string) => {
    if (align === 'left') return 'items-start text-left';
    if (align === 'right') return 'items-end text-right';
    return 'items-center text-center';
};

const renderers: Record<string, React.FC<WrappedCardProps>> = {
    header: ({ data, theme, settings }) => (
        <div className={`flex flex-col justify-center ${getFlexAlign(settings?.alignment || 'left')} p-6 h-full w-full`} style={{ color: settings?.textColor || theme.text }}>
            <h2 className="text-5xl font-black uppercase tracking-tighter leading-[0.85] mb-2 animate-fade-in-up">
                {data.year === 'all' ? 'All Time' : data.year}
                <br/>
                <span style={{ color: theme.accent }}>Wrapped</span>
            </h2>
            {data.showUser && <p className="text-xl font-black opacity-40 italic tracking-tight">@{data.username}</p>}
        </div>
    ),
    persona: ({ stats, theme, settings }) => (
        <div className={`flex flex-col justify-center ${getFlexAlign(settings?.alignment || 'right')} p-6 h-full w-full`}>
            <div className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 mb-3" style={{ color: settings?.textColor || theme.text }}>User Persona</div>
            <div className="text-lg font-black px-6 py-2.5 rounded-2xl inline-block shadow-lg border border-white/10 animate-scale-in" style={{ backgroundColor: theme.barBg, color: theme.accent }}>
                {stats.personaTitle}
            </div>
        </div>
    ),
    hero: ({ stats, theme, settings }) => (
        <div className={`rounded-[3rem] p-8 border flex flex-col justify-center ${getFlexAlign(settings?.alignment || 'center')} h-full w-full shadow-2xl relative overflow-hidden transition-all`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="text-8xl font-black tracking-tighter mb-1 animate-scale-in" style={{ color: theme.accent }}>{stats.totalDays}</div>
            <div className="text-sm font-black uppercase tracking-[0.2em] opacity-50 mb-8" style={{ color: settings?.textColor || theme.text }}>Days of Anime</div>
            <div className="flex gap-10">
                <div>
                    <div className="text-3xl font-black" style={{ color: settings?.textColor || theme.text }}>{stats.totalAnime}</div>
                    <div className="text-[9px] uppercase font-black opacity-40 tracking-widest">Series</div>
                </div>
                <div className="w-px opacity-10 bg-current"></div>
                <div>
                    <div className="text-3xl font-black" style={{ color: settings?.textColor || theme.text }}>{stats.totalEpisodes}</div>
                    <div className="text-[9px] uppercase font-black opacity-40 tracking-widest">Episodes</div>
                </div>
            </div>
        </div>
    ),
    genres: ({ stats, theme, settings }) => (
        <div className={`rounded-[3rem] p-8 border flex flex-col justify-center h-full w-full shadow-2xl`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className={`text-xs font-black uppercase tracking-[0.2em] opacity-40 mb-6 ${settings?.alignment === 'center' ? 'text-center' : 'text-left'}`} style={{ color: settings?.textColor || theme.text }}>Top Genres</div>
            <div className="space-y-4">
                {stats.topGenres.slice(0, 4).map((g, i) => (
                    <div key={g.name}>
                        <div className="flex justify-between text-[11px] font-black mb-2 uppercase tracking-tight" style={{ color: settings?.textColor || theme.text }}>
                            <span className="flex items-center gap-3">
                                <span className="opacity-30">0{i+1}</span> {g.name}
                            </span>
                            <span style={{ color: theme.accent }}>{g.percentage}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: theme.barBg }}>
                            <div className="h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${g.percentage}%`, backgroundColor: theme.barFill }}></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    ),
    top_anime: ({ stats, theme, settings }) => (
        <div className={`rounded-[3rem] p-6 border flex gap-6 h-full w-full items-center shadow-2xl relative overflow-hidden group`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            {settings?.variant === 'poster' && stats.topAnime && (
                <>
                    <img src={stats.topAnime.media.coverImage.large} className="absolute inset-0 w-full h-full object-cover scale-110 blur-sm opacity-20" alt="" crossOrigin="anonymous"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                </>
            )}
            {stats.topAnime && <img src={stats.topAnime.media.coverImage.large} className="w-28 h-40 object-cover rounded-[2rem] shadow-2xl flex-shrink-0 z-10 border border-white/10" alt="" crossOrigin="anonymous" />}
            <div className="flex flex-col justify-center z-10 min-w-0 flex-1">
                <div className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mb-2" style={{ color: settings?.textColor || theme.text }}>Peak Cinema</div>
                <div className="font-black text-2xl leading-[1.1] mb-4 line-clamp-2 uppercase tracking-tighter" style={{ color: settings?.textColor || theme.text }}>{stats.topAnime?.media.title.english || stats.topAnime?.media.title.romaji}</div>
                <div className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-white font-black text-xs shadow-lg self-start uppercase tracking-widest" style={{ backgroundColor: theme.barFill }}>
                    Score: {stats.topAnime?.score}
                </div>
            </div>
        </div>
    ),
    score_dist: ({ stats, theme, settings }) => (
        <div className={`rounded-[3rem] p-8 border flex flex-col justify-center h-full w-full shadow-2xl`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="flex justify-between items-end mb-8">
                <div className="text-xs font-black uppercase tracking-[0.2em] opacity-40" style={{ color: settings?.textColor || theme.text }}>Score Curve</div>
                <div className="text-[10px] font-black opacity-60 px-3 py-1 rounded-lg border border-white/5" style={{ backgroundColor: theme.barBg, color: theme.text }}>Mean: <span style={{ color: theme.accent }}>{stats.avgScore}</span></div>
            </div>
            <div className="flex items-end justify-between h-28 gap-2">
                {[1,2,3,4,5,6,7,8,9,10].map(score => {
                    const count = stats.scoreDistribution[score] || 0;
                    const max = Math.max(...Object.values(stats.scoreDistribution) as number[], 1);
                    const height = Math.max((count / max) * 100, 4);
                    return (
                        <div key={score} className="flex-1 flex flex-col items-center gap-3">
                            <div className="w-full relative h-full flex items-end">
                                <div className="w-full rounded-lg transition-all duration-1000" style={{ height: `${height}%`, backgroundColor: theme.barFill, opacity: count > 0 ? 1 : 0.1 }}></div>
                            </div>
                            <span className="text-[8px] font-black opacity-30" style={{ color: settings?.textColor || theme.text }}>{score}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    ),
    studios: ({ stats, theme, settings }) => (
        <div className={`rounded-[3rem] p-8 border flex flex-col justify-center h-full w-full shadow-2xl`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="text-xs font-black uppercase tracking-[0.2em] opacity-40 mb-6" style={{ color: settings?.textColor || theme.text }}>Main Studios</div>
            <div className="space-y-4">
                {stats.topStudios.slice(0, 3).map((s, i) => (
                    <div key={s.name} className="flex items-center justify-between p-3 rounded-2xl border border-white/5" style={{ backgroundColor: theme.barBg }}>
                        <span className="text-xs font-black truncate max-w-[160px] uppercase tracking-tight" style={{ color: theme.text }}>{s.name}</span>
                        <span className="text-xs font-black" style={{ color: theme.accent }}>{s.count}</span>
                    </div>
                ))}
            </div>
        </div>
    ),
    formats: ({ stats, theme, settings }) => (
        <div className={`rounded-[3rem] p-6 border flex flex-col justify-center h-full w-full shadow-2xl`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-4" style={{ color: settings?.textColor || theme.text }}>Media Formats</div>
            <div className="flex gap-4">
                {stats.topFormats.slice(0, 3).map(f => (
                    <div key={f.name} className="flex-1 text-center p-3 rounded-2xl border border-white/5" style={{ backgroundColor: theme.barBg }}>
                        <div className="text-lg font-black" style={{ color: theme.accent }}>{f.count}</div>
                        <div className="text-[8px] font-black uppercase opacity-40 truncate">{f.name}</div>
                    </div>
                ))}
            </div>
        </div>
    )
};

const Wrapped = () => {
    const { t, currentUser, showToast } = useApp();
    const [username, setUsername] = useState(currentUser?.name || '');
    const [year, setYear] = useState<number | 'all'>(new Date().getFullYear());
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<WrappedStats | null>(null);
    const [mode, setMode] = useState<'standard' | 'custom'>('standard');
    const [themeKey, setThemeKey] = useState<string>('dark');
    const [customTheme, setCustomTheme] = useState<ThemeConfig>(DEFAULT_THEMES.dark);
    const [aspectRatio, setAspectRatio] = useState<'portrait' | 'square' | 'landscape'>('portrait');
    const [showUser, setShowUser] = useState(true);
    const [showGrid, setShowGrid] = useState(false);
    const [fitToScreen, setFitToScreen] = useState(true);
    const [scale, setScale] = useState(1);
    
    // Grid Items - Fixed typing issue
    const [customLayout, setCustomLayout] = useState<CustomLayoutItem[]>([
        { id: 'c1', type: 'header', x: 0, y: 0, w: 12, h: 2, settings: { variant: 'default', opacity: 1, alignment: 'left' } },
        { id: 'c2', type: 'hero', x: 0, y: 2, w: 7, h: 4, settings: { variant: 'default', opacity: 1, alignment: 'center' } },
        { id: 'c3', type: 'genres', x: 7, y: 2, w: 5, h: 4, settings: { variant: 'default', opacity: 1 } },
        { id: 'c4', type: 'top_anime', x: 0, y: 6, w: 6, h: 4, settings: { variant: 'poster', opacity: 1 } },
        { id: 'c5', type: 'score_dist', x: 6, y: 6, w: 6, h: 4, settings: { variant: 'default', opacity: 1 } }
    ]);
    const [activeCardId, setActiveCardId] = useState<string | null>(null);
    const [dragItem, setDragItem] = useState<any>(null);
    const [resizeItem, setResizeItem] = useState<any>(null);

    const cardRef = useRef<HTMLDivElement>(null);
    const previewContainerRef = useRef<HTMLDivElement>(null);

    // Auto-scale Preview
    useEffect(() => {
        if (!fitToScreen || !stats) return;
        const handleResize = () => {
            if (previewContainerRef.current) {
                const parentW = previewContainerRef.current.clientWidth - 40;
                setScale(Math.min(1, parentW / BASE_WIDTH));
            }
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [fitToScreen, stats]);

    const handleGenerate = async () => {
        if (!username) return;
        setLoading(true);
        try {
            const userProfile = await fetchAnilistUser(username);
            if (!userProfile) throw new Error("User not found");
            const list = await fetchUserMediaList(username);
            setStats(processStats(list, year as any, userProfile.mediaListOptions.scoreFormat));
            showToast("Stats generated!", "success");
        } catch (e) {
            showToast("Failed to fetch data", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async () => {
        if (!cardRef.current) return;
        try {
            const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, skipFonts: false });
            const link = document.createElement('a');
            link.download = `AniWrapped-${username}-${year}.png`;
            link.href = dataUrl;
            link.click();
        } catch (e) {
            showToast("Download failed", "error");
        }
    };

    // Pointer Handlers for Grid - Fixed typing issue
    const handlePointerDown = (e: React.PointerEvent, item: CustomLayoutItem, type: 'drag' | 'resize') => {
        e.stopPropagation();
        setActiveCardId(item.id);
        const startX = e.clientX;
        const startY = e.clientY;
        if (type === 'drag') setDragItem({ id: item.id, startX, startY, initX: item.x, initY: item.y });
        else setResizeItem({ id: item.id, startX, startY, initW: item.w, initH: item.h });
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        const s = fitToScreen ? scale : 1;
        if (dragItem) {
            const dx = Math.round((e.clientX - dragItem.startX) / (UNIT_SIZE * s));
            const dy = Math.round((e.clientY - dragItem.startY) / (UNIT_SIZE * s));
            setCustomLayout(prev => prev.map(c => c.id === dragItem.id ? { ...c, x: Math.max(0, Math.min(GRID_COLS - c.w, dragItem.initX + dx)), y: Math.max(0, dragItem.initY + dy) } : c));
        }
        if (resizeItem) {
            const dx = Math.round((e.clientX - resizeItem.startX) / (UNIT_SIZE * s));
            const dy = Math.round((e.clientY - resizeItem.startY) / (UNIT_SIZE * s));
            setCustomLayout(prev => prev.map(c => c.id === resizeItem.id ? { ...c, w: Math.max(2, Math.min(GRID_COLS - c.x, resizeItem.initW + dx)), h: Math.max(2, resizeItem.initH + dy) } : c));
        }
    };

    const activeTheme = themeKey === 'custom' ? customTheme : DEFAULT_THEMES[themeKey];
    const spec = LAYOUT_SPECS[aspectRatio];
    const totalH = (spec.rows * UNIT_SIZE) + (PADDING * 2);

    return (
        <div className="min-h-[calc(100vh-73px)] w-full bg-gray-50 dark:bg-anilist-dark flex flex-col py-8 px-4 transition-colors overflow-x-hidden">
            <div className="max-w-4xl mx-auto w-full mb-12 text-center">
                <h1 className="text-5xl md:text-7xl font-black text-gray-800 dark:text-white tracking-tighter uppercase mb-6 leading-none">
                    Ani<span className="text-anilist-blue">Wrapped</span>
                </h1>
                <div className="flex flex-col md:flex-row gap-4 bg-white dark:bg-anilist-gray p-4 rounded-[2rem] shadow-2xl border border-gray-100 dark:border-anilist-highlight">
                    <input value={username} onChange={e => setUsername(e.target.value)} placeholder="AniList Username" className="flex-1 bg-gray-100 dark:bg-anilist-dark px-6 py-3 rounded-2xl outline-none font-bold text-gray-800 dark:text-white focus:ring-2 ring-anilist-blue/20 transition-all"/>
                    <select value={year} onChange={e => setYear(e.target.value === 'all' ? 'all' : parseInt(e.target.value))} className="md:w-32 bg-gray-100 dark:bg-anilist-dark px-4 py-3 rounded-2xl font-bold outline-none cursor-pointer">
                        <option value={2025}>2025</option>
                        <option value={2024}>2024</option>
                        <option value="all">All Time</option>
                    </select>
                    <button onClick={handleGenerate} disabled={loading || !username} className="bg-anilist-blue text-white px-10 py-3 rounded-2xl font-black uppercase hover:bg-blue-500 transition-all shadow-lg active:scale-95 disabled:opacity-50">
                        {loading ? 'Crunching...' : 'Generate'}
                    </button>
                </div>
            </div>

            {stats && (
                <div className="max-w-[1600px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Controls */}
                    <div className="lg:col-span-3 space-y-6">
                        <div className="bg-white dark:bg-anilist-gray p-6 rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-anilist-highlight space-y-6">
                            <Dropdown label="Theme Preset" options={Object.entries(DEFAULT_THEMES).map(([k,v])=>({label: v.label, value: k}))} value={themeKey} onChange={setThemeKey}/>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black uppercase text-gray-400">Aspect Ratio</span>
                                <div className="flex bg-gray-100 dark:bg-anilist-dark p-1 rounded-xl">
                                    {(['portrait', 'square', 'landscape'] as const).map(r => (
                                        <button key={r} onClick={() => setAspectRatio(r)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${aspectRatio === r ? 'bg-white dark:bg-anilist-gray text-anilist-blue shadow-md' : 'text-gray-400'}`}>{r.charAt(0)}</button>
                                    ))}
                                </div>
                            </div>
                            <button onClick={() => setShowGrid(!showGrid)} className={`w-full py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${showGrid ? 'bg-anilist-blue text-white' : 'text-gray-400 border-gray-100 dark:border-gray-800'}`}>Toggle Editor Grid</button>
                            <button onClick={handleDownload} className="w-full bg-green-500 text-white py-4 rounded-2xl font-black uppercase shadow-lg hover:bg-green-600 transition-all flex items-center justify-center gap-2">Download PNG</button>
                        </div>
                    </div>

                    {/* Preview */}
                    <div className="lg:col-span-9 flex justify-center overflow-visible" ref={previewContainerRef}>
                        <div 
                            ref={cardRef}
                            className="relative shadow-2xl flex-shrink-0 transition-transform duration-500"
                            onPointerMove={handlePointerMove}
                            onPointerUp={() => {setDragItem(null); setResizeItem(null);}}
                            style={{
                                width: BASE_WIDTH,
                                height: totalH,
                                backgroundColor: activeTheme.bg,
                                padding: PADDING,
                                transform: `scale(${scale})`,
                                transformOrigin: 'top center',
                                marginBottom: fitToScreen ? `-${totalH * (1 - scale)}px` : 0
                            }}
                        >
                            {/* Grid Overlay */}
                            {showGrid && (
                                <div className="absolute inset-0 z-50 pointer-events-none opacity-10" style={{ backgroundImage: `linear-gradient(to right, #888 1px, transparent 1px), linear-gradient(to bottom, #888 1px, transparent 1px)`, backgroundSize: `${UNIT_SIZE}px ${UNIT_SIZE}px`, margin: PADDING }} />
                            )}
                            
                            <div className="relative w-full h-full">
                                {customLayout.map(item => {
                                    const Component = renderers[item.type];
                                    return (
                                        <div 
                                            key={item.id}
                                            className={`absolute p-2 group transition-all duration-300 ${activeCardId === item.id ? 'z-40' : 'z-10'}`}
                                            style={{ left: item.x * UNIT_SIZE, top: item.y * UNIT_SIZE, width: item.w * UNIT_SIZE, height: item.h * UNIT_SIZE }}
                                            onPointerDown={() => setActiveCardId(item.id)}
                                        >
                                            <div className={`w-full h-full relative ${activeCardId === item.id ? 'ring-4 ring-anilist-blue rounded-[3rem]' : ''}`}>
                                                <Component stats={stats} theme={activeTheme} width="custom" data={{ username, year, showUser }} settings={item.settings}/>
                                                {/* UI Controls */}
                                                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                                    <div onPointerDown={e => handlePointerDown(e, item, 'drag')} className="p-2 bg-white text-anilist-dark rounded-xl shadow-xl cursor-move"><DragHandleIcon/></div>
                                                </div>
                                                <div onPointerDown={e => handlePointerDown(e, item, 'resize')} className="absolute bottom-4 right-4 p-2 bg-white text-anilist-dark rounded-xl shadow-xl opacity-0 group-hover:opacity-100 cursor-se-resize transition-opacity"><ResizeHandleIcon/></div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="absolute bottom-6 w-full left-0 text-center text-[10px] font-black uppercase tracking-[0.4em] opacity-20" style={{ color: activeTheme.text }}>Generated by Profile Pulse</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wrapped;
