
import { MediaListEntry } from './anilist';

export interface WrappedStats {
    totalAnime: number;
    totalEpisodes: number;
    totalMinutes: number;
    totalDays: string;
    avgScore: number;
    userScoreFormat: string;
    topGenres: { name: string; count: number; percentage: number }[];
    topStudios: { name: string; count: number }[];
    topFormats: { name: string; count: number }[];
    topAnime: MediaListEntry | null;
    scoreDistribution: Record<number, number>;
    personaTitle: string;
}

export const processStats = (entries: MediaListEntry[], year: number | 'all', scoreFormat: string = 'POINT_100'): WrappedStats => {
    let filtered = entries;
    if (year !== 'all') {
        filtered = entries.filter(e => e.completedAt?.year === year);
    }

    const animeEntries = filtered.filter(e => e.media.type === 'ANIME');
    const totalAnime = animeEntries.length;
    let totalEpisodes = 0;
    let totalMinutes = 0;
    let totalScore = 0;
    let scoreCount = 0;
    const genreMap: Record<string, number> = {};
    const studioMap: Record<string, number> = {};
    const formatMap: Record<string, number> = {};
    
    // Normalize graph to 10 buckets (1-10) regardless of scoring format
    // Initialize buckets
    const scoreDist: Record<number, number> = {};
    for(let i=1; i<=10; i++) scoreDist[i] = 0;
    
    let bestAnime: MediaListEntry | null = null;

    animeEntries.forEach(entry => {
        totalEpisodes += entry.media.episodes || 0;
        totalMinutes += (entry.media.duration || 24) * (entry.media.episodes || 1); 
        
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
        }

        // Safety check for genres
        if (entry.media.genres && Array.isArray(entry.media.genres)) {
            entry.media.genres.forEach(g => {
                genreMap[g] = (genreMap[g] || 0) + 1;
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

        if (!bestAnime || entry.score > bestAnime.score) {
            bestAnime = entry;
        }
    });

    // Top Genres
    const topGenres = Object.entries(genreMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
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
        avg = parseFloat((totalScore / scoreCount).toFixed(1));
    }

    return {
        totalAnime,
        totalEpisodes,
        totalMinutes,
        totalDays: (totalMinutes / 1440).toFixed(1),
        avgScore: avg,
        userScoreFormat: scoreFormat,
        topGenres,
        topStudios,
        topFormats,
        topAnime: bestAnime,
        scoreDistribution: scoreDist,
        personaTitle
    };
};
