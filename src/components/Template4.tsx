import React from 'react';
import { AnilistUser, MediaListEntry } from '../services/anilist';
import { WrappedStats, WrappedFocusMode } from '../services/wrappedStats';
import ResilientImage from './ResilientImage';

interface Template4Props {
    stats: WrappedStats;
    user: AnilistUser;
    entries: MediaListEntry[];
    year: number | 'all';
    theme?: any;
    focusMode?: WrappedFocusMode;
}

const formatFormatLabel = (fmt?: string): string => {
    if (!fmt) return 'N/A';
    if (fmt === 'TV') return 'TV';
    if (fmt === 'OVA') return 'OVA';
    if (fmt === 'ONA') return 'ONA';
    if (fmt === 'TV_SHORT') return 'TV Short';
    if (fmt === 'ONE_SHOT') return 'One Shot';
    return fmt
        .toLowerCase()
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
};

const formatScoreDisplay = (score: number, scoreFormat: string): string => {
    if (!score || score <= 0) return '—';
    if (scoreFormat === 'POINT_100') return `${Math.round(score)}`;
    if (scoreFormat === 'POINT_10_DECIMAL') return score.toFixed(1);
    if (scoreFormat === 'POINT_10') return `${Math.round(score)}`;
    if (scoreFormat === 'POINT_5') return `${score}/5`;
    if (scoreFormat === 'POINT_3') return `${score}/3`;
    return `${score}`;
};

