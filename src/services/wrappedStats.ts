
import { MediaListEntry, Activity, AnilistUser } from './anilist';

export type WrappedFocusMode = 'balanced' | 'anime' | 'manga';
export type WrappedContentMode = 'all' | 'sfw' | 'nsfw';

export interface QuickFocusInsights {
    completionRate: number;
    peakMonthLabel: string;
    inProgressCount: number;
    repeatCount: number;
    scoreRangeLabel: string;
    topTierCount: number;
    ratedRate: number;
    genreVarietyPct: number;
}

export interface MediaFocusStats {
    totalTitles: number;
    completedCount: number;
    droppedCount: number;
    pausedCount: number;
    primaryProgress: number; // episodes for anime/balanced, chapters for manga
    secondaryProgress: number; // minutes for anime/balanced, volumes for manga
    avgScore: number;
    scoreStdDev: number;
    anilistAvgScore: number;
    topGenres: { name: string; count: number; timeWatched: number; percentage: number; communityPercentage: number; userAvgScore: number; anilistAvgScore: number }[];
    topTags: { name: string; count: number; percentage: number }[];
    topStudios: { name: string; count: number }[];
    topFormats: { name: string; count: number }[];
    topEntries: MediaListEntry[];
    monthlyData: number[];
    scoreDistribution: Record<number, number>;
    anilistScoreDistribution: Record<number, number>;
    hottestTake: { media: MediaListEntry['media'], diff: number, userScore: number, averageScore: number } | null;
    firstEntry: MediaListEntry | null;
    lastEntry: MediaListEntry | null;
    longestEntry: MediaListEntry | null;
    oldestEntry: MediaListEntry | null;
    personaTitle: string;
    equivalencyText: string;
    degeneracy: { score: number; title: string };
    quickInsights: QuickFocusInsights;
}

export interface WrappedStatsCore {
    totalAnime: number;
    totalEpisodes: number;
    totalMinutes: number;
    totalDays: string;
    avgScore: number;
    scoreStdDev: number;
    userScoreFormat: string;
    degeneracy: { score: number; title: string };
    timeEquivalency: string;
    topGenres: { name: string; count: number; timeWatched: number; percentage: number; communityPercentage: number; userAvgScore: number; anilistAvgScore: number }[];
    communityDistribution?: Record<string, number>;
    topTags: { name: string; count: number; percentage: number }[];
    topStudios: { name: string; count: number }[];
    topFormats: { name: string; count: number }[];
    topAnime: MediaListEntry[];
    topManga: MediaListEntry[];
    monthlyData: number[];
    scoreDistribution: Record<number, number>;
    anilistScoreDistribution: Record<number, number>;
    anilistAvgScore: number;
    personaTitle: string;
    animeStats: {
        epsWatched: number;
        completed: number;
        dropped: number;
        paused: number;
        meanScore: number;
    };
    mangaStats: {
        totalManga: number;
        chaptersRead: number;
        volumesRead: number;
        completed: number;
        dropped: number;
        paused: number;
        meanScore: number;
    };
    hottestTake: { media: MediaListEntry['media'], diff: number, userScore: number, averageScore: number } | null;
    firstWatched: MediaListEntry | null;
    lastWatched: MediaListEntry | null;
    longestAnime: MediaListEntry | null;
    oldestAnime: MediaListEntry | null;
    isQuickMode?: boolean;
    socialStats: {
        mostActiveDay: string;
        statusPosts: number;
        messagesReceived: number;
        listActivityCount: number;
        totalLikes: number;
        biggestFan: { name: string; count: number } | null;
    };
    contentMode?: WrappedContentMode;
    modeStats: {
        balanced: MediaFocusStats;
        anime: MediaFocusStats;
        manga: MediaFocusStats;
    };
}

export interface WrappedStats extends WrappedStatsCore {
    contentStats?: Record<WrappedContentMode, WrappedStatsCore>;
}

const DEGENERACY_WEIGHTS: Record<string, number> = {
    'Hentai': 100,
    'Ecchi': 50,
    'Gore': 10,
    'Large Breasts': 40,
    'Flat Chest': 40,
    'Nudity': 30,
    'Incest': 80,
    'Yaoi': 40,
    'Yuri': 40,
    'Boys\' Love': 40,
    'Girls\' Love': 40,
    'Harem': 20,
    'Reverse Harem': 20,
    'Panties': 30,
    'Tentacles': 80,
    'Mind Break': 60,
    'Ahegao': 80,
    'BDSM': 60,
    'Slice of Life': -10,
    'Kids': -30,
    'Iyashikei': -20,
    'Educational': -30,
    'Family': -20,
    'CGDCT': -10,
};

const toScore100 = (score: number, scoreFormat: string): number => {
    if (scoreFormat === 'POINT_100') return score;
    if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') return score * 10;
    if (scoreFormat === 'POINT_5') return score * 20;
    if (scoreFormat === 'POINT_3') {
        if (score === 1) return 33;
        if (score === 2) return 66;
        if (score === 3) return 100;
    }
    return score;
};

const getFallbackAnimeDuration = (format?: string): number => {
    const fmt = (format || '').toUpperCase();
    if (fmt === 'MOVIE') return 110;
    if (fmt === 'OVA' || fmt === 'SPECIAL') return 25;
    if (fmt === 'MUSIC') return 4;
    if (fmt === 'TV_SHORT') return 8;
    return 24;
};

const getAnimeEpisodeDuration = (
    duration: number | undefined | null,
    format: string | undefined,
    useFormatFallback: boolean
): number => {
    if (duration && duration > 0) return duration;
    return useFormatFallback ? getFallbackAnimeDuration(format) : 0;
};

const convertAnilistStdDev = (rawAnilistStdDev: number, scoreFormat: string): number => {
    if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') {
        return parseFloat((rawAnilistStdDev / 10).toFixed(2));
    }
    if (scoreFormat === 'POINT_5') {
        return parseFloat((rawAnilistStdDev / 20).toFixed(2));
    }
    if (scoreFormat === 'POINT_3') {
        return parseFloat(((rawAnilistStdDev / 100) * 3).toFixed(2));
    }
    return parseFloat(rawAnilistStdDev.toFixed(1));
};

const computeDegeneracy = (
    genreMap: Record<string, { count: number }>,
    tagMap: Record<string, number>,
    divisor: number
): { score: number; title: string } => {
    let degeneracyScore = 0;
    Object.entries(genreMap).forEach(([name, data]) => {
        if (DEGENERACY_WEIGHTS[name]) degeneracyScore += DEGENERACY_WEIGHTS[name] * data.count;
    });
    Object.entries(tagMap).forEach(([name, count]) => {
        if (DEGENERACY_WEIGHTS[name]) degeneracyScore += DEGENERACY_WEIGHTS[name] * count;
    });

    const normalized = degeneracyScore / Math.max(1, divisor);

    let title = 'Neutral';
    if (normalized > 15) title = 'Absolute Degenerate';
    else if (normalized > 5) title = 'Cultured';
    else if (normalized > 1) title = 'Mildly Lewd';
    else if (normalized < -5) title = 'Pure Soul';
    else if (normalized < -1) title = 'Innocent';

    return { score: degeneracyScore, title };
};

