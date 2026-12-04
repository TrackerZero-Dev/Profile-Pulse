import React from 'react';
import { AnilistUser, MediaListEntry } from '../services/anilist';
import { WrappedStats, WrappedFocusMode } from '../services/wrappedStats';
import ResilientImage from './ResilientImage';

interface Template4Props {
    stats: WrappedStats;
    user: AnilistUser;
    entries: MediaListEntry[];
    year: number | 'all';
    theme?: any;
    focusMode?: WrappedFocusMode;
}

const Template4: React.FC<Template4Props> = ({ stats, user, year, theme, focusMode = 'balanced' }) => {
    const active = stats.modeStats?.[focusMode] || stats.modeStats?.balanced;
    const isMangaMode = focusMode === 'manga';
    const isBalancedMode = focusMode === 'balanced';

    const mangaStats = stats.mangaStats;
    const showMangaPrimary = isMangaMode || (isBalancedMode && stats.totalAnime === 0 && mangaStats.totalManga > 0);
    const showBalancedBoth = isBalancedMode && mangaStats.totalManga > 0 && stats.totalAnime > 0;

    const topEntries = active ? active.topEntries : (stats.topAnime || []);
    const activeGenres = active ? active.topGenres : (stats.topGenres || []);
    const activePersona = active ? active.personaTitle : stats.personaTitle;
    const activeAvgScore = active ? active.avgScore : stats.avgScore;
    const hottestTake = active ? active.hottestTake : stats.hottestTake;
    const longestEntry = active ? active.longestEntry : stats.longestAnime;
    const activeTitles = active ? active.totalTitles : (showMangaPrimary ? mangaStats.totalManga : stats.totalAnime);
    const hasMixedTopEntries = isBalancedMode && topEntries.some(e => e.media.type === 'ANIME') && topEntries.some(e => e.media.type === 'MANGA');

    const topTitle = isMangaMode
        ? 'Top Manga'
        : (hasMixedTopEntries ? 'Top Media' : (showMangaPrimary ? 'Top Manga' : 'Top Anime'));
    
    const bg = theme?.bg || '#1e1e2e';
    const text = theme?.text || '#cdd6f4';
    const accent = theme?.accent || '#cba6f7';
    const cardBg = theme?.cardBg || '#181825';

    return (
        <div className="relative w-[1024px] h-[1024px] overflow-hidden p-8 flex flex-col gap-6" style={{ backgroundColor: bg, color: text }}>
            {/* Background design */}
            <div className="absolute inset-0 opacity-10" style={{
                backgroundImage: `radial-gradient(circle at top left, ${accent} 0%, transparent 40%), radial-gradient(circle at bottom right, ${accent} 0%, transparent 40%)`
            }}></div>
            
            {/* Header / User Info */}
            <div className="relative z-10 flex gap-6 h-[220px]">
                <div className="flex-1 rounded-3xl p-8 flex items-center gap-8 shadow-xl relative overflow-hidden" style={{ backgroundColor: cardBg }}>
                    <div className="absolute top-0 right-0 w-48 h-48 opacity-10 -mr-12 -mt-12 rounded-full" style={{ backgroundColor: accent }}></div>
                    <ResilientImage
                        src={user.avatar?.large || user.avatar?.medium}
                        alt={user.name}
                        className="w-36 h-36 rounded-2xl object-cover shadow-lg z-10 border-2 shrink-0"
                        style={{ borderColor: accent }}
                        fallback={
                            <div
                                className="w-36 h-36 rounded-2xl shadow-lg z-10 border-2 shrink-0 flex items-center justify-center text-5xl font-black"
                                style={{ borderColor: accent, backgroundColor: bg, color: accent }}
                            >
                                {user.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                        }
                    />
                    <div className="z-10 flex-1 min-w-0">
                        <h1 className="text-5xl font-black mb-2 truncate whitespace-nowrap">{user.name}</h1>
                        <h2 className="text-2xl font-bold opacity-60 tracking-wider uppercase whitespace-nowrap">
                            {year === 'all' ? 'All Time' : year} Wrapped
                        </h2>
                        <div className="mt-4 px-5 py-2 rounded-xl inline-block font-bold text-sm tracking-widest uppercase shadow-md whitespace-nowrap" style={{ backgroundColor: accent, color: bg }}>
                            {activePersona}
                        </div>
                    </div>
                </div>
                
                {/* Total Stats Block */}
                <div className="w-[320px] rounded-3xl p-6 flex flex-col justify-center items-center shadow-xl text-center relative overflow-hidden shrink-0" style={{ backgroundColor: cardBg }}>
                    {showMangaPrimary ? (
                        <>
                            <div className="text-5xl font-black leading-none mb-1 whitespace-nowrap" style={{ color: accent }}>
                                {mangaStats.chaptersRead.toLocaleString()} <span className="text-2xl font-bold opacity-80" style={{ color: text }}>ch</span>
                            </div>
                            <div className="text-xs font-bold uppercase tracking-widest opacity-60 mb-2 whitespace-nowrap">Chapters Read</div>
                        </>
                    ) : (
                        <>
                            <div className="text-5xl font-black leading-none mb-1 whitespace-nowrap" style={{ color: accent }}>
                                {Math.round(stats.totalMinutes / 60).toLocaleString()} <span className="text-2xl font-bold opacity-80" style={{ color: text }}>hrs</span>
                            </div>
                            <div className="text-xs font-bold uppercase tracking-widest opacity-60 mb-2 whitespace-nowrap">Hours Watched</div>
                        </>
                    )}
                    <div className="w-12 h-0.5 rounded-full my-1 opacity-20" style={{ backgroundColor: accent }}></div>
                    <div className="text-2xl font-black whitespace-nowrap mt-1" style={{ color: accent }}>
                        {stats.isQuickMode
                            ? activeTitles.toLocaleString()
                            : stats.totalDays}
                    </div>
                    <div className="text-xs font-bold uppercase tracking-widest opacity-60 whitespace-nowrap">
                        {stats.isQuickMode
                            ? 'Titles Logged'
                            : `Days Active${year !== 'all' ? ' / 365' : ''}`}
                    </div>
                </div>
            </div>

            {/* Middle Grid */}
            <div className="relative z-10 flex-1 flex gap-6 min-h-0">
                {/* Left: Top 3 Posters */}
                <div className="w-2/3 rounded-3xl p-8 flex flex-col shadow-xl overflow-hidden" style={{ backgroundColor: cardBg }}>
                    <div className="text-xl font-bold uppercase tracking-widest opacity-80 mb-6 flex justify-between items-center whitespace-nowrap">
                        <span className="whitespace-nowrap">{topTitle}</span>
                        <span className="whitespace-nowrap" style={{ color: accent }}>★ {activeAvgScore > 0 ? activeAvgScore.toFixed(1) : 'N/A'} AVG</span>
                    </div>
                    <div className="flex-1 flex gap-5 min-h-0">
                        {topEntries.length > 0 ? topEntries.slice(0, 3).map((entry, i) => (
                            <div key={entry.media.id} className="flex-1 relative rounded-2xl overflow-hidden shadow-lg border border-white/5">
                                <ResilientImage src={entry.media.coverImage.large} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
                                {hasMixedTopEntries && (
                                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-black uppercase tracking-wider">
                                        {entry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                    </div>
                                )}
                                <div className="absolute bottom-5 left-5 right-5">
                                    <div className="text-5xl font-black mb-2 drop-shadow-lg" style={{ color: accent }}>#{i + 1}</div>
                                    <div className="text-sm font-bold text-white line-clamp-2 leading-tight drop-shadow-md">
                                        {entry.media.title.english || entry.media.title.romaji}
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="flex-1 flex items-center justify-center opacity-50 text-xl font-bold">No entries found</div>
                        )}
                    </div>
                </div>
                
                {/* Right: Various stats */}
                <div className="w-1/3 flex flex-col gap-6 min-h-0">
                    <div className="flex-1 rounded-3xl p-8 shadow-xl flex flex-col justify-center relative overflow-hidden border border-white/5" style={{ backgroundColor: cardBg }}>
                         <div className="text-6xl font-black mb-1 whitespace-nowrap" style={{ color: accent }}>
                            {showMangaPrimary
                                ? mangaStats.completed
                                : (showBalancedBoth ? stats.animeStats.completed + mangaStats.completed : stats.animeStats.completed)}
                         </div>
                         <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">Completed</div>
                         
                         <div className="text-6xl font-black mb-1 whitespace-nowrap" style={{ color: accent }}>
                            {showMangaPrimary ? mangaStats.volumesRead : stats.totalEpisodes}
                         </div>
                         <div className="text-sm font-bold uppercase tracking-widest opacity-60 whitespace-nowrap">
                            {showMangaPrimary ? 'Volumes' : 'Episodes'}
                         </div>
                    </div>
                    
                    <div className="flex-1 rounded-3xl p-8 shadow-xl relative overflow-hidden flex flex-col border border-white/5" style={{ backgroundColor: cardBg }}>
                        <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-5 whitespace-nowrap">Top Genres</div>
                        <div className="flex flex-col gap-4 flex-1 justify-center">
                            {activeGenres.slice(0, 3).map((g: any, i: number) => (
                                <div key={g.name} className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shadow-md shrink-0" style={{ backgroundColor: accent, color: bg }}>
                                        {i + 1}
                                    </div>
                                    <div className="font-bold text-xl truncate flex-1 whitespace-nowrap">{g.name}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Bottom: Mode-Adaptive Highlight & Footer info */}
            <div className="relative z-10 h-[140px] flex gap-6 shrink-0">
                {showBalancedBoth ? (
                    <div className="w-1/2 rounded-3xl p-8 shadow-xl flex items-center justify-between border border-white/5" style={{ backgroundColor: cardBg }}>
                        <div>
                            <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-2 whitespace-nowrap">Manga Read</div>
                            <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{mangaStats.totalManga}</div>
                        </div>
                        <div className="text-right">
                            <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-2 whitespace-nowrap">Chapters</div>
                            <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{mangaStats.chaptersRead}</div>
                        </div>
                    </div>
                ) : hottestTake ? (
                    <div className="w-1/2 rounded-3xl px-7 py-5 shadow-xl flex items-center justify-between gap-4 border border-white/5" style={{ backgroundColor: cardBg }}>
                        <div className="flex items-center gap-4 min-w-0">
                            <ResilientImage src={hottestTake.media.coverImage.medium} className="w-16 h-24 rounded-xl object-cover shadow-md shrink-0" />
                            <div className="min-w-0">
                                <div className="text-xs font-bold uppercase tracking-widest opacity-60 mb-1 whitespace-nowrap">Hottest Take</div>
                                <div className="text-lg font-bold line-clamp-2 leading-tight">{hottestTake.media.title.english || hottestTake.media.title.romaji}</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 shrink-0 text-center">
                            <div>
                                <div className="text-[10px] font-bold uppercase opacity-60 whitespace-nowrap">You</div>
                                <div className="text-2xl font-black whitespace-nowrap" style={{ color: accent }}>{hottestTake.userScore}</div>
                            </div>
                            <div>
                                <div className="text-[10px] font-bold uppercase opacity-60 whitespace-nowrap">AL</div>
                                <div className="text-2xl font-black whitespace-nowrap">{hottestTake.averageScore}</div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="w-1/2 rounded-3xl p-8 shadow-xl flex items-center justify-between border border-white/5" style={{ backgroundColor: cardBg }}>
                        <div className="min-w-0 pr-4">
                            <div className="text-sm font-bold uppercase tracking-widest opacity-60 mb-1 whitespace-nowrap">
                                {showMangaPrimary ? 'Longest Manga' : 'Longest Anime'}
                            </div>
                            <div className="text-xl font-black truncate">
                                {longestEntry ? (longestEntry.media.title.english || longestEntry.media.title.romaji) : 'N/A'}
                            </div>
                        </div>
                        <div className="text-right shrink-0">
                            <div className="text-4xl font-black whitespace-nowrap" style={{ color: accent }}>
                                {longestEntry
                                    ? (longestEntry.media.type === 'MANGA'
                                        ? (longestEntry.media.chapters || longestEntry.progress || '?')
                                        : (longestEntry.media.episodes || longestEntry.progress || '?'))
                                    : '-'}
                            </div>
                            <div className="text-xs font-bold uppercase opacity-60 whitespace-nowrap">
                                {longestEntry?.media.type === 'MANGA' ? 'Chapters' : 'Episodes'}
                            </div>
                        </div>
                    </div>
                )}
                
                <div className="w-1/2 rounded-3xl p-8 shadow-xl flex items-center justify-between gap-4 border-2" style={{ backgroundColor: cardBg, borderColor: accent }}>
                    <div className="flex flex-col items-start text-left leading-tight shrink-0 opacity-80">
                        <span className="text-[11px] font-bold uppercase tracking-widest whitespace-nowrap">Generated by</span>
                        <span className="text-base font-black tracking-tight mt-0.5 whitespace-nowrap" style={{ color: accent }}>Profile Pulse</span>
                    </div>
                    <div className="flex flex-col items-end text-right min-w-0">
                        <div className="text-2xl font-black tracking-widest uppercase whitespace-nowrap" style={{ color: accent }}>ANIWRAPPED</div>
                        <div className="text-xs font-bold uppercase opacity-60 mt-1.5 tracking-wider whitespace-nowrap">anilist.co/user/{user.name}</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Template4;
