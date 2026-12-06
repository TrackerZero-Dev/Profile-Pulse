import React from 'react';
import { AnilistUser, MediaListEntry } from '../services/anilist';
import { WrappedStats, WrappedFocusMode } from '../services/wrappedStats';
import ResilientImage from './ResilientImage';

interface Template2Props {
    stats: WrappedStats;
    user: AnilistUser;
    entries: MediaListEntry[];
    year: number | 'all';
    theme?: any;
    focusMode?: WrappedFocusMode;
}

const Template2: React.FC<Template2Props> = ({ stats, user, year, theme, focusMode = 'balanced' }) => {
    const active = stats.modeStats?.[focusMode] || stats.modeStats?.balanced;
    const isMangaMode = focusMode === 'manga';
    const isBalancedMode = focusMode === 'balanced';

    const mangaStats = stats.mangaStats;
    const showMangaPrimary = isMangaMode || (isBalancedMode && stats.totalAnime === 0 && mangaStats.totalManga > 0);
    const showBalancedMangaCard = isBalancedMode && mangaStats.totalManga > 0 && stats.totalAnime > 0;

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

    const bg = theme?.bg || '#0f172a';
    const text = theme?.text || '#f8fafc';
    const accent = theme?.accent || '#3b82f6';
    const cardBg = theme?.cardBg || '#1e293b';
    const border = theme?.border || `${text}1a`;
    const barBg = theme?.barBg || `${text}1a`;
    const barFill = theme?.barFill || accent;

    return (
        <div className="relative w-full h-full overflow-hidden font-sans p-12 flex flex-col gap-8" style={{ backgroundColor: bg, color: text }}>
            {/* Header Bento */}
            <div className="relative z-10 flex gap-8 h-56 shrink-0">
                <div className="flex-1 rounded-[2.5rem] p-10 flex items-center justify-between shadow-2xl border relative overflow-hidden" style={{ backgroundColor: cardBg, borderColor: border }}>
                    {user.bannerImage && (
                        <div className="absolute inset-0 opacity-20">
                            <ResilientImage src={user.bannerImage} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent"></div>
                        </div>
                    )}
                    <div className="relative z-10 flex items-center gap-8">
                        <ResilientImage
                            src={user.avatar?.large || user.avatar?.medium}
                            alt={user.name}
                            className="w-36 h-36 rounded-3xl object-cover border-4 shadow-2xl transform -rotate-3"
                            style={{ borderColor: accent }}
                            fallback={
                                <div
                                    className="w-36 h-36 rounded-3xl border-4 shadow-2xl transform -rotate-3 flex items-center justify-center text-5xl font-black"
                                    style={{ borderColor: accent, backgroundColor: bg, color: accent }}
                                >
                                    {user.name?.charAt(0)?.toUpperCase() || '?'}
                                </div>
                            }
                        />
                        <div>
                            <h1 className="text-6xl font-black tracking-tighter mb-3 whitespace-nowrap">{user.name}</h1>
                            <div className="inline-block px-6 py-2 rounded-full text-lg font-bold tracking-widest uppercase shadow-lg whitespace-nowrap" style={{ backgroundColor: accent, color: bg }}>
                                {activePersona}
                            </div>
                        </div>
                    </div>
                    <div className="relative z-10 text-right flex flex-col items-end">
                        <h2 className="text-4xl font-black opacity-80 uppercase tracking-tighter leading-none whitespace-nowrap">
                            {year === 'all' ? 'All Time' : year}<br/>Wrapped
                        </h2>
                        <div className="flex flex-col items-end mt-3 leading-tight opacity-75">
                            <span className="text-[11px] font-bold uppercase tracking-widest whitespace-nowrap">Generated by</span>
                            <span className="text-base font-black tracking-tight whitespace-nowrap" style={{ color: accent }}>Profile Pulse</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex-1 flex flex-col gap-8">
                
                {/* Row 1: Primary Activity & Media Stats */}
                <div className="flex gap-8 h-[300px] shrink-0">
                    {/* Watch Time OR Reading Activity */}
                    <div className="flex-1 rounded-[2.5rem] p-10 flex flex-col justify-center shadow-2xl border relative overflow-hidden" style={{ backgroundColor: cardBg, borderColor: border }}>
                        <div className="absolute -right-6 -top-6 opacity-10">
                            <svg width="200" height="200" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                        </div>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-3 whitespace-nowrap">
                            {showMangaPrimary ? 'Reading Activity' : 'Watch Time & Activity'}
                        </h3>
                        {showMangaPrimary ? (
                            <div className="text-7xl font-black tracking-tighter mb-2 whitespace-nowrap" style={{ color: accent }}>
                                {mangaStats.chaptersRead.toLocaleString()} <span className="text-3xl font-bold opacity-80" style={{ color: text }}>Chapters</span>
                            </div>
                        ) : (
                            <div className="text-7xl font-black tracking-tighter mb-2 whitespace-nowrap" style={{ color: accent }}>
                                {Math.round(stats.totalMinutes / 60).toLocaleString()} <span className="text-3xl font-bold opacity-80" style={{ color: text }}>Hours</span>
                            </div>
                        )}
                        <div className="text-2xl font-bold opacity-80 whitespace-nowrap">
                            {stats.isQuickMode ? (
                                <>{activeTitles.toLocaleString()} <span className="text-lg opacity-60 font-semibold uppercase tracking-wider">Titles Logged</span></>
                            ) : (
                                <>{stats.totalDays} <span className="text-lg opacity-60 font-semibold uppercase tracking-wider">Days Active{year !== 'all' ? ' / 365' : ''}</span></>
                            )}
                        </div>
                    </div>

                    {/* Anime Stats OR Manga Stats */}
                    <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border flex flex-col justify-center" style={{ backgroundColor: cardBg, borderColor: border }}>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-8 whitespace-nowrap">
                            {showMangaPrimary ? 'Manga Stats' : 'Anime Stats'}
                        </h3>
                        {showMangaPrimary ? (
                            <div className="grid grid-cols-2 gap-y-8 gap-x-6">
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{mangaStats.completed}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Completed</div>
                                </div>
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{mangaStats.volumesRead}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Volumes</div>
                                </div>
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{activeAvgScore > 0 ? activeAvgScore.toFixed(1) : 'N/A'}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Mean Score</div>
                                </div>
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{mangaStats.dropped}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Dropped</div>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-y-8 gap-x-6">
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{stats.animeStats.completed}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Completed</div>
                                </div>
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{stats.totalEpisodes}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Episodes</div>
                                </div>
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{activeAvgScore > 0 ? activeAvgScore.toFixed(1) : 'N/A'}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Mean Score</div>
                                </div>
                                <div>
                                    <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{stats.animeStats.dropped}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Dropped</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Row 2: Top Masterpieces */}
                <div className="flex-[1.5] rounded-[2.5rem] p-10 shadow-2xl border flex flex-col" style={{ backgroundColor: cardBg, borderColor: border }}>
                    <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">{topSectionTitle}</h3>
                    <div className="flex-1 flex gap-6">
                        {topEntries.length > 0 ? topEntries.slice(0, 4).map((entry, i) => (
                            <div key={entry.media.id} className="flex-1 relative rounded-3xl overflow-hidden group shadow-lg border" style={{ borderColor: border }}>
                                <ResilientImage src={entry.media.coverImage.large} className="w-full h-full object-cover transition-transform duration-500" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"></div>
                                {hasMixedTopEntries && (
                                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[10px] font-black uppercase tracking-wider">
                                        {entry.media.type === 'MANGA' ? 'MANGA' : 'ANIME'}
                                    </div>
                                )}
                                <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col justify-end">
                                    <div className="text-7xl font-black opacity-30 absolute bottom-2 right-4 leading-none" style={{ color: accent }}>{i + 1}</div>
                                    <div className="font-bold text-xl line-clamp-2 leading-tight text-white relative z-10 w-[85%]">{entry.media.title.english || entry.media.title.romaji}</div>
                                </div>
                            </div>
                        )) : (
                            <div className="flex-1 flex items-center justify-center opacity-50 text-2xl font-bold">No entries found</div>
                        )}
                    </div>
                </div>

                {/* Row 3: Genres */}
                <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border flex flex-col" style={{ backgroundColor: cardBg, borderColor: border }}>
                    <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">Top Genres</h3>
                    <div className="flex-1 flex flex-col justify-between">
                        {activeGenres.slice(0, 4).map((g, i) => (
                            <div key={g.name} className="flex items-center gap-6">
                                <div className="w-8 text-center text-2xl font-black opacity-40">{i + 1}</div>
                                <div className="flex-1">
                                    <div className="flex justify-between text-2xl font-bold mb-3 whitespace-nowrap">
                                        <span className="whitespace-nowrap">{g.name}</span>
                                        <span className="whitespace-nowrap" style={{ color: accent }}>{g.count}</span>
                                    </div>
                                    <div className="w-full h-4 rounded-full overflow-hidden" style={{ backgroundColor: barBg }}>
                                        <div className="h-full rounded-full" style={{ width: `${g.percentage}%`, backgroundColor: barFill }}></div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Row 4: Manga Stats (Balanced w/ both) OR First & Last & Hottest Take */}
                <div className="flex gap-8 h-[300px] shrink-0">
                    {showBalancedMangaCard ? (
                        <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border flex flex-col justify-center" style={{ backgroundColor: cardBg, borderColor: border }}>
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-8 whitespace-nowrap">Manga Stats</h3>
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-6xl font-black mb-3 whitespace-nowrap" style={{ color: accent }}>{mangaStats.chaptersRead}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 whitespace-nowrap">Chapters Read</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-5xl font-black mb-3 whitespace-nowrap">{mangaStats.volumesRead}</div>
                                    <div className="text-sm font-bold uppercase opacity-60 whitespace-nowrap">Volumes</div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border flex flex-col min-h-0" style={{ backgroundColor: cardBg, borderColor: border }}>
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 shrink-0 whitespace-nowrap">First & Last</h3>
                            <div className="flex gap-4 flex-1 min-h-0">
                                <div className="flex-1 relative rounded-2xl overflow-hidden border shadow-lg min-h-0" style={{ borderColor: border }}>
                                    <span className="absolute top-0 left-0 w-full text-center text-xs font-bold z-10 bg-black/60 py-1.5 text-white whitespace-nowrap">First</span>
                                    {firstEntry ? <ResilientImage src={firstEntry.media.coverImage.large} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-black/20"></div>}
                                </div>
                                <div className="flex-1 relative rounded-2xl overflow-hidden border shadow-lg min-h-0" style={{ borderColor: border }}>
                                    <span className="absolute top-0 left-0 w-full text-center text-xs font-bold z-10 bg-black/60 py-1.5 text-white whitespace-nowrap">Last</span>
                                    {lastEntry ? <ResilientImage src={lastEntry.media.coverImage.large} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-black/20"></div>}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Hottest Take */}
                    <div className="flex-[1.5] rounded-[2.5rem] p-10 shadow-2xl border flex flex-col" style={{ backgroundColor: cardBg, borderColor: border }}>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">Hottest Take</h3>
                        {hottestTake ? (
                            <div className="flex gap-8 items-center flex-1">
                                <ResilientImage src={hottestTake.media.coverImage.medium} className="w-32 h-48 rounded-2xl object-cover shadow-xl shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <div className="font-bold text-3xl line-clamp-2 mb-6">{hottestTake.media.title.english || hottestTake.media.title.romaji}</div>
                                    <div className="flex justify-between items-center rounded-2xl p-5 border" style={{ backgroundColor: theme?.barBg || `${text}10`, borderColor: theme?.border || `${text}1a` }}>
                                        <div className="text-center">
                                            <div className="text-sm uppercase opacity-60 mb-2 whitespace-nowrap">You</div>
                                            <div className="font-black text-4xl whitespace-nowrap" style={{ color: accent }}>{hottestTake.userScore}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-sm uppercase opacity-60 mb-2 whitespace-nowrap">AL</div>
                                            <div className="font-black text-4xl whitespace-nowrap">{hottestTake.averageScore}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-sm uppercase opacity-60 mb-2 whitespace-nowrap">Diff</div>
                                            <div className="font-black text-4xl whitespace-nowrap" style={{ color: accent }}>{hottestTake.diff > 0 ? '+' : ''}{hottestTake.diff.toFixed(1)}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex items-center justify-center opacity-50 text-2xl font-bold whitespace-nowrap">No hot takes found</div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Template2;
