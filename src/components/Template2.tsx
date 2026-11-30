import React from 'react';
import { AnilistUser, MediaListEntry } from '../services/anilist';
import { WrappedStats } from '../services/wrappedStats';

interface Template2Props {
    stats: WrappedStats;
    user: AnilistUser;
    entries: MediaListEntry[];
    year: number | 'all';
    theme?: any;
}

const Template2: React.FC<Template2Props> = ({ stats, user, entries, year, theme }) => {
    const topAnime = stats.topAnime || [];
    const mangaStats = stats.mangaStats;
    const firstWatched = stats.firstWatched;
    const lastWatched = stats.lastWatched;

    const bg = theme?.bg || '#0f172a';
    const text = theme?.text || '#f8fafc';
    const accent = theme?.accent || '#3b82f6';
    const cardBg = theme?.cardBg || '#1e293b';

    return (
        <div className="relative w-full h-full overflow-hidden font-sans p-12 flex flex-col gap-8" style={{ backgroundColor: bg, color: text }}>
            {/* Header Bento */}
            <div className="relative z-10 flex gap-8 h-56 shrink-0">
                <div className="flex-1 rounded-[2.5rem] p-10 flex items-center justify-between shadow-2xl border border-white/10 relative overflow-hidden" style={{ backgroundColor: cardBg }}>
                    {user.bannerImage && (
                        <div className="absolute inset-0 opacity-20">
                            <img src={user.bannerImage} className="w-full h-full object-cover" crossOrigin="anonymous" />
                            <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent"></div>
                        </div>
                    )}
                    <div className="relative z-10 flex items-center gap-8">
                        <img src={user.avatar.large} alt={user.name} className="w-36 h-36 rounded-3xl object-cover border-4 shadow-2xl transform -rotate-3" style={{ borderColor: accent }} crossOrigin="anonymous" />
                        <div>
                            <h1 className="text-6xl font-black tracking-tighter mb-3 whitespace-nowrap">{user.name}</h1>
                            <div className="inline-block px-6 py-2 rounded-full text-lg font-bold tracking-widest uppercase shadow-lg whitespace-nowrap" style={{ backgroundColor: accent, color: bg }}>
                                {stats.personaTitle}
                            </div>
                        </div>
                    </div>
                    <div className="relative z-10 text-right">
                        <h2 className="text-4xl font-black opacity-20 uppercase tracking-tighter leading-none whitespace-nowrap">
                            {year === 'all' ? 'All Time' : year}<br/>Wrapped
                        </h2>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex-1 flex flex-col gap-8">
                
                {/* Row 1: Time Watched & Anime Stats */}
                <div className="flex gap-8 h-[300px] shrink-0">
                    {/* Time Watched */}
                    <div className="flex-1 rounded-[2.5rem] p-10 flex flex-col justify-center shadow-2xl border border-white/10 relative overflow-hidden" style={{ backgroundColor: cardBg }}>
                        <div className="absolute -right-6 -top-6 opacity-10">
                            <svg width="200" height="200" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                        </div>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-4 whitespace-nowrap">Time Watched</h3>
                        <div className="text-8xl font-black tracking-tighter mb-2 whitespace-nowrap" style={{ color: accent }}>{stats.totalDays}</div>
                        <div className="text-2xl font-bold opacity-80 whitespace-nowrap">Days / {(stats.totalMinutes / 60).toFixed(0)} Hours</div>
                    </div>

                    {/* Anime Stats */}
                    <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border border-white/10 flex flex-col justify-center" style={{ backgroundColor: cardBg }}>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-8 whitespace-nowrap">Anime Stats</h3>
                        <div className="grid grid-cols-2 gap-y-8 gap-x-6">
                            <div>
                                <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{stats.totalAnime}</div>
                                <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Completed</div>
                            </div>
                            <div>
                                <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{stats.totalEpisodes}</div>
                                <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Episodes</div>
                            </div>
                            <div>
                                <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{stats.avgScore > 0 ? stats.avgScore.toFixed(1) : 'N/A'}</div>
                                <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Mean Score</div>
                            </div>
                            <div>
                                <div className="text-5xl font-black whitespace-nowrap" style={{ color: accent }}>{stats.animeStats.dropped}</div>
                                <div className="text-sm font-bold uppercase opacity-60 mt-2 whitespace-nowrap">Dropped</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Row 2: Top Masterpieces */}
                <div className="flex-[1.5] rounded-[2.5rem] p-10 shadow-2xl border border-white/10 flex flex-col" style={{ backgroundColor: cardBg }}>
                    <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">Top Masterpieces</h3>
                    <div className="flex-1 flex gap-6">
                        {topAnime.slice(0, 4).map((anime, i) => (
                            <div key={anime.media.id} className="flex-1 relative rounded-3xl overflow-hidden group shadow-lg">
                                <img src={anime.media.coverImage.large} className="w-full h-full object-cover transition-transform duration-500" crossOrigin="anonymous" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"></div>
                                <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col justify-end">
                                    <div className="text-7xl font-black opacity-30 absolute bottom-2 right-4 leading-none" style={{ color: accent }}>{i + 1}</div>
                                    <div className="font-bold text-xl line-clamp-2 leading-tight text-white relative z-10 w-[85%]">{anime.media.title.english || anime.media.title.romaji}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Row 3: Genres */}
                <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border border-white/10 flex flex-col" style={{ backgroundColor: cardBg }}>
                    <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">Top Genres</h3>
                    <div className="flex-1 flex flex-col justify-between">
                        {stats.topGenres.slice(0, 4).map((g, i) => (
                            <div key={g.name} className="flex items-center gap-6">
                                <div className="w-8 text-center text-2xl font-black opacity-40">{i + 1}</div>
                                <div className="flex-1">
                                    <div className="flex justify-between text-2xl font-bold mb-3 whitespace-nowrap">
                                        <span className="whitespace-nowrap">{g.name}</span>
                                        <span className="whitespace-nowrap" style={{ color: accent }}>{g.count}</span>
                                    </div>
                                    <div className="w-full h-4 rounded-full overflow-hidden bg-black/20">
                                        <div className="h-full rounded-full" style={{ width: `${g.percentage}%`, backgroundColor: accent }}></div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Row 4: Manga Stats / First & Last & Hottest Take */}
                <div className="flex gap-8 h-[300px] shrink-0">
                    {/* Manga Stats OR First & Last */}
                    {mangaStats.totalManga > 0 ? (
                        <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border border-white/10 flex flex-col justify-center" style={{ backgroundColor: cardBg }}>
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
                        <div className="flex-1 rounded-[2.5rem] p-10 shadow-2xl border border-white/10 flex flex-col min-h-0" style={{ backgroundColor: cardBg }}>
                            <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 shrink-0 whitespace-nowrap">First & Last</h3>
                            <div className="flex gap-4 flex-1 min-h-0">
                                <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/10 shadow-lg min-h-0">
                                    <span className="absolute top-0 left-0 w-full text-center text-xs font-bold z-10 bg-black/60 py-1.5 text-white whitespace-nowrap">First</span>
                                    {firstWatched ? <img src={firstWatched.media.coverImage.large} className="w-full h-full object-cover" crossOrigin="anonymous" /> : <div className="w-full h-full bg-black/20"></div>}
                                </div>
                                <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/10 shadow-lg min-h-0">
                                    <span className="absolute top-0 left-0 w-full text-center text-xs font-bold z-10 bg-black/60 py-1.5 text-white whitespace-nowrap">Last</span>
                                    {lastWatched ? <img src={lastWatched.media.coverImage.large} className="w-full h-full object-cover" crossOrigin="anonymous" /> : <div className="w-full h-full bg-black/20"></div>}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Hottest Take */}
                    <div className="flex-[1.5] rounded-[2.5rem] p-10 shadow-2xl border border-white/10 flex flex-col" style={{ backgroundColor: cardBg }}>
                        <h3 className="text-xl font-bold uppercase tracking-widest opacity-60 mb-6 whitespace-nowrap">Hottest Take</h3>
                        {stats.hottestTake ? (
                            <div className="flex gap-8 items-center flex-1">
                                <img src={stats.hottestTake.media.coverImage.medium} className="w-32 h-48 rounded-2xl object-cover shadow-xl shrink-0" crossOrigin="anonymous" />
                                <div className="flex-1 min-w-0">
                                    <div className="font-bold text-3xl line-clamp-2 mb-6">{stats.hottestTake.media.title.english || stats.hottestTake.media.title.romaji}</div>
                                    <div className="flex justify-between items-center bg-black/20 rounded-2xl p-5">
                                        <div className="text-center">
                                            <div className="text-sm uppercase opacity-60 mb-2 whitespace-nowrap">You</div>
                                            <div className="font-black text-4xl whitespace-nowrap" style={{ color: accent }}>{stats.hottestTake.userScore}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-sm uppercase opacity-60 mb-2 whitespace-nowrap">AL</div>
                                            <div className="font-black text-4xl whitespace-nowrap">{stats.hottestTake.averageScore}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-sm uppercase opacity-60 mb-2 whitespace-nowrap">Diff</div>
                                            <div className="font-black text-4xl whitespace-nowrap" style={{ color: accent }}>{stats.hottestTake.diff > 0 ? '+' : ''}{stats.hottestTake.diff.toFixed(1)}</div>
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
