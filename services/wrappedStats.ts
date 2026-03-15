
import { MediaListEntry, Activity } from './anilist';

export interface WrappedStats {
    totalAnime: number;
    totalEpisodes: number;
    totalMinutes: number;
    totalDays: string;
    avgScore: number;
    userScoreFormat: string;
    topGenres: { name: string; count: number; percentage: number; userAvgScore: number; anilistAvgScore: number }[];
    topTags: { name: string; count: number; percentage: number }[];
    topStudios: { name: string; count: number }[];
    topFormats: { name: string; count: number }[];
    topAnime: MediaListEntry[];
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

export const processStats = (entries: MediaListEntry[], year: number | 'all', scoreFormat: string = 'POINT_100', activities: Activity[] = []): WrappedStats => {
    let filtered = entries;
    let filteredActivities = activities;
    
    if (year !== 'all') {
        filtered = entries.filter(e => {
            const completedInYear = e.completedAt?.year === year;
            const startedInYear = e.startedAt?.year === year;
            const updatedInYear = e.updatedAt ? new Date(e.updatedAt * 1000).getFullYear() === year : false;
            return completedInYear || startedInYear || updatedInYear;
        });
        
        filteredActivities = activities.filter(a => {
            const activityYear = new Date(a.createdAt * 1000).getFullYear();
            return activityYear === year;
        });
    }

    const animeEntries = filtered.filter(e => e.media.type === 'ANIME');
    const mangaEntries = filtered.filter(e => e.media.type === 'MANGA');
    
    const totalAnime = animeEntries.length;
    let totalEpisodes = 0;
    let totalMinutes = 0;
    let totalScore = 0;
    let scoreCount = 0;
    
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

    const genreMap: Record<string, { count: number; userTotalScore: number; userScoreCount: number; anilistTotalScore: number; anilistScoreCount: number }> = {};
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

    // Sort entries by updatedAt for first/last
    const nonPlanning = filtered.filter(e => e.status !== 'PLANNING');
    const sortedByDate = [...nonPlanning].sort((a, b) => a.updatedAt - b.updatedAt);
    const firstWatched = sortedByDate.length > 0 ? sortedByDate[0] : null;
    const lastWatched = sortedByDate.length > 0 ? sortedByDate[sortedByDate.length - 1] : null;

    let longestAnime: MediaListEntry | null = null;
    let oldestAnime: MediaListEntry | null = null;

    animeEntries.forEach(entry => {
        totalEpisodes += entry.progress || 0;
        totalMinutes += (entry.progress || 0) * (entry.media.duration || 24); 
        
        if (entry.status === 'COMPLETED') {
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
            
            // Bucket Logic
            let bucket = 0;
            const s = entry.score;

            if (scoreFormat === 'POINT_100') {
                bucket = Math.round(s / 10);
                if (bucket === 0 && s > 0) bucket = 1;
            } else if (scoreFormat === 'POINT_10_DECIMAL' || scoreFormat === 'POINT_10') {
                bucket = Math.floor(s);
            } else if (scoreFormat === 'POINT_5') {
                bucket = Math.round(s * 2); 
            } else if (scoreFormat === 'POINT_3') {
                // 1=:(, 2=:|, 3=:)
                if (s === 1) bucket = 2; // bad -> low
                else if (s === 2) bucket = 5; // mid
                else if (s === 3) bucket = 9; // good
            }

            if (bucket < 1) bucket = 1;
            if (bucket > 10) bucket = 10;
            
            scoreDist[bucket] = (scoreDist[bucket] || 0) + 1;

            // Calculate Anilist Score Dist for the same anime
            if (entry.media.averageScore) {
                let anilistBucket = Math.round(entry.media.averageScore / 10);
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
            entry.media.genres.forEach(g => {
                if (!genreMap[g]) {
                    genreMap[g] = { count: 0, userTotalScore: 0, userScoreCount: 0, anilistTotalScore: 0, anilistScoreCount: 0 };
                }
                genreMap[g].count += 1;
                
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

        // Safety check for tags
        if (entry.media.tags && Array.isArray(entry.media.tags)) {
            entry.media.tags.forEach(t => {
                if (t && t.name) {
                    tagMap[t.name] = (tagMap[t.name] || 0) + 1;
                }
            });
        }

        // Safety check for studios
        if (entry.media.studios?.nodes && Array.isArray(entry.media.studios.nodes)) {
            entry.media.studios.nodes.forEach(s => {
                studioMap[s.name] = (studioMap[s.name] || 0) + 1;
            });
        }

        if (entry.media.format) {
            formatMap[entry.media.format] = (formatMap[entry.media.format] || 0) + 1;
        }
    });

    mangaEntries.forEach(entry => {
        totalChapters += entry.progress || 0;
        totalVolumes += entry.progressVolumes || 0;
        
        if (entry.status === 'COMPLETED') completedManga++;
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
    const topAnime = [...uniqueAnimeEntries]
        .sort((a, b) => b.score - a.score || b.progress - a.progress)
        .slice(0, 10);

    // Top Genres
    const topGenres = Object.entries(genreMap)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 20)
        .map(([name, data]) => ({
            name,
            count: data.count,
            percentage: totalAnime > 0 ? Math.round((data.count / totalAnime) * 100) : 0,
            userAvgScore: data.userScoreCount > 0 ? data.userTotalScore / data.userScoreCount : 0,
            anilistAvgScore: data.anilistScoreCount > 0 ? data.anilistTotalScore / data.anilistScoreCount : 0
        }));

    // Top Tags
    const topTags = Object.entries(tagMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([name, count]) => ({
            name,
            count,
            percentage: totalAnime > 0 ? Math.round((count / totalAnime) * 100) : 0
        }));

    // Top Studios
    const topStudios = Object.entries(studioMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));

    // Top Formats
    const topFormats = Object.entries(formatMap)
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

    // Average Score Formatted
    let avg = 0;
    if (scoreCount > 0) {
        avg = parseFloat((totalScore / scoreCount).toFixed(2));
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

    filteredActivities.forEach(activity => {
        const date = new Date(activity.createdAt * 1000);
        const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        activeDaysSet.add(dateString);

        if (activity.likeCount) {
            totalLikes += activity.likeCount;
        }
        if (activity.likes) {
            activity.likes.forEach(user => {
                fanMap[user.name] = (fanMap[user.name] || 0) + 1;
            });
        }

        if (activity.type === 'TEXT') {
            statusPosts++;
        } else if (activity.type === 'MESSAGE') {
            messagesReceived++;
        } else if (activity.type === 'ANIME_LIST' || activity.type === 'MANGA_LIST') {
            listActivityCount++;
            
            // Calculate daily activity duration
            let duration = 0;
            if (activity.type === 'ANIME_LIST' && activity.media?.duration) {
                // If progress is "10", we assume 1 episode. If it's "1 - 10", we assume 10 episodes.
                // For simplicity, we just add the duration of 1 episode per list activity, 
                // or parse the progress if possible.
                let eps = 1;
                if (activity.progress) {
                    const match = activity.progress.match(/(\d+)\s*-\s*(\d+)/);
                    if (match) {
                        eps = parseInt(match[2]) - parseInt(match[1]) + 1;
                    }
                }
                duration = eps * activity.media.duration;
            } else if (activity.type === 'MANGA_LIST') {
                // Approximate 5 minutes per chapter
                let chapters = 1;
                if (activity.progress) {
                    const match = activity.progress.match(/(\d+)\s*-\s*(\d+)/);
                    if (match) {
                        chapters = parseInt(match[2]) - parseInt(match[1]) + 1;
                    }
                }
                duration = chapters * 5;
            }
            
            if (!dailyActivity[dateString]) {
                dailyActivity[dateString] = 0;
            }
            dailyActivity[dateString] += duration;
        }
    });

    let mostActiveDay = '?';
    let maxDuration = 0;
    for (const [date, duration] of Object.entries(dailyActivity)) {
        if (duration > maxDuration) {
            maxDuration = duration;
            mostActiveDay = new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }
    }

    let biggestFan: { name: string; count: number } | null = null;
    for (const [name, count] of Object.entries(fanMap)) {
        if (!biggestFan || count > biggestFan.count) {
            biggestFan = { name, count };
        }
    }

    return {
        totalAnime,
        totalEpisodes,
        totalMinutes,
        totalDays: activeDaysSet.size.toString(),
        avgScore: avg,
        userScoreFormat: scoreFormat,
        topGenres,
        topTags,
        topStudios,
        topFormats,
        topAnime,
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
            totalManga: mangaEntries.length,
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
