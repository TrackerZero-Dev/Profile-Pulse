
import { MediaListEntry } from './anilist';

export interface WrappedStats {
    totalAnime: number;
    totalEpisodes: number;
    totalMinutes: number;
    totalDays: string;
    avgScore: number;
    topGenres: { name: string; count: number; percentage: number }[];
    topStudios: { name: string; count: number }[];
    topAnime: MediaListEntry | null;
    scoreDistribution: Record<number, number>;
    personaTitle: string;
}

export const processStats = (entries: MediaListEntry[], year: number | 'all'): WrappedStats => {
    let filtered = entries;
    if (year !== 'all') {
        filtered = entries.filter(e => e.completedAt.year === year);
    }

    const totalAnime = filtered.length;
    let totalEpisodes = 0;
    let totalMinutes = 0;
    let totalScore = 0;
    let scoreCount = 0;
    const genreMap: Record<string, number> = {};
    const studioMap: Record<string, number> = {};
    const scoreDist: Record<number, number> = { 1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0, 8:0, 9:0, 10:0 };
    
    let bestAnime: MediaListEntry | null = null;

    filtered.forEach(entry => {
        totalEpisodes += entry.media.episodes || 0;
        totalMinutes += (entry.media.duration || 24) * (entry.media.episodes || 1); // Default 24min if null
        
        if (entry.score > 0) {
            totalScore += entry.score;
            scoreCount++;
            const bucket = Math.floor(entry.score); // Assuming 10 point scale or 100 point scale normalized? Anilist sends user pref format. 
            // If API returns 100 scale, standard query usually returns it in format requested or raw?
            // Usually returns user preferred format. Let's assume standard 10 or 100.
            // Actually, for simplicity in visual, let's treat anything > 10 as 100 scale and bucket by 10s.
            let s = entry.score;
            if (s > 10) s = Math.round(s / 10);
            if (s === 0) s = 1;
            if (s > 10) s = 10;
            scoreDist[s] = (scoreDist[s] || 0) + 1;
        }

        entry.media.genres.forEach(g => {
            genreMap[g] = (genreMap[g] || 0) + 1;
        });

        entry.media.studios.nodes.forEach(s => {
            studioMap[s.name] = (studioMap[s.name] || 0) + 1;
        });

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
            percentage: Math.round((count / totalAnime) * 100)
        }));

    // Top Studios
    const topStudios = Object.entries(studioMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count }));

    // Persona Logic
    let personaTitle = "The Anime Fan";
    const mainGenre = topGenres[0]?.name;
    
    if (totalAnime > 100) personaTitle = "The Binge Machine";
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

    return {
        totalAnime,
        totalEpisodes,
        totalMinutes,
        totalDays: (totalMinutes / 1440).toFixed(1),
        avgScore: scoreCount > 0 ? parseFloat((totalScore / scoreCount).toFixed(1)) : 0,
        topGenres,
        topStudios,
        topAnime: bestAnime,
        scoreDistribution: scoreDist,
        personaTitle
    };
};
