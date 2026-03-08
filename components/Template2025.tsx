import React from 'react';
import { AnilistUser, MediaListEntry } from '../services/anilist';
import { WrappedStats } from '../services/wrappedStats';

interface Template2025Props {
    stats: WrappedStats;
    user: AnilistUser;
    entries: MediaListEntry[];
    year: number | 'all';
    theme?: any;
}

const Template2025: React.FC<Template2025Props> = ({ stats, user, entries, year, theme }) => {
    // Process data for the template
    const filteredEntries = year === 'all' ? entries : entries.filter(e => e.completedAt?.year === year);
    
    const topAnime = [...filteredEntries].filter(e => e.media.type === 'ANIME').sort((a, b) => b.score - a.score).slice(0, 10);
    const topManga = [...filteredEntries].filter(e => e.media.type === 'MANGA').sort((a, b) => b.score - a.score).slice(0, 5);
    
    const mangaEntries = filteredEntries.filter(e => e.media.type === 'MANGA');
    const mangaStats = {
        count: mangaEntries.length,
        chaptersRead: mangaEntries.reduce((acc, e) => acc + (e.progress || e.media.chapters || 0), 0),
        volumesRead: mangaEntries.reduce((acc, e) => acc + (e.progressVolumes || e.media.volumes || 0), 0),
    };
    
    // First and last watched
    const sortedByDate = [...filteredEntries].filter(e => e.media.type === 'ANIME' && e.completedAt?.year && e.completedAt?.month && e.completedAt?.day).sort((a, b) => {
        const dateA = new Date(a.completedAt.year!, a.completedAt.month! - 1, a.completedAt.day!).getTime();
        const dateB = new Date(b.completedAt.year!, b.completedAt.month! - 1, b.completedAt.day!).getTime();
        return dateA - dateB;
    });
    
    const firstWatched = sortedByDate.length > 0 ? sortedByDate[0] : null;
    const lastWatched = sortedByDate.length > 0 ? sortedByDate[sortedByDate.length - 1] : null;

    // Monthly activity
    const monthlyData = new Array(12).fill(0);
    filteredEntries.forEach(e => {
        if (e.completedAt?.month && e.completedAt.month >= 1 && e.completedAt.month <= 12) {
            monthlyData[e.completedAt.month - 1]++;
        }
    });
    const maxMonthly = Math.max(...monthlyData, 1);

    // Genre radar data
    const topGenres = stats.topGenres.slice(0, 12);
    
    // Percentiles (mocked for fun)
    const animePercentile = Math.max(1, 100 - Math.floor(stats.totalAnime / 5));
    const mangaPercentile = Math.max(1, 100 - Math.floor(mangaStats.count / 5));
    const anilistPercentile = Math.round((animePercentile + mangaPercentile) / 2);

    // Radar chart points (up to 6 genres)
    const radarGenres = topGenres.slice(0, 6);
    const maxPercentage = radarGenres.length > 0 ? radarGenres[0].percentage : 1;
    const radarPoints = radarGenres.map((g, i) => {
        const angle = (Math.PI * 2 * i) / radarGenres.length - Math.PI / 2;
        const radius = 40 * (g.percentage / maxPercentage); // max radius 40
        const x = 50 + radius * Math.cos(angle);
        const y = 50 + radius * Math.sin(angle);
        return `${x},${y}`;
    }).join(' ');

    const normalizedAvgScore = stats.userScoreFormat === 'POINT_100' ? stats.avgScore / 10 :
                               stats.userScoreFormat === 'POINT_5' ? stats.avgScore * 2 :
                               stats.userScoreFormat === 'POINT_3' ? stats.avgScore * 3.33 :
                               stats.avgScore;

    return (
        <div className="relative w-[1080px] h-[810px] overflow-hidden font-sans" style={{ backgroundColor: theme?.bg || '#0b121e', color: theme?.text || 'white', backgroundImage: `radial-gradient(circle at 50% 0%, ${theme?.cardBg || '#1a2b4c'} 0%, ${theme?.bg || '#0b121e'} 70%)` }}>
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
            
            {/* Header */}
            <div className="absolute top-8 left-12 right-12 flex justify-between items-center z-10">
                <div className="flex items-center gap-6">
                    <img src={user.avatar.large} alt={user.name} className="w-28 h-28 rounded-full border-4 object-cover" style={{ borderColor: theme?.accent || '#e25656', boxShadow: `0 0 20px ${theme?.accent || '#e25656'}80` }} crossOrigin="anonymous" />
                    <div>
                        <h1 className="text-5xl font-black tracking-tight drop-shadow-lg leading-none" style={{ color: theme?.accent || '#e25656' }}>{user.name}</h1>
                        <p className="text-xl font-bold mt-2 uppercase tracking-widest opacity-80" style={{ color: theme?.text || 'white' }}>{stats.personaTitle}</p>
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-3xl font-black drop-shadow-md" style={{ color: theme?.text || 'white' }}>AniList Wrapped {year === 'all' ? 'All Time' : year}</h2>
                    <p className="font-bold text-xl mt-1" style={{ color: theme?.accent || '#e25656' }}>profilepulse</p>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="absolute top-44 left-12 right-12 bottom-12 grid grid-cols-12 gap-6">
                
                {/* Left Column (Stats) */}
                <div className="col-span-3 flex flex-col gap-4">
                    {[
                        { label: 'Days Active:', value: `${stats.totalDays}${year !== 'all' ? '/365' : ''}` },
                        { label: 'Anime Watched:', value: stats.totalAnime.toString() },
                        { label: 'Episodes Watched:', value: stats.totalEpisodes.toString() },
                        { label: 'Manga Read:', value: mangaStats.count.toString() },
                        { label: 'Chapters Read:', value: mangaStats.chaptersRead.toString() },
                        { label: 'Mean Score:', value: stats.avgScore > 0 ? stats.avgScore.toFixed(1) : 'N/A' },
                        { label: 'Top Genre:', value: stats.topGenres.length > 0 ? stats.topGenres[0].name : 'N/A' },
                        { label: 'Top Studio:', value: stats.topStudios.length > 0 ? stats.topStudios[0].name : 'N/A' },
                        { label: 'Degeneracy:', value: stats.totalAnime > 100 ? 'High' : stats.totalAnime > 50 ? 'Moderate' : 'Mild' },
                    ].map((item, i) => (
                        <div key={i} className="backdrop-blur-sm rounded-full px-6 py-3 flex justify-between items-center border shadow-lg" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <span className="text-sm font-bold opacity-80" style={{ color: theme?.text || 'white' }}>{item.label}</span>
                            <span className="text-lg font-black" style={{ color: theme?.accent || '#e25656' }}>{item.value}</span>
                        </div>
                    ))}
                </div>

                {/* Middle Column */}
                <div className="col-span-6 flex flex-col gap-6">
                    {/* Top Anime 1-5 */}
                    <div>
                        <h3 className="text-sm font-bold mb-3" style={{ color: theme?.text || 'white' }}>Top Anime</h3>
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex items-end gap-3 h-48" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            {topAnime.slice(0, 5).map((anime, i) => (
                                <div key={anime.media.id} className={`relative flex-1 flex flex-col items-center ${i === 0 ? 'h-full' : 'h-[85%]'}`}>
                                    {i === 0 && <span className="absolute -top-3 -left-3 w-8 h-8 bg-yellow-400 text-black rounded-full flex items-center justify-center font-black text-lg shadow-lg z-10 border-2" style={{ borderColor: theme?.bg || '#0b121e' }}>1</span>}
                                    {i > 0 && <span className="text-xl font-black mb-1" style={{ color: theme?.accent || '#e25656' }}>{i + 1}</span>}
                                    <img src={anime.media.coverImage.large} alt="" className="w-full h-full object-cover rounded-lg shadow-md" crossOrigin="anonymous" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Middle Row: Manga Stats, Top Tags, First Last */}
                    <div className="grid grid-cols-3 gap-4 h-48">
                        {/* Manga Stats */}
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <h3 className="text-xs font-bold mb-2" style={{ color: theme?.text || 'white' }}>Manga Stats</h3>
                            <div className="flex-1 flex flex-col justify-center items-center">
                                <span className="text-4xl font-black" style={{ color: theme?.accent || '#e25656' }}>{mangaStats.chaptersRead}</span>
                                <span className="text-[10px] font-bold uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Chapters Read</span>
                            </div>
                            <div className="flex justify-between mt-2">
                                <div className="text-center">
                                    <span className="block text-lg font-bold" style={{ color: theme?.text || 'white' }}>{mangaStats.count}</span>
                                    <span className="block text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Completed</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-lg font-bold" style={{ color: theme?.text || 'white' }}>{mangaStats.volumesRead}</span>
                                    <span className="block text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Volumes</span>
                                </div>
                            </div>
                        </div>

                        {/* Top Tags */}
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg overflow-hidden relative" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <h3 className="text-xs font-bold mb-2 absolute top-4 left-4 z-10" style={{ color: theme?.text || 'white' }}>Top Tags</h3>
                            <div className="absolute inset-0 flex flex-wrap items-center justify-center p-4 pt-8 opacity-80">
                                {topGenres.map((g, i) => (
                                    <span key={g.name} className="font-black m-1 leading-none" style={{ color: theme?.text || 'white', fontSize: `${Math.max(10, 24 - i * 1.5)}px`, opacity: Math.max(0.4, 1 - i * 0.05) }}>
                                        {g.name}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* First Last */}
                        <div className="flex flex-col gap-2">
                            <h3 className="text-xs font-bold" style={{ color: theme?.text || 'white' }}>First & Last</h3>
                            <div className="flex gap-2 flex-1">
                                <div className="flex-1 backdrop-blur-sm rounded-xl border overflow-hidden relative" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                                    <span className="absolute top-1 left-0 w-full text-center text-[10px] font-bold z-10 bg-black/50 py-0.5" style={{ color: 'white' }}>First</span>
                                    {firstWatched && <img src={firstWatched.media.coverImage.large} className="w-full h-full object-cover" crossOrigin="anonymous" />}
                                </div>
                                <div className="flex-1 backdrop-blur-sm rounded-xl border overflow-hidden relative" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                                    <span className="absolute top-1 left-0 w-full text-center text-[10px] font-bold z-10 bg-black/50 py-0.5" style={{ color: 'white' }}>Last</span>
                                    {lastWatched && <img src={lastWatched.media.coverImage.large} className="w-full h-full object-cover" crossOrigin="anonymous" />}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Monthly Activity */}
                    <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex-1 flex flex-col" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                        <h3 className="text-xs font-bold mb-2" style={{ color: theme?.text || 'white' }}>Monthly Activity</h3>
                        <div className="flex-1 relative flex items-end pt-4 pb-6 px-4">
                            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none">
                                <polyline 
                                    fill="none" 
                                    stroke={theme?.accent || '#e25656'} 
                                    strokeWidth="2" 
                                    points={monthlyData.map((d, i) => `${(i / 11) * 100},${100 - (d / maxMonthly) * 100}`).join(' ')} 
                                    vectorEffect="non-scaling-stroke" 
                                />
                                {monthlyData.map((d, i) => (
                                    <circle key={i} cx={(i / 11) * 100} cy={100 - (d / maxMonthly) * 100} r="1.5" fill={theme?.accent || '#e25656'} />
                                ))}
                            </svg>
                            <div className="absolute bottom-0 left-0 w-full flex justify-between text-[10px] px-4 font-bold uppercase opacity-60" style={{ color: theme?.text || 'white' }}>
                                <span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="col-span-3 flex flex-col gap-6">
                    {/* Anime Stats */}
                    <div className="flex gap-4">
                        <div className="flex-1 backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col justify-center items-center" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <h3 className="text-xs font-bold mb-1 self-start" style={{ color: theme?.text || 'white' }}>Anime Stats</h3>
                            <span className="text-5xl font-black" style={{ color: theme?.accent || '#e25656' }}>{stats.totalEpisodes}</span>
                            <span className="text-[10px] font-bold uppercase mb-2 opacity-60" style={{ color: theme?.text || 'white' }}>Eps Watched</span>
                            <span className="text-3xl font-black" style={{ color: theme?.text || 'white' }}>{stats.totalAnime}</span>
                            <span className="text-[10px] font-bold uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Completed</span>
                        </div>
                        <div className="w-24 flex flex-col gap-2">
                            <div className="backdrop-blur-sm rounded-xl p-2 border flex flex-col items-center justify-center flex-1" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                                <span className="text-sm font-black" style={{ color: theme?.text || 'white' }}>{filteredEntries.filter(e => e.media.format === 'MOVIE').length}</span>
                                <span className="text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Movies</span>
                            </div>
                            <div className="backdrop-blur-sm rounded-xl p-2 border flex flex-col items-center justify-center flex-1" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                                <span className="text-sm font-black" style={{ color: theme?.text || 'white' }}>{filteredEntries.filter(e => e.media.format === 'TV').length}</span>
                                <span className="text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>TV Shows</span>
                            </div>
                            <div className="backdrop-blur-sm rounded-xl p-2 border flex flex-col items-center justify-center flex-1" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                                <span className="text-sm font-black" style={{ color: theme?.accent || '#e25656' }}>{stats.avgScore > 0 ? stats.avgScore.toFixed(2) : 'N/A'}</span>
                                <span className="text-[8px] uppercase text-center opacity-60" style={{ color: theme?.text || 'white' }}>Mean Score</span>
                            </div>
                        </div>
                    </div>

                    {/* Percentiles */}
                    <div className="flex gap-2 justify-between">
                        <div className="backdrop-blur-sm rounded-2xl p-3 border flex flex-col items-center flex-1" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <span className="text-[10px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Top</span>
                            <span className="text-2xl font-black" style={{ color: theme?.text || 'white' }}>{animePercentile}%</span>
                            <span className="text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>for Anime</span>
                        </div>
                        <div className="backdrop-blur-sm rounded-2xl p-3 border flex flex-col items-center flex-1" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <span className="text-[10px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Top</span>
                            <span className="text-2xl font-black" style={{ color: theme?.text || 'white' }}>{mangaPercentile}%</span>
                            <span className="text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>for Manga</span>
                        </div>
                        <div className="backdrop-blur-sm rounded-2xl p-3 border flex flex-col items-center flex-1" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <span className="text-[10px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Top</span>
                            <span className="text-2xl font-black" style={{ color: theme?.accent || '#e25656' }}>{anilistPercentile}%</span>
                            <span className="text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>of AniList</span>
                        </div>
                    </div>

                    {/* Top Manga */}
                    <div>
                        <h3 className="text-sm font-bold mb-2" style={{ color: theme?.text || 'white' }}>Top Manga</h3>
                        <div className="backdrop-blur-sm rounded-2xl p-3 border shadow-lg flex gap-2 h-28" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            {topManga.map((manga, i) => (
                                <div key={manga.media.id} className="relative flex-1 flex flex-col items-center h-full">
                                    {i === 0 && <span className="absolute -top-2 -left-2 w-6 h-6 bg-yellow-400 text-black rounded-full flex items-center justify-center font-black text-sm shadow-lg z-10 border-2" style={{ borderColor: theme?.bg || '#0b121e' }}>1</span>}
                                    {i > 0 && <span className="text-sm font-black mb-1" style={{ color: theme?.accent || '#e25656' }}>{i + 1}</span>}
                                    <img src={manga.media.coverImage.large} alt="" className="w-full h-full object-cover rounded-md shadow-sm" crossOrigin="anonymous" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Hottest Take & Genre Stats */}
                    <div className="flex gap-4 flex-1">
                        <div className="flex-1 backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col justify-center items-center" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <h3 className="text-[10px] font-bold uppercase mb-2 self-start opacity-60" style={{ color: theme?.text || 'white' }}>Score Dist</h3>
                            <div className="flex-1 w-full flex items-end gap-1">
                                {Object.entries(stats.scoreDistribution).map(([score, count]) => {
                                    const maxCount = Math.max(...Object.values(stats.scoreDistribution), 1);
                                    const height = (count / maxCount) * 100;
                                    return (
                                        <div key={score} className="flex-1 flex flex-col items-center gap-1 group relative">
                                            <div className="w-full rounded-t-sm transition-all" style={{ backgroundColor: theme?.accent || '#e25656', height: `${height}%`, minHeight: count > 0 ? '4px' : '0' }}></div>
                                            <span className="text-[8px] opacity-60" style={{ color: theme?.text || 'white' }}>{score}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="flex-1 backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col items-center justify-center" style={{ backgroundColor: `${theme?.cardBg || '#152238'}cc`, borderColor: `${theme?.text || 'white'}10` }}>
                            <h3 className="text-[10px] font-bold uppercase mb-2 self-start opacity-60" style={{ color: theme?.text || 'white' }}>Genre Stats</h3>
                            {/* Simple Radar Mock */}
                            <div className="w-24 h-24 rounded-full border relative flex items-center justify-center" style={{ borderColor: `${theme?.text || 'white'}1a` }}>
                                <div className="absolute inset-2 rounded-full border" style={{ borderColor: `${theme?.text || 'white'}0d` }}></div>
                                <div className="absolute inset-4 rounded-full border" style={{ borderColor: `${theme?.text || 'white'}0d` }}></div>
                                <svg viewBox="0 0 100 100" className="w-full h-full absolute inset-0 overflow-visible">
                                    {radarGenres.length > 2 ? (
                                        <polygon points={radarPoints} fill={`${theme?.accent || '#e25656'}4d`} stroke={theme?.accent || '#e25656'} strokeWidth="1.5" />
                                    ) : (
                                        <circle cx="50" cy="50" r="40" fill={`${theme?.accent || '#e25656'}4d`} stroke={theme?.accent || '#e25656'} strokeWidth="1.5" />
                                    )}
                                    {radarGenres.map((g, i) => {
                                        const angle = (Math.PI * 2 * i) / radarGenres.length - Math.PI / 2;
                                        const radius = 55;
                                        const x = 50 + radius * Math.cos(angle);
                                        const y = 50 + radius * Math.sin(angle);
                                        return (
                                            <text key={g.name} x={x} y={y} fill={theme?.text || 'white'} opacity="0.6" fontSize="6" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">
                                                {g.name.substring(0, 3).toUpperCase()}
                                            </text>
                                        );
                                    })}
                                </svg>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Template2025;
