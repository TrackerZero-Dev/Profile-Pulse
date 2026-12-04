
import { MediaListEntry, Activity, AnilistUser } from './anilist';

export interface WrappedStats {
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
    socialStats: {
        mostActiveDay: string;
        statusPosts: number;
        messagesReceived: number;
        listActivityCount: number;
        totalLikes: number;
        biggestFan: { name: string; count: number } | null;
    };
}

export const processStats = (
    entries: MediaListEntry[],
    year: number | 'all',
    scoreFormat: string = 'POINT_100',
    activities: Activity[] = [],
    username: string = '',
    communityDistribution?: Record<string, number>,
    userStatistics?: AnilistUser['statistics']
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
            // Prefer non-PLANNING, higher progress, or scored entry
            const existingRank = (existing.status !== 'PLANNING' ? 2 : 0) + (existing.progress > 0 ? 1 : 0);
            const currentRank = (entry.status !== 'PLANNING' ? 2 : 0) + (entry.progress > 0 ? 1 : 0);
            if (currentRank > existingRank || (currentRank === existingRank && (entry.score || 0) > (existing.score || 0))) {
                dedupMap.set(mediaId, entry);
            }
        }
    }
    const dedupedEntries = Array.from(dedupMap.values());
    const listedAnimeIds = new Set<number>();
    const listedMangaIds = new Set<number>();
    dedupedEntries.forEach(e => {
        if (e.media.type === 'ANIME') listedAnimeIds.add(e.media.id);
        else if (e.media.type === 'MANGA') listedMangaIds.add(e.media.id);
    });

    let filtered = dedupedEntries;
    let filteredActivities = activities;
    const completedActivityMediaIds = new Set<number>();

    if (year !== 'all') {
        filteredActivities = activities.filter(a => {
            const activityYear = new Date(a.createdAt * 1000).getFullYear();
            return activityYear === year;
        });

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

        filtered = dedupedEntries.filter(e => {
            const completedInYear = e.completedAt?.year === year;
            const startedInYear = e.startedAt?.year === year;
            const hasActivityInYear = activeMediaIds.has(e.media.id);
            return completedInYear || startedInYear || hasActivityInYear;
        });
    }

    // Exclude unwatched PLANNING entries from watched statistics (matching AniList profile counts)
    const isWatchedEntry = (e: MediaListEntry) =>
        e.status !== 'PLANNING' || (e.progress || 0) > 0 || (e.progressVolumes || 0) > 0;

    const watchedFiltered = filtered.filter(isWatchedEntry);
    const animeEntries = watchedFiltered.filter(e => e.media.type === 'ANIME');
    const mangaEntries = watchedFiltered.filter(e => e.media.type === 'MANGA');
    
    let totalAnime = animeEntries.length;
    let totalManga = mangaEntries.length;
    let totalEpisodes = 0;
    let totalMinutes = 0;
    let totalScore = 0;
    let scoreCount = 0;
    const animeScores: number[] = [];
    
    let completedAnime = 0;
    let droppedAnime = 0;
    let pausedAnime = 0;

    let totalChapters = 0;
    let totalVolumes = 0;
    let completedManga = 0;
    let droppedManga = 0;
    let pausedManga = 0;
    let totalMangaScore = 0;
    let mangaScoreCount = 0;

    const genreMap: Record<string, { count: number; timeWatched: number; userTotalScore: number; userScoreCount: number; anilistTotalScore: number; anilistScoreCount: number }> = {};
    const tagMap: Record<string, number> = {};
    const studioMap: Record<string, number> = {};
    const formatMap: Record<string, number> = {};
    
    // Normalize graph to 10 buckets (1-10) regardless of scoring format
    // Initialize buckets
    const scoreDist: Record<number, number> = {};
    const anilistScoreDist: Record<number, number> = {};
    for(let i=1; i<=10; i++) {
        scoreDist[i] = 0;
        anilistScoreDist[i] = 0;
    }
    
    let totalAnilistScore = 0;
    let anilistScoreCount = 0;
    
    let hottestTake: { media: MediaListEntry['media'], diff: number, userScore: number, averageScore: number } | null = null;

    // First & Last Anime Watched: prioritize anime entry dates (startedAt/completedAt) and watch activities over updatedAt
    const earliestWatchActivityMs = new Map<number, number>();
    const latestWatchActivityMs = new Map<number, number>();
    filteredActivities.forEach(a => {
        if (a.type !== 'ANIME_LIST' || a.media?.id === undefined) return;
        const status = (a.status || '').toLowerCase();
        if (status.includes('plans to') || status.includes('paused') || status.includes('dropped')) return;
        const isWatchSignal =
            status.includes('watched') ||
            status.includes('rewatched') ||
            status === 'completed' ||
            (!status && !!a.progress);
        if (!isWatchSignal) return;
        const ts = a.createdAt * 1000;
        const prevEarliest = earliestWatchActivityMs.get(a.media.id);
        if (prevEarliest === undefined || ts < prevEarliest) earliestWatchActivityMs.set(a.media.id, ts);
        const prevLatest = latestWatchActivityMs.get(a.media.id);
        if (prevLatest === undefined || ts > prevLatest) latestWatchActivityMs.set(a.media.id, ts);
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

    const getFirstMetrics = (entry: MediaListEntry) => {
        const startedMs = fuzzyDateToMs(entry.startedAt, 'start');
        const completedMs = fuzzyDateToMs(entry.completedAt, 'start');
        const actMs = earliestWatchActivityMs.get(entry.media.id) ?? null;
        const candidates = [startedMs, actMs, completedMs].filter((v): v is number => v !== null);
        const hasRealDate = candidates.length > 0;
        const primaryMs = hasRealDate ? Math.min(...candidates) : (entry.updatedAt || 0) * 1000;
        const tieMs = actMs ?? (entry.updatedAt || 0) * 1000;
        return { hasRealDate, primaryMs, tieMs };
    };

    const getLastMetrics = (entry: MediaListEntry) => {
        const completedMs = fuzzyDateToMs(entry.completedAt, 'end');
        const startedMs = fuzzyDateToMs(entry.startedAt, 'end');
        const actMs = latestWatchActivityMs.get(entry.media.id) ?? null;
        const candidates = [completedMs, startedMs, actMs].filter((v): v is number => v !== null);
        const hasRealDate = candidates.length > 0;
        const primaryMs = hasRealDate ? Math.max(...candidates) : (entry.updatedAt || 0) * 1000;
        const tieMs = actMs ?? (entry.updatedAt || 0) * 1000;
        return { hasRealDate, primaryMs, tieMs };
    };

    const firstWatched = animeEntries.length > 0
        ? [...animeEntries].sort((a, b) => {
            const ma = getFirstMetrics(a);
            const mb = getFirstMetrics(b);
            if (ma.hasRealDate !== mb.hasRealDate) return ma.hasRealDate ? -1 : 1;
            if (ma.primaryMs !== mb.primaryMs) return ma.primaryMs - mb.primaryMs;
            return ma.tieMs - mb.tieMs;
        })[0]
        : null;

    const lastWatched = animeEntries.length > 0
        ? [...animeEntries].sort((a, b) => {
            const ma = getLastMetrics(a);
            const mb = getLastMetrics(b);
            if (ma.hasRealDate !== mb.hasRealDate) return mb.hasRealDate ? 1 : -1;
            if (ma.primaryMs !== mb.primaryMs) return mb.primaryMs - ma.primaryMs;
            return mb.tieMs - ma.tieMs;
        })[0]
        : null;

    let longestAnime: MediaListEntry | null = null;
    let oldestAnime: MediaListEntry | null = null;

    animeEntries.forEach(entry => {
        const isCompletedForScope =
            entry.status === 'COMPLETED' &&
            (year === 'all' || entry.completedAt?.year === year || (!entry.completedAt?.year && completedActivityMediaIds.has(entry.media.id)));
        if (isCompletedForScope) {
            completedAnime++;
            if (!longestAnime || (entry.media.episodes || 0) > (longestAnime.media.episodes || 0)) {
                longestAnime = entry;
            }

            if (entry.media.startDate?.year) {
                if (!oldestAnime || !oldestAnime.media.startDate?.year || entry.media.startDate.year < oldestAnime.media.startDate.year) {
                    oldestAnime = entry;
                }
            }
        }
        if (entry.status === 'DROPPED') droppedAnime++;
        if (entry.status === 'PAUSED') pausedAnime++;

        if (entry.score > 0) {
            totalScore += entry.score;
            scoreCount++;
            animeScores.push(entry.score);
            
            // Bucket Logic
            let bucket = 0;
            const s = entry.score;

            let userScore100 = 0;
            if (scoreFormat === 'POINT_100') userScore100 = s;
            else if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') userScore100 = s * 10;
            else if (scoreFormat === 'POINT_5') userScore100 = s * 20;
            else if (scoreFormat === 'POINT_3') {
                if (s === 1) userScore100 = 33;
                else if (s === 2) userScore100 = 66;
                else if (s === 3) userScore100 = 100;
            }

            bucket = Math.ceil(userScore100 / 10);
            if (bucket < 1) bucket = 1;
            if (bucket > 10) bucket = 10;
            
            scoreDist[bucket] = (scoreDist[bucket] || 0) + 1;

            // Calculate Anilist Score Dist for the same anime
            if (entry.media.averageScore) {
                let anilistBucket = Math.ceil(entry.media.averageScore / 10);
                if (anilistBucket < 1) anilistBucket = 1;
                if (anilistBucket > 10) anilistBucket = 10;
                anilistScoreDist[anilistBucket] = (anilistScoreDist[anilistBucket] || 0) + 1;
                
                totalAnilistScore += entry.media.averageScore;
                anilistScoreCount++;
            }

            // Calculate Hottest Take
            if (entry.media.averageScore) {
                let userScore100 = entry.score;
                if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') userScore100 = entry.score * 10;
                else if (scoreFormat === 'POINT_5') userScore100 = entry.score * 20;
                else if (scoreFormat === 'POINT_3') userScore100 = (entry.score / 3) * 100;

                const diff = userScore100 - entry.media.averageScore;
                if (!hottestTake || Math.abs(diff) > Math.abs(hottestTake.diff)) {
                    hottestTake = { media: entry.media, diff, userScore: userScore100, averageScore: entry.media.averageScore };
                }
            }
        }

        // Safety check for genres
        if (entry.media.genres && Array.isArray(entry.media.genres)) {
            const repeatCount = entry.repeat || 0;
            const totalEntryEps = (entry.progress || entry.media.episodes || 0) + repeatCount * (entry.media.episodes || entry.progress || 0);
            const entryTime = totalEntryEps * (entry.media.duration || 24);
            entry.media.genres.forEach(g => {
                if (!genreMap[g]) {
                    genreMap[g] = { count: 0, timeWatched: 0, userTotalScore: 0, userScoreCount: 0, anilistTotalScore: 0, anilistScoreCount: 0 };
                }
                genreMap[g].count += 1;
                genreMap[g].timeWatched += entryTime;
                
                if (entry.score > 0) {
                    let userScore100 = entry.score;
                    if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') userScore100 = entry.score * 10;
                    else if (scoreFormat === 'POINT_5') userScore100 = entry.score * 20;
                    else if (scoreFormat === 'POINT_3') userScore100 = (entry.score / 3) * 100;
                    
                    genreMap[g].userTotalScore += userScore100;
                    genreMap[g].userScoreCount += 1;
                }
                
                if (entry.media.averageScore) {
                    genreMap[g].anilistTotalScore += entry.media.averageScore;
                    genreMap[g].anilistScoreCount += 1;
                }
            });
        }

        // Safety check for tags (AniList only counts tags with rank > 50)
        if (entry.media.tags && Array.isArray(entry.media.tags)) {
            const seenTags = new Set<string>();
            entry.media.tags.forEach(t => {
                if (t && t.name && (t.rank === undefined || t.rank > 50) && !seenTags.has(t.name)) {
                    seenTags.add(t.name);
                    tagMap[t.name] = (tagMap[t.name] || 0) + 1;
                }
            });
        }

        // Safety check for studios (AniList counts all animation studios per media, not only isMain)
        if (entry.media.studios?.nodes && Array.isArray(entry.media.studios.nodes)) {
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

    mangaEntries.forEach(entry => {
        const isCompletedForScope =
            entry.status === 'COMPLETED' &&
            (year === 'all' || entry.completedAt?.year === year || (!entry.completedAt?.year && completedActivityMediaIds.has(entry.media.id)));
        if (isCompletedForScope) completedManga++;
        if (entry.status === 'DROPPED') droppedManga++;
        if (entry.status === 'PAUSED') pausedManga++;

        if (entry.score > 0) {
            totalMangaScore += entry.score;
            mangaScoreCount++;
        }
    });

    // Top Anime (sort by score, then progress, unique by media.id)
    const uniqueAnimeEntries: MediaListEntry[] = [];
    const seenAnime = new Set<number>();
    for (const e of animeEntries) {
        if (!seenAnime.has(e.media.id)) {
            seenAnime.add(e.media.id);
            uniqueAnimeEntries.push(e);
        }
    }
    const getCompositeScore = (entry: MediaListEntry) => {
        let baseScore = entry.score;
        if (baseScore === 0) return entry.progress; // fallback for unrated
        
        if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') baseScore = entry.score * 10;
        else if (scoreFormat === 'POINT_5') baseScore = entry.score * 20;
        else if (scoreFormat === 'POINT_3') baseScore = (entry.score / 3) * 100;

        let composite = baseScore;
        
        // Format bonus
        if (entry.media.format === 'TV' || entry.media.format === 'MOVIE' || entry.media.format === 'MANGA') composite += 5;
        else if (entry.media.format === 'SPECIAL' || entry.media.format === 'MUSIC' || entry.media.format === 'OVA') composite -= 5;

        // Hot take bonus
        if (entry.media.averageScore) {
            composite += (baseScore - entry.media.averageScore) / 2;
        }

        // Rewatch penalty
        if (entry.repeat && entry.repeat > 0) {
            composite -= 10 * entry.repeat;
        }

        return composite;
    };

    const topAnime = [...uniqueAnimeEntries]
        .sort((a, b) => getCompositeScore(b) - getCompositeScore(a) || b.progress - a.progress)
        .slice(0, 10);

    const uniqueMangaEntries: MediaListEntry[] = [];
    const seenManga = new Set<number>();
    for (const e of mangaEntries) {
        if (!seenManga.has(e.media.id)) {
            seenManga.add(e.media.id);
            uniqueMangaEntries.push(e);
        }
    }

    const topManga = [...uniqueMangaEntries]
        .sort((a, b) => getCompositeScore(b) - getCompositeScore(a) || b.progress - a.progress)
        .slice(0, 10);

    // Monthly activity
    const monthlyData = new Array(12).fill(0);
    watchedFiltered.forEach(e => {
        if (e.completedAt?.month && e.completedAt.month >= 1 && e.completedAt.month <= 12) {
            if (year === 'all' || e.completedAt.year === year) {
                monthlyData[e.completedAt.month - 1]++;
            }
        }
    });

    // Top Genres
    const GLOBAL_GENRE_DISTRIBUTION: Record<string, number> = communityDistribution || {
        'Action': 17.21,
        'Comedy': 14.30,
        'Adventure': 12.98,
        'Fantasy': 12.44,
        'Drama': 11.30,
        'Supernatural': 7.59,
        'Romance': 4.97,
        'Slice of Life': 4.27,
        'Sci-Fi': 3.58,
        'Mystery': 2.66,
        'Psychological': 2.17,
        'Ecchi': 1.71,
        'Sports': 1.59,
        'Thriller': 1.08,
        'Horror': 0.74,
        'Mecha': 0.67,
        'Music': 0.51,
        'Mahou Shoujo': 0.23
    };

    const totalGenreTimeWatched = Object.values(genreMap).reduce((sum, data) => sum + data.timeWatched, 0);

    const topGenres = Object.entries(genreMap)
        .sort((a, b) => b[1].timeWatched - a[1].timeWatched)
        .slice(0, 20)
        .map(([name, data]) => ({
            name,
            count: data.count,
            timeWatched: data.timeWatched,
            percentage: totalGenreTimeWatched > 0 ? Math.round((data.timeWatched / totalGenreTimeWatched) * 100) : 0,
            communityPercentage: GLOBAL_GENRE_DISTRIBUTION[name] || 1,
            userAvgScore: data.userScoreCount > 0 ? data.userTotalScore / data.userScoreCount : 0,
            anilistAvgScore: data.anilistScoreCount > 0 ? data.anilistTotalScore / data.anilistScoreCount : 0
        }));

    // Top Tags
    let topTags = Object.entries(tagMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([name, count]) => ({
            name,
            count,
            percentage: totalAnime > 0 ? Math.round((count / totalAnime) * 100) : 0
        }));

    // Top Studios
    let topStudios = Object.entries(studioMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));

    // Top Formats
    let topFormats = Object.entries(formatMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count }));

    // Persona Logic
    let personaTitle = "The Anime Fan";
    const mainGenre = topGenres[0]?.name;
    
    if (totalAnime > 100 && year !== 'all') personaTitle = "The Binge Machine";
    else if (totalAnime > 500) personaTitle = "The Otaku Legend";
    else if (mainGenre === 'Action') personaTitle = "The Adrenaline Junkie";
    else if (mainGenre === 'Romance') personaTitle = "The Hopeless Romantic";
    else if (mainGenre === 'Fantasy') personaTitle = "The Isekai Traveler";
    else if (mainGenre === 'Slice of Life') personaTitle = "The Chill Vibes";
    else if (mainGenre === 'Drama') personaTitle = "The Emotional Wreck";
    else if (mainGenre === 'Comedy') personaTitle = "The Laugh Track";
    else if (mainGenre === 'Sci-Fi') personaTitle = "The Futurist";
    else if (mainGenre === 'Mystery') personaTitle = "The Detective";
    else if (mainGenre === 'Horror') personaTitle = "The Fearless";
    else if (mainGenre === 'Psychological') personaTitle = "The Mind Gamer";
    else if (mainGenre === 'Sports') personaTitle = "The MVP";

    // Average Score & Standard Deviation Formatted
    let avg = 0;
    let scoreStdDev = 0;
    if (scoreCount > 0) {
        const rawMean = totalScore / scoreCount;
        avg = parseFloat(rawMean.toFixed(2));
        const variance = animeScores.reduce((sum, s) => sum + Math.pow(s - rawMean, 2), 0) / scoreCount;
        scoreStdDev = parseFloat(Math.sqrt(variance).toFixed(2));
    }

    let mangaAvg = 0;
    if (mangaScoreCount > 0) {
        mangaAvg = parseFloat((totalMangaScore / mangaScoreCount).toFixed(2));
    }

    // Process Activities
    let statusPosts = 0;
    let messagesReceived = 0;
    let listActivityCount = 0;
    let totalLikes = 0;
    const fanMap: Record<string, number> = {};
    const dailyActivity: Record<string, number> = {};
    const activeDaysSet = new Set<string>();

    // Track media IDs that already have explicit episode/chapter progress activities
    // so direct "completed" activities do not double-count titles with incremental logs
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
        activeDaysSet.add(dateString);

        if (activity.likeCount) {
            totalLikes += activity.likeCount;
        }
        if (activity.likes) {
            activity.likes.forEach(user => {
                fanMap[user.name] = (fanMap[user.name] || 0) + 1; // 1 point for like
            });
        }
        if (activity.replies) {
            activity.replies.forEach(reply => {
                if (reply.user?.name) {
                    fanMap[reply.user.name] = (fanMap[reply.user.name] || 0) + 3; // 3 points for reply
                }
            });
        }
        if (activity.type === 'MESSAGE' && activity.messenger?.name) {
            fanMap[activity.messenger.name] = (fanMap[activity.messenger.name] || 0) + 5; // 5 points for message
        }

        if (activity.type === 'TEXT') {
            statusPosts++;
        } else if (activity.type === 'MESSAGE') {
            messagesReceived++;
        } else if (activity.type === 'ANIME_LIST' || activity.type === 'MANGA_LIST') {
            listActivityCount++;
            const status = (activity.status || '').toLowerCase();
            const mediaId = activity.media?.id;

            // Calculate daily activity duration accurately without counting planning/paused/dropped or unlisted entries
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
                    // Fallback if legacy cached activity lacks status
                    eps = parseRangeOrSingle(activity.progress);
                }

                if (year !== 'all' && eps > 0) {
                    totalEpisodes += eps;
                    totalMinutes += eps * (activity.media?.duration || 24);
                }
                duration = eps * (activity.media?.duration || 24);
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
                if (!dailyActivity[dateString]) {
                    dailyActivity[dateString] = 0;
                }
                dailyActivity[dateString] += duration;
            }
        }
    });

    let mostActiveDay = '?';
    let maxDuration = 0;
    for (const [date, duration] of Object.entries(dailyActivity)) {
        if (duration > maxDuration) {
            maxDuration = duration;
            const [y, m, d] = date.split('-').map(Number);
            mostActiveDay = new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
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
            totalEpisodes += watchedEps;
            totalMinutes += watchedEps * (entry.media.duration || 24);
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
    }

    // For All Time mode, synchronize top-level anime & manga counts with AniList's official User.statistics
    if (year === 'all' && userStatistics) {
        if (userStatistics.anime) {
            totalAnime = userStatistics.anime.count;
            totalEpisodes = userStatistics.anime.episodesWatched;
            totalMinutes = userStatistics.anime.minutesWatched;
            if (typeof userStatistics.anime.standardDeviation === 'number') {
                const rawAnilistStdDev = userStatistics.anime.standardDeviation;
                if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') {
                    scoreStdDev = parseFloat((rawAnilistStdDev / 10).toFixed(2));
                } else if (scoreFormat === 'POINT_5') {
                    scoreStdDev = parseFloat((rawAnilistStdDev / 20).toFixed(2));
                } else if (scoreFormat === 'POINT_3') {
                    scoreStdDev = parseFloat(((rawAnilistStdDev / 100) * 3).toFixed(2));
                } else {
                    scoreStdDev = parseFloat(rawAnilistStdDev.toFixed(1));
                }
            }
            if (userStatistics.anime.statuses && userStatistics.anime.statuses.length > 0) {
                const statusMap = new Map(userStatistics.anime.statuses.map(s => [s.status, s.count]));
                completedAnime = statusMap.get('COMPLETED') ?? completedAnime;
                droppedAnime = statusMap.get('DROPPED') ?? droppedAnime;
                pausedAnime = statusMap.get('PAUSED') ?? pausedAnime;
            }
            if (userStatistics.anime.tags && userStatistics.anime.tags.length > 0) {
                topTags = userStatistics.anime.tags.slice(0, 20).map(t => ({
                    name: t.tag.name,
                    count: t.count,
                    percentage: totalAnime > 0 ? Math.round((t.count / totalAnime) * 100) : 0
                }));
            }
            if (userStatistics.anime.studios && userStatistics.anime.studios.length > 0) {
                topStudios = userStatistics.anime.studios.slice(0, 5).map(s => ({
                    name: s.studio.name,
                    count: s.count
                }));
            }
            if (userStatistics.anime.formats && userStatistics.anime.formats.length > 0) {
                topFormats = userStatistics.anime.formats.slice(0, 3).map(f => ({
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
                completedManga = statusMap.get('COMPLETED') ?? completedManga;
                droppedManga = statusMap.get('DROPPED') ?? droppedManga;
                pausedManga = statusMap.get('PAUSED') ?? pausedManga;
            }
        }
    }

    const degeneracyWeights: Record<string, number> = {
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

    let degeneracyScore = 0;
    Object.entries(genreMap).forEach(([name, data]) => {
        if (degeneracyWeights[name]) degeneracyScore += degeneracyWeights[name] * data.count;
    });
    Object.entries(tagMap).forEach(([name, count]) => {
        if (degeneracyWeights[name]) degeneracyScore += degeneracyWeights[name] * count;
    });

    const totalMedia = Math.max(1, totalAnime + mangaEntries.length);
    const normalizedDegeneracy = degeneracyScore / totalMedia;

    let degeneracyTitle = 'Neutral';
    if (normalizedDegeneracy > 15) degeneracyTitle = 'Absolute Degenerate';
    else if (normalizedDegeneracy > 5) degeneracyTitle = 'Cultured';
    else if (normalizedDegeneracy > 1) degeneracyTitle = 'Mildly Lewd';
    else if (normalizedDegeneracy < -5) degeneracyTitle = 'Pure Soul';
    else if (normalizedDegeneracy < -1) degeneracyTitle = 'Innocent';

    // Time Equivalencies
    const hours = totalMinutes / 60;
    let timeEquivalency = '';
    if (hours > 17520) timeEquivalency = `You spent over two years' worth of time watching anime.`;
    else if (hours > 8760) timeEquivalency = `You spent over a year's worth of time watching anime.`;
    else if (hours > 5000) timeEquivalency = `You could have earned a bachelor's degree in this time.`;
    else if (hours > 3240) timeEquivalency = `You could have walked across the entire United States in this time.`;
    else if (hours > 2000) timeEquivalency = `You could have mastered a complex musical instrument.`;
    else if (hours > 1000) timeEquivalency = `You could have learned a new language to fluency.`;
    else if (hours > 500) timeEquivalency = `You could have earned a private pilot's license.`;
    else if (hours > 300) timeEquivalency = `You could have walked from Paris to Berlin.`;
    else if (hours > 200) timeEquivalency = `You could have read the entire Harry Potter series ${Math.floor(hours / 60)} times.`;
    else if (hours > 100) timeEquivalency = `You could have watched every episode of Game of Thrones ${Math.floor(hours / 70)} times.`;
    else if (hours > 72) timeEquivalency = `You could have flown to the moon and back ${Math.floor(hours / 72)} times.`;
    else if (hours > 48) timeEquivalency = `You could have run ${Math.floor(hours / 4)} marathons.`;
    else if (hours > 24) timeEquivalency = `You could have driven across the country.`;
    else if (hours > 11.4) timeEquivalency = `You could have watched the Lord of the Rings extended trilogy ${Math.floor(hours / 11.4)} times.`;
    else if (hours > 5) timeEquivalency = `You could have flown from New York to London.`;
    else if (hours > 0) timeEquivalency = `You could have watched ${Math.floor(hours / 2)} full movies.`;
    else timeEquivalency = `You didn't spend much time watching anime this year!`;

    return {
        totalAnime,
        totalEpisodes,
        totalMinutes,
        totalDays: activeDaysSet.size.toString(),
        avgScore: avg,
        scoreStdDev,
        userScoreFormat: scoreFormat,
        degeneracy: { score: degeneracyScore, title: degeneracyTitle },
        timeEquivalency,
        topGenres,
        communityDistribution: GLOBAL_GENRE_DISTRIBUTION,
        topTags,
        topStudios,
        topFormats,
        topAnime,
        topManga,
        monthlyData,
        scoreDistribution: scoreDist,
        anilistScoreDistribution: anilistScoreDist,
        anilistAvgScore: anilistScoreCount > 0 ? parseFloat((totalAnilistScore / anilistScoreCount).toFixed(1)) : 0,
        personaTitle,
        animeStats: {
            epsWatched: totalEpisodes,
            completed: completedAnime,
            dropped: droppedAnime,
            paused: pausedAnime,
            meanScore: avg
        },
        mangaStats: {
            totalManga,
            chaptersRead: totalChapters,
            volumesRead: totalVolumes,
            completed: completedManga,
            dropped: droppedManga,
            paused: pausedManga,
            meanScore: mangaAvg
        },
        hottestTake,
        firstWatched,
        lastWatched,
        longestAnime,
        oldestAnime,
        socialStats: {
            mostActiveDay,
            statusPosts,
            messagesReceived,
            listActivityCount,
            totalLikes,
            biggestFan
        }
    };
};
