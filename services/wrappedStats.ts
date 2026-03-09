
import { MediaListEntry } from './anilist';

export interface WrappedStats {
    totalAnime: number;
    totalEpisodes: number;
    totalMinutes: number;
    totalDays: string;
    avgScore: number;
    userScoreFormat: string;
    topGenres: { name: string; count: number; percentage: number }[];
    topTags: { name: string; count: number; percentage: number }[];
    topStudios: { name: string; count: number }[];
    topFormats: { name: string; count: number }[];
    topAnime: MediaListEntry[];
    scoreDistribution: Record<number, number>;
    personaTitle: string;
    animeStats: {
        epsWatched: number;
        completed: number;
        dropped: number;
        paused: number;
        meanScore: number;
    };
    mangaStats: {
        chaptersRead: number;
        completed: number;
        dropped: number;
        paused: number;
        meanScore: number;
    };
    hottestTake: { media: MediaListEntry['media'], diff: number, userScore: number, averageScore: number } | null;
    firstWatched: MediaListEntry | null;
    lastWatched: MediaListEntry | null;
}

export const processStats = (entries: MediaListEntry[], year: number | 'all', scoreFormat: string = 'POINT_100'): WrappedStats => {
    let filtered = entries;
    if (year !== 'all') {
        filtered = entries.filter(e => {
            const completedInYear = e.completedAt?.year === year;
            const startedInYear = e.startedAt?.year === year;
            const updatedInYear = e.updatedAt ? new Date(e.updatedAt * 1000).getFullYear() === year : false;
            return completedInYear || startedInYear || updatedInYear;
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
    let completedManga = 0;
    let droppedManga = 0;
    let pausedManga = 0;
    let totalMangaScore = 0;
    let mangaScoreCount = 0;

    const genreMap: Record<string, number> = {};
    const tagMap: Record<string, number> = {};
    const studioMap: Record<string, number> = {};
    const formatMap: Record<string, number> = {};
    
    // Normalize graph to 10 buckets (1-10) regardless of scoring format
    // Initialize buckets
    const scoreDist: Record<number, number> = {};
    for(let i=1; i<=10; i++) scoreDist[i] = 0;
    
    let hottestTake: { media: MediaListEntry['media'], diff: number, userScore: number, averageScore: number } | null = null;

    // Sort entries by updatedAt for first/last
    const sortedByDate = [...filtered].sort((a, b) => a.updatedAt - b.updatedAt);
    const firstWatched = sortedByDate.length > 0 ? sortedByDate[0] : null;
    const lastWatched = sortedByDate.length > 0 ? sortedByDate[sortedByDate.length - 1] : null;

    animeEntries.forEach(entry => {
        totalEpisodes += entry.progress || 0;
        totalMinutes += (entry.progress || 0) * (entry.media.duration || 24); 
        
        if (entry.status === 'COMPLETED') completedAnime++;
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
                genreMap[g] = (genreMap[g] || 0) + 1;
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
        
        if (entry.status === 'COMPLETED') completedManga++;
        if (entry.status === 'DROPPED') droppedManga++;
        if (entry.status === 'PAUSED') pausedManga++;

        if (entry.score > 0) {
            totalMangaScore += entry.score;
            mangaScoreCount++;
        }
    });

    // Top Anime (sort by score, then progress)
    const topAnime = [...animeEntries]
        .sort((a, b) => b.score - a.score || b.progress - a.progress)
        .slice(0, 10);

    // Top Genres
    const topGenres = Object.entries(genreMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([name, count]) => ({
            name,
            count,
            percentage: totalAnime > 0 ? Math.round((count / totalAnime) * 100) : 0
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
        .slice(0, 3)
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

    return {
        totalAnime,
        totalEpisodes,
        totalMinutes,
        totalDays: (totalMinutes / 1440).toFixed(1),
        avgScore: avg,
        userScoreFormat: scoreFormat,
        topGenres,
        topTags,
        topStudios,
        topFormats,
        topAnime,
        scoreDistribution: scoreDist,
        personaTitle,
        animeStats: {
            epsWatched: totalEpisodes,
            completed: completedAnime,
            dropped: droppedAnime,
            paused: pausedAnime,
            meanScore: avg
        },
        mangaStats: {
            chaptersRead: totalChapters,
            completed: completedManga,
            dropped: droppedManga,
            paused: pausedManga,
            meanScore: mangaAvg
        },
        hottestTake,
        firstWatched,
        lastWatched
    };
};
