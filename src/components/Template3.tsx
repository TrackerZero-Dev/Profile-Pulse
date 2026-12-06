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

    const longestEntry = active ? active.longestEntry : stats.longestAnime;
    const hottestGenres = hottestTake?.media.genres?.slice(0, 3).join(' · ');
    const completionRate = active?.quickInsights?.completionRate ?? 0;
    const peakMonthLabel = active?.quickInsights?.peakMonthLabel || 'N/A';

    const bg = theme?.bg || '#09090b';
    const text = theme?.text || '#fafafa';
    const accent = theme?.accent || '#e11d48';
    const cardBg = theme?.cardBg || '#18181b';
    const border = theme?.border || `${text}1a`;
    const barBg = theme?.barBg || `${text}1a`;
    const barFill = theme?.barFill || accent;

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
                
                {/* Left Column (8 cols): Stat + Hottest Take Top Row | Vertical Stats + 3-Item Top Showcase */}
                <div className="col-span-8 flex flex-col gap-8 min-h-0">
                    
                    {/* Top Row: Stat Card (Left) + Hottest Take Banner (Right) */}
                    <div className="h-[212px] shrink-0 flex gap-8 min-h-0">
                        {/* Stat Card 1: Titles Completed */}
                        <div className="w-[312px] shrink-0 rounded-3xl px-6 py-5 flex flex-col justify-center border shadow-2xl" style={{ backgroundColor: cardBg, borderColor: border }}>
                            <div className="text-[22px] font-bold uppercase tracking-wide opacity-60 mb-2 whitespace-nowrap">
                                {showMangaPrimary ? 'Manga Completed' : (showBalancedBoth ? 'Titles Completed' : 'Anime Completed')}
                            </div>
                            <div className="text-6xl font-black leading-none whitespace-nowrap" style={{ color: accent }}>
                                {showMangaPrimary
                                    ? mangaStats.completed
                                    : (showBalancedBoth ? stats.animeStats.completed + mangaStats.completed : stats.animeStats.completed)}
                            </div>
                            {showBalancedBoth && (
                                <div className="text-base font-bold uppercase tracking-normal opacity-50 mt-2 whitespace-nowrap">
                                    {stats.animeStats.completed} Anime · {mangaStats.completed} Manga
                                </div>
                            )}
                        </div>

                        {/* Hottest Take / Longest Fallback */}
                        {hottestTake ? (
                            <div className="flex-1 min-w-0 rounded-3xl px-6 py-5 border shadow-2xl flex items-center justify-between gap-6 relative overflow-hidden" style={{ backgroundColor: cardBg, borderColor: border }}>
                                <div className="absolute -right-10 -top-10 w-56 h-56 bg-red-500/10 rounded-full blur-3xl pointer-events-none"></div>
                                <div className="flex items-center gap-5 h-full min-w-0 flex-1 relative z-10">
                                    <div className="h-full aspect-[2/3] shrink-0 rounded-2xl overflow-hidden shadow-2xl border" style={{ borderColor: border }}>
                                        <ResilientImage
                                            src={hottestTake.media.coverImage.large || hottestTake.media.coverImage.medium}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1 flex flex-col justify-center gap-1.5">
                                        <div className="text-xl font-bold uppercase tracking-widest opacity-60 whitespace-nowrap">
                                            Hottest Take
                                        </div>
                                        <div className="font-black text-4xl line-clamp-2 leading-[1.1]">
                                            {hottestTake.media.title.english || hottestTake.media.title.romaji}
                                        </div>
                                        {hottestGenres && (
                                            <div className="text-base font-bold uppercase tracking-wider opacity-55 truncate whitespace-nowrap">
                                                {hottestGenres}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 rounded-2xl px-6 py-4 border shrink-0 relative z-10" style={{ backgroundColor: barBg, borderColor: border }}>
                                    <div className="text-center">
                                        <div className="text-base font-bold uppercase tracking-wider opacity-60 mb-1.5 whitespace-nowrap">You</div>
                                        <div className="font-black text-4xl leading-none whitespace-nowrap" style={{ color: accent }}>{Math.round(hottestTake.userScore)}</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-base font-bold uppercase tracking-wider opacity-60 mb-1.5 whitespace-nowrap">AL</div>
                                        <div className="font-black text-4xl leading-none whitespace-nowrap">{Math.round(hottestTake.averageScore)}</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-base font-bold uppercase tracking-wider opacity-60 mb-1.5 whitespace-nowrap">Diff</div>
                                        <div className="font-black text-4xl leading-none whitespace-nowrap" style={{ color: accent }}>
                                            {hottestTake.diff > 0 ? '+' : ''}{hottestTake.diff.toFixed(1)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 min-w-0 rounded-3xl px-6 py-5 border shadow-2xl flex items-center justify-between gap-6 relative overflow-hidden" style={{ backgroundColor: cardBg, borderColor: border }}>
                                <div className="flex items-center gap-5 h-full min-w-0 flex-1">
                                    {longestEntry && (
                                        <div className="h-full aspect-[2/3] shrink-0 rounded-2xl overflow-hidden shadow-2xl border" style={{ borderColor: border }}>
                                            <ResilientImage
                                                src={longestEntry.media.coverImage.large || longestEntry.media.coverImage.medium}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <div className="text-xl font-bold uppercase tracking-widest opacity-60 mb-1.5 whitespace-nowrap">
                                            {longestEntry?.media.type === 'MANGA' ? 'Longest Manga' : 'Longest Anime'}
                                        </div>
                                        <div className="font-black text-4xl line-clamp-2 leading-[1.1]">
                                            {longestEntry ? (longestEntry.media.title.english || longestEntry.media.title.romaji) : 'N/A'}
                                        </div>
                                    </div>
                                </div>
                                <div className="rounded-2xl px-6 py-4 border shrink-0 text-right" style={{ backgroundColor: barBg, borderColor: border }}>
                                    <div className="text-base font-bold uppercase tracking-wider opacity-60 mb-1.5 whitespace-nowrap">
                                        {longestEntry?.media.type === 'MANGA' ? 'Total Chapters' : 'Total Episodes'}
                                    </div>
                                    <div className="font-black text-4xl leading-none whitespace-nowrap" style={{ color: accent }}>
                                        {longestEntry
                                            ? (longestEntry.media.type === 'MANGA'
                                                ? (longestEntry.media.chapters || longestEntry.progress || '?')
                                                : (longestEntry.media.episodes || longestEntry.progress || '?'))
                                            : '-'}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Bottom Area: Vertical Stats Stack (Left) + 3-Item Top Showcase (Right) */}
                    <div className="flex-1 flex gap-8 min-h-0">
                        {/* Vertical Stat Cards */}
                        <div className="w-[312px] shrink-0 flex flex-col gap-6 min-h-0">
                            <div className="flex-1 min-h-0 rounded-3xl px-5 py-4 flex flex-col justify-center border shadow-2xl" style={{ backgroundColor: cardBg, borderColor: border }}>
                                <div className="text-[21px] font-bold uppercase tracking-wide opacity-60 mb-1 whitespace-nowrap">
                                    {showMangaPrimary ? 'Volumes Read' : (showBalancedBoth ? 'Eps & Chapters' : 'Episodes Watched')}
                                </div>
                                <div className="text-5xl font-black leading-none whitespace-nowrap" style={{ color: accent }}>
                                    {showMangaPrimary ? mangaStats.volumesRead.toLocaleString() : stats.totalEpisodes.toLocaleString()}
                                </div>
                                {showBalancedBoth && (
                                    <div className="text-base font-bold uppercase tracking-normal opacity-50 mt-1.5 whitespace-nowrap">
                                        + {mangaStats.chaptersRead.toLocaleString()} Chapters Read
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 min-h-0 rounded-3xl px-5 py-4 flex flex-col justify-center border shadow-2xl" style={{ backgroundColor: cardBg, borderColor: border }}>
                                <div className="text-[21px] font-bold uppercase tracking-wide opacity-60 mb-1 whitespace-nowrap">Mean Score</div>
                                <div className="text-5xl font-black leading-none whitespace-nowrap" style={{ color: accent }}>
                                    {activeAvgScore > 0 ? activeAvgScore.toFixed(1) : 'N/A'}
                                </div>
                                <div className="text-base font-bold uppercase tracking-normal opacity-50 mt-1.5 whitespace-nowrap">
                                    {activeTitles.toLocaleString()} Titles Logged
                                </div>
                            </div>

                            <div className="flex-1 min-h-0 rounded-3xl px-5 py-4 flex flex-col justify-center border shadow-2xl" style={{ backgroundColor: cardBg, borderColor: border }}>
                                {showBalancedBoth ? (
                                    <>
                                        <div className="text-[21px] font-bold uppercase tracking-wide opacity-60 mb-1 whitespace-nowrap">Manga Chapters</div>
                                        <div className="text-5xl font-black leading-none whitespace-nowrap" style={{ color: accent }}>
                                            {mangaStats.chaptersRead.toLocaleString()}
                                        </div>
                                        <div className="text-base font-bold uppercase tracking-normal opacity-50 mt-1.5 whitespace-nowrap">
                                            {mangaStats.volumesRead.toLocaleString()} Volumes · {completionRate}% Comp.
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="text-[21px] font-bold uppercase tracking-wide opacity-60 mb-1 whitespace-nowrap">Completion Rate</div>
                                        <div className="text-5xl font-black leading-none whitespace-nowrap" style={{ color: accent }}>
                                            {completionRate}%
                                        </div>
                                        <div className="text-base font-bold uppercase tracking-normal opacity-50 mt-1.5 whitespace-nowrap">
                                            Peak: {peakMonthLabel}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Top Masterpieces (3 Items) */}
                        <div className="flex-1 rounded-3xl p-8 border shadow-2xl flex flex-col min-w-0 min-h-0 relative overflow-hidden" style={{ backgroundColor: cardBg, borderColor: border }}>
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 shrink-0 relative z-10 whitespace-nowrap">{topSectionTitle}</h3>
                            <div className="flex-1 flex gap-6 min-h-0 relative z-10">
                                {topEntries.length > 0 ? topEntries.slice(0, 3).map((entry, i) => (
                                    <div key={entry.media.id} className="flex-1 relative rounded-2xl overflow-hidden group shadow-lg min-h-0 border" style={{ borderColor: border }}>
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

                </div>

                {/* Right Column: Top Genres & Expanded First & Last */}
                <div className="col-span-4 flex flex-col gap-8 min-h-0">
                    
                    {/* Top Genres */}
                    <div className="flex-1 min-h-0 rounded-3xl px-8 py-7 border shadow-2xl flex flex-col relative overflow-hidden" style={{ backgroundColor: cardBg, borderColor: border }}>
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-5 shrink-0 whitespace-nowrap">Top Genres</h3>
                        <div className="flex-1 flex flex-col justify-between min-h-0">
                            {activeGenres.slice(0, 5).map((g) => (
                                <div key={g.name} className="flex flex-col gap-1.5">
                                    <div className="flex justify-between items-end whitespace-nowrap">
                                        <span className="text-lg font-bold tracking-wide whitespace-nowrap">{g.name}</span>
                                        <span className="text-base font-black opacity-60 whitespace-nowrap">{g.count}</span>
                                    </div>
                                    <div className="w-full h-2.5 rounded-full overflow-hidden shadow-inner" style={{ backgroundColor: barBg }}>
                                        <div className="h-full rounded-full relative overflow-hidden" style={{ width: `${g.percentage}%`, backgroundColor: barFill }}>
                                            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] animate-[shimmer_2s_infinite]"></div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* First & Last Card (+20% Height) */}
                    <div className="h-[354px] shrink-0 rounded-3xl p-6 border shadow-2xl flex flex-col" style={{ backgroundColor: cardBg, borderColor: border }}>
                        <div className="flex items-center justify-between mb-4 shrink-0">
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 whitespace-nowrap">First &amp; Last</h3>
                            <span className="text-xs font-bold uppercase tracking-widest opacity-45 whitespace-nowrap">Journey</span>
                        </div>
                        <div className="flex-1 flex gap-4 min-h-0">
                            {[
                                { label: 'First', entry: firstEntry },
                                { label: 'Last', entry: lastEntry },
                            ].map(({ label, entry }) => (
                                <div key={label} className="flex-1 relative rounded-2xl overflow-hidden border shadow-lg min-h-0" style={{ borderColor: border }}>
                                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider z-10 bg-black/75 text-white whitespace-nowrap">
                                        {label}
                                    </span>
                                    {showBalancedBoth && entry && (
                                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider z-10 bg-black/75 text-white">
                                            {entry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                        </span>
                                    )}
                                    {entry ? (
                                        <>
                                            <ResilientImage src={entry.media.coverImage.large} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                                            <div className="absolute bottom-3 left-3 right-3 text-sm font-bold text-white line-clamp-2 leading-snug drop-shadow">
                                                {entry.media.title.english || entry.media.title.romaji}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="w-full h-full bg-black/20 flex items-center justify-center text-sm font-bold opacity-60">N/A</div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Template3;
