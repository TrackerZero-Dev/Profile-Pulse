import React from 'react';
import { AnilistUser, MediaListEntry } from '../services/anilist';
import { WrappedStats, WrappedFocusMode } from '../services/wrappedStats';
import ResilientImage from './ResilientImage';

interface Template3Props {
    stats: WrappedStats;
    user: AnilistUser;
    entries: MediaListEntry[];
    year: number | 'all';
    theme?: any;
    focusMode?: WrappedFocusMode;
}

const Template3: React.FC<Template3Props> = ({ stats, user, year, theme, focusMode = 'balanced' }) => {
    const active = stats.modeStats?.[focusMode] || stats.modeStats?.balanced;
    const isMangaMode = focusMode === 'manga';
    const isBalancedMode = focusMode === 'balanced';

    const mangaStats = stats.mangaStats;
    const showMangaPrimary = isMangaMode || (isBalancedMode && stats.totalAnime === 0 && mangaStats.totalManga > 0);
    const showBalancedBoth = isBalancedMode && mangaStats.totalManga > 0 && stats.totalAnime > 0;

    const topEntries = active ? active.topEntries : (stats.topAnime || []);
    const activeGenres = active ? active.topGenres : stats.topGenres;
    const firstEntry = active ? active.firstEntry : stats.firstWatched;
    const lastEntry = active ? active.lastEntry : stats.lastWatched;
    const hottestTake = active ? active.hottestTake : stats.hottestTake;
    const activePersona = active ? active.personaTitle : stats.personaTitle;
    const activeAvgScore = active ? active.avgScore : stats.avgScore;
    const activeTitles = active ? active.totalTitles : (showMangaPrimary ? mangaStats.totalManga : stats.totalAnime);
    const hasMixedTopEntries = isBalancedMode && topEntries.some(e => e.media.type === 'ANIME') && topEntries.some(e => e.media.type === 'MANGA');

    const topSectionTitle = isMangaMode
        ? 'Top Manga'
        : (hasMixedTopEntries ? 'Top Masterpieces' : (showMangaPrimary ? 'Top Manga' : 'Top Anime'));

    const bg = theme?.bg || '#09090b';
    const text = theme?.text || '#fafafa';
    const accent = theme?.accent || '#e11d48';
    const cardBg = theme?.cardBg || '#18181b';

    return (
        <div className="relative w-full h-full overflow-hidden font-sans p-12 flex flex-col" style={{ backgroundColor: bg, color: text }}>
            {/* Background Effects */}
            <div className="absolute inset-0 opacity-20" style={{
                backgroundImage: `radial-gradient(circle at 100% 0%, ${accent} 0%, transparent 50%), radial-gradient(circle at 0% 100%, ${accent} 0%, transparent 50%)`
            }}></div>
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100px 100px' }}></div>

            {/* Header */}
            <div className="relative z-10 flex justify-between items-end mb-12 shrink-0">
                <div className="flex items-center gap-8">
                    <div className="relative">
                        <ResilientImage
                            src={user.avatar?.large || user.avatar?.medium}
                            alt={user.name}
                            className="w-40 h-40 rounded-full object-cover border-4 shadow-2xl shrink-0"
                            style={{ borderColor: accent }}
                            fallback={
                                <div
                                    className="w-40 h-40 rounded-full border-4 shadow-2xl shrink-0 flex items-center justify-center text-5xl font-black"
                                    style={{ borderColor: accent, backgroundColor: cardBg, color: accent }}
                                >
                                    {user.name?.charAt(0)?.toUpperCase() || '?'}
                                </div>
                            }
                        />
                    </div>
                    <div className="flex flex-col items-start min-w-0">
                        <h1 className="text-7xl font-black tracking-tighter mb-2 whitespace-nowrap">{user.name}</h1>
                        <h2 className="text-3xl font-bold opacity-50 uppercase tracking-widest mb-4 whitespace-nowrap">
                            {year === 'all' ? 'All Time' : year} Wrapped
                        </h2>
                        <div className="px-6 py-1.5 rounded-full text-sm font-black tracking-widest uppercase whitespace-nowrap shadow-xl" style={{ backgroundColor: accent, color: bg }}>
                            {activePersona}
                        </div>
                    </div>
                </div>
                <div className="text-right shrink-0 flex flex-col items-end">
                    {showMangaPrimary ? (
                        <div className="text-7xl font-black tracking-tighter leading-none whitespace-nowrap" style={{ color: accent }}>
                            {mangaStats.chaptersRead.toLocaleString()} <span className="text-3xl font-bold opacity-80" style={{ color: text }}>Chapters</span>
                        </div>
                    ) : (
                        <div className="text-7xl font-black tracking-tighter leading-none whitespace-nowrap" style={{ color: accent }}>
                            {Math.round(stats.totalMinutes / 60).toLocaleString()} <span className="text-3xl font-bold opacity-80" style={{ color: text }}>Hours</span>
                        </div>
                    )}
                    <div className="text-xl font-bold uppercase tracking-widest opacity-60 mt-2 whitespace-nowrap">
                        {stats.isQuickMode
                            ? `${activeTitles.toLocaleString()} Titles Logged`
                            : `${stats.totalDays} Days Active${year !== 'all' ? ' / 365' : ''}`}
                    </div>
                    <div className="flex flex-col items-end mt-2 leading-tight opacity-75">
                        <span className="text-xs font-bold uppercase tracking-widest whitespace-nowrap">Generated by</span>
                        <span className="text-base font-black tracking-tight whitespace-nowrap" style={{ color: accent }}>Profile Pulse</span>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="relative z-10 flex-1 grid grid-cols-12 gap-8 min-h-0">
                
                {/* Left Column: Stats & Masterpieces */}
                <div className="col-span-8 flex flex-col gap-8 min-h-0">
                    
                    {/* Top Row: Quick Stats */}
                    <div className="flex gap-8 shrink-0">
                        <div className="flex-1 rounded-3xl p-8 flex flex-col justify-center border border-white/5 shadow-2xl relative overflow-hidden group" style={{ backgroundColor: cardBg }}>
                            <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-2 whitespace-nowrap">
                                {showMangaPrimary ? 'Manga Completed' : (showBalancedBoth ? 'Titles Completed' : 'Anime Completed')}
                            </div>
                            <div className="text-6xl font-black whitespace-nowrap" style={{ color: accent }}>
                                {showMangaPrimary
                                    ? mangaStats.completed
                                    : (showBalancedBoth ? stats.animeStats.completed + mangaStats.completed : stats.animeStats.completed)}
                            </div>
                            {showBalancedBoth && (
                                <div className="text-xs font-bold uppercase tracking-wider opacity-50 mt-2 whitespace-nowrap">
                                    {stats.animeStats.completed} Anime · {mangaStats.completed} Manga
                                </div>
                            )}
                        </div>
                        <div className="flex-1 rounded-3xl p-8 flex flex-col justify-center border border-white/5 shadow-2xl relative overflow-hidden group" style={{ backgroundColor: cardBg }}>
                            <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-2 whitespace-nowrap">
                                {showMangaPrimary ? 'Volumes Read' : (showBalancedBoth ? 'Eps & Chapters' : 'Episodes Watched')}
                            </div>
                            <div className="text-6xl font-black whitespace-nowrap" style={{ color: accent }}>
                                {showMangaPrimary ? mangaStats.volumesRead.toLocaleString() : stats.totalEpisodes.toLocaleString()}
                            </div>
                            {showBalancedBoth && (
                                <div className="text-xs font-bold uppercase tracking-wider opacity-50 mt-2 whitespace-nowrap">
                                    + {mangaStats.chaptersRead.toLocaleString()} Chapters Read
                                </div>
                            )}
                        </div>
                        <div className="flex-1 rounded-3xl p-8 flex flex-col justify-center border border-white/5 shadow-2xl relative overflow-hidden group" style={{ backgroundColor: cardBg }}>
                            <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-2 whitespace-nowrap">Mean Score</div>
                            <div className="text-6xl font-black whitespace-nowrap" style={{ color: accent }}>{activeAvgScore > 0 ? activeAvgScore.toFixed(1) : 'N/A'}</div>
                        </div>
                    </div>

                    {/* Bottom Row: Top Masterpieces */}
                    <div className="flex-1 rounded-3xl p-8 border border-white/5 shadow-2xl flex flex-col min-h-0 relative overflow-hidden" style={{ backgroundColor: cardBg }}>
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 shrink-0 relative z-10 whitespace-nowrap">{topSectionTitle}</h3>
                        <div className="flex-1 flex gap-6 min-h-0 relative z-10">
                            {topEntries.length > 0 ? topEntries.slice(0, 4).map((entry, i) => (
                                <div key={entry.media.id} className="flex-1 relative rounded-2xl overflow-hidden group shadow-lg min-h-0 border border-white/10">
                                    <ResilientImage src={entry.media.coverImage.large} className="w-full h-full object-cover transition-transform duration-700" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>
                                    {hasMixedTopEntries && (
                                        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[10px] font-black uppercase tracking-wider">
                                            {entry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                        </div>
                                    )}
                                    <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col justify-end">
                                        <div className="text-6xl font-black opacity-30 absolute bottom-2 right-4 leading-none" style={{ color: accent }}>{i + 1}</div>
                                        <div className="font-bold text-xl line-clamp-2 leading-tight text-white relative z-10 w-[85%]">{entry.media.title.english || entry.media.title.romaji}</div>
                                    </div>
                                </div>
                            )) : (
                                <div className="flex-1 flex items-center justify-center opacity-50 text-2xl font-bold">No entries found</div>
                            )}
                        </div>
                    </div>

                </div>

                {/* Right Column: Genres & Hottest Take */}
                <div className="col-span-4 flex flex-col gap-8 min-h-0">
                    
                    {/* Top Genres */}
                    <div className="flex-1 rounded-3xl p-8 border border-white/5 shadow-2xl flex flex-col min-h-0 relative overflow-hidden" style={{ backgroundColor: cardBg }}>
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 shrink-0 whitespace-nowrap">Top Genres</h3>
                        <div className="flex-1 flex flex-col justify-between min-h-0">
                            {activeGenres.slice(0, 5).map((g) => (
                                <div key={g.name} className="flex flex-col gap-2">
                                    <div className="flex justify-between items-end whitespace-nowrap">
                                        <span className="text-xl font-bold tracking-wide whitespace-nowrap">{g.name}</span>
                                        <span className="text-lg font-black opacity-60 whitespace-nowrap">{g.count}</span>
                                    </div>
                                    <div className="w-full h-3 rounded-full overflow-hidden bg-black/40 shadow-inner">
                                        <div className="h-full rounded-full relative overflow-hidden" style={{ width: `${g.percentage}%`, backgroundColor: accent }}>
                                            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] animate-[shimmer_2s_infinite]"></div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Hottest Take or Manga Stats / First & Last */}
                    {hottestTake ? (
                        <div className="shrink-0 rounded-3xl p-8 border border-white/5 shadow-2xl flex flex-col relative overflow-hidden" style={{ backgroundColor: cardBg }}>
                            <div className="absolute -right-10 -top-10 w-40 h-40 bg-red-500/10 rounded-full blur-3xl pointer-events-none"></div>
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 relative z-10 whitespace-nowrap">Hottest Take</h3>
                            <div className="flex gap-6 items-center relative z-10">
                                <div className="relative shrink-0">
                                    <ResilientImage src={hottestTake.media.coverImage.medium} className="w-28 h-40 rounded-xl object-cover shadow-2xl" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="font-bold text-2xl line-clamp-2 mb-4 leading-tight">{hottestTake.media.title.english || hottestTake.media.title.romaji}</div>
                                    <div className="flex justify-between items-center rounded-xl p-4 border" style={{ backgroundColor: theme?.barBg || `${text}10`, borderColor: theme?.border || `${text}1a` }}>
                                        <div className="text-center">
                                            <div className="text-xs uppercase tracking-widest opacity-60 mb-1 whitespace-nowrap">You</div>
                                            <div className="font-black text-3xl whitespace-nowrap" style={{ color: accent }}>{hottestTake.userScore}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xs uppercase tracking-widest opacity-60 mb-1 whitespace-nowrap">AL</div>
                                            <div className="font-black text-3xl whitespace-nowrap">{hottestTake.averageScore}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xs uppercase tracking-widest opacity-60 mb-1 whitespace-nowrap">Diff</div>
                                            <div className="font-black text-3xl whitespace-nowrap" style={{ color: accent }}>{hottestTake.diff > 0 ? '+' : ''}{hottestTake.diff.toFixed(1)}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : showBalancedBoth ? (
                        <div className="shrink-0 rounded-3xl p-8 border border-white/5 shadow-2xl flex flex-col" style={{ backgroundColor: cardBg }}>
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">Manga Stats</h3>
                            <div className="flex justify-between items-center">
                                <div>
                                    <div className="text-5xl font-black mb-2 whitespace-nowrap" style={{ color: accent }}>{mangaStats.chaptersRead}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 whitespace-nowrap">Chapters Read</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-4xl font-black mb-2 whitespace-nowrap">{mangaStats.volumesRead}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 whitespace-nowrap">Volumes</div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="shrink-0 rounded-3xl p-8 border border-white/5 shadow-2xl flex flex-col" style={{ backgroundColor: cardBg }}>
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">First & Last</h3>
                            <div className="flex gap-4 h-36">
                                <div className="flex-1 relative rounded-xl overflow-hidden border border-white/10 shadow-lg">
                                    <span className="absolute top-0 left-0 w-full text-center text-xs font-bold z-10 bg-black/60 py-1 text-white whitespace-nowrap">First</span>
                                    {firstEntry ? <ResilientImage src={firstEntry.media.coverImage.large} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-black/20"></div>}
                                </div>
                                <div className="flex-1 relative rounded-xl overflow-hidden border border-white/10 shadow-lg">
                                    <span className="absolute top-0 left-0 w-full text-center text-xs font-bold z-10 bg-black/60 py-1 text-white whitespace-nowrap">Last</span>
                                    {lastEntry ? <ResilientImage src={lastEntry.media.coverImage.large} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-black/20"></div>}
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};

export default Template3;