const getAnimeTimeEquivalency = (totalMinutes: number): string => {
    const hours = totalMinutes / 60;
    if (hours > 17520) return `You spent over two years' worth of time watching anime.`;
    if (hours > 8760) return `You spent over a year's worth of time watching anime.`;
    if (hours > 5000) return `You could have earned a bachelor's degree in this time.`;
    if (hours > 3240) return `You could have walked across the entire United States in this time.`;
    if (hours > 2000) return `You could have mastered a complex musical instrument.`;
    if (hours > 1000) return `You could have learned a new language to fluency.`;
    if (hours > 500) return `You could have earned a private pilot's license.`;
    if (hours > 300) return `You could have walked from Paris to Berlin.`;
    if (hours > 200) return `You could have read the entire Harry Potter series ${Math.floor(hours / 60)} times.`;
    if (hours > 100) return `You could have watched every episode of Game of Thrones ${Math.floor(hours / 70)} times.`;
    if (hours > 72) return `You could have flown to the moon and back ${Math.floor(hours / 72)} times.`;
    if (hours > 48) return `You could have run ${Math.floor(hours / 4)} marathons.`;
    if (hours > 24) return `You could have driven across the country.`;
    if (hours > 11.4) return `You could have watched the Lord of the Rings extended trilogy ${Math.floor(hours / 11.4)} times.`;
    if (hours > 5) return `You could have flown from New York to London.`;
    if (hours > 0) return `You could have watched ${Math.floor(hours / 2)} full movies.`;
    return `You didn't spend much time watching anime this year!`;
};

const getMangaReadingEquivalency = (totalChapters: number, totalVolumes: number): string => {
    const estHours = Math.round((totalChapters * 5) / 60);
    const estVolumes = totalVolumes > 0 ? totalVolumes : Math.max(1, Math.round(totalChapters / 10));
    if (totalChapters > 10000) return `You read over 10,000 chapters — an entire personal manga library.`;
    if (totalChapters > 5000) return `You read roughly ${estVolumes.toLocaleString()} tankobon volumes worth of manga.`;
    if (totalChapters > 1000) return `You spent roughly ${estHours.toLocaleString()} hours immersed in manga panels.`;
    if (totalChapters > 300) return `You read the equivalent of ${estVolumes.toLocaleString()} full manga volumes.`;
    if (totalChapters > 100) return `You read enough chapters to keep up with multiple weekly series.`;
    if (totalChapters > 0) return `You spent roughly ${Math.max(1, estHours)} hours turning pages this period.`;
    return `You didn't spend much time reading manga this year!`;
};

const getAnimePersonaTitle = (totalAnime: number, year: number | 'all', mainGenre?: string): string => {
    if (totalAnime > 100 && year !== 'all') return "The Binge Machine";
    if (totalAnime > 500) return "The Otaku Legend";
    if (mainGenre === 'Action') return "The Adrenaline Junkie";
    if (mainGenre === 'Romance') return "The Hopeless Romantic";
    if (mainGenre === 'Fantasy') return "The Isekai Traveler";
    if (mainGenre === 'Slice of Life') return "The Chill Vibes";
    if (mainGenre === 'Drama') return "The Emotional Wreck";
    if (mainGenre === 'Comedy') return "The Laugh Track";
    if (mainGenre === 'Sci-Fi') return "The Futurist";
    if (mainGenre === 'Mystery') return "The Detective";
    if (mainGenre === 'Horror') return "The Fearless";
    if (mainGenre === 'Psychological') return "The Mind Gamer";
    if (mainGenre === 'Sports') return "The MVP";
    return "The Anime Fan";
};

const getMangaPersonaTitle = (totalManga: number, year: number | 'all', mainGenre?: string): string => {
    if (totalManga > 100 && year !== 'all') return "The Binge Reader";
    if (totalManga > 500) return "The Manga Archivist";
    if (mainGenre === 'Action') return "The Panel Fighter";
    if (mainGenre === 'Romance') return "The Hopeless Romantic";
    if (mainGenre === 'Fantasy') return "The Isekai Reader";
    if (mainGenre === 'Slice of Life') return "The Cozy Reader";
    if (mainGenre === 'Drama') return "The Story Seeker";
    if (mainGenre === 'Comedy') return "The Gag Collector";
    if (mainGenre === 'Sci-Fi') return "The Cyberpunk Reader";
    if (mainGenre === 'Mystery') return "The Page Detective";
    if (mainGenre === 'Horror') return "The Midnight Reader";
    if (mainGenre === 'Psychological') return "The Mind Reader";
    if (mainGenre === 'Sports') return "The Ace Striker";
    return "The Manga Fan";
};

const getBalancedPersonaTitle = (
    totalAnime: number,
    totalManga: number,
    year: number | 'all',
    mainGenre?: string
): string => {
    if (totalAnime === 0 && totalManga > 0) return getMangaPersonaTitle(totalManga, year, mainGenre);
    if (totalAnime > 0 && totalManga > 0 && totalManga >= totalAnime * 1.5) {
        return getMangaPersonaTitle(totalManga, year, mainGenre);
    }
    return getAnimePersonaTitle(totalAnime, year, mainGenre);
};

