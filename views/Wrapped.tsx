
import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchUserMediaList, MediaListEntry } from '../services/anilist';
import { processStats, WrappedStats } from '../services/wrappedStats';
import { toPng } from 'https://esm.sh/html-to-image@1.11.11';
import { MinusIcon, PlusIcon, TrashIcon, CheckIcon } from '../components/Icons';

// --- Theme Definitions ---
const WRAPPED_THEMES = {
    dark: { label: 'Dark', bg: 'bg-[#0b1622]', text: 'text-gray-200', accent: 'text-[#3db4f2]', cardBg: 'bg-[#151f2e]', barBg: 'bg-[#0b1622]', barFill: 'bg-[#3db4f2]', border: 'border-[#151f2e]' },
    light: { label: 'Light', bg: 'bg-[#f5f7fa]', text: 'text-[#5c728a]', accent: 'text-[#3db4f2]', cardBg: 'bg-white', barBg: 'bg-[#edf1f5]', barFill: 'bg-[#3db4f2]', border: 'border-[#edf1f5]' },
    midnight: { label: 'Midnight', bg: 'bg-black', text: 'text-gray-300', accent: 'text-purple-400', cardBg: 'bg-[#111]', barBg: 'bg-[#222]', barFill: 'bg-purple-500', border: 'border-[#222]' },
    sunset: { label: 'Sunset', bg: 'bg-[#2c0e0e]', text: 'text-[#ffd7d7]', accent: 'text-orange-400', cardBg: 'bg-[#4a1c1c]', barBg: 'bg-[#5e2a2a]', barFill: 'bg-orange-500', border: 'border-[#5e2a2a]' },
    forest: { label: 'Forest', bg: 'bg-[#051f12]', text: 'text-[#dcfce7]', accent: 'text-green-400', cardBg: 'bg-[#0a331e]', barBg: 'bg-[#051f12]', barFill: 'bg-green-500', border: 'border-[#0a331e]' },
    ocean: { label: 'Ocean', bg: 'bg-[#082f49]', text: 'text-[#e0f2fe]', accent: 'text-cyan-400', cardBg: 'bg-[#0c4a6e]', barBg: 'bg-[#082f49]', barFill: 'bg-cyan-500', border: 'border-[#0c4a6e]' },
    candy: { label: 'Candy', bg: 'bg-[#fdf2f8]', text: 'text-[#831843]', accent: 'text-pink-500', cardBg: 'bg-[#fce7f3]', barBg: 'bg-white', barFill: 'bg-pink-500', border: 'border-[#fbcfe8]' },
    cyber: { label: 'Cyber', bg: 'bg-[#09090b]', text: 'text-[#e4e4e7]', accent: 'text-yellow-400', cardBg: 'bg-[#18181b]', barBg: 'bg-black', barFill: 'bg-yellow-400', border: 'border-yellow-900/50' },
    royal: { label: 'Royal', bg: 'bg-[#1e1b4b]', text: 'text-[#eef2ff]', accent: 'text-amber-300', cardBg: 'bg-[#312e81]', barBg: 'bg-[#1e1b4b]', barFill: 'bg-amber-400', border: 'border-[#4338ca]' },
    monochrome: { label: 'Mono', bg: 'bg-[#171717]', text: 'text-[#d4d4d4]', accent: 'text-white', cardBg: 'bg-[#262626]', barBg: 'bg-[#404040]', barFill: 'bg-white', border: 'border-[#404040]' },
    retro: { label: 'Retro', bg: 'bg-[#f5ebe0]', text: 'text-[#6d597a]', accent: 'text-[#d5bdaf]', cardBg: 'bg-[#e3d5ca]', barBg: 'bg-[#d6ccc2]', barFill: 'bg-[#b5838d]', border: 'border-[#d5bdaf]' },
    lavender: { label: 'Lavender', bg: 'bg-[#f3e8ff]', text: 'text-[#581c87]', accent: 'text-[#9333ea]', cardBg: 'bg-white', barBg: 'bg-[#f3e8ff]', barFill: 'bg-[#c084fc]', border: 'border-[#e9d5ff]' }
};

// --- Components ---

const MoveButton = ({ onClick, dir, disabled }: { onClick: () => void, dir: 'up' | 'down', disabled: boolean }) => (
    <button onClick={onClick} disabled={disabled} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-30 disabled:cursor-not-allowed text-gray-500 dark:text-gray-400">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={dir === 'down' ? 'rotate-180' : ''}>
            <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
    </button>
);

interface WrappedCardProps {
    stats: WrappedStats;
    theme: any;
    width: 'full' | 'half';
    data: any; // Extra data like username/year for header
}