const Template4: React.FC<Template4Props> = ({ stats, user, year, theme, focusMode = 'balanced' }) => {
    const active = stats.modeStats?.[focusMode] || stats.modeStats?.balanced;
    const isMangaMode = focusMode === 'manga';
    const isBalancedMode = focusMode === 'balanced';

    const mangaStats = stats.mangaStats;
    const showMangaPrimary = isMangaMode || (isBalancedMode && stats.totalAnime === 0 && mangaStats.totalManga > 0);
    const showBalancedBoth = isBalancedMode && mangaStats.totalManga > 0 && stats.totalAnime > 0;

    const topEntries = active ? active.topEntries : (stats.topAnime || []);
    const activeGenres = active ? active.topGenres : (stats.topGenres || []);
    const activePersona = active ? active.personaTitle : stats.personaTitle;
    const activeAvgScore = active ? active.avgScore : stats.avgScore;
    const hottestTake = active ? active.hottestTake : stats.hottestTake;
    const longestEntry = active ? active.longestEntry : stats.longestAnime;
    const oldestEntry = active ? active.oldestEntry : stats.oldestAnime;
    const firstEntry = active ? active.firstEntry : stats.firstWatched;
    const lastEntry = active ? active.lastEntry : stats.lastWatched;
    const activeTopFormat = active?.topFormats?.[0]?.name || stats.topFormats?.[0]?.name;
    const equivalencyText = active?.equivalencyText || stats.timeEquivalency;
    const activeTitles = active ? active.totalTitles : (showMangaPrimary ? mangaStats.totalManga : stats.totalAnime);
    const hasMixedTopEntries = isBalancedMode && topEntries.some(e => e.media.type === 'ANIME') && topEntries.some(e => e.media.type === 'MANGA');

    const topTitle = isMangaMode
        ? 'Top Manga'
        : (hasMixedTopEntries ? 'Top Masterpieces' : (showMangaPrimary ? 'Top Manga' : 'Top Anime'));

    const focusLabel = focusMode === 'manga' ? 'Manga Focus' : (focusMode === 'anime' ? 'Anime Focus' : null);

    const bg = theme?.bg || '#0b1622';
    const text = theme?.text || '#e5e7eb';
    const accent = theme?.accent || '#3db4f2';
    const cardBg = theme?.cardBg || '#151f2e';
    const barBg = theme?.barBg || bg;
    const barFill = theme?.barFill || accent;
    const border = theme?.border || `${text}1f`;

    const primaryStatVal = showMangaPrimary
        ? mangaStats.chaptersRead.toLocaleString()
        : Math.round(stats.totalMinutes / 60).toLocaleString();
    const primaryStatUnit = showMangaPrimary ? 'chapters' : 'hours';
    const primaryStatLabel = showMangaPrimary ? 'Chapters Read' : 'Hours Watched';

    const completedCount = showMangaPrimary
        ? mangaStats.completed
        : (showBalancedBoth ? stats.animeStats.completed + mangaStats.completed : stats.animeStats.completed);

    const secondaryVolumeVal = showMangaPrimary
        ? mangaStats.volumesRead.toLocaleString()
        : stats.totalEpisodes.toLocaleString();
    const secondaryVolumeLabel = showMangaPrimary ? 'Volumes Read' : 'Episodes';

    const topGenreList = activeGenres.slice(0, 5);
    const topGenreMaxPct = Math.max(...topGenreList.map((g: any) => g.percentage || 0), 1);

    const kpiGridItems = [
        {
            label: 'Completed',
            value: completedCount.toLocaleString(),
        },
        {
            label: secondaryVolumeLabel,
            value: secondaryVolumeVal,
        },
        showBalancedBoth
            ? { label: 'Manga Read', value: `${mangaStats.totalManga.toLocaleString()}` }
            : { label: 'Logged', value: activeTitles.toLocaleString() },
        showBalancedBoth
            ? { label: 'Chapters', value: mangaStats.chaptersRead.toLocaleString() }
            : { label: 'Completion', value: `${active?.quickInsights?.completionRate ?? 0}%` },
        {
            label: 'Top Format',
            value: formatFormatLabel(activeTopFormat),
        },
        showBalancedBoth
            ? { label: 'Completion', value: `${active?.quickInsights?.completionRate ?? 0}%` }
            : { label: 'Peak Month', value: active?.quickInsights?.peakMonthLabel || 'N/A' },
    ];

    return (
        <div
            className="relative w-[1024px] h-[1024px] overflow-hidden p-8 flex flex-col gap-5 font-sans"
            style={{ backgroundColor: bg, color: text }}
        >
            {/* Subtle Radial Backdrop */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    backgroundImage: `radial-gradient(circle at 12% 8%, ${accent}1a 0%, transparent 45%), radial-gradient(circle at 88% 92%, ${accent}14 0%, transparent 45%)`,
                }}
            />

            {/* Row 1: Editorial Profile Header + Headline KPI Block */}
            <div className="relative z-10 flex gap-5 h-[176px] shrink-0">
                {/* Identity Card */}
                <div
                    className="flex-1 rounded-3xl p-5 flex items-center gap-6 shadow-lg relative overflow-hidden border"
                    style={{ backgroundColor: cardBg, borderColor: border }}
                >
                    {user.bannerImage && (
                        <div className="absolute inset-0 pointer-events-none">
                            <ResilientImage src={user.bannerImage} className="w-full h-full object-cover opacity-20" />
                            <div
                                className="absolute inset-0"
                                style={{
                                    background: `linear-gradient(90deg, ${cardBg} 18%, ${cardBg}d9 62%, ${cardBg}8c 100%)`,
                                }}
                            />
                        </div>
                    )}

                    <ResilientImage
                        src={user.avatar?.large || user.avatar?.medium}
                        alt={user.name}
                        className="w-28 h-28 rounded-2xl object-cover shadow-md z-10 border-2 shrink-0"
                        style={{ borderColor: accent }}
                        fallback={
                            <div
                                className="w-28 h-28 rounded-2xl shadow-md z-10 border-2 shrink-0 flex items-center justify-center text-4xl font-black"
                                style={{ borderColor: accent, backgroundColor: bg, color: accent }}
                            >
                                {user.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                        }
                    />

                    <div className="z-10 flex-1 min-w-0 flex flex-col justify-center gap-1.5">
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-80 leading-tight whitespace-nowrap">
                                    <span>{year === 'all' ? 'All Time' : year} Wrapped</span>
                                    {focusLabel && (
                                        <>
                                            <span aria-hidden="true">·</span>
                                            <span style={{ color: accent }}>{focusLabel}</span>
                                        </>
                                    )}
                                </div>
                                <h1 className="text-4xl font-black tracking-tight leading-tight truncate max-w-full whitespace-nowrap">
                                    {user.name}
                                </h1>
                            </div>

                            <div className="flex flex-col items-end text-right leading-tight shrink-0 opacity-85 pt-0.5">
                                <span className="text-[10px] font-bold uppercase tracking-widest opacity-80 whitespace-nowrap">
                                    Generated by
                                </span>
                                <span className="text-sm font-black tracking-tight mt-0.5 whitespace-nowrap" style={{ color: accent }}>
                                    Profile Pulse
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center">
                            <div
                                className="px-4 py-1.5 rounded-xl font-black text-xs tracking-widest uppercase shadow-sm whitespace-nowrap"
                                style={{ backgroundColor: accent, color: bg }}
                            >
                                {activePersona}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Headline Volume & Activity Card */}
                <div
                    className="w-[332px] rounded-3xl p-5 flex flex-col justify-between shadow-lg border shrink-0"
                    style={{ backgroundColor: cardBg, borderColor: border }}
                >
                    <div>
                        <div className="text-[11px] font-bold uppercase tracking-widest opacity-75 mb-1 whitespace-nowrap">
                            {primaryStatLabel}
                        </div>
                        <div className="flex items-baseline gap-2 whitespace-nowrap">
                            <span className="text-5xl font-black tracking-tight tabular-nums leading-none" style={{ color: accent }}>
                                {primaryStatVal}
                            </span>
                            <span className="text-lg font-bold opacity-80">{primaryStatUnit}</span>
                        </div>
                    </div>

                    <div className="pt-3 border-t grid grid-cols-2 gap-3" style={{ borderColor: border }}>
                        <div>
                            <div className="text-xl font-black tabular-nums leading-tight whitespace-nowrap" style={{ color: accent }}>
                                {stats.isQuickMode ? activeTitles.toLocaleString() : stats.totalDays}
                            </div>
                            <div className="text-[11px] font-bold uppercase tracking-wider opacity-75 whitespace-nowrap">
                                {stats.isQuickMode ? 'Titles Logged' : `Days Active${year !== 'all' ? ' / 365' : ''}`}
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-xl font-black tabular-nums leading-tight whitespace-nowrap" style={{ color: accent }}>
                                {activeAvgScore > 0 ? activeAvgScore.toFixed(1) : 'N/A'}
                            </div>
                            <div className="text-[11px] font-bold uppercase tracking-wider opacity-75 whitespace-nowrap">
                                Mean Score
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Bento Body: Left Column (Longest & Oldest + Top Showcase + Compact Hottest Take) | Right Column (2x3 Metrics + Top Genres + Reduced-Height First & Last) */}
            <div className="relative z-10 flex-1 flex gap-5 min-h-0">
                {/* Left Column (62%): Longest & Oldest Posters + Shorter Top 3 Showcase + Compact Hottest Take */}
                <div className="w-[62%] flex flex-col gap-4 min-h-0">
                    {/* Expanded Longest & Oldest Cards with Posters (above Top Masterpieces) */}
                    <div className="h-[192px] shrink-0 grid grid-cols-2 gap-4">
                        <div
                            className="rounded-3xl p-4 shadow-lg border flex items-center gap-4 min-w-0 min-h-0"
                            style={{ backgroundColor: cardBg, borderColor: border }}
                        >
                            {longestEntry && (
                                <div className="h-full aspect-[2/3] shrink-0 rounded-2xl overflow-hidden shadow-md border" style={{ borderColor: border }}>
                                    <ResilientImage
                                        src={longestEntry.media.coverImage.large || longestEntry.media.coverImage.medium}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            )}
                            <div className="flex-1 min-w-0 h-full flex flex-col justify-between py-0.5">
                                <div className="min-w-0">
                                    <div className="text-[11px] font-bold uppercase tracking-widest opacity-75 mb-1 whitespace-nowrap">
                                        {longestEntry?.media.type === 'MANGA' ? 'Longest Manga' : 'Longest Anime'}
                                    </div>
                                    <div className="text-base font-black line-clamp-2 leading-snug">
                                        {longestEntry ? (longestEntry.media.title.english || longestEntry.media.title.romaji) : 'N/A'}
                                    </div>
                                </div>
                                <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                                    <span className="text-2xl font-black tabular-nums leading-none" style={{ color: accent }}>
                                        {longestEntry
                                            ? (longestEntry.media.type === 'MANGA'
                                                ? (longestEntry.media.chapters || longestEntry.progress || '?')
                                                : (longestEntry.media.episodes || longestEntry.progress || '?'))
                                            : 'N/A'}
                                    </span>
                                    {longestEntry && (
                                        <span className="text-xs font-bold uppercase tracking-wider opacity-70">
                                            {longestEntry.media.type === 'MANGA' ? 'ch' : 'ep'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div
                            className="rounded-3xl p-4 shadow-lg border flex items-center gap-4 min-w-0 min-h-0"
                            style={{ backgroundColor: cardBg, borderColor: border }}
                        >
                            {oldestEntry && (
                                <div className="h-full aspect-[2/3] shrink-0 rounded-2xl overflow-hidden shadow-md border" style={{ borderColor: border }}>
                                    <ResilientImage
                                        src={oldestEntry.media.coverImage.large || oldestEntry.media.coverImage.medium}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            )}
                            <div className="flex-1 min-w-0 h-full flex flex-col justify-between py-0.5">
                                <div className="min-w-0">
                                    <div className="text-[11px] font-bold uppercase tracking-widest opacity-75 mb-1 whitespace-nowrap">
                                        {oldestEntry?.media.type === 'MANGA' ? 'Oldest Manga' : 'Oldest Anime'}
                                    </div>
                                    <div className="text-base font-black line-clamp-2 leading-snug">
                                        {oldestEntry ? (oldestEntry.media.title.english || oldestEntry.media.title.romaji) : 'N/A'}
                                    </div>
                                </div>
                                <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                                    <span className="text-2xl font-black tabular-nums leading-none" style={{ color: accent }}>
                                        {oldestEntry?.media.startDate?.year || 'N/A'}
                                    </span>
                                    {oldestEntry?.media.startDate?.year && (
                                        <span className="text-xs font-bold uppercase tracking-wider opacity-70">
                                            Released
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Top 3 Posters Showcase (-20% height) */}
                    <div
                        className="flex-1 rounded-3xl p-5 flex flex-col shadow-lg border overflow-hidden min-h-0"
                        style={{ backgroundColor: cardBg, borderColor: border }}
                    >
                        <div className="flex justify-between items-center mb-3 shrink-0">
                            <h3 className="text-lg font-black uppercase tracking-wider whitespace-nowrap">{topTitle}</h3>
                            <span className="text-xs font-bold uppercase tracking-widest opacity-75 whitespace-nowrap">
                                Top {Math.min(3, topEntries.length)} Selection
                            </span>
                        </div>

                        <div className="flex-1 flex gap-4 min-h-0">
                            {topEntries.length > 0 ? topEntries.slice(0, 3).map((entry, i) => {
                                const isManga = entry.media.type === 'MANGA';
                                const scoreLabel = formatScoreDisplay(entry.score, stats.userScoreFormat);
                                const progressText = isManga
                                    ? `${entry.progress || 0} ch`
                                    : `${entry.progress || 0} ep`;

                                return (
                                    <div
                                        key={entry.media.id}
                                        className="flex-1 relative rounded-2xl overflow-hidden shadow-md border"
                                        style={{ borderColor: border }}
                                    >
                                        <ResilientImage src={entry.media.coverImage.large} className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/20" />

                                        {/* Rank Flag */}
                                        <div
                                            className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-sm font-black tabular-nums shadow-md"
                                            style={i === 0
                                                ? { backgroundColor: accent, color: bg }
                                                : { backgroundColor: 'rgba(0,0,0,0.75)', color: '#ffffff' }
                                            }
                                        >
                                            #{i + 1}
                                        </div>

                                        {hasMixedTopEntries && (
                                            <div className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-black/75 text-white text-[10px] font-black uppercase tracking-wider">
                                                {isManga ? 'MG' : 'AN'}
                                            </div>
                                        )}

                                        <div className="absolute bottom-4 left-4 right-4">
                                            <div className="text-sm font-black text-white line-clamp-2 leading-snug mb-1.5 drop-shadow">
                                                {entry.media.title.english || entry.media.title.romaji}
                                            </div>
                                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/85 tabular-nums whitespace-nowrap">
                                                <span>{scoreLabel !== '—' ? `★ ${scoreLabel}` : 'Unrated'}</span>
                                                <span aria-hidden="true">·</span>
                                                <span>{progressText}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            }) : (
                                <div className="flex-1 flex items-center justify-center opacity-60 text-lg font-bold">
                                    No entries found
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Compact Hottest Take / Equivalency Fallback */}
                    {hottestTake ? (
                        <div
                            className="h-[160px] shrink-0 rounded-3xl p-4 shadow-lg flex items-center justify-between gap-5 border min-h-0"
                            style={{ backgroundColor: cardBg, borderColor: border }}
                        >
                            <div className="flex items-center gap-4 h-full min-w-0 flex-1">
                                <div className="h-full aspect-[2/3] shrink-0 rounded-2xl overflow-hidden shadow-md border" style={{ borderColor: border }}>
                                    <ResilientImage
                                        src={hottestTake.media.coverImage.large || hottestTake.media.coverImage.medium}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
                                    <div className="text-[11px] font-bold uppercase tracking-widest opacity-80 whitespace-nowrap">
                                        Hottest Take
                                    </div>
                                    <div className="text-lg font-black line-clamp-2 leading-snug">
                                        {hottestTake.media.title.english || hottestTake.media.title.romaji}
                                    </div>
                                    {hottestTake.media.genres?.length > 0 && (
                                        <div className="text-[11px] font-bold uppercase tracking-wider opacity-65 truncate whitespace-nowrap">
                                            {hottestTake.media.genres.slice(0, 3).join(' · ')}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div
                                className="rounded-2xl px-4 py-3 border grid grid-cols-3 gap-4 text-center shrink-0"
                                style={{ backgroundColor: barBg, borderColor: border }}
                            >
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-75 mb-0.5 whitespace-nowrap">You</div>
                                    <div className="text-2xl font-black tabular-nums leading-none whitespace-nowrap" style={{ color: accent }}>
                                        {Math.round(hottestTake.userScore)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-75 mb-0.5 whitespace-nowrap">AL</div>
                                    <div className="text-2xl font-black tabular-nums leading-none whitespace-nowrap">
                                        {Math.round(hottestTake.averageScore)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-75 mb-0.5 whitespace-nowrap">Diff</div>
                                    <div className="text-2xl font-black tabular-nums leading-none whitespace-nowrap" style={{ color: accent }}>
                                        {hottestTake.diff > 0 ? `+${Math.round(hottestTake.diff)}` : Math.round(hottestTake.diff)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div
                            className="h-[160px] shrink-0 rounded-3xl px-6 py-5 shadow-lg flex items-center justify-between gap-6 border min-h-0"
                            style={{ backgroundColor: cardBg, borderColor: border }}
                        >
                            <div className="min-w-0 flex-1">
                                <div className="text-[11px] font-bold uppercase tracking-widest opacity-75 mb-1.5 whitespace-nowrap">
                                    {isMangaMode ? 'Reading Equivalency' : 'Time Equivalency'}
                                </div>
                                <div className="text-lg font-black line-clamp-2 leading-snug">
                                    {equivalencyText || 'Consistent dedication across your list.'}
                                </div>
                            </div>
                            <div
                                className="rounded-2xl px-5 py-3.5 border text-right shrink-0"
                                style={{ backgroundColor: barBg, borderColor: border }}
                            >
                                <div className="text-[10px] font-bold uppercase tracking-wider opacity-75 mb-0.5 whitespace-nowrap">Score Spread</div>
                                <div className="text-2xl font-black tabular-nums whitespace-nowrap" style={{ color: accent }}>
                                    {active?.scoreStdDev ? active.scoreStdDev.toFixed(1) : stats.scoreStdDev.toFixed(1)}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column (38%): 2x3 Metrics + Top 5 Genres + Reduced-Height First & Last */}
                <div className="w-[38%] flex flex-col gap-4 min-h-0">
                    {/* 2x3 Metrics Grid */}
                    <div
                        className="rounded-3xl px-5 py-4 shadow-lg border grid grid-cols-2 gap-x-4 gap-y-2.5 shrink-0"
                        style={{ backgroundColor: cardBg, borderColor: border }}
                    >
                        {kpiGridItems.map((item) => (
                            <div key={item.label} className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-widest opacity-75 mb-0.5 whitespace-nowrap">
                                    {item.label}
                                </div>
                                <div className="text-2xl font-black tabular-nums leading-tight truncate whitespace-nowrap" style={{ color: accent }}>
                                    {item.value}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Top 5 Genres with Proportional Bars */}
                    <div
                        className="flex-1 rounded-3xl px-5 py-4 shadow-lg border flex flex-col justify-between min-h-0"
                        style={{ backgroundColor: cardBg, borderColor: border }}
                    >
                        <div className="flex items-center justify-between mb-2 shrink-0">
                            <span className="text-xs font-bold uppercase tracking-widest opacity-80 whitespace-nowrap">Top Genres</span>
                            <span className="text-[11px] font-bold uppercase tracking-wider opacity-70 whitespace-nowrap">Time Share</span>
                        </div>

                        <div className="flex-1 flex flex-col justify-between gap-1.5 min-h-0">
                            {topGenreList.length > 0 ? topGenreList.map((g: any, i: number) => {
                                const pct = Math.max(0, Math.round(g.percentage || 0));
                                const widthPct = Math.max(8, Math.round(((g.percentage || 0) / topGenreMaxPct) * 100));
                                return (
                                    <div key={g.name} className="space-y-1">
                                        <div className="flex items-baseline justify-between gap-2">
                                            <div className="flex items-baseline gap-2 min-w-0">
                                                <span className="text-[11px] font-black tabular-nums opacity-80 shrink-0" style={{ color: accent }}>
                                                    0{i + 1}.
                                                </span>
                                                <span className="text-sm font-extrabold truncate whitespace-nowrap">{g.name}</span>
                                            </div>
                                            <span className="text-xs font-black tabular-nums opacity-85 shrink-0 whitespace-nowrap">
                                                {pct}%
                                            </span>
                                        </div>
                                        <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: barBg }}>
                                            <div
                                                className="h-full rounded-full"
                                                style={{ width: `${widthPct}%`, backgroundColor: barFill }}
                                            />
                                        </div>
                                    </div>
                                );
                            }) : (
                                <div className="text-sm opacity-60 font-semibold">No genre data</div>
                            )}
                        </div>
                    </div>

                    {/* First & Last Card (-20% height) */}
                    <div
                        className="h-[278px] shrink-0 rounded-3xl p-4 shadow-lg flex flex-col border min-h-0"
                        style={{ backgroundColor: cardBg, borderColor: border }}
                    >
                        <div className="flex items-center justify-between mb-2.5 shrink-0 px-1">
                            <span className="text-xs font-bold uppercase tracking-widest opacity-80 whitespace-nowrap">First &amp; Last</span>
                            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65 whitespace-nowrap">Journey</span>
                        </div>
                        <div className="flex-1 flex gap-3 min-h-0">
                            {[
                                { label: 'First', entry: firstEntry },
                                { label: 'Last', entry: lastEntry },
                            ].map(({ label, entry }) => (
                                <div
                                    key={label}
                                    className="flex-1 relative rounded-2xl overflow-hidden border shadow-sm min-h-0"
                                    style={{ borderColor: border, backgroundColor: barBg }}
                                >
                                    {entry ? (
                                        <>
                                            <ResilientImage src={entry.media.coverImage.large} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/20" />
                                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                                                {label}
                                            </span>
                                            {isBalancedMode && stats.totalAnime > 0 && mangaStats.totalManga > 0 && (
                                                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[9px] font-black uppercase tracking-wider">
                                                    {entry.media.type === 'MANGA' ? 'MG' : 'AN'}
                                                </span>
                                            )}
                                            <div className="absolute bottom-2.5 left-2.5 right-2.5 text-xs font-bold text-white line-clamp-2 leading-snug drop-shadow">
                                                {entry.media.title.english || entry.media.title.romaji}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center opacity-60 text-xs font-bold uppercase">
                                            <span>{label}</span>
                                            <span className="opacity-70">N/A</span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Template4;
