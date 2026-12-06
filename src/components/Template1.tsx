import React from 'react';
import { AnilistUser, MediaListEntry } from '../services/anilist';
import { WrappedStats, WrappedFocusMode } from '../services/wrappedStats';
import ResilientImage from './ResilientImage';

interface Template2025Props {
    stats: WrappedStats;
    user: AnilistUser;
    entries: MediaListEntry[];
    year: number | 'all';
    theme?: any;
    focusMode?: WrappedFocusMode;
}

const formatMediaFormat = (fmt?: string) => {
    if (!fmt) return 'N/A';
    return fmt.replace(/_/g, ' ');
};

const Template2025: React.FC<Template2025Props> = ({ stats, user, year, theme, focusMode = 'balanced' }) => {
    const active = stats.modeStats?.[focusMode] || stats.modeStats?.balanced;
    const isMangaMode = focusMode === 'manga';
    const isBalancedMode = focusMode === 'balanced';

    const topEntries = active ? active.topEntries : stats.topAnime;
    const mangaStats = stats.mangaStats;
    const firstEntry = active ? active.firstEntry : stats.firstWatched;
    const lastEntry = active ? active.lastEntry : stats.lastWatched;
    const longestEntry = active ? active.longestEntry : stats.longestAnime;
    const oldestEntry = active ? active.oldestEntry : stats.oldestAnime;
    const hottestTake = active ? active.hottestTake : stats.hottestTake;
    const activeGenres = active ? active.topGenres : stats.topGenres;
    const activeTags = active ? active.topTags : stats.topTags;
    const activeStudios = active ? active.topStudios : stats.topStudios;
    const activeFormats = active ? active.topFormats : stats.topFormats;
    const activePersona = active ? active.personaTitle : stats.personaTitle;
    const activeDegeneracy = active ? active.degeneracy : stats.degeneracy;
    const activeScoreDist = active ? active.scoreDistribution : stats.scoreDistribution;
    const activeAlScoreDist = active ? active.anilistScoreDistribution : stats.anilistScoreDistribution;
    const activeAvgScore = active ? active.avgScore : stats.avgScore;
    const activeAlAvgScore = active ? active.anilistAvgScore : stats.anilistAvgScore;
    const activeStdDev = active ? active.scoreStdDev : stats.scoreStdDev;
    const activeEquivalency = active ? active.equivalencyText : stats.timeEquivalency;
    const activeQuick = active?.quickInsights;
    const isQuickMode = Boolean(stats.isQuickMode);

    const monthlyData = active ? active.monthlyData : stats.monthlyData;
    const maxMonthly = Math.max(...monthlyData, 1);

    const hasMixedTopEntries = isBalancedMode && topEntries.some(e => e.media.type === 'ANIME') && topEntries.some(e => e.media.type === 'MANGA');

    // Genre radar data (Media Diet)
    const BASE_ALL_GENRES = [
        { name: 'Action', abbr: 'ACT', communityPercentage: stats.communityDistribution?.['Action'] ?? 17.18 },
        { name: 'Adventure', abbr: 'ADV', communityPercentage: stats.communityDistribution?.['Adventure'] ?? 12.96 },
        { name: 'Comedy', abbr: 'COM', communityPercentage: stats.communityDistribution?.['Comedy'] ?? 14.28 },
        { name: 'Drama', abbr: 'DRA', communityPercentage: stats.communityDistribution?.['Drama'] ?? 11.29 },
        { name: 'Ecchi', abbr: 'ECH', communityPercentage: stats.communityDistribution?.['Ecchi'] ?? 1.75 },
        { name: 'Fantasy', abbr: 'FAN', communityPercentage: stats.communityDistribution?.['Fantasy'] ?? 12.43 },
        { name: 'Hentai', abbr: 'HEN', communityPercentage: stats.communityDistribution?.['Hentai'] ?? 0.09 },
        { name: 'Horror', abbr: 'HOR', communityPercentage: stats.communityDistribution?.['Horror'] ?? 0.74 },
        { name: 'Mahou Shoujo', abbr: 'MAH', communityPercentage: stats.communityDistribution?.['Mahou Shoujo'] ?? 0.23 },
        { name: 'Mecha', abbr: 'MEC', communityPercentage: stats.communityDistribution?.['Mecha'] ?? 0.67 },
        { name: 'Music', abbr: 'MUS', communityPercentage: stats.communityDistribution?.['Music'] ?? 0.5 },
        { name: 'Mystery', abbr: 'MYS', communityPercentage: stats.communityDistribution?.['Mystery'] ?? 2.66 },
        { name: 'Psychological', abbr: 'PSY', communityPercentage: stats.communityDistribution?.['Psychological'] ?? 2.17 },
        { name: 'Romance', abbr: 'ROM', communityPercentage: stats.communityDistribution?.['Romance'] ?? 4.98 },
        { name: 'Sci-Fi', abbr: 'SCI', communityPercentage: stats.communityDistribution?.['Sci-Fi'] ?? 3.58 },
        { name: 'Slice of Life', abbr: 'SOL', communityPercentage: stats.communityDistribution?.['Slice of Life'] ?? 4.26 },
        { name: 'Sports', abbr: 'SPT', communityPercentage: stats.communityDistribution?.['Sports'] ?? 1.59 },
        { name: 'Supernatural', abbr: 'SPN', communityPercentage: stats.communityDistribution?.['Supernatural'] ?? 7.57 },
        { name: 'Thriller', abbr: 'THR', communityPercentage: stats.communityDistribution?.['Thriller'] ?? 1.08 }
    ];
    const ALL_GENRES = stats.contentMode === 'sfw'
        ? BASE_ALL_GENRES.filter(g => g.name !== 'Hentai')
        : BASE_ALL_GENRES;

    const radarGenres = ALL_GENRES.map(base => {
        const found = activeGenres.find((g: any) => g.name === base.name);
        return {
            name: base.name,
            abbr: base.abbr,
            percentage: found ? found.percentage : 0,
            communityPercentage: base.communityPercentage
        };
    });

    const maxPercentage = Math.max(
        ...radarGenres.map((g: any) => Math.max(g.percentage || 0, g.communityPercentage || 0)),
        1
    );

    const radarPoints = radarGenres.map((g: any, i: number) => {
        const angle = (Math.PI * 2 * i) / radarGenres.length - Math.PI / 2;
        const radius = maxPercentage > 0 ? Math.min(((g.percentage || 0) / maxPercentage) * 40, 40) : 0;
        const x = 50 + radius * Math.cos(angle);
        const y = 50 + radius * Math.sin(angle);
        return `${x},${y}`;
    }).join(' ');

    const anilistRadarPoints = radarGenres.map((g: any, i: number) => {
        const angle = (Math.PI * 2 * i) / radarGenres.length - Math.PI / 2;
        const radius = maxPercentage > 0 ? Math.min(((g.communityPercentage || 0) / maxPercentage) * 40, 40) : 0;
        const x = 50 + radius * Math.cos(angle);
        const y = 50 + radius * Math.sin(angle);
        return `${x},${y}`;
    }).join(' ');

    const hexToRgb = (hex: string) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '11, 18, 30';
    };
    const bgRgb = hexToRgb(theme?.bg || '#0b121e');

    const topSectionTitle = isMangaMode
        ? 'Top Manga'
        : (hasMixedTopEntries ? 'Top Masterpieces' : (stats.totalAnime === 0 && mangaStats.totalManga > 0 ? 'Top Manga' : 'Top Anime'));
    const topContSectionTitle = isMangaMode
        ? 'Top Manga Continued'
        : (hasMixedTopEntries ? 'Masterpieces Continued' : (stats.totalAnime === 0 && mangaStats.totalManga > 0 ? 'Top Manga Continued' : 'Top Anime Continued'));

    const longestLabel = longestEntry?.media.type === 'MANGA' ? 'Longest Manga' : 'Longest Anime';
    const oldestLabel = oldestEntry?.media.type === 'MANGA' ? 'Oldest Manga' : 'Oldest Anime';

    const showMangaPanelOnRight = isMangaMode || (isBalancedMode && stats.totalAnime === 0 && mangaStats.totalManga > 0);
    const avgLengthValue = showMangaPanelOnRight
        ? (mangaStats.totalManga > 0 ? Math.round(mangaStats.chaptersRead / mangaStats.totalManga) : 0)
        : (stats.totalAnime > 0 ? Math.round(stats.totalEpisodes / stats.totalAnime) : 0);
    const avgLengthUnit = showMangaPanelOnRight ? 'Ch / Manga' : 'Eps / Anime';

    const maxScoreDistVal = Math.max(
        Math.max(...Object.values(activeScoreDist), 1),
        Math.max(...Object.values(activeAlScoreDist), 1)
    );

    return (
        <div className="relative w-full h-full overflow-hidden font-sans" style={{ backgroundColor: theme?.bg || '#0b121e', color: theme?.text || 'white', backgroundImage: `radial-gradient(circle at 50% 0%, ${theme?.cardBg || '#1a2b4c'} 0%, ${theme?.bg || '#0b121e'} 70%)` }}>
            
            {/* Banner */}
            {user.bannerImage && (
                <>
                    <div className="absolute top-0 left-0 right-0 h-[165px] z-0 pointer-events-none overflow-hidden">
                        <ResilientImage src={user.bannerImage} className="w-full h-full object-cover opacity-40" />
                    </div>
                    <div className="absolute left-0 right-0 h-[80px] z-[5] pointer-events-none" style={{ 
                        top: '125px', 
                        backgroundImage: `
                            radial-gradient(100% 50% at 100% 50%, rgba(${bgRgb}, 0.9) 0%, rgba(${bgRgb}, 0) 100%),
                            linear-gradient(to bottom, rgba(${bgRgb}, 0) 0%, rgba(${bgRgb}, 0.9) 50%, rgba(${bgRgb}, 0) 100%),
                            radial-gradient(100% 50% at 0% 50%, rgba(${bgRgb}, 0.9) 0%, rgba(${bgRgb}, 0) 100%)
                        `,
                        backgroundPosition: 'left center, center center, right center',
                        backgroundSize: '10% 100%, 80% 100%, 10% 100%',
                        backgroundRepeat: 'no-repeat'
                    }}></div>
                </>
            )}

            {/* Header */}
            <div className="absolute top-48 -translate-y-full left-12 right-12 flex justify-between items-end z-10 pb-4">
                <div className="flex items-center gap-6">
                    <ResilientImage
                        src={user.avatar?.large || user.avatar?.medium}
                        alt={user.name}
                        className="w-28 h-28 rounded-full border-4 object-cover"
                        style={{ borderColor: theme?.accent || '#e25656', boxShadow: `0 0 20px ${theme?.accent || '#e25656'}80` }}
                        fallback={
                            <div
                                className="w-28 h-28 rounded-full border-4 flex items-center justify-center text-4xl font-black"
                                style={{ borderColor: theme?.accent || '#e25656', backgroundColor: theme?.cardBg || '#152238', color: theme?.accent || '#e25656' }}
                            >
                                {user.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                        }
                    />
                    <div className="pb-2">
                        <h1 className="text-5xl font-black tracking-tight drop-shadow-lg leading-none whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{user.name}</h1>
                        <p className="text-xl font-bold mt-2 uppercase tracking-widest opacity-80 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{activePersona}</p>
                    </div>
                </div>
                <div className="text-right flex flex-col items-end pb-2">
                    <h2 className="text-3xl font-black drop-shadow-md whitespace-nowrap" style={{ color: theme?.text || 'white' }}>
                        AniList Wrapped {year === 'all' ? 'All Time' : year}
                    </h2>
                    <div className="opacity-70 flex flex-col items-end mt-1.5 leading-tight">
                        <span className="text-[11px] font-bold uppercase tracking-widest whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Generated by</span>
                        <span className="text-sm font-black tracking-tight whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>Profile Pulse</span>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="absolute top-52 left-12 right-12 bottom-12 grid grid-cols-12 gap-6 z-10">
                
                {/* Left Column */}
                <div className="col-span-3 flex flex-col gap-3 h-full pr-2">
                    <div className="flex-1 flex flex-col justify-between overflow-y-auto custom-scrollbar pr-2">
                        {(isQuickMode && activeQuick ? [
                            { label: 'Completion Rate:', value: `${activeQuick.completionRate}%` },
                            { label: 'In Progress:', value: activeQuick.inProgressCount },
                            { label: isMangaMode ? 'Rereads:' : (isBalancedMode ? 'Repeats:' : 'Rewatches:'), value: activeQuick.repeatCount },
                            { label: 'Peak Month:', value: activeQuick.peakMonthLabel },
                            { label: 'Rated Titles:', value: `${activeQuick.ratedRate}%` },
                            { label: 'Top Rated (90+):', value: activeQuick.topTierCount },
                            { label: 'Score Range:', value: activeQuick.scoreRangeLabel },
                            { label: 'Genre Variety:', value: `${activeQuick.genreVarietyPct}%` },
                            { label: 'Degeneracy:', value: activeDegeneracy?.title || 'Neutral' },
                        ] : [
                            { label: 'Days Active:', value: `${stats.totalDays}${year !== 'all' ? '/365' : ''}` },
                            { label: 'Most Active Day:', value: stats.socialStats?.mostActiveDay || '?' },
                            { label: 'Status Posts Made:', value: stats.socialStats?.statusPosts || 0 },
                            { label: 'Messages Received:', value: stats.socialStats?.messagesReceived || 0 },
                            { label: 'List Activity:', value: stats.socialStats?.listActivityCount || 0 },
                            { label: 'Total Likes:', value: stats.socialStats?.totalLikes || 0 },
                            { label: 'Biggest Fan:', value: stats.socialStats?.biggestFan?.name ? (stats.socialStats.biggestFan.name.length > 12 ? stats.socialStats.biggestFan.name.substring(0, 12) + '...' : stats.socialStats.biggestFan.name) : 'None' },
                            { label: 'Sociability:', value: (stats.socialStats?.statusPosts || 0) + (stats.socialStats?.messagesReceived || 0) > 50 ? 'Social Butterfly' : (stats.socialStats?.statusPosts || 0) + (stats.socialStats?.messagesReceived || 0) > 10 ? 'Active' : 'Lurker' },
                            { label: 'Degeneracy:', value: activeDegeneracy?.title || 'Neutral' },
                        ]).map((item, i) => (
                            <div key={i} className="backdrop-blur-sm rounded-full px-6 py-2 flex justify-between items-center border shadow-lg shrink-0 gap-4" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                                <span className="text-sm font-bold opacity-80 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{item.label}</span>
                                <span className="text-lg font-black whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{item.value}</span>
                            </div>
                        ))}
                    </div>

                    {/* Top Tags */}
                    <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col shrink-0 overflow-hidden relative" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                        <h3 className="text-sm font-bold mb-3 z-10 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Top Tags</h3>
                        <div className="flex flex-wrap gap-2">
                            {activeTags.length > 0 ? activeTags.slice(0, 10).map((g) => (
                                <div key={g.name} className="px-3 py-1.5 rounded-full border flex items-center gap-2 text-xs whitespace-nowrap" style={{ borderColor: `${theme?.text || 'white'}20`, backgroundColor: `${theme?.text || 'white'}05` }}>
                                    <span className="font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{g.name}</span>
                                    <span className="font-black opacity-80 whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{g.count}</span>
                                </div>
                            )) : (
                                <p className="text-xs opacity-60">No tags available</p>
                            )}
                        </div>
                    </div>

                    {/* Bottom Left: Top Studios (Anime / Balanced) OR Top Genres (Manga-Focused) */}
                    {isMangaMode ? (
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col shrink-0 overflow-hidden relative" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <h3 className="text-sm font-bold mb-3 z-10 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Top Genres</h3>
                            <div className="flex flex-col gap-2">
                                {activeGenres.length > 0 ? activeGenres.slice(0, 5).map((g) => {
                                    const maxCount = Math.max(...activeGenres.slice(0, 5).map(item => item.count), 1);
                                    const percentage = Math.max((g.count / maxCount) * 100, 5);
                                    return (
                                        <div key={g.name} className="flex flex-col gap-1">
                                            <div className="flex justify-between items-center text-xs">
                                                <span className="font-bold truncate pr-2 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{g.name}</span>
                                                <span className="font-black opacity-60 whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{g.count}</span>
                                            </div>
                                            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: `${theme?.text || 'white'}20` }}>
                                                <div className="h-full rounded-full" style={{ width: `${percentage}%`, backgroundColor: theme?.accent || '#e25656' }}></div>
                                            </div>
                                        </div>
                                    );
                                }) : (
                                    <p className="text-xs opacity-60">No genres available</p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col shrink-0 overflow-hidden relative" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <h3 className="text-sm font-bold mb-3 z-10 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Top Studios</h3>
                            <div className="flex flex-col gap-2">
                                {activeStudios.length > 0 ? activeStudios.slice(0, 5).map((s) => {
                                    const maxCount = activeStudios[0]?.count || 1;
                                    const percentage = Math.max((s.count / maxCount) * 100, 5);
                                    return (
                                        <div key={s.name} className="flex flex-col gap-1">
                                            <div className="flex justify-between items-center text-xs">
                                                <span className="font-bold truncate pr-2 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{s.name}</span>
                                                <span className="font-black opacity-60 whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{s.count}</span>
                                            </div>
                                            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: `${theme?.text || 'white'}20` }}>
                                                <div className="h-full rounded-full" style={{ width: `${percentage}%`, backgroundColor: theme?.accent || '#e25656' }}></div>
                                            </div>
                                        </div>
                                    );
                                }) : (
                                    <p className="text-xs opacity-60">No studios available</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Middle Column */}
                <div className="col-span-6 flex flex-col gap-6">
                    {/* Top 1-5 */}
                    <div>
                        <h3 className="text-sm font-bold mb-3 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{topSectionTitle}</h3>
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex items-end gap-3 h-56" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            {topEntries.length > 0 ? topEntries.slice(0, 5).map((entry, i) => (
                                <div key={entry.media.id} className="relative flex-1 flex flex-col items-center h-full min-h-0">
                                    {i === 0 && <span className="absolute -top-3 -left-3 w-8 h-8 bg-yellow-400 text-black rounded-full flex items-center justify-center font-black text-lg shadow-lg z-10 border-2" style={{ borderColor: theme?.bg || '#0b121e' }}>1</span>}
                                    {i > 0 && <span className="text-xl font-black mb-1.5 leading-none shrink-0" style={{ color: theme?.accent || '#e25656' }}>{i + 1}</span>}
                                    <div className="w-full flex-1 min-h-0 overflow-hidden rounded-lg shadow-md relative">
                                        <ResilientImage src={entry.media.coverImage.large} alt="" className="w-full h-full object-cover block" />
                                        {hasMixedTopEntries && (
                                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-black uppercase tracking-wider text-white">
                                                {entry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )) : (
                                <div className="w-full h-full flex items-center justify-center text-sm opacity-60">No entries found</div>
                            )}
                        </div>
                    </div>

                    {/* Fun Facts Row: Longest & Oldest */}
                    <div className="grid grid-cols-2 gap-4 h-32">
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex items-center gap-4" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            {longestEntry ? (
                                <>
                                    <ResilientImage src={longestEntry.media.coverImage.large} className="h-full w-16 object-cover rounded-lg shrink-0" />
                                    <div className="flex flex-col justify-center min-w-0 flex-1">
                                        <h3 className="text-[10px] font-bold uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{longestLabel}</h3>
                                        <span className="text-xl font-black leading-tight line-clamp-2" style={{ color: theme?.text || 'white' }}>{longestEntry.media.title.english || longestEntry.media.title.romaji}</span>
                                        <span className="text-sm font-bold mt-1 whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>
                                            {longestEntry.media.type === 'MANGA'
                                                ? `${longestEntry.media.chapters || longestEntry.progress || '?'} Chapters`
                                                : `${longestEntry.media.episodes || longestEntry.progress || '?'} Episodes`}
                                        </span>
                                    </div>
                                </>
                            ) : (
                                <div className="w-full text-center text-xs opacity-60">No completed {isMangaMode ? 'manga' : isBalancedMode ? 'titles' : 'anime'}</div>
                            )}
                        </div>
                        
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex items-center gap-4" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            {oldestEntry ? (
                                <>
                                    <ResilientImage src={oldestEntry.media.coverImage.large} className="h-full w-16 object-cover rounded-lg shrink-0" />
                                    <div className="flex flex-col justify-center min-w-0 flex-1">
                                        <h3 className="text-[10px] font-bold uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{oldestLabel}</h3>
                                        <span className="text-xl font-black leading-tight line-clamp-2" style={{ color: theme?.text || 'white' }}>{oldestEntry.media.title.english || oldestEntry.media.title.romaji}</span>
                                        <span className="text-sm font-bold mt-1 whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>Released {oldestEntry.media.startDate?.year}</span>
                                    </div>
                                </>
                            ) : (
                                <div className="w-full text-center text-xs opacity-60">No release year data</div>
                            )}
                        </div>
                    </div>

                    {/* Middle Row: Dynamic Stats/Equivalency, Hottest Take, First Last */}
                    <div className="grid grid-cols-3 gap-4 h-48">
                        {isBalancedMode && mangaStats.totalManga > 0 && stats.totalAnime > 0 ? (
                            <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                                <h3 className="text-xs font-bold mb-2 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Manga Stats</h3>
                                <div className="flex-1 flex flex-col justify-center items-center">
                                    <span className="text-4xl font-black whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{mangaStats.chaptersRead}</span>
                                    <span className="text-[10px] font-bold uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Chapters Read</span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 mt-2">
                                    <div className="text-center">
                                        <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{mangaStats.totalManga}</span>
                                        <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Total</span>
                                    </div>
                                    <div className="text-center">
                                        <span className="block text-sm font-bold" style={{ color: theme?.text || 'white' }}>{mangaStats.volumesRead}</span>
                                        <span className="block text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Volumes</span>
                                    </div>
                                    <div className="text-center">
                                        <span className="block text-sm font-bold" style={{ color: theme?.text || 'white' }}>{mangaStats.meanScore > 0 ? mangaStats.meanScore.toFixed(1) : 'N/A'}</span>
                                        <span className="block text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Mean</span>
                                    </div>
                                    <div className="text-center">
                                        <span className="block text-sm font-bold" style={{ color: theme?.text || 'white' }}>{mangaStats.completed}</span>
                                        <span className="block text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Completed</span>
                                    </div>
                                    <div className="text-center">
                                        <span className="block text-sm font-bold" style={{ color: theme?.text || 'white' }}>{mangaStats.dropped}</span>
                                        <span className="block text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Dropped</span>
                                    </div>
                                    <div className="text-center">
                                        <span className="block text-sm font-bold" style={{ color: theme?.text || 'white' }}>{mangaStats.paused}</span>
                                        <span className="block text-[8px] uppercase opacity-60" style={{ color: theme?.text || 'white' }}>Paused</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col justify-center items-center text-center" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                                <h3 className="text-xs font-bold mb-2 w-full text-left whitespace-nowrap" style={{ color: theme?.text || 'white' }}>
                                    {isMangaMode ? 'Reading Equivalency' : 'Time Equivalency'}
                                </h3>
                                <div className="flex-1 flex flex-col justify-center items-center px-2">
                                    <span className="text-sm font-black leading-tight" style={{ color: theme?.accent || '#e25656' }}>{activeEquivalency}</span>
                                </div>
                            </div>
                        )}

                        {/* Hottest Take */}
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <h3 className="text-xs font-bold mb-3 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Hottest Take</h3>
                            {hottestTake ? (
                                <div className="flex items-center gap-3 flex-1">
                                    <ResilientImage src={hottestTake.media.coverImage.medium} className="w-16 h-24 rounded-md object-cover shadow-md shrink-0" />
                                    <div className="flex-1 flex flex-col justify-center min-w-0">
                                        <p className="text-sm font-black line-clamp-2 mb-2" style={{ color: theme?.text || 'white' }}>{hottestTake.media.title.english || hottestTake.media.title.romaji}</p>
                                        <div className="flex gap-4">
                                            <div>
                                                <p className="text-[10px] uppercase opacity-60 font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>You</p>
                                                <p className="text-lg font-black whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{hottestTake.userScore}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] uppercase opacity-60 font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>AniList</p>
                                                <p className="text-lg font-black whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{hottestTake.averageScore}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] uppercase opacity-60 font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Diff</p>
                                                <p className="text-lg font-black whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{hottestTake.diff > 0 ? '+' : ''}{hottestTake.diff.toFixed(1)}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex-1 flex items-center justify-center">
                                    <p className="text-sm opacity-60" style={{ color: theme?.text || 'white' }}>N/A</p>
                                </div>
                            )}
                        </div>

                        {/* First Last */}
                        <div className="flex flex-col gap-2 min-h-0">
                            <h3 className="text-xs font-bold shrink-0 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>First & Last</h3>
                            <div className="flex gap-2 flex-1 min-h-0">
                                <div className="flex-1 backdrop-blur-sm rounded-xl border overflow-hidden relative min-h-0" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                                    <span className="absolute top-1 left-0 w-full text-center text-[10px] font-bold z-10 bg-black/50 py-0.5" style={{ color: 'white' }}>First</span>
                                    {firstEntry && <ResilientImage src={firstEntry.media.coverImage.large} className="w-full h-full object-cover" />}
                                    {firstEntry && isBalancedMode && stats.totalAnime > 0 && mangaStats.totalManga > 0 && (
                                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-black uppercase tracking-wider text-white">
                                            {firstEntry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                        </span>
                                    )}
                                </div>
                                <div className="flex-1 backdrop-blur-sm rounded-xl border overflow-hidden relative min-h-0" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                                    <span className="absolute top-1 left-0 w-full text-center text-[10px] font-bold z-10 bg-black/50 py-0.5" style={{ color: 'white' }}>Last</span>
                                    {lastEntry && <ResilientImage src={lastEntry.media.coverImage.large} className="w-full h-full object-cover" />}
                                    {lastEntry && isBalancedMode && stats.totalAnime > 0 && mangaStats.totalManga > 0 && (
                                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-black uppercase tracking-wider text-white">
                                            {lastEntry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Row: Monthly Activity & Score Distribution */}
                    <div className="flex gap-4 flex-1">
                        {/* Monthly Activity */}
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex-1 flex flex-col relative" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <h3 className="text-xs font-bold mb-2 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Monthly Activity</h3>
                            <div className="flex-1 relative flex items-end pt-2 pb-2 px-4 ml-6">
                                <div className="absolute left-[-24px] top-2 bottom-2 flex flex-col justify-between text-[8px] font-bold opacity-60 text-right" style={{ color: theme?.text || 'white' }}>
                                    <span>{maxMonthly}</span>
                                    <span>{Math.round(maxMonthly / 2)}</span>
                                    <span>0</span>
                                </div>
                                <div className="absolute inset-0 top-2 bottom-2 left-4 right-4 flex flex-col justify-between pointer-events-none opacity-10">
                                    <div className="w-full h-px bg-current"></div>
                                    <div className="w-full h-px bg-current"></div>
                                    <div className="w-full h-px bg-current"></div>
                                </div>
                                <svg viewBox="0 0 100 100" className="absolute inset-0 top-2 bottom-2 left-4 right-4 w-[calc(100%-2rem)] h-[calc(100%-1rem)] overflow-visible" preserveAspectRatio="none">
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
                            </div>
                            <div className="h-5 shrink-0 px-4 ml-6 text-[10px] font-bold uppercase opacity-60 flex items-center" style={{ color: theme?.text || 'white' }}>
                                <div className="relative w-full h-full">
                                    {[
                                        { label: 'JAN', idx: 0, align: 'left-0' },
                                        { label: null, idx: 1 },
                                        { label: 'MAR', idx: 2 },
                                        { label: null, idx: 3 },
                                        { label: 'MAY', idx: 4 },
                                        { label: null, idx: 5 },
                                        { label: null, idx: 6 },
                                        { label: 'AUG', idx: 7 },
                                        { label: null, idx: 8 },
                                        { label: 'OCT', idx: 9 },
                                        { label: null, idx: 10 },
                                        { label: 'DEC', idx: 11, align: 'right-0' },
                                    ].map((m) =>
                                        m.label ? (
                                            <span
                                                key={m.idx}
                                                className={`absolute top-1/2 -translate-y-1/2 leading-none whitespace-nowrap ${m.align ? m.align : '-translate-x-1/2'}`}
                                                style={m.align ? undefined : { left: `${(m.idx / 11) * 100}%` }}
                                            >
                                                {m.label}
                                            </span>
                                        ) : (
                                            <span
                                                key={m.idx}
                                                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-1 h-1 shrink-0 rounded-full bg-current"
                                                style={{ left: `${(m.idx / 11) * 100}%` }}
                                            />
                                        )
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Score Distribution */}
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex-1 flex flex-col relative" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <div className="flex justify-between items-center mb-2">
                                <div className="flex flex-col gap-1">
                                    <h3 className="text-xs font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Score Distribution</h3>
                                    <div className="flex gap-2 items-center text-[8px] font-bold uppercase tracking-wider opacity-60" style={{ color: theme?.text || 'white' }}>
                                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-sm" style={{ backgroundColor: theme?.accent || '#e25656' }}></div> You</span>
                                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-sm" style={{ backgroundColor: theme?.text || 'white', opacity: 0.2 }}></div> AniList</span>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1 items-end">
                                    <div className="text-[10px] font-bold opacity-60 px-2 py-0.5 rounded" style={{ backgroundColor: `${theme?.text || 'white'}20`, color: theme?.text || 'white' }}>You: <span style={{ color: theme?.accent || '#e25656' }}>{activeAvgScore}</span></div>
                                    <div className="text-[10px] font-bold opacity-60 px-2 py-0.5 rounded" style={{ backgroundColor: `${theme?.text || 'white'}20`, color: theme?.text || 'white' }}>AL: <span style={{ color: theme?.text || 'white', opacity: 0.8 }}>{(() => {
                                        if (!activeAlAvgScore) return 0;
                                        if (stats.userScoreFormat === 'POINT_10_DECIMAL' || stats.userScoreFormat === 'POINT_10') return parseFloat((activeAlAvgScore / 10).toFixed(2));
                                        if (stats.userScoreFormat === 'POINT_5') return parseFloat((activeAlAvgScore / 20).toFixed(2));
                                        if (stats.userScoreFormat === 'POINT_3') return parseFloat(((activeAlAvgScore / 100) * 3).toFixed(2));
                                        return activeAlAvgScore;
                                    })()}</span></div>
                                </div>
                            </div>
                            <div className="flex-1 relative flex items-end pt-2 pb-2 px-1 ml-6 mt-1">
                                <div className="absolute left-[-24px] top-2 bottom-2 flex flex-col justify-between text-[8px] font-bold opacity-60 text-right" style={{ color: theme?.text || 'white' }}>
                                    <span>{maxScoreDistVal}</span>
                                    <span>{Math.round(maxScoreDistVal / 2)}</span>
                                    <span>0</span>
                                </div>
                                <div className="absolute inset-0 top-2 bottom-2 left-1 right-1 flex flex-col justify-between pointer-events-none opacity-10">
                                    <div className="w-full h-px bg-current"></div>
                                    <div className="w-full h-px bg-current"></div>
                                    <div className="w-full h-px bg-current"></div>
                                </div>
                                <div className="flex-1 flex items-end justify-between gap-1 w-full h-full relative z-10">
                                    {[1,2,3,4,5,6,7,8,9,10].map(score => {
                                        const count = activeScoreDist[score] || 0;
                                        const anilistCount = activeAlScoreDist[score] || 0;
                                        const height1 = maxScoreDistVal > 0 ? Math.max((count / maxScoreDistVal) * 100, 2) : 2;
                                        const height2 = maxScoreDistVal > 0 ? Math.max((anilistCount / maxScoreDistVal) * 100, 2) : 2;
                                        return (
                                            <div key={score} className="flex flex-col items-center flex-1 min-w-0 gap-1 h-full">
                                                <div className="w-full relative h-full flex items-end justify-center gap-[1px]">
                                                    <div className="flex-1 min-w-0 rounded-t-sm transition-opacity" style={{ height: `${height1}%`, backgroundColor: theme?.accent || '#e25656', opacity: 0.9 }}></div>
                                                    <div className="flex-1 min-w-0 rounded-t-sm transition-opacity" style={{ height: `${height2}%`, backgroundColor: theme?.text || 'white', opacity: 0.2 }}></div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="h-5 shrink-0 px-1 ml-6 flex justify-between gap-1 text-[8px] font-bold opacity-60 items-center" style={{ color: theme?.text || 'white' }}>
                                {[1,2,3,4,5,6,7,8,9,10].map(score => (
                                    <span key={score} className="flex-1 min-w-0 text-center">{score}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="col-span-3 flex flex-col gap-6">
                    {/* Primary Media Stats Card */}
                    {showMangaPanelOnRight ? (
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <h3 className="text-xs font-bold mb-2 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Manga Stats</h3>
                            <div className="flex-1 flex flex-col justify-center items-center">
                                <span className="text-4xl font-black whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{mangaStats.chaptersRead.toLocaleString()}</span>
                                <span className="text-[10px] font-bold uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Chapters Read</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 mt-2">
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{mangaStats.totalManga}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Total</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{mangaStats.volumesRead}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Volumes</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{mangaStats.meanScore > 0 ? mangaStats.meanScore.toFixed(1) : 'N/A'}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Mean</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{mangaStats.completed}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Completed</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{mangaStats.dropped}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Dropped</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{mangaStats.paused}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Paused</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <h3 className="text-xs font-bold mb-2 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Anime Stats</h3>
                            <div className="flex-1 flex flex-col justify-center items-center">
                                <span className="text-4xl font-black whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{(stats.totalMinutes / 1440).toFixed(1)}</span>
                                <span className="text-[10px] font-bold uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Days Watched</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 mt-2">
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{stats.totalAnime}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Total</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{stats.animeStats.epsWatched}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Episodes</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>{stats.animeStats.meanScore > 0 ? stats.animeStats.meanScore.toFixed(1) : 'N/A'}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Mean</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{stats.animeStats.completed}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Completed</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{stats.animeStats.dropped}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Dropped</span>
                                </div>
                                <div className="text-center">
                                    <span className="block text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{stats.animeStats.paused}</span>
                                    <span className="block text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Paused</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Unique Stats */}
                    <div className="flex gap-2 justify-between">
                        <div className="backdrop-blur-sm rounded-2xl p-3 border flex flex-col items-center flex-1 min-w-0" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <span className="text-[10px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Top Format</span>
                            <span className="text-xl font-black truncate w-full text-center whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{formatMediaFormat(activeFormats?.[0]?.name)}</span>
                            <span className="text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{showMangaPanelOnRight ? 'Most Read' : 'Most Watched'}</span>
                        </div>
                        <div className="backdrop-blur-sm rounded-2xl p-3 border flex flex-col items-center flex-1 min-w-0" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <span className="text-[10px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Avg Length</span>
                            <span className="text-xl font-black truncate w-full text-center whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{avgLengthValue}</span>
                            <span className="text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{avgLengthUnit}</span>
                        </div>
                        <div className="backdrop-blur-sm rounded-2xl p-3 border flex flex-col items-center flex-1 min-w-0" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            <span className="text-[10px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Std Dev</span>
                            <span className="text-xl font-black truncate w-full text-center whitespace-nowrap" style={{ color: theme?.accent || '#e25656' }}>
                                {activeAvgScore > 0 || activeStdDev > 0
                                    ? (stats.userScoreFormat === 'POINT_100'
                                        ? activeStdDev.toFixed(1)
                                        : activeStdDev.toFixed(2))
                                    : 'N/A'}
                            </span>
                            <span className="text-[8px] uppercase opacity-60 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Score Spread</span>
                        </div>
                    </div>

                    {/* Top 6-10 */}
                    <div>
                        <h3 className="text-sm font-bold mb-3 whitespace-nowrap" style={{ color: theme?.text || 'white' }}>{topContSectionTitle}</h3>
                        <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex items-end gap-3 h-32" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                            {topEntries.length > 5 ? topEntries.slice(5, 10).map((entry, i) => (
                                <div key={entry.media.id} className="relative flex-1 flex flex-col items-center h-full min-h-0">
                                    <span className="text-sm font-black mb-1 leading-none shrink-0" style={{ color: theme?.accent || '#e25656' }}>{i + 6}</span>
                                    <div className="w-full flex-1 min-h-0 overflow-hidden rounded-lg shadow-md relative">
                                        <ResilientImage src={entry.media.coverImage.large} alt="" className="w-full h-full object-cover block" />
                                        {hasMixedTopEntries && (
                                            <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-[7px] font-black uppercase text-white">
                                                {entry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )) : (
                                <div className="w-full h-full flex items-center justify-center text-xs opacity-60">Not enough entries</div>
                            )}
                        </div>
                    </div>

                    {/* Media Diet Radar */}
                    <div className="backdrop-blur-sm rounded-2xl p-4 border shadow-lg flex flex-col items-center justify-center relative flex-1" style={{ backgroundColor: theme?.cardBg || '#152238', borderColor: theme?.border || `${theme?.text || 'white'}10` }}>
                        <div className="absolute top-4 left-4 right-4 flex justify-between items-center">
                            <div className="flex flex-col gap-1">
                                <h3 className="text-sm font-bold whitespace-nowrap" style={{ color: theme?.text || 'white' }}>Media Diet</h3>
                                <div className="flex gap-2 items-center text-[8px] font-bold uppercase tracking-wider opacity-60" style={{ color: theme?.text || 'white' }}>
                                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-sm" style={{ backgroundColor: theme?.accent || '#e25656' }}></div> You</span>
                                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-sm" style={{ backgroundColor: theme?.text || 'white', opacity: 0.2 }}></div> Community</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className="w-full h-full relative flex items-center justify-center mt-6 mb-4">
                            <svg viewBox="-10 -10 120 120" className="w-full h-full overflow-visible">
                                {[10, 20, 30, 40].map((r) => (
                                    <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={`${theme?.text || 'white'}1a`} strokeWidth="0.25" />
                                ))}
                                
                                {radarGenres.map((_, i) => {
                                    const angle = (Math.PI * 2 * i) / radarGenres.length - Math.PI / 2;
                                    const x2 = 50 + 40 * Math.cos(angle);
                                    const y2 = 50 + 40 * Math.sin(angle);
                                    return (
                                        <line key={i} x1="50" y1="50" x2={x2} y2={y2} stroke={`${theme?.text || 'white'}1a`} strokeWidth="0.25" />
                                    );
                                })}

                                {radarGenres.length > 2 ? (
                                    <>
                                        <defs>
                                            <mask id="community-mask">
                                                <rect x="-10" y="-10" width="120" height="120" fill="white" />
                                                <polygon points={anilistRadarPoints} fill="black" />
                                            </mask>
                                        </defs>
                                        <polygon points={anilistRadarPoints} fill={`${theme?.text || 'white'}1a`} stroke={`${theme?.text || 'white'}40`} strokeWidth="0.5" />
                                        <polygon points={radarPoints} fill={`${theme?.accent || '#e25656'}4d`} mask="url(#community-mask)" />
                                        <polygon points={radarPoints} fill="none" stroke={theme?.accent || '#e25656'} strokeWidth="0.75" />
                                    </>
                                ) : (
                                    <circle cx="50" cy="50" r="40" fill={`${theme?.accent || '#e25656'}4d`} stroke={theme?.accent || '#e25656'} strokeWidth="0.75" />
                                )}

                                {radarGenres.map((g, i) => {
                                    const angle = (Math.PI * 2 * i) / radarGenres.length - Math.PI / 2;
                                    const radius = 48;
                                    const x = 50 + radius * Math.cos(angle);
                                    const y = 50 + radius * Math.sin(angle);
                                    return (
                                        <text key={g.name} x={x} y={y} fill={theme?.text || 'white'} opacity="0.8" fontSize="4" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">
                                            {g.abbr}
                                        </text>
                                    );
                                })}
                            </svg>
                        </div>

                        <div className="flex gap-4 text-[10px] font-bold mt-2">
                            <span className="flex items-center gap-2 opacity-90" style={{ color: theme?.accent || '#e25656' }}>
                                <span className="w-4 h-0.5 rounded-full" style={{ backgroundColor: theme?.accent || '#e25656' }}></span> {year === 'all' ? 'All Time' : year}
                            </span>
                            <span className="flex items-center gap-2 opacity-60" style={{ color: theme?.text || 'white' }}>
                                <span className="w-4 h-0.5 rounded-full" style={{ backgroundColor: `${theme?.text || 'white'}80` }}></span> Community Diet
                            </span>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Template2025;