export const processStats = (
    entries: MediaListEntry[],
    year: number | 'all',
    scoreFormat: string = 'POINT_100',
    activities: Activity[] = [],
    username: string = '',
    communityDistribution?: Record<string, number>,
    userStatistics?: AnilistUser['statistics'],
    quickMode: boolean = false
): WrappedStats => {
    // 1. Deduplicate entries by media.id (prevents custom lists from double-counting the same title)
    const dedupMap = new Map<number, MediaListEntry>();
    for (const entry of entries) {
        const mediaId = entry?.media?.id;
        if (mediaId === undefined) continue;
        const existing = dedupMap.get(mediaId);
        if (!existing) {
            dedupMap.set(mediaId, entry);
        } else {
            const existingRank = (existing.status !== 'PLANNING' ? 2 : 0) + (existing.progress > 0 ? 1 : 0);
            const currentRank = (entry.status !== 'PLANNING' ? 2 : 0) + (entry.progress > 0 ? 1 : 0);
            if (currentRank > existingRank || (currentRank === existingRank && (entry.score || 0) > (existing.score || 0))) {
                dedupMap.set(mediaId, entry);
            }
        }
    }
    const dedupedEntries = Array.from(dedupMap.values());

    const isAdultEntry = (entry: MediaListEntry): boolean =>
        Boolean(entry?.media?.isAdult) || Boolean(entry?.media?.genres?.includes('Hentai'));

    const computeStatsCore = (contentMode: WrappedContentMode): WrappedStatsCore => {
        const scopedEntries = contentMode === 'all'
            ? dedupedEntries
            : dedupedEntries.filter(e => (contentMode === 'nsfw' ? isAdultEntry(e) : !isAdultEntry(e)));

        const listedAnimeIds = new Set<number>();
        const listedMangaIds = new Set<number>();
        const scopedMediaIds = new Set<number>();
        const mediaById = new Map<number, MediaListEntry['media']>();
        scopedEntries.forEach(e => {
            scopedMediaIds.add(e.media.id);
            mediaById.set(e.media.id, e.media);
            if (e.media.type === 'ANIME') listedAnimeIds.add(e.media.id);
            else if (e.media.type === 'MANGA') listedMangaIds.add(e.media.id);
        });

        let filtered = scopedEntries;
        let filteredActivities = quickMode
            ? []
            : (contentMode === 'all'
                ? activities
                : activities.filter(a => (a.type !== 'ANIME_LIST' && a.type !== 'MANGA_LIST') || (a.media?.id !== undefined && scopedMediaIds.has(a.media.id))));
        const completedActivityMediaIds = new Set<number>();

        if (year !== 'all') {
            if (!quickMode) {
                filteredActivities = filteredActivities.filter(a => {
                    const activityYear = new Date(a.createdAt * 1000).getFullYear();
                    return activityYear === year;
                });
            }

            const activeMediaIds = new Set<number>();
            filteredActivities.forEach(a => {
                const status = (a.status || '').toLowerCase();
                if (a.media?.id !== undefined && !status.includes('plans to')) {
                    activeMediaIds.add(a.media.id);
                    if (status === 'completed') {
                        completedActivityMediaIds.add(a.media.id);
                    }
                }
            });

            filtered = scopedEntries.filter(e => {
                const completedInYear = e.completedAt?.year === year;
                const startedInYear = e.startedAt?.year === year;
                if (completedInYear || startedInYear) return true;
                if (quickMode) {
                    // Include incomplete/paused/dropped entries updated in the target year (even if started earlier),
                    // while keeping entries completed in other years excluded.
                    const updatedInYear = e.updatedAt ? new Date(e.updatedAt * 1000).getFullYear() === year : false;
                    return !e.completedAt?.year && updatedInYear && (e.progress || 0) > 0;
                }
                return activeMediaIds.has(e.media.id);
            });
        }

    // Exclude unwatched PLANNING entries from active statistics (matching AniList profile counts)
    const isWatchedEntry = (e: MediaListEntry) =>
        e.status !== 'PLANNING' || (e.progress || 0) > 0 || (e.progressVolumes || 0) > 0;

    const watchedFiltered = filtered.filter(isWatchedEntry);
    const animeEntries = watchedFiltered.filter(e => e.media.type === 'ANIME');
    const mangaEntries = watchedFiltered.filter(e => e.media.type === 'MANGA');

    const GLOBAL_GENRE_DISTRIBUTION: Record<string, number> = communityDistribution || {
        'Action': 17.18,
        'Comedy': 14.28,
        'Adventure': 12.96,
        'Fantasy': 12.43,
        'Drama': 11.29,
        'Supernatural': 7.57,
        'Romance': 4.98,
        'Slice of Life': 4.26,
        'Sci-Fi': 3.58,
        'Mystery': 2.66,
        'Psychological': 2.17,
        'Ecchi': 1.75,
        'Sports': 1.59,
        'Thriller': 1.08,
        'Horror': 0.74,
        'Mecha': 0.67,
        'Music': 0.5,
        'Mahou Shoujo': 0.23,
        'Hentai': 0.09
    };

    // Activity timestamp maps per media type
    const earliestAnimeActMs = new Map<number, number>();
    const latestAnimeActMs = new Map<number, number>();
    const earliestMangaActMs = new Map<number, number>();
    const latestMangaActMs = new Map<number, number>();
    const earliestCombinedActMs = new Map<number, number>();
    const latestCombinedActMs = new Map<number, number>();

    filteredActivities.forEach(a => {
        if (a.media?.id === undefined) return;
        const status = (a.status || '').toLowerCase();
        if (status.includes('plans to') || status.includes('paused') || status.includes('dropped')) return;
        const ts = a.createdAt * 1000;

        if (a.type === 'ANIME_LIST') {
            const isWatchSignal =
                status.includes('watched') ||
                status.includes('rewatched') ||
                status === 'completed' ||
                (!status && !!a.progress);
            if (!isWatchSignal) return;

            const pe = earliestAnimeActMs.get(a.media.id);
            if (pe === undefined || ts < pe) earliestAnimeActMs.set(a.media.id, ts);
            const pl = latestAnimeActMs.get(a.media.id);
            if (pl === undefined || ts > pl) latestAnimeActMs.set(a.media.id, ts);

            const ce = earliestCombinedActMs.get(a.media.id);
            if (ce === undefined || ts < ce) earliestCombinedActMs.set(a.media.id, ts);
            const cl = latestCombinedActMs.get(a.media.id);
            if (cl === undefined || ts > cl) latestCombinedActMs.set(a.media.id, ts);
        } else if (a.type === 'MANGA_LIST') {
            const isReadSignal =
                status.includes('read') ||
                status.includes('reread') ||
                status === 'completed' ||
                (!status && !!a.progress);
            if (!isReadSignal) return;

            const pe = earliestMangaActMs.get(a.media.id);
            if (pe === undefined || ts < pe) earliestMangaActMs.set(a.media.id, ts);
            const pl = latestMangaActMs.get(a.media.id);
            if (pl === undefined || ts > pl) latestMangaActMs.set(a.media.id, ts);

            const ce = earliestCombinedActMs.get(a.media.id);
            if (ce === undefined || ts < ce) earliestCombinedActMs.set(a.media.id, ts);
            const cl = latestCombinedActMs.get(a.media.id);
            if (cl === undefined || ts > cl) latestCombinedActMs.set(a.media.id, ts);
        }
    });

    const fuzzyDateToMs = (
        d: { year?: number; month?: number; day?: number } | undefined,
        boundary: 'start' | 'end'
    ): number | null => {
        if (!d?.year) return null;
        if (year !== 'all' && d.year !== year) return null;
        const month = d.month && d.month >= 1 && d.month <= 12
            ? d.month
            : (boundary === 'start' ? 1 : 12);
        const day = d.day && d.day >= 1 && d.day <= 31
            ? d.day
            : (boundary === 'start' ? 1 : new Date(d.year, month, 0).getDate());
        return new Date(d.year, month - 1, day, 0, 0, 0, 0).getTime();
    };

    const pickFirstLast = (
        targetEntries: MediaListEntry[],
        earliestActMs: Map<number, number>,
        latestActMs: Map<number, number>,
        lastTargetEntries: MediaListEntry[] = targetEntries
    ) => {
        const getFirstMetrics = (entry: MediaListEntry) => {
            const startedMs = fuzzyDateToMs(entry.startedAt, 'start');
            const completedMs = fuzzyDateToMs(entry.completedAt, 'start');
            const actMs = earliestActMs.get(entry.media.id) ?? null;
            const candidates = [startedMs, actMs, completedMs].filter((v): v is number => v !== null);
            const hasRealDate = candidates.length > 0;
            const primaryMs = hasRealDate ? Math.min(...candidates) : (entry.updatedAt || 0) * 1000;
            const tieMs = actMs ?? (entry.updatedAt || 0) * 1000;
            return { hasRealDate, primaryMs, tieMs };
        };

        const getLastMetrics = (entry: MediaListEntry) => {
            const completedMs = fuzzyDateToMs(entry.completedAt, 'end');
            const startedMs = fuzzyDateToMs(entry.startedAt, 'end');
            const actMs = latestActMs.get(entry.media.id) ?? null;
            const updatedMs = (entry.updatedAt || 0) * 1000;
            if (quickMode) {
                const updatedInScopeMs = (updatedMs > 0 && (year === 'all' || new Date(updatedMs).getFullYear() === year))
                    ? updatedMs
                    : null;
                const primaryMs = completedMs !== null
                    ? completedMs
                    : (updatedInScopeMs ?? startedMs ?? 0);
                return { hasRealDate: primaryMs > 0, primaryMs, tieMs: updatedMs };
            }
            const candidates = [completedMs, startedMs, actMs].filter((v): v is number => v !== null);
            const hasRealDate = candidates.length > 0;
            const primaryMs = hasRealDate ? Math.max(...candidates) : updatedMs;
            const tieMs = actMs ?? updatedMs;
            return { hasRealDate, primaryMs, tieMs };
        };

        const firstEntry = targetEntries.length > 0
            ? [...targetEntries].sort((a, b) => {
                const ma = getFirstMetrics(a);
                const mb = getFirstMetrics(b);
                if (ma.hasRealDate !== mb.hasRealDate) return ma.hasRealDate ? -1 : 1;
                if (ma.primaryMs !== mb.primaryMs) return ma.primaryMs - mb.primaryMs;
                return ma.tieMs - mb.tieMs;
            })[0]
            : null;

        const lastEntry = lastTargetEntries.length > 0
            ? [...lastTargetEntries].sort((a, b) => {
                const ma = getLastMetrics(a);
                const mb = getLastMetrics(b);
                if (ma.hasRealDate !== mb.hasRealDate) return mb.hasRealDate ? 1 : -1;
                if (ma.primaryMs !== mb.primaryMs) return mb.primaryMs - ma.primaryMs;
                return mb.tieMs - ma.tieMs;
            })[0]
            : null;

        return { firstEntry, lastEntry };
    };

    const getCompositeScore = (entry: MediaListEntry) => {
        let baseScore = entry.score;
        if (baseScore === 0) return entry.progress;

        baseScore = toScore100(entry.score, scoreFormat);
        let composite = baseScore;

        if (entry.media.format === 'TV' || entry.media.format === 'MOVIE' || entry.media.format === 'MANGA') composite += 5;
        else if (entry.media.format === 'SPECIAL' || entry.media.format === 'MUSIC' || entry.media.format === 'OVA') composite -= 5;

        if (entry.media.averageScore) {
            composite += (baseScore - entry.media.averageScore) / 2;
        }

        if (entry.repeat && entry.repeat > 0) {
            composite -= 10 * entry.repeat;
        }

        return composite;
    };

    const collectGroupStats = (targetEntries: MediaListEntry[]) => {
        let completed = 0;
        let dropped = 0;
        let paused = 0;
        let inProgressCount = 0;
        let repeatCount = 0;
        let minScore: number | null = null;
        let maxScore: number | null = null;
        let topTierCount = 0;
        let totalScore = 0;
        let scoreCount = 0;
        const scores: number[] = [];

        const scoreDist: Record<number, number> = {};
        const anilistScoreDist: Record<number, number> = {};
        for (let i = 1; i <= 10; i++) {
            scoreDist[i] = 0;
            anilistScoreDist[i] = 0;
        }
        let totalAnilistScore = 0;
        let anilistScoreCount = 0;
        let hottestTake: { media: MediaListEntry['media'], diff: number, userScore: number, averageScore: number } | null = null;

        const genreMap: Record<string, { count: number; timeWatched: number; userTotalScore: number; userScoreCount: number; anilistTotalScore: number; anilistScoreCount: number }> = {};
        const tagMap: Record<string, number> = {};
        const studioMap: Record<string, number> = {};
        const formatMap: Record<string, number> = {};
        const monthlyData = new Array(12).fill(0);

        let longestEntry: MediaListEntry | null = null;
        let oldestEntry: MediaListEntry | null = null;

        targetEntries.forEach(entry => {
            if (entry.status === 'CURRENT') inProgressCount++;
            if (entry.repeat && entry.repeat > 0) repeatCount += entry.repeat;
            const isCompletedForScope =
                entry.status === 'COMPLETED' &&
                (
                    year === 'all' ||
                    entry.completedAt?.year === year ||
                    (!entry.completedAt?.year && (
                        completedActivityMediaIds.has(entry.media.id) ||
                        (quickMode && (
                            entry.startedAt?.year === year ||
                            (entry.updatedAt ? new Date(entry.updatedAt * 1000).getFullYear() === year : false)
                        ))
                    ))
                );

            if (isCompletedForScope) {
                completed++;
                const lenMetric = entry.media.type === 'MANGA'
                    ? (entry.media.chapters || entry.progress || 0)
                    : (entry.media.episodes || entry.progress || 0);
                const prevLen = longestEntry
                    ? (longestEntry.media.type === 'MANGA'
                        ? (longestEntry.media.chapters || longestEntry.progress || 0)
                        : (longestEntry.media.episodes || longestEntry.progress || 0))
                    : -1;
                if (!longestEntry || lenMetric > prevLen) {
                    longestEntry = entry;
                }

                if (entry.media.startDate?.year) {
                    if (!oldestEntry || !oldestEntry.media.startDate?.year || entry.media.startDate.year < oldestEntry.media.startDate.year) {
                        oldestEntry = entry;
                    }
                }
            }
            if (entry.status === 'DROPPED') dropped++;
            if (entry.status === 'PAUSED') paused++;

            if (entry.completedAt?.month && entry.completedAt.month >= 1 && entry.completedAt.month <= 12) {
                if (year === 'all' || entry.completedAt.year === year) {
                    monthlyData[entry.completedAt.month - 1]++;
                }
            }

            if (entry.score > 0) {
                totalScore += entry.score;
                scoreCount++;
                scores.push(entry.score);
                if (minScore === null || entry.score < minScore) minScore = entry.score;
                if (maxScore === null || entry.score > maxScore) maxScore = entry.score;

                const userScore100 = toScore100(entry.score, scoreFormat);
                if (userScore100 >= 90) topTierCount++;
                let bucket = Math.ceil(userScore100 / 10);
                if (bucket < 1) bucket = 1;
                if (bucket > 10) bucket = 10;
                scoreDist[bucket] = (scoreDist[bucket] || 0) + 1;

                if (entry.media.averageScore) {
                    let anilistBucket = Math.ceil(entry.media.averageScore / 10);
                    if (anilistBucket < 1) anilistBucket = 1;
                    if (anilistBucket > 10) anilistBucket = 10;
                    anilistScoreDist[anilistBucket] = (anilistScoreDist[anilistBucket] || 0) + 1;

                    totalAnilistScore += entry.media.averageScore;
                    anilistScoreCount++;

                    const diff = userScore100 - entry.media.averageScore;
                    if (!hottestTake || Math.abs(diff) > Math.abs(hottestTake.diff)) {
                        hottestTake = { media: entry.media, diff, userScore: userScore100, averageScore: entry.media.averageScore };
                    }
                }
            }

            if (entry.media.genres && Array.isArray(entry.media.genres)) {
                const repeatCount = entry.repeat || 0;
                let entryTime = 0;
                if (entry.media.type === 'MANGA') {
                    const totalChaps = (entry.progress || entry.media.chapters || 0) + repeatCount * (entry.media.chapters || entry.progress || 0);
                    entryTime = Math.max(1, totalChaps) * 5;
                } else {
                    const totalEps = (entry.progress || entry.media.episodes || 0) + repeatCount * (entry.media.episodes || entry.progress || 0);
                    const duration = getAnimeEpisodeDuration(entry.media.duration, entry.media.format, true);
                    entryTime = totalEps * duration;
                }

                const eligibleGenres = contentMode === 'sfw'
                    ? entry.media.genres.filter(g => g !== 'Hentai')
                    : entry.media.genres;
                const genreCount = eligibleGenres.length;
                const timePerGenre = genreCount > 0 ? entryTime / genreCount : entryTime;

                eligibleGenres.forEach(g => {
                    if (!genreMap[g]) {
                        genreMap[g] = { count: 0, timeWatched: 0, userTotalScore: 0, userScoreCount: 0, anilistTotalScore: 0, anilistScoreCount: 0 };
                    }
                    genreMap[g].count += 1;
                    genreMap[g].timeWatched += timePerGenre;

                    if (entry.score > 0) {
                        const userScore100 = toScore100(entry.score, scoreFormat);
                        genreMap[g].userTotalScore += userScore100;
                        genreMap[g].userScoreCount += 1;
                    }
                    if (entry.media.averageScore) {
                        genreMap[g].anilistTotalScore += entry.media.averageScore;
                        genreMap[g].anilistScoreCount += 1;
                    }
                });
            }

            if (entry.media.tags && Array.isArray(entry.media.tags)) {
                const seenTags = new Set<string>();
                entry.media.tags.forEach(t => {
                    if (t && t.name && (t.rank === undefined || t.rank > 50) && !seenTags.has(t.name)) {
                        seenTags.add(t.name);
                        tagMap[t.name] = (tagMap[t.name] || 0) + 1;
                    }
                });
            }

            if (entry.media.type === 'ANIME' && entry.media.studios?.nodes && Array.isArray(entry.media.studios.nodes)) {
                const seenStudios = new Set<string>();
                entry.media.studios.nodes.forEach(s => {
                    if (s && s.name && s.isAnimationStudio !== false && !seenStudios.has(s.name)) {
                        seenStudios.add(s.name);
                        studioMap[s.name] = (studioMap[s.name] || 0) + 1;
                    }
                });
            }

            if (entry.media.format) {
                formatMap[entry.media.format] = (formatMap[entry.media.format] || 0) + 1;
            }
        });

        const totalGenreTime = Object.values(genreMap).reduce((sum, data) => sum + data.timeWatched, 0);
        const topGenres = Object.entries(genreMap)
            .sort((a, b) => b[1].timeWatched - a[1].timeWatched)
            .slice(0, 20)
            .map(([name, data]) => ({
                name,
                count: data.count,
                timeWatched: data.timeWatched,
                percentage: totalGenreTime > 0 ? Math.round((data.timeWatched / totalGenreTime) * 100) : 0,
                communityPercentage: GLOBAL_GENRE_DISTRIBUTION[name] || 1,
                userAvgScore: data.userScoreCount > 0 ? data.userTotalScore / data.userScoreCount : 0,
                anilistAvgScore: data.anilistScoreCount > 0 ? data.anilistTotalScore / data.anilistScoreCount : 0
            }));

        const totalEntries = targetEntries.length;
        const topTags = Object.entries(tagMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(([name, count]) => ({
                name,
                count,
                percentage: totalEntries > 0 ? Math.round((count / totalEntries) * 100) : 0
            }));

        const topStudios = Object.entries(studioMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, count]) => ({ name, count }));

        const topFormats = Object.entries(formatMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, count]) => ({ name, count }));

        let avgScore = 0;
        let scoreStdDev = 0;
        if (scoreCount > 0) {
            const rawMean = totalScore / scoreCount;
            avgScore = parseFloat(rawMean.toFixed(2));
            const variance = scores.reduce((sum, s) => sum + Math.pow(s - rawMean, 2), 0) / scoreCount;
            scoreStdDev = parseFloat(Math.sqrt(variance).toFixed(2));
        }

        const anilistAvgScore = anilistScoreCount > 0 ? parseFloat((totalAnilistScore / anilistScoreCount).toFixed(1)) : 0;

        const topEntries = [...targetEntries]
            .sort((a, b) => getCompositeScore(b) - getCompositeScore(a) || b.progress - a.progress)
            .slice(0, 10);

        const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const maxMonthVal = Math.max(...monthlyData);
        const peakIdx = maxMonthVal > 0 ? monthlyData.indexOf(maxMonthVal) : -1;
        const scoreRangeLabel = minScore !== null && maxScore !== null
            ? (minScore === maxScore ? `${minScore}` : `${minScore} - ${maxScore}`)
            : 'N/A';
        const TOTAL_ANILIST_GENRES = contentMode === 'sfw' ? 18 : 19;

        const quickInsights: QuickFocusInsights = {
            completionRate: totalEntries > 0 ? Math.min(100, Math.round((completed / totalEntries) * 100)) : 0,
            peakMonthLabel: peakIdx >= 0 ? MONTH_NAMES[peakIdx] : 'N/A',
            inProgressCount,
            repeatCount,
            scoreRangeLabel,
            topTierCount,
            ratedRate: totalEntries > 0 ? Math.round((scoreCount / totalEntries) * 100) : 0,
            genreVarietyPct: Math.min(100, Math.round((Object.keys(genreMap).length / TOTAL_ANILIST_GENRES) * 100)),
        };

        return {
            completed,
            dropped,
            paused,
            avgScore,
            scoreStdDev,
            anilistAvgScore,
            scoreDistribution: scoreDist,
            anilistScoreDistribution: anilistScoreDist,
            hottestTake,
            genreMap,
            tagMap,
            topGenres,
            topTags,
            topStudios,
            topFormats,
            topEntries,
            monthlyData,
            longestEntry,
            oldestEntry,
            quickInsights
        };
    };

    const animeGroup = collectGroupStats(animeEntries);
    const mangaGroup = collectGroupStats(mangaEntries);
    const balancedGroup = collectGroupStats(watchedFiltered);

    // In Quick Mode, Last Anime/Manga logic excludes PLANNING entries only and requires progress > 0
    const quickLastPool = quickMode
        ? scopedEntries.filter(e => {
            if (e.status === 'PLANNING') return false;
            if ((e.progress || 0) <= 0 && (e.progressVolumes || 0) <= 0) return false;
            if (year === 'all') return true;
            const completedInYear = e.completedAt?.year === year;
            const startedInYear = e.startedAt?.year === year;
            if (completedInYear || startedInYear) return true;
            const updatedInYear = e.updatedAt ? new Date(e.updatedAt * 1000).getFullYear() === year : false;
            return (!e.completedAt?.year || e.status === 'REPEATING') && updatedInYear;
        })
        : undefined;
    const quickLastAnime = quickLastPool?.filter(e => e.media.type === 'ANIME');
    const quickLastManga = quickLastPool?.filter(e => e.media.type === 'MANGA');

    const animeFirstLast = pickFirstLast(animeEntries, earliestAnimeActMs, latestAnimeActMs, quickLastAnime);
    const mangaFirstLast = pickFirstLast(mangaEntries, earliestMangaActMs, latestMangaActMs, quickLastManga);
    const balancedFirstLast = pickFirstLast(watchedFiltered, earliestCombinedActMs, latestCombinedActMs, quickLastPool);

    // Process Activities for social stats + yearly eps/chapters
    let totalAnime = animeEntries.length;
    let totalManga = mangaEntries.length;
    let totalEpisodes = 0;
    let totalMinutes = 0;
    let totalChapters = 0;
    let totalVolumes = 0;

    let statusPosts = 0;
    let messagesReceived = 0;
    let listActivityCount = 0;
    let totalLikes = 0;
    const fanMap: Record<string, number> = {};
    const dailyActivity: Record<string, number> = {};
    const activeDaysSet = new Set<string>();

    const animeWithIncrementalLogs = new Set<number>();
    const mangaWithIncrementalLogs = new Set<number>();

    filteredActivities.forEach(activity => {
        const status = (activity.status || '').toLowerCase();
        const mediaId = activity.media?.id;
        if (mediaId === undefined) return;
        if (activity.type === 'ANIME_LIST' && (status.includes('watched') || status.includes('rewatched')) && activity.progress) {
            animeWithIncrementalLogs.add(mediaId);
        } else if (activity.type === 'MANGA_LIST' && (status.includes('read') || status.includes('reread')) && activity.progress) {
            mangaWithIncrementalLogs.add(mediaId);
        }
    });

    const parseRangeOrSingle = (progress?: string): number => {
        if (!progress) return 0;
        const rangeMatch = progress.match(/(\d+)\s*-\s*(\d+)/);
        if (rangeMatch) {
            return Math.max(0, parseInt(rangeMatch[2], 10) - parseInt(rangeMatch[1], 10) + 1);
        }
        const singleMatch = progress.match(/(\d+)/);
        if (singleMatch) return 1;
        return 0;
    };

    filteredActivities.forEach(activity => {
        const date = new Date(activity.createdAt * 1000);
        const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        if (contentMode === 'all' || activity.type === 'ANIME_LIST' || activity.type === 'MANGA_LIST') {
            activeDaysSet.add(dateString);
        }

        if (activity.likeCount) {
            totalLikes += activity.likeCount;
        }
        if (activity.likes) {
            activity.likes.forEach(user => {
                fanMap[user.name] = (fanMap[user.name] || 0) + 1;
            });
        }
        if (activity.replies) {
            activity.replies.forEach(reply => {
                if (reply.user?.name) {
                    fanMap[reply.user.name] = (fanMap[reply.user.name] || 0) + 3;
                }
            });
        }
        if (activity.type === 'MESSAGE' && activity.messenger?.name) {
            fanMap[activity.messenger.name] = (fanMap[activity.messenger.name] || 0) + 5;
        }

        if (activity.type === 'TEXT') {
            statusPosts++;
        } else if (activity.type === 'MESSAGE') {
            messagesReceived++;
        } else if (activity.type === 'ANIME_LIST' || activity.type === 'MANGA_LIST') {
            listActivityCount++;
            const status = (activity.status || '').toLowerCase();
            const mediaId = activity.media?.id;

            let duration = 0;
            if (activity.type === 'ANIME_LIST') {
                let eps = 0;
                const isListed = mediaId !== undefined && listedAnimeIds.has(mediaId);
                if (!isListed) {
                    eps = 0;
                } else if (status.includes('plans to') || status.includes('paused') || status.includes('dropped')) {
                    eps = 0;
                } else if (status.includes('watched') || status.includes('rewatched')) {
                    eps = activity.progress ? parseRangeOrSingle(activity.progress) : (activity.media?.episodes || 1);
                } else if (status === 'completed') {
                    if (activity.progress) {
                        eps = parseRangeOrSingle(activity.progress);
                    } else if (!animeWithIncrementalLogs.has(mediaId)) {
                        eps = activity.media?.episodes || 1;
                    }
                } else if (!status && activity.progress) {
                    eps = parseRangeOrSingle(activity.progress);
                }

                const listedMedia = mediaId !== undefined ? mediaById.get(mediaId) : undefined;
                const epDuration = getAnimeEpisodeDuration(
                    activity.media?.duration ?? listedMedia?.duration,
                    activity.media?.format ?? listedMedia?.format,
                    year !== 'all'
                );

                if (year !== 'all' && eps > 0) {
                    totalEpisodes += eps;
                    totalMinutes += eps * epDuration;
                }
                duration = eps * epDuration;
            } else if (activity.type === 'MANGA_LIST') {
                let chapters = 0;
                const isListed = mediaId !== undefined && listedMangaIds.has(mediaId);
                if (!isListed) {
                    chapters = 0;
                } else if (status.includes('plans to') || status.includes('paused') || status.includes('dropped')) {
                    chapters = 0;
                } else if (status.includes('read') || status.includes('reread')) {
                    chapters = activity.progress ? parseRangeOrSingle(activity.progress) : (activity.media?.chapters || 1);
                } else if (status === 'completed') {
                    if (activity.progress) {
                        chapters = parseRangeOrSingle(activity.progress);
                    } else if (!mangaWithIncrementalLogs.has(mediaId)) {
                        chapters = activity.media?.chapters || 1;
                    }
                } else if (!status && activity.progress) {
                    chapters = parseRangeOrSingle(activity.progress);
                }

                if (year !== 'all' && chapters > 0) {
                    totalChapters += chapters;
                }
                duration = chapters * 5;
            }

            if (duration > 0) {
                dailyActivity[dateString] = (dailyActivity[dateString] || 0) + duration;
            }
        }
    });

    let mostActiveDay = '?';
    let maxDuration = 0;
    for (const [date, duration] of Object.entries(dailyActivity)) {
        if (duration > maxDuration) {
            maxDuration = duration;
            const [y, m, d] = date.split('-').map(Number);
            mostActiveDay = new Date(y, m - 1, d).toLocaleDateString(
                undefined,
                year === 'all'
                    ? { month: 'short', day: 'numeric', year: 'numeric' }
                    : { month: 'short', day: 'numeric' }
            );
        }
    }

    let biggestFan: { name: string; count: number } | null = null;
    for (const [name, count] of Object.entries(fanMap)) {
        if (username && name.toLowerCase() === username.toLowerCase()) continue;
        if (!biggestFan || count > biggestFan.count) {
            biggestFan = { name, count };
        }
    }

    if (year === 'all' || (totalEpisodes === 0 && animeEntries.length > 0)) {
        totalEpisodes = 0;
        totalMinutes = 0;
        animeEntries.forEach(entry => {
            const repeatCount = entry.repeat || 0;
            const watchedEps = (entry.progress || 0) + repeatCount * (entry.media.episodes || entry.progress || 0);
            const epDuration = getAnimeEpisodeDuration(entry.media.duration, entry.media.format, year !== 'all');
            totalEpisodes += watchedEps;
            totalMinutes += watchedEps * epDuration;
        });
    }
    if (year === 'all' || (totalChapters === 0 && mangaEntries.length > 0)) {
        totalChapters = 0;
        totalVolumes = 0;
        mangaEntries.forEach(entry => {
            const repeatCount = entry.repeat || 0;
            totalChapters += (entry.progress || 0) + repeatCount * (entry.media.chapters || entry.progress || 0);
            totalVolumes += (entry.progressVolumes || 0) + repeatCount * (entry.media.volumes || entry.progressVolumes || 0);
        });
    } else if (mangaEntries.length > 0) {
        mangaEntries.forEach(entry => {
            const repeatCount = entry.repeat || 0;
            totalVolumes += (entry.progressVolumes || 0) + repeatCount * (entry.media.volumes || entry.progressVolumes || 0);
        });
    }

    // Extract baseline group metrics
    let animeCompleted = animeGroup.completed;
    let animeDropped = animeGroup.dropped;
    let animePaused = animeGroup.paused;
    let animeStdDev = animeGroup.scoreStdDev;
    let animeTopTags = animeGroup.topTags;
    let animeTopStudios = animeGroup.topStudios;
    let animeTopFormats = animeGroup.topFormats.slice(0, 3);

    let mangaCompleted = mangaGroup.completed;
    let mangaDropped = mangaGroup.dropped;
    let mangaPaused = mangaGroup.paused;

    // For All Time combined mode, synchronize top-level anime & manga counts with AniList's official User.statistics
    if (year === 'all' && userStatistics && contentMode === 'all') {
        if (userStatistics.anime) {
            totalAnime = userStatistics.anime.count;
            totalEpisodes = userStatistics.anime.episodesWatched;
            totalMinutes = userStatistics.anime.minutesWatched;
            if (typeof userStatistics.anime.standardDeviation === 'number') {
                animeStdDev = convertAnilistStdDev(userStatistics.anime.standardDeviation, scoreFormat);
            }
            if (userStatistics.anime.statuses && userStatistics.anime.statuses.length > 0) {
                const statusMap = new Map(userStatistics.anime.statuses.map(s => [s.status, s.count]));
                animeCompleted = statusMap.get('COMPLETED') ?? animeCompleted;
                animeDropped = statusMap.get('DROPPED') ?? animeDropped;
                animePaused = statusMap.get('PAUSED') ?? animePaused;
            }
            if (userStatistics.anime.tags && userStatistics.anime.tags.length > 0) {
                animeTopTags = userStatistics.anime.tags.slice(0, 20).map(t => ({
                    name: t.tag.name,
                    count: t.count,
                    percentage: totalAnime > 0 ? Math.round((t.count / totalAnime) * 100) : 0
                }));
            }
            if (userStatistics.anime.studios && userStatistics.anime.studios.length > 0) {
                animeTopStudios = userStatistics.anime.studios.slice(0, 5).map(s => ({
                    name: s.studio.name,
                    count: s.count
                }));
            }
            if (userStatistics.anime.formats && userStatistics.anime.formats.length > 0) {
                animeTopFormats = userStatistics.anime.formats.slice(0, 3).map(f => ({
                    name: f.format,
                    count: f.count
                }));
            }
        }
        if (userStatistics.manga) {
            totalManga = userStatistics.manga.count;
            totalChapters = userStatistics.manga.chaptersRead;
            totalVolumes = userStatistics.manga.volumesRead;
            if (userStatistics.manga.statuses && userStatistics.manga.statuses.length > 0) {
                const statusMap = new Map(userStatistics.manga.statuses.map(s => [s.status, s.count]));
                mangaCompleted = statusMap.get('COMPLETED') ?? mangaCompleted;
                mangaDropped = statusMap.get('DROPPED') ?? mangaDropped;
                mangaPaused = statusMap.get('PAUSED') ?? mangaPaused;
            }
        }
    }

    const animeDegeneracy = computeDegeneracy(animeGroup.genreMap, animeGroup.tagMap, totalAnime);
    const mangaDegeneracy = computeDegeneracy(mangaGroup.genreMap, mangaGroup.tagMap, totalManga);
    const balancedDegeneracy = computeDegeneracy(balancedGroup.genreMap, balancedGroup.tagMap, totalAnime + totalManga);

    const animeEquivalency = getAnimeTimeEquivalency(totalMinutes);
    const mangaEquivalency = getMangaReadingEquivalency(totalChapters, totalVolumes);
    const balancedEquivalency = totalAnime > 0 ? animeEquivalency : mangaEquivalency;

    const animePersona = getAnimePersonaTitle(totalAnime, year, animeGroup.topGenres[0]?.name);
    const mangaPersona = getMangaPersonaTitle(totalManga, year, mangaGroup.topGenres[0]?.name);
    const balancedPersona = getBalancedPersonaTitle(totalAnime, totalManga, year, balancedGroup.topGenres[0]?.name);

    const animeFocusStats: MediaFocusStats = {
        totalTitles: totalAnime,
        completedCount: animeCompleted,
        droppedCount: animeDropped,
        pausedCount: animePaused,
        primaryProgress: totalEpisodes,
        secondaryProgress: totalMinutes,
        avgScore: animeGroup.avgScore,
        scoreStdDev: animeStdDev,
        anilistAvgScore: animeGroup.anilistAvgScore,
        topGenres: animeGroup.topGenres,
        topTags: animeTopTags,
        topStudios: animeTopStudios,
        topFormats: animeTopFormats,
        topEntries: animeGroup.topEntries,
        monthlyData: animeGroup.monthlyData,
        scoreDistribution: animeGroup.scoreDistribution,
        anilistScoreDistribution: animeGroup.anilistScoreDistribution,
        hottestTake: animeGroup.hottestTake,
        firstEntry: animeFirstLast.firstEntry,
        lastEntry: animeFirstLast.lastEntry,
        longestEntry: animeGroup.longestEntry,
        oldestEntry: animeGroup.oldestEntry,
        personaTitle: animePersona,
        equivalencyText: animeEquivalency,
        degeneracy: animeDegeneracy,
        quickInsights: {
            ...animeGroup.quickInsights,
            completionRate: totalAnime > 0 ? Math.min(100, Math.round((animeCompleted / totalAnime) * 100)) : 0,
        },
    };

    const mangaFocusStats: MediaFocusStats = {
        totalTitles: totalManga,
        completedCount: mangaCompleted,
        droppedCount: mangaDropped,
        pausedCount: mangaPaused,
        primaryProgress: totalChapters,
        secondaryProgress: totalVolumes,
        avgScore: mangaGroup.avgScore,
        scoreStdDev: mangaGroup.scoreStdDev,
        anilistAvgScore: mangaGroup.anilistAvgScore,
        topGenres: mangaGroup.topGenres,
        topTags: mangaGroup.topTags,
        topStudios: [],
        topFormats: mangaGroup.topFormats.slice(0, 3),
        topEntries: mangaGroup.topEntries,
        monthlyData: mangaGroup.monthlyData,
        scoreDistribution: mangaGroup.scoreDistribution,
        anilistScoreDistribution: mangaGroup.anilistScoreDistribution,
        hottestTake: mangaGroup.hottestTake,
        firstEntry: mangaFirstLast.firstEntry,
        lastEntry: mangaFirstLast.lastEntry,
        longestEntry: mangaGroup.longestEntry,
        oldestEntry: mangaGroup.oldestEntry,
        personaTitle: mangaPersona,
        equivalencyText: mangaEquivalency,
        degeneracy: mangaDegeneracy,
        quickInsights: {
            ...mangaGroup.quickInsights,
            completionRate: totalManga > 0 ? Math.min(100, Math.round((mangaCompleted / totalManga) * 100)) : 0,
        },
    };

    // Build balanced top entries: interleave top anime and top manga when both exist so balanced showcases both
    const balancedTopEntries: MediaListEntry[] = [];
    if (animeGroup.topEntries.length > 0 && mangaGroup.topEntries.length > 0) {
        const seenIds = new Set<number>();
        const maxLen = Math.max(animeGroup.topEntries.length, mangaGroup.topEntries.length);
        for (let i = 0; i < maxLen && balancedTopEntries.length < 10; i++) {
            const a = animeGroup.topEntries[i];
            if (a && !seenIds.has(a.media.id)) {
                seenIds.add(a.media.id);
                balancedTopEntries.push(a);
            }
            if (balancedTopEntries.length >= 10) break;
            const m = mangaGroup.topEntries[i];
            if (m && !seenIds.has(m.media.id)) {
                seenIds.add(m.media.id);
                balancedTopEntries.push(m);
            }
        }
    } else {
        balancedTopEntries.push(...balancedGroup.topEntries);
    }

    const balancedFocusStats: MediaFocusStats = {
        totalTitles: totalAnime + totalManga,
        completedCount: animeCompleted + mangaCompleted,
        droppedCount: animeDropped + mangaDropped,
        pausedCount: animePaused + mangaPaused,
        primaryProgress: totalEpisodes,
        secondaryProgress: totalMinutes,
        avgScore: balancedGroup.avgScore,
        scoreStdDev: totalAnime > 0 ? animeStdDev : mangaGroup.scoreStdDev,
        anilistAvgScore: balancedGroup.anilistAvgScore,
        topGenres: balancedGroup.topGenres.length > 0 ? balancedGroup.topGenres : animeGroup.topGenres,
        topTags: balancedGroup.topTags.length > 0 ? balancedGroup.topTags : animeTopTags,
        topStudios: animeTopStudios,
        topFormats: balancedGroup.topFormats.length > 0 ? balancedGroup.topFormats.slice(0, 3) : animeTopFormats,
        topEntries: balancedTopEntries,
        monthlyData: balancedGroup.monthlyData,
        scoreDistribution: balancedGroup.scoreDistribution,
        anilistScoreDistribution: balancedGroup.anilistScoreDistribution,
        hottestTake: balancedGroup.hottestTake,
        firstEntry: balancedFirstLast.firstEntry,
        lastEntry: balancedFirstLast.lastEntry,
        longestEntry: balancedGroup.longestEntry,
        oldestEntry: balancedGroup.oldestEntry,
        personaTitle: balancedPersona,
        equivalencyText: balancedEquivalency,
        degeneracy: balancedDegeneracy,
        quickInsights: {
            ...balancedGroup.quickInsights,
            completionRate: (totalAnime + totalManga) > 0
                ? Math.min(100, Math.round(((animeCompleted + mangaCompleted) / (totalAnime + totalManga)) * 100))
                : 0,
        },
    };

    return {
        totalAnime,
        totalEpisodes,
        totalMinutes,
        totalDays: activeDaysSet.size.toString(),
        avgScore: animeGroup.avgScore,
        scoreStdDev: animeStdDev,
        userScoreFormat: scoreFormat,
        degeneracy: balancedDegeneracy,
        timeEquivalency: animeEquivalency,
        topGenres: balancedGroup.topGenres.length > 0 ? balancedGroup.topGenres : animeGroup.topGenres,
        communityDistribution: GLOBAL_GENRE_DISTRIBUTION,
        topTags: balancedGroup.topTags.length > 0 ? balancedGroup.topTags : animeTopTags,
        topStudios: animeTopStudios,
        topFormats: animeTopFormats,
        topAnime: animeGroup.topEntries,
        topManga: mangaGroup.topEntries,
        monthlyData: balancedGroup.monthlyData,
        scoreDistribution: animeGroup.scoreDistribution,
        anilistScoreDistribution: animeGroup.anilistScoreDistribution,
        anilistAvgScore: animeGroup.anilistAvgScore,
        personaTitle: balancedPersona,
        animeStats: {
            epsWatched: totalEpisodes,
            completed: animeCompleted,
            dropped: animeDropped,
            paused: animePaused,
            meanScore: animeGroup.avgScore
        },
        mangaStats: {
            totalManga,
            chaptersRead: totalChapters,
            volumesRead: totalVolumes,
            completed: mangaCompleted,
            dropped: mangaDropped,
            paused: mangaPaused,
            meanScore: mangaGroup.avgScore
        },
        hottestTake: balancedGroup.hottestTake,
        firstWatched: animeFirstLast.firstEntry,
        lastWatched: animeFirstLast.lastEntry,
        longestAnime: animeGroup.longestEntry,
        oldestAnime: animeGroup.oldestEntry,
        isQuickMode: quickMode,
        socialStats: {
            mostActiveDay,
            statusPosts,
            messagesReceived,
            listActivityCount,
            totalLikes,
            biggestFan
        },
        contentMode,
        modeStats: {
            balanced: balancedFocusStats,
            anime: animeFocusStats,
            manga: mangaFocusStats
        }
    };
    };

    const allStats = computeStatsCore('all');
    const sfwStats = computeStatsCore('sfw');
    const nsfwStats = computeStatsCore('nsfw');

    return {
        ...allStats,
        contentStats: {
            all: allStats,
            sfw: sfwStats,
            nsfw: nsfwStats,
        },
    };
};