const renderers: Record<string, React.FC<WrappedCardProps>> = {
    header: ({ data, theme, width }) => (
        <div className={`flex flex-col justify-center ${width === 'half' ? 'items-center text-center' : 'items-start'} p-2`}>
            <h2 className="text-3xl font-black uppercase tracking-tighter leading-none">
                {data.year === 'all' ? 'All Time' : data.year}
                <br/>
                <span className={theme.accent}>Wrapped</span>
            </h2>
            {data.showUser && <p className="text-sm font-bold opacity-60 mt-1">@{data.username}</p>}
        </div>
    ),
    persona: ({ stats, theme, width }) => (
        <div className={`flex flex-col justify-center ${width === 'half' ? 'items-center' : 'items-end'} p-2`}>
            <div className="text-[10px] font-black uppercase tracking-widest opacity-50">Profile Pulse</div>
            <div className={`text-xs font-bold px-3 py-1.5 rounded-lg mt-1 inline-block ${theme.barBg} ${theme.accent} shadow-sm border border-black/5`}>
                {stats.personaTitle}
            </div>
        </div>
    ),
    hero: ({ stats, theme }) => (
        <div className={`${theme.cardBg} rounded-2xl p-6 border ${theme.border} flex flex-col justify-center items-center text-center h-full shadow-sm`}>
            <div className={`text-6xl font-black ${theme.accent} tracking-tighter mb-2`}>{stats.totalDays}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest opacity-60">Days Watched</div>
            <div className="flex gap-6 mt-6 w-full justify-center">
                <div className="text-center">
                    <div className="text-xl font-bold">{stats.totalAnime}</div>
                    <div className="text-[9px] uppercase opacity-50 font-bold tracking-wider">Anime</div>
                </div>
                <div className="w-px bg-current opacity-10"></div>
                <div className="text-center">
                    <div className="text-xl font-bold">{stats.totalEpisodes}</div>
                    <div className="text-[9px] uppercase opacity-50 font-bold tracking-wider">Episodes</div>
                </div>
            </div>
        </div>
    ),
    genres: ({ stats, theme }) => (
        <div className={`${theme.cardBg} rounded-2xl p-5 border ${theme.border} flex flex-col justify-center h-full shadow-sm`}>
            <div className="text-xs font-black uppercase tracking-widest opacity-50 mb-4">Top Genres</div>
            <div className="space-y-3">
                {stats.topGenres.slice(0, 5).map((g, i) => (
                    <div key={g.name} className="relative">
                        <div className="flex justify-between text-xs font-bold mb-1">
                            <span className="flex items-center gap-2">
                                <span className={`text-[9px] opacity-50 w-3`}>{i+1}</span> 
                                {g.name}
                            </span>
                            <span className="opacity-60">{g.count}</span>
                        </div>
                        <div className={`w-full h-2 rounded-full ${theme.barBg} overflow-hidden`}>
                            <div className={`h-full ${theme.barFill} rounded-full`} style={{ width: `${g.percentage}%` }}></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    ),
    studios: ({ stats, theme }) => (
        <div className={`${theme.cardBg} rounded-2xl p-5 border ${theme.border} flex flex-col justify-center h-full shadow-sm`}>
            <div className="text-xs font-black uppercase tracking-widest opacity-50 mb-4">Top Studios</div>
            <div className="space-y-3">
                {stats.topStudios.slice(0, 5).map((s, i) => (
                    <div key={s.name} className="flex justify-between items-center text-xs font-bold border-b border-current border-opacity-5 pb-2 last:border-0 last:pb-0">
                        <span className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-current bg-opacity-10 flex items-center justify-center text-[9px]">{i+1}</span>
                            <span className="truncate max-w-[120px]">{s.name}</span>
                        </span>
                        <span className={theme.accent}>{s.count}</span>
                    </div>
                ))}
            </div>
        </div>
    ),
    top_anime: ({ stats, theme, width }) => (
        stats.topAnime ? (
            <div className={`${theme.cardBg} rounded-2xl p-4 border ${theme.border} flex gap-4 h-full items-center shadow-sm relative overflow-hidden group`}>
                <div className={`absolute inset-0 ${theme.barFill} opacity-5 group-hover:opacity-10 transition-opacity`}></div>
                <img src={stats.topAnime.media.coverImage.large} className="w-20 h-28 object-cover rounded-lg shadow-md flex-shrink-0 z-10" alt="" crossOrigin="anonymous" />
                <div className="flex flex-col justify-center py-1 z-10 min-w-0">
                    <div className="text-[9px] font-black uppercase tracking-widest opacity-50 mb-1">Highest Rated</div>
                    <div className="text-sm font-bold leading-tight mb-2 line-clamp-2">{stats.topAnime.media.title.english || stats.topAnime.media.title.romaji}</div>
                    <div className="flex items-center gap-2">
                        <div className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${theme.barFill} text-white font-black text-xs shadow-sm`}>
                            {stats.topAnime.score}
                        </div>
                        {stats.topAnime.media.studios.nodes[0] && <span className="text-[10px] opacity-60 truncate">{stats.topAnime.media.studios.nodes[0].name}</span>}
                    </div>
                </div>
            </div>
        ) : <div className={`${theme.cardBg} rounded-2xl p-4 border ${theme.border} h-full flex items-center justify-center opacity-50 text-xs`}>No Data</div>
    ),
    score_dist: ({ stats, theme }) => (
        <div className={`${theme.cardBg} rounded-2xl p-5 border ${theme.border} flex flex-col justify-center h-full shadow-sm`}>
            <div className="flex justify-between items-end mb-4">
                <div className="text-xs font-black uppercase tracking-widest opacity-50">Scores</div>
                <div className="text-[10px] font-bold opacity-60">Avg: <span className={theme.accent}>{stats.avgScore}</span></div>
            </div>
            <div className="flex items-end justify-between h-24 gap-1">
                {[1,2,3,4,5,6,7,8,9,10].map(score => {
                    const count = stats.scoreDistribution[score] || 0;
                    const max = Math.max(...Object.values(stats.scoreDistribution), 1);
                    const height = Math.max((count / max) * 100, 5); // min 5% height
                    return (
                        <div key={score} className="flex flex-col items-center flex-1 gap-1">
                            <div className={`w-full rounded-t-sm ${theme.barFill} opacity-80`} style={{ height: `${height}%` }}></div>
                            <span className="text-[8px] font-bold opacity-50">{score}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
};

type CardId = 'header' | 'hero' | 'genres' | 'studios' | 'top_anime' | 'score_dist' | 'persona';

interface CardConfig {
    id: CardId;
    visible: boolean;
    width: 'full' | 'half'; 
}

const Wrapped = () => {
    const { t, currentUser, showToast } = useApp();
    const [username, setUsername] = useState(currentUser?.name || '');
    const [year, setYear] = useState<number | 'all'>(new Date().getFullYear());
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<WrappedStats | null>(null);
    
    // Layout State
    const [theme, setTheme] = useState<keyof typeof WRAPPED_THEMES>('dark');
    const [aspectRatio, setAspectRatio] = useState<'portrait' | 'square' | 'landscape'>('portrait');
    const [showUser, setShowUser] = useState(true);
    
    // Cards State
    const [cards, setCards] = useState<CardConfig[]>([
        { id: 'header', visible: true, width: 'half' },
        { id: 'persona', visible: true, width: 'half' },
        { id: 'hero', visible: true, width: 'full' },
        { id: 'genres', visible: true, width: 'full' },
        { id: 'top_anime', visible: true, width: 'full' },
        { id: 'studios', visible: true, width: 'full' },
        { id: 'score_dist', visible: false, width: 'full' }
    ]);

    const cardRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (currentUser) {
            setUsername(currentUser.name);
        }
    }, [currentUser]);

    const handleGenerate = async () => {
        if (!username.trim()) return;
        setLoading(true);
        setStats(null);
        try {
            const list = await fetchUserMediaList(username);
            const processed = processStats(list, year);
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
            // Force specific dimensions for better quality capture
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
            link.download = `${username}-aniwrapped-${year}-${aspectRatio}.png`;
            link.href = dataUrl;
            link.click();
        } catch (e) {
            console.error(e);
            showToast("Download failed", "error");
        }
    };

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

    const th = WRAPPED_THEMES[theme];

    // Grid Columns Calculation based on Aspect Ratio
    // Portrait: 2 cols base. Landscape: 4 cols base. Square: 3 cols base.
    const gridCols = aspectRatio === 'portrait' ? 2 : (aspectRatio === 'landscape' ? 4 : 3);
    
    // Width Logic: 'full' spans all cols (or half if landscape), 'half' spans 1 col (or 2 if landscape)
    // Let's stick to a consistent column system.
    // Normalized Grid: 12 columns.
    // Portrait (2 items per row max): Full = 12, Half = 6.
    // Square (2 items per row max): Full = 12, Half = 6. (Or 3 items? No, keep it simple).
    // Landscape (4 items per row max): Full = 6, Half = 3. 
    // To support "Auto Layout", CSS Grid flow is best.
    
    // Simplified Grid Classes map
    const getGridClass = (width: 'full' | 'half') => {
        if (aspectRatio === 'portrait') return width === 'full' ? 'col-span-2' : 'col-span-1';
        if (aspectRatio === 'square') return width === 'full' ? 'col-span-2' : 'col-span-1';
        // Landscape: 4 columns total. 
        if (aspectRatio === 'landscape') return width === 'full' ? 'col-span-2' : 'col-span-1';
        return 'col-span-2';
    };

    const containerStyle = {
        width: aspectRatio === 'portrait' ? '500px' : (aspectRatio === 'landscape' ? '888px' : '600px'),
        minHeight: aspectRatio === 'portrait' ? '888px' : (aspectRatio === 'landscape' ? '500px' : '600px'),
        // No fixed height, let it grow to prevent cutoff
    };

    return (
        <div className="min-h-[calc(100vh-73px)] w-full bg-gray-50 dark:bg-[#0b1622] flex flex-col items-center py-12 px-4 transition-colors">
            
            {/* Controls Header */}
            <div className="w-full max-w-6xl mb-8 space-y-6">
                <div className="text-center mb-8">
                    <h1 className="text-5xl font-black text-gray-800 dark:text-white tracking-tighter uppercase mb-2">{t('wrappedHero')}</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-medium">{t('wrappedSub')}</p>
                </div>

                <div className="bg-white dark:bg-[#151f2e] p-6 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row gap-4 items-center justify-center max-w-3xl mx-auto">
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
                <div className="w-full max-w-[1400px] flex flex-col xl:flex-row gap-8 items-start animate-fade-in-up px-2">
                    
                    {/* Sidebar Controls */}
                    <div className="w-full xl:w-[320px] flex flex-col gap-6 flex-shrink-0">
                        
                        {/* Layout & Export */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl space-y-5">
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
                            <div className="grid grid-cols-4 gap-2">
                                {(Object.entries(WRAPPED_THEMES)).map(([key, t]) => (
                                    <button 
                                        key={key} 
                                        onClick={() => setTheme(key as any)}
                                        className={`aspect-square rounded-xl border-2 transition-all flex items-center justify-center relative overflow-hidden group ${theme === key ? 'border-anilist-blue ring-2 ring-anilist-blue/20' : 'border-transparent opacity-80 hover:opacity-100'}`}
                                        title={t.label}
                                    >
                                        <div className={`absolute inset-0 ${t.bg}`}></div>
                                        <div className={`absolute bottom-0 right-0 w-1/2 h-1/2 ${t.cardBg} rounded-tl-lg`}></div>
                                        {theme === key && <div className="absolute inset-0 bg-black/20 flex items-center justify-center"><CheckIcon /></div>}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Card Manager */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl flex-1">
                            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Card Manager</label>
                            <div className="space-y-2">
                                {cards.map((card, idx) => (
                                    <div key={card.id} className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${card.visible ? 'bg-gray-50 dark:bg-black/20 border-gray-100 dark:border-gray-700' : 'opacity-50 border-transparent'}`}>
                                        <button onClick={() => toggleCard(idx)} className={`p-1.5 rounded-lg ${card.visible ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/20' : 'text-gray-400'}`}>
                                            <CheckIcon />
                                        </button>
                                        <span className="text-xs font-bold flex-1 capitalize">{card.id.replace('_', ' ')}</span>
                                        <div className="flex gap-1">
                                            <button onClick={() => toggleWidth(idx)} className="p-1 text-[9px] font-black uppercase text-gray-400 hover:text-anilist-blue bg-gray-100 dark:bg-gray-800 rounded px-2">
                                                {card.width === 'full' ? 'Wide' : 'Half'}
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
                    </div>

                    {/* Canvas Area */}
                    <div className="flex-1 w-full bg-gray-200 dark:bg-black/20 p-8 md:p-12 rounded-[3rem] border border-gray-300 dark:border-white/5 overflow-auto flex justify-center items-start min-h-[800px]">
                        <div 
                            ref={cardRef} 
                            className={`relative ${th.bg} ${th.text} transition-all duration-500 shadow-2xl flex flex-col font-sans`}
                            style={{ 
                                ...containerStyle,
                                padding: '2.5rem'
                            }}
                        >
                            {/* Background Pattern */}
                            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
                            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-current to-transparent opacity-5 blur-3xl rounded-full -translate-y-1/2 translate-x-1/3"></div>
                            
                            {/* Dynamic Grid */}
                            <div className={`relative z-10 grid gap-4 ${aspectRatio === 'portrait' ? 'grid-cols-2' : (aspectRatio === 'landscape' ? 'grid-cols-4' : 'grid-cols-2')}`}>
                                {cards.filter(c => c.visible).map((card) => {
                                    const Component = renderers[card.id];
                                    if (!Component) return null;
                                    return (
                                        <div key={card.id} className={`${getGridClass(card.width)} min-h-[100px]`}>
                                            <Component 
                                                stats={stats} 
                                                theme={th} 
                                                width={card.width} 
                                                data={{ username, year, showUser }} 
                                            />
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Footer */}
                            <div className="mt-8 text-center opacity-30 text-[10px] font-black uppercase tracking-[0.3em]">
                                Generated by Profile Pulse
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wrapped;
