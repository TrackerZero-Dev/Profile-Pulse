
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { fetchUserMediaList, fetchAnilistUser, searchAnilistUsers, fetchUserActivities, AnilistSearchResult, MediaListEntry, AnilistUser } from '../services/anilist';
import { processStats, WrappedStats } from '../services/wrappedStats';
import { toPng } from 'html-to-image';
import { Link } from 'react-router-dom';
import { CheckIcon, TrashIcon, SettingsIcon, CloseIcon } from '../components/Icons';
import ColorPicker from '../components/ColorPicker';
import Dropdown from '../components/Dropdown';
import { dbService } from '../services/db';
import Template1 from '../components/Template1';
import Template2 from '../components/Template2';
import Template3 from '../components/Template3';
import Template4 from '../components/Template4';
import { get, set } from 'idb-keyval';
import { supabase } from '../services/supabase';

// --- COLOR EXTRACTION ---
const extractDominantColor = (imageUrl: string): Promise<string | null> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            
            // Downscale for performance
            canvas.width = 50;
            canvas.height = 50;
            ctx.drawImage(img, 0, 0, 50, 50);
            
            try {
                const imageData = ctx.getImageData(0, 0, 50, 50).data;
                let r = 0, g = 0, b = 0, count = 0;
                
                for (let i = 0; i < imageData.length; i += 4) {
                    // Skip transparent/very dark/very light pixels
                    if (imageData[i+3] < 128) continue;
                    const brightness = (imageData[i] * 299 + imageData[i+1] * 587 + imageData[i+2] * 114) / 1000;
                    if (brightness < 20 || brightness > 240) continue;
                    
                    r += imageData[i];
                    g += imageData[i+1];
                    b += imageData[i+2];
                    count++;
                }
                
                if (count === 0) return resolve(null);
                
                r = Math.floor(r / count);
                g = Math.floor(g / count);
                b = Math.floor(b / count);
                
                // Convert to hex
                const hex = '#' + [r, g, b].map(x => {
                    const h = x.toString(16);
                    return h.length === 1 ? '0' + h : h;
                }).join('');
                
                resolve(hex);
            } catch (e) {
                resolve(null);
            }
        };
        img.onerror = () => resolve(null);
        img.src = imageUrl;
    });
};

// --- Theme Definitions ---
interface ThemeConfig {
    label: string;
    bg: string;
    text: string;
    accent: string;
    cardBg: string;
    barBg: string;
    barFill: string;
    border: string;
}

const DEFAULT_THEMES: Record<string, ThemeConfig> = {
    dynamic: { label: 'Dynamic', bg: '#0b1622', text: '#e5e7eb', accent: '#3db4f2', cardBg: '#151f2e', barBg: '#0b1622', barFill: '#3db4f2', border: '#151f2e' },
    dark: { label: 'Dark', bg: '#0b1622', text: '#e5e7eb', accent: '#3db4f2', cardBg: '#151f2e', barBg: '#0b1622', barFill: '#3db4f2', border: '#151f2e' },
    light: { label: 'Light', bg: '#f5f7fa', text: '#5c728a', accent: '#3db4f2', cardBg: '#ffffff', barBg: '#edf1f5', barFill: '#3db4f2', border: '#edf1f5' },
    midnight: { label: 'Midnight', bg: '#000000', text: '#d1d5db', accent: '#c084fc', cardBg: '#111111', barBg: '#222222', barFill: '#a855f7', border: '#222222' },
    sunset: { label: 'Sunset', bg: '#2c0e0e', text: '#ffd7d7', accent: '#fb923c', cardBg: '#4a1c1c', barBg: '#5e2a2a', barFill: '#f97316', border: '#5e2a2a' },
    forest: { label: 'Forest', bg: '#051f12', text: '#dcfce7', accent: '#4ade80', cardBg: '#0a331e', barBg: '#051f12', barFill: '#22c55e', border: '#0a331e' },
    ocean: { label: 'Ocean', bg: '#082f49', text: '#e0f2fe', accent: '#22d3ee', cardBg: '#0c4a6e', barBg: '#082f49', barFill: '#06b6d4', border: '#0c4a6e' },
    candy: { label: 'Candy', bg: '#fdf2f8', text: '#831843', accent: '#ec4899', cardBg: '#fce7f3', barBg: '#ffffff', barFill: '#ec4899', border: '#fbcfe8' },
    cyber: { label: 'Cyber', bg: '#09090b', text: '#e4e4e7', accent: '#facc15', cardBg: '#18181b', barBg: '#000000', barFill: '#facc15', border: '#ca8a04' },
    royal: { label: 'Royal', bg: '#1e1b4b', text: '#eef2ff', accent: '#fcd34d', cardBg: '#312e81', barBg: '#1e1b4b', barFill: '#fbbf24', border: '#4338ca' },
    monochrome: { label: 'Mono', bg: '#171717', text: '#d4d4d4', accent: '#ffffff', cardBg: '#262626', barBg: '#404040', barFill: '#ffffff', border: '#404040' },
    retro: { label: 'Retro', bg: '#f5ebe0', text: '#6d597a', accent: '#d5bdaf', cardBg: '#e3d5ca', barBg: '#d6ccc2', barFill: '#b5838d', border: '#d5bdaf' },
    lavender: { label: 'Lavender', bg: '#f3e8ff', text: '#581c87', accent: '#9333ea', cardBg: '#ffffff', barBg: '#f3e8ff', barFill: '#c084fc', border: '#e9d5ff' }
};

// --- CONSTANTS ---
const BASE_WIDTH = 1080;
const PADDING = 25; // Safe zone
const GRID_WIDTH = BASE_WIDTH - (PADDING * 2); // 1030px available for content
const GRID_COLS = 12;
const UNIT_SIZE = GRID_WIDTH / GRID_COLS; // ~85.83px

const LAYOUT_SPECS = {
    portrait: { rows: 20, label: 'Portrait (3:5)' },
    square: { rows: 12, label: 'Square (1:1)' },
    landscape: { rows: 8, label: 'Landscape (3:2)' }
};

// Card Box Definitions (Height in Rows) - Updated to Base-4 System
const CARD_SPECS: Record<string, { fullH: number, halfH: number }> = {
    header: { fullH: 2, halfH: 2 },
    persona: { fullH: 2, halfH: 2 },
    hero: { fullH: 4, halfH: 4 },
    top_anime: { fullH: 5, halfH: 5 },
    genres: { fullH: 4, halfH: 4 },
    studios: { fullH: 4, halfH: 4 },
    score_dist: { fullH: 4, halfH: 4 },
    formats: { fullH: 2, halfH: 2 }
};

// --- Icons ---
const DragHandleIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-move"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>;
const ResizeHandleIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="cursor-se-resize opacity-50"><line x1="22" y1="2" x2="2" y2="22"></line><line x1="22" y1="12" x2="12" y2="22"></line></svg>;
const ScaleIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="cursor-sw-resize opacity-50"><line x1="14" y1="2" x2="2" y2="14"></line><line x1="2" y1="22" x2="22" y2="2"></line><line x1="2" y1="14" x2="2" y2="22"></line><line x1="2" y1="22" x2="10" y2="22"></line></svg>;
const MoveUpIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>;
const MoveDownIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>;
const GridIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line></svg>;
const FitScreenIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>;
const AlignLeftIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="17" y1="10" x2="3" y2="10"></line><line x1="21" y1="6" x2="3" y2="6"></line><line x1="21" y1="14" x2="3" y2="14"></line><line x1="17" y1="18" x2="3" y2="18"></line></svg>;
const AlignCenterIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="21" y1="10" x2="3" y2="10"></line><line x1="21" y1="6" x2="3" y2="6"></line><line x1="21" y1="14" x2="3" y2="14"></line><line x1="21" y1="18" x2="3" y2="18"></line></svg>; 
const AlignRightIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="21" y1="10" x2="7" y2="10"></line><line x1="21" y1="6" x2="3" y2="6"></line><line x1="21" y1="14" x2="3" y2="14"></line><line x1="21" y1="18" x2="7" y2="18"></line></svg>;

const MoveButton = ({ onClick, dir, disabled }: { onClick: () => void, dir: 'up' | 'down', disabled: boolean }) => (
    <button 
        onClick={onClick} 
        disabled={disabled}
        className={`w-10 h-3 flex items-center justify-center rounded border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 transition-all ${disabled ? 'opacity-20 cursor-not-allowed' : 'hover:bg-anilist-blue hover:text-white hover:border-anilist-blue text-gray-400'}`}
    >
        {dir === 'up' ? <MoveUpIcon /> : <MoveDownIcon />}
    </button>
);

// --- Helper Components for Charts ---

const PieChart = ({ data, theme, hollow = false }: { data: { value: number, label: string }[], theme: ThemeConfig, hollow?: boolean }) => {
    const total = data.reduce((sum, d) => sum + d.value, 0);
    let currentAngle = 0;
    const getOp = (i: number) => 1 - (i * 0.15);

    return (
        <div className="relative w-full h-40 mx-auto flex items-center justify-center">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
                {data.map((d, i) => {
                    if (d.value === 0) return null;
                    const percentage = d.value / total;
                    const angle = percentage * 360;
                    
                    const x1 = 60 + 50 * Math.cos(Math.PI * currentAngle / 180);
                    const y1 = 60 + 50 * Math.sin(Math.PI * currentAngle / 180);
                    const x2 = 60 + 50 * Math.cos(Math.PI * (currentAngle + angle) / 180);
                    const y2 = 60 + 50 * Math.sin(Math.PI * (currentAngle + angle) / 180);
                    
                    const largeArc = angle > 180 ? 1 : 0;
                    const pathData = `M 60 60 L ${x1} ${y1} A 50 50 0 ${largeArc} 1 ${x2} ${y2} Z`;
                    
                    const midAngle = currentAngle + angle / 2;
                    const rad = Math.PI * midAngle / 180;
                    const textRadius = hollow ? 42 : 32; 
                    const tx = 60 + textRadius * Math.cos(rad);
                    const ty = 60 + textRadius * Math.sin(rad);
                    
                    let rotate = midAngle;
                    if (rotate > 90 && rotate < 270) rotate -= 180;

                    const el = (
                        <g key={d.label}>
                            <path d={pathData} fill={theme.accent} fillOpacity={getOp(i)} stroke={theme.cardBg} strokeWidth="1" />
                            {percentage > 0.05 && (
                                <text 
                                    x={tx} 
                                    y={ty} 
                                    fill={theme.text} 
                                    fontSize="4" 
                                    fontWeight="bold" 
                                    textAnchor="middle" 
                                    dominantBaseline="middle"
                                    transform={`rotate(${rotate}, ${tx}, ${ty})`}
                                    style={{ textShadow: `0 0 2px ${theme.cardBg}` }}
                                >
                                    {d.label.slice(0, 10)}
                                </text>
                            )}
                        </g>
                    );
                    currentAngle += angle;
                    return el;
                })}
                {hollow && <circle cx="60" cy="60" r="30" fill={theme.cardBg} />}
            </svg>
        </div>
    );
};

const LineChart = ({ data, data2, theme }: { data: number[], data2?: number[], theme: ThemeConfig }) => {
    const max1 = Math.max(...data, 1);
    const max2 = data2 ? Math.max(...data2, 1) : 1;
    const overallMax = Math.max(max1, max2);

    const getPoints = (dataset: number[]) => dataset.map((d, i) => {
        const x = (i / (dataset.length - 1)) * 100;
        const y = 100 - ((d / overallMax) * 100);
        return `${x},${y}`;
    }).join(' ');

    const points1 = getPoints(data);
    const points2 = data2 ? getPoints(data2) : '';

    return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" preserveAspectRatio="none">
            {data2 && <polyline fill="none" stroke={theme.text} strokeOpacity="0.3" strokeWidth="2" strokeDasharray="4 4" points={points2} vectorEffect="non-scaling-stroke" />}
            <polyline fill="none" stroke={theme.accent} strokeWidth="2" points={points1} vectorEffect="non-scaling-stroke" />
            
            {data2 && data2.map((d, i) => {
                 const x = (i / (data2.length - 1)) * 100;
                 const y = 100 - ((d / overallMax) * 100);
                 return <circle key={`d2-${i}`} cx={x} cy={y} r="2" fill={theme.cardBg} stroke={theme.text} strokeOpacity="0.5" strokeWidth="1" />
            })}
            
            {data.map((d, i) => {
                 const x = (i / (data.length - 1)) * 100;
                 const y = 100 - ((d / overallMax) * 100);
                 return <circle key={`d1-${i}`} cx={x} cy={y} r="3" fill={theme.cardBg} stroke={theme.accent} strokeWidth="1" />
            })}
        </svg>
    );
};

// --- Renderers ---

interface CardSettings {
    variant: 'default' | 'poster' | 'minimal' | 'stat';
    chartType?: 'bar' | 'pie' | 'doughnut' | 'list' | 'line';
    opacity: number;
    bgColor?: string;
    textColor?: string;
    alignment?: 'left' | 'center' | 'right';
}

interface WrappedCardProps {
    stats: WrappedStats;
    theme: ThemeConfig;
    width: 'full' | 'half' | 'third' | 'quarter' | 'custom';
    data: any;
    settings?: CardSettings;
}

const getFlexAlign = (align?: string) => {
    if (align === 'left') return 'items-start text-left';
    if (align === 'right') return 'items-end text-right';
    return 'items-center text-center';
};

const renderers: Record<string, React.FC<WrappedCardProps>> = {
    header: ({ data, theme, width, settings }) => (
        <div className={`flex flex-col justify-center ${getFlexAlign(settings?.alignment || (width === 'half' ? 'center' : 'left'))} p-6 h-full w-full`} style={{ color: settings?.textColor || theme.text }}>
            <h2 className="text-4xl font-black uppercase tracking-tighter leading-none mb-2">
                {data.year === 'all' ? 'All Time' : data.year}
                <br/>
                <span style={{ color: theme.accent }}>Wrapped</span>
            </h2>
            {data.showUser && <p className="text-lg font-bold opacity-60">@{data.username}</p>}
        </div>
    ),
    persona: ({ stats, theme, width, settings }) => (
        <div className={`flex flex-col justify-center ${getFlexAlign(settings?.alignment || (width === 'half' ? 'center' : 'right'))} p-6 h-full w-full`}>
            <div className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-2" style={{ color: settings?.textColor || theme.text }}>Profile Pulse</div>
            <div className="text-sm font-bold px-4 py-2 rounded-xl inline-block shadow-sm border border-black/5" style={{ backgroundColor: theme.barBg, color: theme.accent }}>
                {stats.personaTitle}
            </div>
        </div>
    ),
    hero: ({ stats, theme, settings }) => (
        <div className={`rounded-3xl p-6 border flex flex-col justify-center ${getFlexAlign(settings?.alignment || 'center')} h-full w-full shadow-sm relative overflow-hidden`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
            {settings?.variant === 'poster' && stats.topAnime && stats.topAnime.length > 0 && (
                <>
                    <img src={stats.topAnime[0].media.bannerImage || stats.topAnime[0].media.coverImage.large} className="absolute inset-0 w-full h-full object-cover opacity-20 blur-sm" alt="" crossOrigin="anonymous"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                </>
            )}
            <div className={`relative z-10 ${settings?.variant === 'poster' ? 'text-white' : ''} w-full`}>
                <div className="text-7xl font-black tracking-tighter mb-2" style={{ color: settings?.variant === 'poster' ? 'white' : theme.accent }}>{stats.totalDays}</div>
                <div className="text-xs font-bold uppercase tracking-widest opacity-60" style={{ color: settings?.variant === 'poster' ? 'rgba(255,255,255,0.7)' : (settings?.textColor || theme.text) }}>Days Watched</div>
                <div className={`flex gap-8 mt-6 w-full ${settings?.alignment === 'left' ? 'justify-start' : settings?.alignment === 'right' ? 'justify-end' : 'justify-center'}`}>
                    <div className={settings?.alignment === 'left' ? 'text-left' : settings?.alignment === 'right' ? 'text-right' : 'text-center'}>
                        <div className="text-2xl font-bold" style={{ color: settings?.variant === 'poster' ? 'white' : (settings?.textColor || theme.text) }}>{stats.totalAnime}</div>
                        <div className="text-[10px] uppercase opacity-50 font-bold tracking-wider" style={{ color: settings?.variant === 'poster' ? 'rgba(255,255,255,0.7)' : (settings?.textColor || theme.text) }}>Anime</div>
                    </div>
                    <div className="w-px opacity-10" style={{ backgroundColor: theme.text }}></div>
                    <div className={settings?.alignment === 'left' ? 'text-left' : settings?.alignment === 'right' ? 'text-right' : 'text-center'}>
                        <div className="text-2xl font-bold" style={{ color: settings?.variant === 'poster' ? 'white' : (settings?.textColor || theme.text) }}>{stats.totalEpisodes}</div>
                        <div className="text-[10px] uppercase opacity-50 font-bold tracking-wider" style={{ color: settings?.variant === 'poster' ? 'rgba(255,255,255,0.7)' : (settings?.textColor || theme.text) }}>Episodes</div>
                    </div>
                </div>
            </div>
        </div>
    ),
    genres: ({ stats, theme, settings }) => {
        const type = settings?.chartType || 'bar';
        return (
            <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
                <div className={`text-xs font-black uppercase tracking-widest opacity-50 mb-5 ${settings?.alignment === 'center' ? 'text-center' : settings?.alignment === 'right' ? 'text-right' : 'text-left'}`} style={{ color: settings?.textColor || theme.text }}>Top Genres</div>
                {(type === 'pie' || type === 'doughnut') ? (
                    <PieChart 
                        data={stats.topGenres.slice(0, 5).map(g => ({ label: g.name, value: g.count }))} 
                        theme={theme} 
                        hollow={type === 'doughnut'}
                    />
                ) : type === 'list' ? (
                    <div className="space-y-2">
                        {stats.topGenres.slice(0, 5).map((g, i) => (
                            <div key={g.name} className="flex justify-between items-center text-xs font-bold" style={{ color: settings?.textColor || theme.text }}>
                                <span>{i+1}. {g.name}</span>
                                <span className="opacity-50">{g.count}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {stats.topGenres.slice(0, 5).map((g, i) => (
                            <div key={g.name} className="relative">
                                <div className="flex justify-between text-xs font-bold mb-1.5" style={{ color: settings?.textColor || theme.text }}>
                                    <span className="flex items-center gap-2">
                                        <span className={`text-[10px] opacity-40 w-3`}>{i+1}</span> 
                                        {g.name}
                                    </span>
                                    <span className="opacity-60">{g.count}</span>
                                </div>
                                <div className={`w-full h-2 rounded-full overflow-hidden`} style={{ backgroundColor: theme.barBg }}>
                                    <div className={`h-full rounded-full`} style={{ width: `${g.percentage}%`, backgroundColor: theme.barFill }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    },
    studios: ({ stats, theme, settings }) => {
        const type = settings?.chartType || 'list';
        return (
            <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
                <div className={`text-xs font-black uppercase tracking-widest opacity-50 mb-5 ${settings?.alignment === 'center' ? 'text-center' : settings?.alignment === 'right' ? 'text-right' : 'text-left'}`} style={{ color: settings?.textColor || theme.text }}>Top Studios</div>
                <div className="space-y-3">
                    {stats.topStudios.slice(0, 5).map((s, i) => (
                        type === 'bar' ? (
                            <div key={s.name} className="space-y-1">
                                <div className="flex justify-between text-xs font-bold" style={{ color: settings?.textColor || theme.text }}>
                                    <span>{s.name}</span>
                                    <span>{s.count}</span>
                                </div>
                                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: theme.barBg }}>
                                    <div className="h-full rounded-full" style={{ width: `${(s.count / stats.totalAnime) * 100}%`, backgroundColor: theme.barFill }}></div>
                                </div>
                            </div>
                        ) : (
                            <div key={s.name} className="flex justify-between items-center text-xs font-bold border-b pb-2 last:border-0 last:pb-0" style={{ borderColor: theme.barBg, color: settings?.textColor || theme.text }}>
                                <span className="flex items-center gap-3">
                                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black" style={{ backgroundColor: theme.barBg, color: theme.text }}>{i+1}</span>
                                    <span className="truncate max-w-[140px]">{s.name}</span>
                                </span>
                                <span style={{ color: theme.accent }}>{s.count}</span>
                            </div>
                        )
                    ))}
                </div>
            </div>
        );
    },
    formats: ({ stats, theme, settings }) => {
        const type = settings?.chartType || 'bar';
        return (
            <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
                <div className={`text-xs font-black uppercase tracking-widest opacity-50 mb-5 ${settings?.alignment === 'center' ? 'text-center' : settings?.alignment === 'right' ? 'text-right' : 'text-left'}`} style={{ color: settings?.textColor || theme.text }}>Formats</div>
                {(type === 'pie' || type === 'doughnut') ? (
                    <PieChart 
                        data={stats.topFormats.map(f => ({ label: f.name, value: f.count }))} 
                        theme={theme}
                        hollow={type === 'doughnut'}
                    />
                ) : (
                    <div className="flex flex-col gap-3">
                        {stats.topFormats.slice(0, 3).map((f, i) => (
                            <div key={f.name} className="flex items-center gap-3">
                                <div className="w-12 text-[10px] font-bold uppercase opacity-60 text-right" style={{ color: settings?.textColor || theme.text }}>{f.name}</div>
                                <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ backgroundColor: theme.barBg }}>
                                    <div className="h-full rounded-full" style={{ width: `${(f.count / stats.totalAnime) * 100}%`, backgroundColor: theme.barFill }}></div>
                                </div>
                                <div className="w-8 text-xs font-bold" style={{ color: theme.accent }}>{f.count}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    },
    top_anime: ({ stats, theme, width, settings }) => {
        const getScoreDisplay = () => {
            if (!stats.topAnime || stats.topAnime.length === 0) return '';
            const s = stats.topAnime[0].score;
            if (stats.userScoreFormat === 'POINT_10' || stats.userScoreFormat === 'POINT_10_DECIMAL') return `${s}/10`;
            if (stats.userScoreFormat === 'POINT_5') return `${s}/5`;
            if (stats.userScoreFormat === 'POINT_3') return s === 3 ? 'Wait' : (s >= 2 ? 'Like' : 'Dislike');
            return `${s}`;
        };

        const isPoster = settings?.variant === 'poster';

        return stats.topAnime && stats.topAnime.length > 0 ? (
            <div className={`rounded-3xl p-5 border flex gap-5 h-full w-full items-center shadow-sm relative overflow-hidden group`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
                {isPoster && <img src={stats.topAnime[0].media.coverImage.large} className="absolute inset-0 w-full h-full object-cover opacity-100" alt="" crossOrigin="anonymous"/>}
                {isPoster && <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>}
                {!isPoster && <div className={`absolute inset-0 opacity-5 transition-opacity`} style={{ backgroundColor: theme.barFill }}></div>}
                
                {!isPoster && <img src={stats.topAnime[0].media.coverImage.large} className="w-24 h-36 object-cover rounded-2xl shadow-md flex-shrink-0 z-10" alt="" crossOrigin="anonymous" />}
                
                <div className={`flex flex-col ${isPoster ? 'justify-end p-4 h-full w-full' : 'justify-center py-2'} z-10 min-w-0 pr-2 ${settings?.alignment === 'center' ? 'items-center text-center' : settings?.alignment === 'right' ? 'items-end text-right' : 'items-start text-left'}`}>
                    {!isPoster && <div className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-2" style={{ color: settings?.textColor || theme.text }}>Highest Rated</div>}
                    <div className={`font-black leading-tight mb-3 line-clamp-2 ${width === 'full' ? 'text-2xl' : 'text-xl'}`} style={{ color: isPoster ? 'white' : (settings?.textColor || theme.text) }}>{stats.topAnime[0].media.title.english || stats.topAnime[0].media.title.romaji}</div>
                    <div className="flex items-center gap-3">
                        <div className={`inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-white font-black text-sm shadow-sm`} style={{ backgroundColor: theme.barFill }}>
                            {getScoreDisplay()}
                        </div>
                    </div>
                </div>
            </div>
        ) : <div className={`rounded-3xl p-6 border h-full w-full flex items-center justify-center opacity-50 text-xs`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border, color: settings?.textColor || theme.text }}>No Data</div>
    },
    score_dist: ({ stats, theme, settings }) => {
        const type = settings?.chartType || 'bar';
        const distValues = Object.values(stats.scoreDistribution) as number[];
        const anilistDistValues = Object.values(stats.anilistScoreDistribution) as number[];
        
        return (
            <div className={`rounded-3xl p-6 border flex flex-col justify-center h-full w-full shadow-sm`} style={{ backgroundColor: settings?.bgColor || theme.cardBg, borderColor: theme.border }}>
                <div className="flex justify-between items-end mb-6">
                    <div className="flex flex-col gap-1">
                        <div className="text-xs font-black uppercase tracking-widest opacity-50" style={{ color: settings?.textColor || theme.text }}>Score Dist.</div>
                        <div className="flex gap-2 items-center text-[8px] font-bold uppercase tracking-wider opacity-60" style={{ color: settings?.textColor || theme.text }}>
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-sm" style={{ backgroundColor: theme.barFill }}></div> You</span>
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-sm" style={{ backgroundColor: theme.text, opacity: 0.2 }}></div> AniList</span>
                        </div>
                    </div>
                    <div className="flex flex-col gap-1 items-end">
                        <div className="text-[10px] font-bold opacity-60 px-2 py-1 rounded" style={{ backgroundColor: theme.barBg, color: theme.text }}>You: <span style={{ color: theme.accent }}>{stats.avgScore}</span></div>
                        <div className="text-[10px] font-bold opacity-60 px-2 py-1 rounded" style={{ backgroundColor: theme.barBg, color: theme.text }}>AL: <span style={{ color: theme.text, opacity: 0.8 }}>{stats.anilistAvgScore}</span></div>
                    </div>
                </div>
                {type === 'line' ? (
                    <div className="h-32">
                        <LineChart data={distValues} data2={anilistDistValues} theme={theme} />
                    </div>
                ) : (
                    <div className="flex items-end justify-between h-32 gap-1.5">
                        {[1,2,3,4,5,6,7,8,9,10].map(score => {
                            const count = stats.scoreDistribution[score] || 0;
                            const anilistCount = stats.anilistScoreDistribution[score] || 0;
                            const max1 = Math.max(...distValues, 1);
                            const max2 = Math.max(...anilistDistValues, 1);
                            const overallMax = Math.max(max1, max2);
                            
                            const height1 = overallMax > 0 ? Math.max((count / overallMax) * 100, 2) : 2; 
                            const height2 = overallMax > 0 ? Math.max((anilistCount / overallMax) * 100, 2) : 2; 
                            
                            return (
                                <div key={score} className="flex flex-col items-center flex-1 gap-2 group">
                                    <div className="w-full relative h-full flex items-end justify-center gap-[1px]">
                                        <div className={`w-1/2 rounded-t-sm transition-opacity`} style={{ height: `${height1}%`, backgroundColor: theme.barFill, opacity: 0.9 }}></div>
                                        <div className={`w-1/2 rounded-t-sm transition-opacity`} style={{ height: `${height2}%`, backgroundColor: theme.text, opacity: 0.2 }}></div>
                                    </div>
                                    <span className="text-[9px] font-bold opacity-40" style={{ color: settings?.textColor || theme.text }}>{score}</span>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        );
    }
};

type CardId = 'header' | 'hero' | 'genres' | 'studios' | 'top_anime' | 'score_dist' | 'persona' | 'formats';

interface CardConfig {
    id: CardId;
    visible: boolean;
    width: 'full' | 'half' | 'third' | 'quarter'; 
    settings: CardSettings;
}

interface CustomLayoutItem {
    id: string; // Unique ID
    type: CardId;
    x: number; // Grid Column (0-11)
    y: number; // Grid Row
    w: number; // Width in cols
    h: number; // Height in rows
    settings: CardSettings;
}

const FeatureItem = ({ icon, title, desc }: { icon: string, title: string, desc: string }) => (
  <div className="flex gap-4 items-start p-6 bg-white/50 dark:bg-anilist-gray/50 rounded-3xl border border-gray-100 dark:border-anilist-highlight hover:shadow-xl transition-all duration-300 group">
      <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-anilist-blue flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-110 transition-transform">{icon}</div>
      <div>
          <h4 className="font-bold text-gray-800 dark:text-white text-sm uppercase tracking-tight">{title}</h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">{desc}</p>
      </div>
  </div>
);

const Wrapped = () => {
    const { t, currentUser, showToast } = useApp();
    const [username, setUsername] = useState(currentUser?.name || '');
    const [year, setYear] = useState<number | 'all'>(new Date().getFullYear());
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<WrappedStats | null>(null);
    const [mediaList, setMediaList] = useState<MediaListEntry[] | null>(null);
    const [userProfile, setUserProfile] = useState<AnilistUser | null>(null);
    
    // Community Diet State
    const [contributeToDiet, setContributeToDiet] = useState(false);
    const [showContributeModal, setShowContributeModal] = useState(false);
    const [communityDataSource, setCommunityDataSource] = useState<'anilist' | 'aniwrapped'>('anilist');
    
    // Layout State
    const [mode, setMode] = useState<'standard' | 'custom' | 'template_1' | 'template_2' | 'template_3' | 'template_4'>('template_1');
    const [themeKey, setThemeKey] = useState<string>('dynamic');
    const [customTheme, setCustomTheme] = useState<ThemeConfig>(DEFAULT_THEMES.dark);
    const [dynamicThemeConfig, setDynamicThemeConfig] = useState<ThemeConfig>(DEFAULT_THEMES.dynamic);
    const [aspectRatio, setAspectRatio] = useState<'portrait' | 'square' | 'landscape'>('portrait');

    useEffect(() => {
        if (year === 'all' || year === new Date().getFullYear()) {
            setCommunityDataSource('anilist');
            setContributeToDiet(false);
        } else if (username) {
            const hasContributed = localStorage.getItem(`contributed_diet_${year}_${username}`);
            if (hasContributed) {
                setContributeToDiet(false);
            }
        }
    }, [year, username]);

    // Update dynamic theme when user profile changes
    useEffect(() => {
        const updateDynamicTheme = async () => {
            if (userProfile) {
                let accentColor = '#3db4f2'; // Default Anilist blue
                
                // Try to get color from Anilist profile options
                if (userProfile.options?.profileColor) {
                    const color = userProfile.options.profileColor;
                    const anilistColorMap: Record<string, string> = {
                        blue: '#3db4f2',
                        purple: '#c063ff',
                        green: '#4cca51',
                        orange: '#ef881a',
                        red: '#e13333',
                        pink: '#fc9dd6',
                        gray: '#677b94'
                    };
                    if (color.startsWith('#')) {
                        accentColor = color;
                    } else if (anilistColorMap[color]) {
                        accentColor = anilistColorMap[color];
                    }
                }

                // Try to extract dominant color from banner or avatar
                let dominantColor = null;
                if (userProfile.bannerImage) {
                    dominantColor = await extractDominantColor(userProfile.bannerImage);
                }
                if (!dominantColor && userProfile.avatar?.large) {
                    dominantColor = await extractDominantColor(userProfile.avatar.large);
                }

                const bg = dominantColor ? `${dominantColor}20` : '#0b1622'; // Very transparent dominant color or dark
                const cardBg = dominantColor ? `${dominantColor}40` : '#151f2e';
                
                setDynamicThemeConfig({
                    label: 'Dynamic',
                    bg: bg,
                    text: '#ffffff',
                    accent: accentColor,
                    cardBg: cardBg,
                    barBg: bg,
                    barFill: accentColor,
                    border: cardBg
                });
            }
        };
        updateDynamicTheme();
    }, [userProfile]);
    const [showUser, setShowUser] = useState(true);
    const [bgImage, setBgImage] = useState<string | null>(null);
    const [showGrid, setShowGrid] = useState(false);
    const [openWidthId, setOpenWidthId] = useState<string | null>(null);
    
    // Search States
    const [suggestions, setSuggestions] = useState<AnilistSearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const [recentSearches, setRecentSearches] = useState<AnilistSearchResult[]>([]);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Scaling State for Mobile View
    const [fitToScreen, setFitToScreen] = useState(true);
    const [scale, setScale] = useState(1);

    const abortControllerRef = useRef<AbortController | null>(null);
    const workerRef = useRef<Worker | null>(null);

    // Standard Mode Cards - Improved Defaults
    const defaultSettings: CardSettings = { variant: 'default', opacity: 1, alignment: 'left' };
    const [cards, setCards] = useState<CardConfig[]>([
        { id: 'header', visible: true, width: 'half', settings: { ...defaultSettings, alignment: 'left' } },
        { id: 'persona', visible: true, width: 'half', settings: { ...defaultSettings, alignment: 'right' } },
        { id: 'hero', visible: true, width: 'full', settings: { ...defaultSettings, alignment: 'center' } },
        { id: 'genres', visible: true, width: 'full', settings: { ...defaultSettings } },
        { id: 'top_anime', visible: true, width: 'full', settings: { ...defaultSettings, variant: 'poster', alignment: 'left' } },
        { id: 'formats', visible: true, width: 'full', settings: { ...defaultSettings } }, 
        { id: 'studios', visible: false, width: 'full', settings: { ...defaultSettings } },
        { id: 'score_dist', visible: false, width: 'full', settings: { ...defaultSettings } }
    ]);

    // Custom Grid Mode Data
    const [customLayout, setCustomLayout] = useState<CustomLayoutItem[]>([]);
    
    // Unified Active Card (Works for both standard and custom)
    const [activeCardId, setActiveCardId] = useState<string | null>(null);

    // Drag State
    const [dragItem, setDragItem] = useState<{ id: string, startX: number, startY: number, initX: number, initY: number } | null>(null);
    const [resizeItem, setResizeItem] = useState<{ id: string, startX: number, startY: number, initW: number, initH: number, maintainRatio?: boolean } | null>(null);

    const cardRef = useRef<HTMLDivElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);
    const previewContainerRef = useRef<HTMLDivElement>(null);

    // Enforce Standard Mode Overflows
    useEffect(() => {
        if (mode !== 'standard') return;
    }, [mode, aspectRatio]);

    // Calculate "Fit to Screen" Scale
    useEffect(() => {
        if (!fitToScreen) {
            setScale(1);
            return;
        }
        
        const handleResize = () => {
            if (previewContainerRef.current) {
                const parentWidth = previewContainerRef.current.clientWidth;
                const availableWidth = Math.max(300, parentWidth - 110);
                const w = mode === 'template_1' ? 1440 : mode === 'template_2' ? 1080 : mode === 'template_3' ? 1920 : BASE_WIDTH;
                const newScale = Math.min(1, availableWidth / w);
                setScale(newScale);
            }
        };

        handleResize();
        // Small delay to ensure DOM is updated after stats change
        const timer = setTimeout(handleResize, 100);
        
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
            clearTimeout(timer);
        };
    }, [fitToScreen, mode, stats]);

    useEffect(() => {
        if (currentUser) {
            setUsername(currentUser.name);
        }
        
        // Load settings and data
        const load = async () => {
            const savedLayout = await dbService.getSetting<CustomLayoutItem[]>('wrapped_layout');
            const savedCustomTheme = await dbService.getSetting<ThemeConfig>('custom_theme_config');
            const savedRecents = localStorage.getItem('recent_searches_wrapped');

            if (savedLayout) {
                setCustomLayout(savedLayout);
            } else {
                setCustomLayout([
                    { id: 'c1', type: 'header', x: 0, y: 0, w: 12, h: 3, settings: { variant: 'default' as const, opacity: 1, alignment: 'left' as const } },
                    { id: 'c2', type: 'hero', x: 0, y: 3, w: 6, h: 6, settings: { variant: 'default' as const, opacity: 1, alignment: 'center' as const } },
                    { id: 'c3', type: 'genres', x: 6, y: 3, w: 6, h: 5, settings: { variant: 'default' as const, opacity: 1, alignment: 'left' as const } },
                ]);
            }

            if (savedCustomTheme) {
                setCustomTheme(savedCustomTheme);
            }

            if (savedRecents) {
                setRecentSearches(JSON.parse(savedRecents));
            }
        };
        load();
    }, [currentUser]);

    // Auto-save Custom Layout
    useEffect(() => {
        if (customLayout.length > 0) {
            const timer = setTimeout(() => {
                dbService.setSetting('wrapped_layout', customLayout);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [customLayout]);

    // Auto-save Custom Theme
    useEffect(() => {
        if (themeKey === 'custom') {
            const timer = setTimeout(() => {
                dbService.setSetting('custom_theme_config', customTheme);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [customTheme, themeKey]);

    // Search Logic
    useEffect(() => {
        const timer = setTimeout(async () => {
            if (username.length >= 2 && isSearching) {
                const results = await searchAnilistUsers(username);
                setSuggestions(results);
                setShowDropdown(results.length > 0);
            } else {
                setSuggestions([]);
                setShowDropdown(false);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [username, isSearching]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        setUsername(e.target.value);
        setIsSearching(true);
    };

    const selectUser = (user: AnilistSearchResult) => {
        setUsername(user.name);
        setShowDropdown(false);
        setIsSearching(false);
        
        // Add to recents
        const newRecents = [user, ...recentSearches.filter(r => r.id !== user.id)].slice(0, 5);
        setRecentSearches(newRecents);
        localStorage.setItem('recent_searches_wrapped', JSON.stringify(newRecents));
    };

    const [forceRefresh, setForceRefresh] = useState(false);
    const [progressMsg, setProgressMsg] = useState('');
    const [fetchTime, setFetchTime] = useState<number | null>(null);
    const [hasContributed, setHasContributed] = useState(false);

    const processStatsWithWorker = (list: any[], currentYear: any, scoreFormat: string, activities: any[], username: string, communityDistribution?: Record<string, number>): Promise<any> => {
        return new Promise((resolve, reject) => {
            const worker = new Worker(new URL('../workers/wrappedWorker.ts', import.meta.url), { type: 'module' });
            workerRef.current = worker;
            worker.onmessage = (e) => {
                if (e.data.type === 'SUCCESS') {
                    resolve(e.data.stats);
                } else {
                    reject(new Error(e.data.error));
                }
                worker.terminate();
                workerRef.current = null;
            };
            worker.onerror = (e) => {
                reject(new Error(e.message));
                worker.terminate();
                workerRef.current = null;
            };
            worker.postMessage({ list, year: currentYear, scoreFormat, activities, username, communityDistribution });
        });
    };

    const fetchCommunityDiet = async (targetYear: number | 'all') => {
        if (communityDataSource !== 'aniwrapped' || targetYear === 'all') return undefined;
        try {
            const { data, error } = await supabase
                .from('community_diet')
                .select('genre_data')
                .eq('year', targetYear.toString())
                .single();
            
            if (error || !data || !data.genre_data) return undefined;
            
            const genreData = data.genre_data as Record<string, number>;
            const totalTime = Object.values(genreData).reduce((sum, val) => sum + val, 0);
            if (totalTime === 0) return undefined;
            
            const distribution: Record<string, number> = {};
            for (const [genre, time] of Object.entries(genreData)) {
                distribution[genre] = Math.round((time / totalTime) * 100);
            }
            return distribution;
        } catch (e) {
            console.error("Failed to fetch community diet:", e);
            return undefined;
        }
    };

    const contributeCommunityDiet = async (targetYear: number | 'all', statsData: WrappedStats) => {
        if (!contributeToDiet || targetYear === 'all' || targetYear === new Date().getFullYear()) return;
        
        const contributedKey = `contributed_diet_${targetYear}_${username}`;
        if (localStorage.getItem(contributedKey)) return;
        
        try {
            const genreData: Record<string, number> = {};
            statsData.topGenres.forEach(g => {
                genreData[g.name] = g.timeWatched;
            });
            
            await supabase.rpc('contribute_to_community_diet', {
                p_year: targetYear.toString(),
                p_genre_data: genreData
            });
            
            localStorage.setItem(contributedKey, 'true');
            setHasContributed(true);
            showToast("Your data helped update the global AniWrapped averages!", "success");
        } catch (e) {
            console.error("Failed to contribute to community diet:", e);
        }
    };

    const handleGenerate = async (targetName?: string, targetYear?: number | 'all') => {
        const userToFetch = targetName || username;
        if (!userToFetch.trim()) return;
        
        // Cancel any existing generation
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        if (workerRef.current) {
            workerRef.current.terminate();
            workerRef.current = null;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;

        setLoading(true);
        setHasContributed(false);
        setFetchTime(null);
        const startTime = performance.now();
        setProgressMsg('Fetching user profile...');
        setStats(null);
        setMediaList(null);
        setUserProfile(null);
        try {
            const userProfileData = await fetchAnilistUser(userToFetch, controller.signal);
            if (!userProfileData) throw new Error("User not found. Please check the username.");
            setUserProfile(userProfileData);
            
            const selectedYear = targetYear !== undefined ? targetYear : year;
            const currentYear = selectedYear === 'all' ? 'all' : Number(selectedYear);
            const cacheKey = `wrapped_raw_${userProfileData.id}`;
            
            let list: MediaListEntry[] = [];
            let activities: any[] = [];
            let cachedYears: (number | 'all')[] = [];
            let lastActivityTimestamp: number | undefined = undefined;
            let loadedFromCache = false;
            
            const communityDistribution = await fetchCommunityDiet(currentYear);
            
            if (!forceRefresh) {
                setProgressMsg('Checking local cache...');
                const cachedData = await get(cacheKey);
                if (controller.signal.aborted) return;
                if (cachedData && cachedData.list && cachedData.activities) {
                    list = cachedData.list;
                    activities = cachedData.activities;
                    cachedYears = cachedData.cachedYears || [];
                    if (activities.length > 0) {
                        // Assuming activities are sorted by ID_DESC (newest first)
                        lastActivityTimestamp = activities[0].createdAt;
                    }
                    
                    // Stale-While-Revalidate: Show cached data immediately if we have the year
                    if (cachedYears.includes(currentYear) || cachedYears.includes('all')) {
                        // Check if averageScore is missing from cache (old cache format)
                        const hasAverageScore = list.some(e => e.media && 'averageScore' in e.media);
                        
                        if (!hasAverageScore && list.length > 0) {
                            console.log("Old cache format detected (missing averageScore). Forcing refresh.");
                            list = [];
                            activities = [];
                            cachedYears = [];
                        } else {
                            setProgressMsg('Crunching the numbers from cache...');
                            const processed = await processStatsWithWorker(list, currentYear, userProfileData.mediaListOptions?.scoreFormat || 'POINT_100', activities, userToFetch, communityDistribution);
                            if (controller.signal.aborted) return;
                            
                            if (currentYear !== 'all' && processed.totalAnime === 0 && processed.mangaStats.totalManga === 0) {
                                // Don't throw here, let it fetch in background or show empty
                            } else {
                                setStats(processed);
                                setMediaList(list);
                                setLoading(false); // Stop loading spinner, but continue fetching in background
                                setProgressMsg('Updating data in background...');
                                loadedFromCache = true;
                                contributeCommunityDiet(currentYear, processed);
                            }
                        }
                    }
                }
            }
            
            // Background fetch (or initial fetch if no cache)
            let isNewData = false;
            
            if (list.length === 0 || forceRefresh) {
                setProgressMsg('Fetching media list (this might take a moment)...');
                list = await fetchUserMediaList(userProfileData.id, userProfileData.name, 'auto', (page) => {
                    setProgressMsg(`Fetching media list (Page ${page})...`);
                }, controller.signal);
                
                if (!list || list.length === 0) {
                    throw new Error("No completed entries found for this user on AniList.");
                }
                isNewData = true;
            } else {
                // We could re-fetch the media list in the background to get updates
                // For now, let's just re-fetch it fully to ensure it's up to date
                const newList = await fetchUserMediaList(userProfileData.id, userProfileData.name, 'auto', undefined, controller.signal);
                if (newList && newList.length > 0) {
                    list = newList;
                    isNewData = true;
                }
            }
            
            // Determine which activities to fetch
            const hasFullCacheForYear = cachedYears.includes('all') || cachedYears.includes(currentYear);
            const sinceTs = hasFullCacheForYear ? lastActivityTimestamp : undefined;
            
            // If we don't have the full cache for this year, we fetch this specific year.
            // If we do have the full cache, we fetch delta updates for this specific year using sinceTs.
            const fetchYear = currentYear;
            
            setProgressMsg('Fetching activities...');
            const newActivities = await fetchUserActivities(userProfileData.id, fetchYear, (page) => {
                setProgressMsg(`Fetching activities (Page ${page})...`);
            }, forceRefresh ? undefined : sinceTs, controller.signal);
            
            if (newActivities.length > 0) {
                // Merge new activities with cached activities, avoiding duplicates
                const existingIds = new Set(activities.map(a => `${a.type}_${a.createdAt}`));
                const uniqueNewActivities = newActivities.filter(a => !existingIds.has(`${a.type}_${a.createdAt}`));
                
                if (uniqueNewActivities.length > 0) {
                    activities = [...uniqueNewActivities, ...activities];
                    // Sort by createdAt descending
                    activities.sort((a, b) => b.createdAt - a.createdAt);
                    isNewData = true;
                }
            }
            
            // If we fetched a specific year, add it to cachedYears
            if (!cachedYears.includes(currentYear)) {
                cachedYears.push(currentYear);
                isNewData = true;
            }
            if (fetchYear === 'all' && !cachedYears.includes('all')) {
                cachedYears.push('all');
                isNewData = true;
            }
            
            if (isNewData || !loadedFromCache) {
                // Memory Optimization: Strip unused properties before caching
                const optimizedList = list.map(e => ({
                    status: e.status,
                    score: e.score,
                    progress: e.progress,
                    progressVolumes: e.progressVolumes,
                    updatedAt: e.updatedAt,
                    startedAt: e.startedAt,
                    completedAt: e.completedAt,
                    media: {
                        id: e.media.id,
                        type: e.media.type,
                        title: e.media.title,
                        coverImage: e.media.coverImage,
                        bannerImage: e.media.bannerImage,
                        format: e.media.format,
                        episodes: e.media.episodes,
                        duration: e.media.duration,
                        chapters: e.media.chapters,
                        volumes: e.media.volumes,
                        genres: e.media.genres,
                        tags: e.media.tags,
                        averageScore: e.media.averageScore,
                        startDate: e.media.startDate,
                        studios: e.media.studios
                    }
                }));
                
                const optimizedActivities = activities.map(a => ({
                    type: a.type,
                    createdAt: a.createdAt,
                    progress: a.progress,
                    likeCount: a.likeCount,
                    likes: a.likes,
                    media: a.media ? {
                        duration: a.media.duration,
                        episodes: a.media.episodes,
                        chapters: a.media.chapters
                    } : undefined
                }));

                // Cache the optimized raw data
                await set(cacheKey, { list: optimizedList, activities: optimizedActivities, cachedYears, timestamp: Date.now() });
                if (controller.signal.aborted) return;
                
                setProgressMsg('Crunching the numbers...');
                const processed = await processStatsWithWorker(optimizedList, currentYear, userProfileData.mediaListOptions?.scoreFormat || 'POINT_100', optimizedActivities, userToFetch, communityDistribution);
                if (controller.signal.aborted) return;
                
                if (currentYear !== 'all' && processed.totalAnime === 0 && processed.mangaStats.totalManga === 0) {
                    throw new Error(`No anime or manga entries found for the year ${currentYear}.`);
                }
                
                setStats(processed);
                setMediaList(optimizedList);
                contributeCommunityDiet(currentYear, processed);
                
                if (loadedFromCache) {
                    showToast("New data loaded!", "success");
                }
            }
            
            const endTime = performance.now();
            if (!fetchTime) setFetchTime(endTime - startTime);
        } catch (e: any) {
            if (e.name === 'AbortError' || e.message === 'Aborted') {
                console.log("Generation aborted by user.");
                return;
            }
            console.error("Wrapped Generation Error:", e);
            showToast(e.message || "Failed to fetch data. Please try again later.", "error");
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false);
                setProgressMsg('');
                abortControllerRef.current = null;
            }
        }
    };

    const handleCancel = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        if (workerRef.current) {
            workerRef.current.terminate();
            workerRef.current = null;
        }
        setLoading(false);
        setProgressMsg('');
        showToast("Generation cancelled", "info");
    };

    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadProgressMsg, setDownloadProgressMsg] = useState('');

    const handleDownload = async () => {
        if (!cardRef.current) return;
        try {
            setIsDownloading(true);
            setDownloadProgressMsg('Pre-fetching assets...');
            
            // 1. Pre-fetch fonts
            await document.fonts.ready;
            
            // 2. Pre-fetch images to ensure they are cached
            const images = Array.from(cardRef.current.querySelectorAll('img'));
            await Promise.all(images.map(img => {
                if (!img.src) return Promise.resolve();
                return new Promise((resolve) => {
                    const tempImg = new Image();
                    tempImg.crossOrigin = "anonymous";
                    tempImg.onload = resolve;
                    tempImg.onerror = resolve; // Resolve anyway to not block
                    tempImg.src = img.src;
                });
            }));

            setDownloadProgressMsg('Preparing layout...');
            
            const originalTransform = cardRef.current.style.transform;
            cardRef.current.style.transform = 'none';
            
            // Wait for reflow
            await new Promise(resolve => setTimeout(resolve, 100));
            
            const width = mode === 'template_1' ? 1440 : mode === 'template_2' ? 1080 : mode === 'template_3' ? 1920 : 1080;
            const height = mode === 'template_1' ? 1080 : mode === 'template_2' ? 1920 : mode === 'template_3' ? 1080 : cardRef.current.offsetHeight;
            
            setDownloadProgressMsg('Rendering high-quality image...');
            const scaleFactor = 1; // Set to 1 as requested
            const node = cardRef.current;
            const param = { 
                cacheBust: true, 
                pixelRatio: scaleFactor, 
                width,
                height,
                style: { transform: 'none', fontVariantLigatures: 'none', textRendering: 'geometricPrecision' },
                skipAutoScale: true
            };
            
            const dataUrl = await toPng(node, param as any);
            
            cardRef.current.style.transform = originalTransform;

            setDownloadProgressMsg('Saving...');
            const link = document.createElement('a');
            link.download = `${username}-aniwrapped-${year}-${mode}.png`;
            link.href = dataUrl;
            link.click();
            
            showToast("Download complete!", "success");
        } catch (e) {
            console.error(e);
            showToast(`Download failed: ${e instanceof Error ? e.message : 'Unknown error'}`, "error");
        } finally {
            setIsDownloading(false);
            setDownloadProgressMsg('');
            if (cardRef.current) {
                // Restore transform just in case it failed midway
                cardRef.current.style.transform = `scale(${scale})`;
            }
        }
    };

    const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => setBgImage(ev.target?.result as string);
            reader.readAsDataURL(file);
        }
    };

    // --- Standard Mode Logic ---
    const moveCard = (index: number, dir: 'up' | 'down') => {
        const newCards = [...cards];
        if (dir === 'up' && index > 0) {
            [newCards[index], newCards[index - 1]] = [newCards[index - 1], newCards[index]];
        } else if (dir === 'down' && index < newCards.length - 1) {
            [newCards[index], newCards[index + 1]] = [newCards[index + 1], newCards[index]];
        }
        setCards(newCards);
    };

    const toggleCard = (index: number) => {
        const newCards = [...cards];
        newCards[index].visible = !newCards[index].visible;
        setCards(newCards);
    };

    const setWidth = (index: number, width: 'full' | 'half' | 'third' | 'quarter') => {
        const newCards = [...cards];
        newCards[index].width = width;
        setCards(newCards);
        setOpenWidthId(null);
    };

    // --- Custom Grid Logic ---
    const addCustomCard = (type: CardId) => {
        const id = `c_${Date.now()}`;
        const specs = CARD_SPECS[type];
        const w = 6;
        const h = specs.halfH; 

        setCustomLayout(prev => {
            const newLayout = [...prev, { 
                id, type, x: 0, y: 0, w, h, 
                settings: { variant: 'default' as const, opacity: 1, alignment: 'left' as const } 
            }];
            return newLayout;
        });
    };

    const removeCustomCard = (id: string) => {
        setCustomLayout(prev => prev.filter(c => c.id !== id));
        if (activeCardId === id) setActiveCardId(null);
    };

    const updateCardSetting = (id: string, key: keyof CardSettings, val: any) => {
        if (mode === 'standard') {
            setCards(prev => prev.map(c => c.id === id ? { ...c, settings: { ...c.settings, [key]: val } } : c));
        } else {
            setCustomLayout(prev => prev.map(c => c.id === id ? { ...c, settings: { ...c.settings, [key]: val } } : c));
        }
    };

    // Drag Handlers
    const handlePointerDown = (e: React.PointerEvent, item: CustomLayoutItem, type: 'drag' | 'resize' | 'scale') => {
        e.stopPropagation();
        e.preventDefault(); 
        const startX = e.clientX;
        const startY = e.clientY;
        if (type === 'drag') {
            setDragItem({ id: item.id, startX, startY, initX: item.x, initY: item.y });
        } else if (type === 'resize') {
            setResizeItem({ id: item.id, startX, startY, initW: item.w, initH: item.h, maintainRatio: false });
        } else if (type === 'scale') {
            setResizeItem({ id: item.id, startX, startY, initW: item.w, initH: item.h, maintainRatio: true });
        }
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        const currentScale = fitToScreen ? scale : 1;

        if (dragItem) {
            const dx = ((e.clientX - dragItem.startX) / UNIT_SIZE) / currentScale;
            const dy = ((e.clientY - dragItem.startY) / UNIT_SIZE) / currentScale;
            
            const newX = Math.round(dragItem.initX + dx);
            const newY = Math.round(dragItem.initY + dy);

            const clampedX = Math.max(0, Math.min(GRID_COLS - 1, newX));
            const clampedY = Math.max(0, newY);

            setCustomLayout(prev => {
                const next = prev.map(c => {
                    if (c.id !== dragItem.id) return c;
                    const maxW = GRID_COLS - clampedX;
                    return { ...c, x: clampedX, y: clampedY, w: Math.min(c.w, maxW) };
                });
                return next;
            });
        }
        if (resizeItem) {
            const dx = ((e.clientX - resizeItem.startX) / UNIT_SIZE) / currentScale;
            const dy = ((e.clientY - resizeItem.startY) / UNIT_SIZE) / currentScale;

            let newW = Math.max(2, Math.round(resizeItem.initW + dx));
            let newH = Math.max(2, Math.round(resizeItem.initH + dy));

            if (resizeItem.maintainRatio) {
                const ratio = resizeItem.initW / resizeItem.initH;
                newH = Math.max(2, Math.round(newW / ratio));
            }

            setCustomLayout(prev => prev.map(c => c.id === resizeItem.id ? { ...c, w: Math.min(newW, GRID_COLS - c.x), h: newH } : c));
        }
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        setDragItem(null);
        setResizeItem(null);
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    };

    // ----------------------

    const activeTheme = themeKey === 'custom' ? customTheme : (themeKey === 'dynamic' ? dynamicThemeConfig : DEFAULT_THEMES[themeKey]);

    const getGridClass = (width: 'full' | 'half' | 'third' | 'quarter') => {
        switch(width) {
            case 'full': return 'col-span-12';
            case 'half': return 'col-span-6';
            case 'third': return 'col-span-4';
            case 'quarter': return 'col-span-3';
            default: return 'col-span-12';
        }
    };

    const currentLayoutSpec = LAYOUT_SPECS[aspectRatio];
    const totalHeight = mode === 'template_1' ? 1080 : mode === 'template_2' ? 1920 : mode === 'template_3' ? 1080 : mode === 'template_4' ? 1024 : (currentLayoutSpec.rows * UNIT_SIZE) + (PADDING * 2);
    const currentWidth = mode === 'template_1' ? 1440 : mode === 'template_2' ? 1080 : mode === 'template_3' ? 1920 : mode === 'template_4' ? 1024 : BASE_WIDTH;

    const validCustomLayout = customLayout.map(item => ({
        ...item,
        y: Math.min(item.y, currentLayoutSpec.rows - item.h) 
    }));

    return (
        <div className="min-h-[calc(100vh-73px)] w-full bg-gray-50 dark:bg-[#0b1622] flex flex-col py-8 px-4 transition-colors relative z-20">
            {/* Download Loading Overlay */}
            {isDownloading && (
                <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="w-16 h-16 border-4 border-anilist-blue border-t-transparent rounded-full animate-spin mb-6"></div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-widest mb-2">Generating Image</h2>
                    <p className="text-gray-300 font-medium animate-pulse">{downloadProgressMsg}</p>
                </div>
            )}

            {/* Header Area */}
            <div className={`w-full max-w-7xl mx-auto flex flex-col items-center transition-all duration-700 ${stats ? 'mb-8' : 'mb-20 mt-12 md:mt-24'}`}>
                <div className={`text-center transition-all duration-700 ${stats ? 'mb-6 scale-90' : 'mb-12 scale-100'}`}>
                    <div className={`${stats ? 'hidden' : 'inline-flex'} items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full text-[10px] font-black text-anilist-blue uppercase tracking-widest mb-6 border border-blue-100 dark:border-blue-900/50 shadow-sm animate-pulse-soft`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-anilist-blue animate-ping"></span>
                        Anilist Profile Wrapped
                    </div>
                    <h1 className={`${stats ? 'text-4xl' : 'text-5xl md:text-7xl'} font-black text-gray-800 dark:text-white tracking-tighter uppercase mb-3 leading-none transition-all`}>
                        {t('wrappedHero').split(' ')[0]} <span className="text-anilist-blue">AniWrapped</span>
                    </h1>
                    <p className={`${stats ? 'text-sm' : 'text-lg'} text-gray-500 dark:text-gray-400 font-medium max-w-2xl mx-auto leading-relaxed`}>
                        The ultimate <strong>Anilist profile customization</strong> tool. Create a stunning <strong>AniWrapped</strong> summary of your anime and manga journey with deep statistics and custom infographics.
                    </p>
                </div>

                <div className="relative w-full max-w-3xl" ref={dropdownRef}>
                    <div className="bg-white dark:bg-[#151f2e] p-4 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row gap-4 items-center justify-center z-20 relative">
                        <div className="relative w-full md:w-auto flex-1">
                            <input 
                                type="text" 
                                value={username} 
                                onChange={handleSearchInput} 
                                onFocus={() => { if (username.length >= 2 || recentSearches.length > 0) setShowDropdown(true); }}
                                placeholder={t('findUser')}
                                className="bg-gray-100 dark:bg-[#0b1622] text-gray-800 dark:text-white px-4 py-3 rounded-xl outline-none border border-transparent focus:border-anilist-blue w-full font-bold transition-all"
                            />
                            {/* Search Dropdown */}
                            {showDropdown && (
                                <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-[#151f2e] border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in">
                                    <div className="p-2 space-y-1">
                                        {suggestions.length > 0 ? (
                                            <>
                                                <div className="px-3 py-1 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('anilistResults')}</div>
                                                {suggestions.map(user => (
                                                    <button key={user.id} onClick={() => selectUser(user)} className="w-full flex items-center gap-4 p-3 hover:bg-anilist-blue/10 rounded-xl transition-all duration-300 group text-left">
                                                        <img src={user.avatar.medium} alt="" className="w-8 h-8 rounded-lg shadow-sm" />
                                                        <span className="font-bold text-gray-700 dark:text-gray-200 group-hover:text-anilist-blue">{user.name}</span>
                                                    </button>
                                                ))}
                                            </>
                                        ) : recentSearches.length > 0 && !isSearching ? (
                                            <>
                                                <div className="px-3 py-1 text-[9px] font-black text-gray-400 uppercase tracking-widest flex justify-between items-center">
                                                    <span>Recent</span>
                                                    <button onClick={() => { setRecentSearches([]); localStorage.removeItem('recent_searches_wrapped'); }} className="hover:text-red-500">Clear</button>
                                                </div>
                                                {recentSearches.map(user => (
                                                    <button key={user.id} onClick={() => selectUser(user)} className="w-full flex items-center gap-4 p-3 hover:bg-gray-100 dark:hover:bg-black/20 rounded-xl transition-all text-left">
                                                        <img src={user.avatar.medium} alt="" className="w-8 h-8 rounded-lg grayscale opacity-70" />
                                                        <span className="font-bold text-gray-500 dark:text-gray-400">{user.name}</span>
                                                    </button>
                                                ))}
                                            </>
                                        ) : (
                                            <div className="p-4 text-center text-xs text-gray-400">{isSearching ? t('userNotFound') : 'Type to search...'}</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <select 
                            value={year} 
                            onChange={(e) => {
                                const newYear = e.target.value === 'all' ? 'all' : parseInt(e.target.value);
                                setYear(newYear);
                            }}
                            className="bg-gray-100 dark:bg-[#0b1622] text-gray-800 dark:text-white px-4 py-3 rounded-xl outline-none border border-transparent focus:border-anilist-blue w-full md:w-32 font-bold cursor-pointer"
                        >
                            {Array.from({ length: new Date().getFullYear() - 2020 }, (_, i) => new Date().getFullYear() - i).map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                            <option value="all">{t('allTime')}</option>
                        </select>
                        <button 
                            onClick={loading ? handleCancel : () => handleGenerate()} 
                            disabled={!username}
                            className={`${loading ? 'bg-red-500 hover:bg-red-600' : 'bg-anilist-blue hover:bg-blue-500'} text-white px-8 py-3 rounded-xl font-black uppercase shadow-lg active:scale-95 transition-all w-full md:w-auto disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
                                    Cancel
                                </>
                            ) : t('generate')}
                        </button>
                    </div>
                    
                    {/* Force Refresh Checkbox & Progress */}
                    <div className="mt-4 flex flex-col items-center justify-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
                            <input 
                                type="checkbox" 
                                checked={forceRefresh} 
                                onChange={(e) => setForceRefresh(e.target.checked)}
                                className="w-3.5 h-3.5 rounded border-gray-300 text-anilist-blue focus:ring-anilist-blue"
                            />
                            Force fresh fetch (Bypass local cache)
                            <span className="group relative ml-1">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-50 hover:opacity-100"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-gray-900 text-white text-[10px] rounded shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none text-center">
                                    We cache your raw AniList data locally to speed up generation and save API calls. Check this if your AniList profile has recently changed.
                                </div>
                            </span>
                        </label>
                        
                        {year !== 'all' && year !== new Date().getFullYear() && (
                            <div className="flex flex-col items-center gap-2 w-full max-w-xs">
                                <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
                                    <input 
                                        type="checkbox" 
                                        checked={contributeToDiet} 
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                const hasContributed = localStorage.getItem(`contributed_diet_${year}_${username}`);
                                                if (hasContributed) {
                                                    setShowContributeModal(true);
                                                    return;
                                                }
                                            }
                                            setContributeToDiet(e.target.checked);
                                        }}
                                        className="w-3.5 h-3.5 rounded border-gray-300 text-anilist-blue focus:ring-anilist-blue"
                                    />
                                    Contribute to Community Diet
                                    <Link to="/data" className="text-[10px] text-anilist-blue hover:underline ml-1">(Learn More)</Link>
                                </label>
                                
                                <div className="w-full mt-2">
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 text-center">Community Diet Source</label>
                                    <select 
                                        value={communityDataSource}
                                        onChange={(e) => setCommunityDataSource(e.target.value as any)}
                                        className="w-full bg-gray-100 dark:bg-[#0b1622] border border-transparent text-gray-800 dark:text-white text-xs rounded-lg focus:border-anilist-blue block p-2 transition-colors outline-none text-center font-bold"
                                    >
                                        <option value="anilist">AniList Global (Default)</option>
                                        <option value="aniwrapped">AniWrapped {year} Users</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {loading && progressMsg && (
                            <div className="text-xs font-bold text-anilist-blue animate-pulse">{progressMsg}</div>
                        )}
                        {!loading && fetchTime !== null && (
                            <div className="flex flex-col items-center gap-2">
                                <div className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-3 py-1.5 rounded-full border border-green-200 dark:border-green-800">
                                    Data fetched and processed in {(fetchTime / 1000).toFixed(2)} seconds.
                                </div>
                                {hasContributed && (
                                    <div className="text-[10px] font-bold text-anilist-blue bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800 animate-fade-in-up">
                                        🎉 Thank you for contributing to the AniWrapped Community Diet!
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Detailed Description Block - Disappears on stats */}
                {!stats && !loading && (
                    <div className="mt-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 w-full max-w-6xl animate-fade-in-up">
                        <FeatureItem 
                            icon="📊" 
                            title="AniWrapped Statistics" 
                            desc="Visualize genre distribution, favorite studios, and watch-time milestones with beautiful high-resolution charts." 
                        />
                        <FeatureItem 
                            icon="📐" 
                            title="Modular Bento Grids" 
                            desc="The only Anilist profile customization tool with a fully modular Bento grid system. Drag and resize cards to fit your bio's aesthetic." 
                        />
                        <FeatureItem 
                            icon="🎨" 
                            title="Custom Profile Themes" 
                            desc="Create matching infographics with 12+ premium presets or design a custom color palette for your Anilist profile bio." 
                        />
                        <FeatureItem 
                            icon="🖼️" 
                            title="Shareable Infographics" 
                            desc="Download your personalized anime year in review as a high-quality PNG. Perfect for Reddit, Twitter, or Discord." 
                        />
                    </div>
                )}
            </div>

            {stats && (
                <div className="w-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up items-start">
                    
                    {/* LEFT COLUMN (Settings on PC, 2nd on Mobile) */}
                    <div className="order-2 lg:order-1 lg:col-span-4 xl:col-span-3 space-y-6">
                        
                        {/* Mode Switcher */}
                        <div className="bg-white dark:bg-[#151f2e] p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-lg flex flex-wrap gap-2">
                            <button onClick={() => { setMode('custom'); setActiveCardId(null); }} className={`flex-1 py-3 rounded-xl text-xs font-black uppercase transition-all flex items-center justify-center gap-2 ${mode === 'custom' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                                Custom Grid
                                <span className="bg-gradient-to-r from-pink-500 to-orange-400 text-white text-[8px] px-1.5 py-0.5 rounded-sm">BETA</span>
                            </button>
                            <div className="w-full grid grid-cols-2 gap-2">
                                <button onClick={() => { setMode('template_1'); setActiveCardId(null); }} className={`w-full py-3 rounded-xl text-xs font-black uppercase transition-all ${mode === 'template_1' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>Template 1</button>
                                <button onClick={() => { setMode('template_2'); setActiveCardId(null); }} className={`w-full py-3 rounded-xl text-xs font-black uppercase transition-all ${mode === 'template_2' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>Template 2</button>
                                <button onClick={() => { setMode('template_3'); setActiveCardId(null); }} className={`w-full py-3 rounded-xl text-xs font-black uppercase transition-all ${mode === 'template_3' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>Template 3</button>
                                <button onClick={() => { setMode('template_4'); setActiveCardId(null); }} className={`w-full py-3 rounded-xl text-xs font-black uppercase transition-all ${mode === 'template_4' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>Template 4</button>
                            </div>
                        </div>

                        {/* Layout & Export */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl space-y-5">
                            <div className="flex items-center justify-between">
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('layoutRatio')}</label>
                                <button 
                                    onClick={() => setFitToScreen(!fitToScreen)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wide transition-all border ${fitToScreen ? 'bg-anilist-blue text-white border-anilist-blue' : 'bg-gray-50 dark:bg-black/20 text-gray-500 border-gray-200 dark:border-gray-700 hover:text-anilist-blue'}`}
                                >
                                    <FitScreenIcon /> {fitToScreen ? 'Fit to Screen' : 'Actual Size'}
                                </button>
                            </div>
                            
                            {mode === 'standard' ? (
                                <div>
                                    <div className="flex bg-gray-100 dark:bg-[#0b1622] p-1 rounded-xl">
                                        {(['portrait', 'square', 'landscape'] as const).map(r => (
                                            <button key={r} onClick={() => setAspectRatio(r)} className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${aspectRatio === r ? 'bg-white dark:bg-[#151f2e] text-anilist-blue shadow-sm' : 'text-gray-500'}`}>
                                                {r}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : mode === 'custom' ? (
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">{t('canvasBg')}</label>
                                    <div className="flex gap-2">
                                        <label className="flex-1 cursor-pointer bg-gray-100 dark:bg-[#0b1622] p-3 rounded-xl text-center text-xs font-bold hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
                                            {t('uploadImage')}
                                            <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
                                        </label>
                                        {bgImage && <button onClick={() => setBgImage(null)} className="p-3 bg-red-100 text-red-500 rounded-xl"><TrashIcon size={16}/></button>}
                                    </div>
                                </div>
                            ) : null}
                            
                            {(!mode.startsWith('template_')) && (
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{t('showUsername')}</span>
                                    <button onClick={() => setShowUser(!showUser)} className={`w-10 h-5 rounded-full relative transition-colors ${showUser ? 'bg-anilist-blue' : 'bg-gray-300 dark:bg-gray-700'}`}>
                                        <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-transform ${showUser ? 'left-6' : 'left-1'}`} />
                                    </button>
                                </div>
                            )}

                            <button onClick={handleDownload} className="w-full bg-green-500 text-white py-3 rounded-xl font-bold uppercase shadow-lg hover:bg-green-600 active:scale-95 transition-all text-xs flex items-center justify-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                                {t('downloadImage')}
                            </button>
                        </div>

                        {/* Themes */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl">
                            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">{t('theme')}</label>
                            <div className="grid grid-cols-4 gap-2 mb-4">
                                {(Object.entries(DEFAULT_THEMES)).map(([key, t]) => {
                                    const themeToDisplay = key === 'dynamic' ? dynamicThemeConfig : t;
                                    return (
                                    <button 
                                        key={key} 
                                        onClick={() => setThemeKey(key)}
                                        className={`aspect-square rounded-xl border-2 transition-all flex items-center justify-center relative overflow-hidden group ${themeKey === key ? 'border-anilist-blue ring-2 ring-anilist-blue/20' : 'border-transparent opacity-80 hover:opacity-100'}`}
                                        title={themeToDisplay.label}
                                    >
                                        <div className="grid grid-cols-2 w-full h-full">
                                            <div style={{ backgroundColor: themeToDisplay.bg }}></div>
                                            <div style={{ backgroundColor: themeToDisplay.cardBg }}></div>
                                            <div style={{ backgroundColor: themeToDisplay.accent }}></div>
                                            <div style={{ backgroundColor: themeToDisplay.text }}></div>
                                        </div>
                                        {themeKey === key && <div className="absolute inset-0 bg-black/20 flex items-center justify-center text-white"><CheckIcon /></div>}
                                    </button>
                                )})}
                                <button 
                                    onClick={() => {
                                        setCustomTheme(activeTheme);
                                        setThemeKey('custom');
                                    }}
                                    className={`aspect-square rounded-xl border-2 transition-all flex items-center justify-center relative overflow-hidden group ${themeKey === 'custom' ? 'border-anilist-blue ring-2 ring-anilist-blue/20' : 'border-gray-200 dark:border-gray-700 opacity-80 hover:opacity-100'}`}
                                    title="Custom Theme"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-pink-500 to-yellow-500"></div>
                                    <div className="absolute inset-0 bg-black/10 flex items-center justify-center text-white font-bold text-xs">?</div>
                                </button>
                            </div>

                            {themeKey === 'custom' && (
                                <div className="space-y-3 bg-gray-50 dark:bg-black/20 p-3 rounded-xl border border-gray-100 dark:border-white/5 animate-fade-in">
                                    <ColorPicker label="Background" color={customTheme.bg} onChange={c => setCustomTheme({...customTheme, bg: c, barBg: c})} />
                                    <ColorPicker label="Text Color" color={customTheme.text} onChange={c => setCustomTheme({...customTheme, text: c})} />
                                    <ColorPicker label="Accent Color" color={customTheme.accent} onChange={c => setCustomTheme({...customTheme, accent: c, barFill: c})} />
                                    <ColorPicker label="Card BG" color={customTheme.cardBg} onChange={c => setCustomTheme({...customTheme, cardBg: c, border: c})} />
                                </div>
                            )}
                        </div>

                        {/* Layout Managers & Card Settings */}
                        <div className="bg-white dark:bg-[#151f2e] p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl">
                            {mode === 'standard' ? (
                                <>
                                <div className="flex justify-between items-center mb-3">
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('layoutManager')}</label>
                                    <button 
                                        onClick={() => setShowGrid(!showGrid)}
                                        className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-wide transition-all border flex items-center gap-1 ${showGrid ? 'bg-anilist-blue text-white border-anilist-blue' : 'bg-gray-50 dark:bg-black/20 text-gray-500 border-gray-200 dark:border-gray-700 hover:text-anilist-blue'}`}
                                    >
                                        <GridIcon /> {t('grid')}
                                    </button>
                                </div>
                                <div className="space-y-2 mb-6">
                                    {cards.map((card, idx) => (
                                        <div key={card.id} className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${card.visible ? 'bg-gray-50 dark:bg-black/20 border-gray-100 dark:border-gray-700' : 'opacity-50 border-transparent'} ${activeCardId === card.id ? 'ring-2 ring-anilist-blue' : ''}`}>
                                            <button onClick={() => toggleCard(idx)} className={`p-1.5 rounded-lg ${card.visible ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/20' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                                                <CheckIcon />
                                            </button>
                                            <span 
                                                className="text-xs font-bold flex-1 capitalize text-gray-700 dark:text-gray-300 cursor-pointer hover:text-anilist-blue"
                                                onClick={() => setActiveCardId(card.id)}
                                            >
                                                {card.id.replace('_', ' ')}
                                            </span>
                                            <div className="flex gap-1 items-center">
                                                <div className="relative">
                                                    <button 
                                                        onClick={() => setOpenWidthId(openWidthId === card.id ? null : card.id)} 
                                                        className="text-[9px] font-black uppercase text-gray-400 hover:text-anilist-blue bg-white dark:bg-gray-800 rounded px-2 py-1 border border-gray-100 dark:border-gray-700 w-12 text-center transition-colors"
                                                    >
                                                        {card.width.charAt(0).toUpperCase()}
                                                    </button>
                                                    {openWidthId === card.id && (
                                                        <div className="absolute right-0 top-full mt-1 bg-white dark:bg-[#151f2e] border border-gray-100 dark:border-gray-700 rounded-lg shadow-xl flex gap-1 p-1 z-[60] animate-scale-in">
                                                            {(['full', 'half', 'third', 'quarter'] as const).map(w => (
                                                                <button 
                                                                    key={w} 
                                                                    onClick={() => setWidth(idx, w)}
                                                                    className={`w-7 h-7 flex items-center justify-center rounded text-[10px] font-black uppercase transition-all ${card.width === w ? 'bg-anilist-blue text-white' : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                                                                    title={w}
                                                                >
                                                                    {w.charAt(0)}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex flex-col gap-0.5">
                                                    <MoveButton onClick={() => moveCard(idx, 'up')} dir="up" disabled={idx === 0} />
                                                    <MoveButton onClick={() => moveCard(idx, 'down')} dir="down" disabled={idx === cards.length - 1} />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                </>
                            ) : (
                                <>
                                <div className="flex justify-between items-center mb-3">
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('toolbox')}</label>
                                    <button 
                                        onClick={() => setShowGrid(!showGrid)}
                                        className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-wide transition-all border flex items-center gap-1 ${showGrid ? 'bg-anilist-blue text-white border-anilist-blue' : 'bg-gray-50 dark:bg-black/20 text-gray-500 border-gray-200 dark:border-gray-700 hover:text-anilist-blue'}`}
                                    >
                                        <GridIcon /> {t('grid')}
                                    </button>
                                </div>
                                <p className="text-[10px] text-gray-400 mb-3">Click to add cards to grid. Drag cards to move. Corner to resize.</p>
                                <div className="grid grid-cols-2 gap-2 mb-6">
                                    {Object.keys(renderers).map((key) => (
                                        <button key={key} onClick={() => addCustomCard(key as CardId)} className="p-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-anilist-blue hover:text-white transition-colors capitalize">
                                            + {key.replace('_', ' ')}
                                        </button>
                                    ))}
                                </div>
                                </>
                            )}

                            {/* SHARED CARD SETTINGS PANEL */}
                            {activeCardId && (
                                <div className="pt-4 border-t border-gray-100 dark:border-gray-800 animate-fade-in">
                                    <label className="block text-[10px] font-black text-anilist-blue uppercase tracking-widest mb-3">{t('cardSettings')}</label>
                                    {(() => {
                                        const activeItem = mode === 'standard' 
                                            ? cards.find(c => c.id === activeCardId) 
                                            : customLayout.find(c => c.id === activeCardId);
                                        
                                        if (!activeItem) return null;
                                        const type = mode === 'standard' ? (activeItem as CardConfig).id : (activeItem as CustomLayoutItem).type;
                                        const isChart = ['genres', 'studios', 'formats', 'score_dist'].includes(type);
                                        
                                        return (
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="text-[9px] font-bold text-gray-400 uppercase">Variant</label>
                                                    <div className="flex gap-1 mt-1">
                                                        {(['default', 'poster', 'minimal', 'stat'] as const).map(v => (
                                                            <button 
                                                                key={v} 
                                                                onClick={() => updateCardSetting(activeCardId, 'variant', v)} 
                                                                className={`flex-1 py-1 rounded text-[9px] font-bold uppercase border ${activeItem.settings?.variant === v ? 'bg-anilist-blue text-white border-anilist-blue' : 'border-gray-200 dark:border-gray-700 text-gray-500'}`}
                                                            >
                                                                {v}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="text-[9px] font-bold text-gray-400 uppercase">Alignment</label>
                                                    <div className="flex bg-gray-50 dark:bg-black/20 rounded-lg p-1 mt-1 border border-gray-200 dark:border-gray-700">
                                                        {(['left', 'center', 'right'] as const).map(align => (
                                                            <button 
                                                                key={align}
                                                                onClick={() => updateCardSetting(activeCardId, 'alignment', align)}
                                                                className={`flex-1 py-1 flex items-center justify-center rounded transition-all ${ (activeItem.settings?.alignment || 'center') === align ? 'bg-white dark:bg-gray-700 shadow text-anilist-blue' : 'text-gray-400' }`}
                                                                title={align}
                                                            >
                                                                {align === 'left' ? <AlignLeftIcon /> : align === 'right' ? <AlignRightIcon /> : <AlignCenterIcon />}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                
                                                {isChart && (
                                                    <div>
                                                        <label className="text-[9px] font-bold text-gray-400 uppercase">{t('chartStyle')}</label>
                                                        <Dropdown 
                                                            options={[
                                                                { label: 'Bar', value: 'bar' },
                                                                { label: 'List', value: 'list' },
                                                                ...(type !== 'studios' ? [
                                                                    { label: 'Pie', value: 'pie' },
                                                                    { label: 'Donut', value: 'doughnut' }
                                                                ] : []),
                                                                ...(type === 'score_dist' ? [{ label: 'Line', value: 'line' }] : [])
                                                            ]}
                                                            value={activeItem.settings?.chartType || 'bar'}
                                                            onChange={(v) => updateCardSetting(activeCardId, 'chartType', v)}
                                                        />
                                                    </div>
                                                )}

                                                <div>
                                                    <label className="text-[9px] font-bold text-gray-400 uppercase">{t('opacity')}</label>
                                                    <input 
                                                        type="range" min="0" max="1" step="0.1" 
                                                        value={activeItem.settings?.opacity ?? 1} 
                                                        onChange={e => updateCardSetting(activeCardId, 'opacity', parseFloat(e.target.value))}
                                                        className="w-full h-1 mt-2 accent-anilist-blue" 
                                                    />
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <ColorPicker label="Card BG" color={activeItem.settings?.bgColor || activeTheme.cardBg} onChange={c => updateCardSetting(activeCardId, 'bgColor', c)} />
                                                    <ColorPicker label="Text" color={activeItem.settings?.textColor || activeTheme.text} onChange={c => updateCardSetting(activeCardId, 'textColor', c)} />
                                                </div>
                                                {mode === 'custom' && (
                                                    <button onClick={() => removeCustomCard(activeCardId)} className="w-full mt-2 bg-red-50 text-red-500 py-2 rounded-lg text-xs font-bold hover:bg-red-500 hover:text-white transition-all">{t('removeCard')}</button>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN (Preview 1st on Mobile, 2nd on PC) */}
                    <div className="order-1 lg:order-2 lg:col-span-8 xl:col-span-9 overflow-x-auto pb-4 custom-scrollbar" ref={previewContainerRef}>
                        <div className={`${fitToScreen ? 'w-full flex justify-center' : 'w-max'} mx-auto px-4`}>
                            <div 
                                className="bg-gray-200 dark:bg-black/20 p-8 rounded-[3rem] border border-gray-300 dark:border-white/5 transition-all duration-300"
                                style={{
                                    width: fitToScreen ? 'auto' : 'auto',
                                    transform: fitToScreen ? 'none' : undefined,
                                    height: fitToScreen ? (totalHeight * scale) + 64 : 'auto' 
                                }}
                            >
                                <div 
                                    ref={cardRef} 
                                    className={`relative transition-transform duration-300 shadow-2xl flex flex-col font-sans overflow-hidden flex-shrink-0`}
                                    style={{ 
                                        backgroundColor: activeTheme.bg,
                                        color: activeTheme.text,
                                        backgroundImage: bgImage ? `url(${bgImage})` : undefined,
                                        backgroundSize: 'cover',
                                        backgroundPosition: 'center',
                                        width: `${currentWidth}px`,
                                        height: `${totalHeight}px`,
                                        padding: `${PADDING}px`,
                                        boxSizing: 'border-box',
                                        transform: fitToScreen ? `scale(${scale})` : 'none',
                                        transformOrigin: 'top left',
                                        marginBottom: fitToScreen ? `-${totalHeight * (1 - scale)}px` : 0,
                                        marginRight: fitToScreen ? `-${currentWidth * (1 - scale)}px` : 0,
                                        fontVariantLigatures: 'none',
                                        textRendering: 'geometricPrecision',
                                        WebkitFontSmoothing: 'antialiased'
                                    }}
                                >
                                    {/* Background Pattern */}
                                    <div className="absolute top-0 right-0 w-[500px] h-[500px] opacity-5 blur-3xl rounded-full -translate-y-1/2 translate-x-1/3" style={{ background: `linear-gradient(to bottom right, ${activeTheme.accent}, transparent)` }}></div>
                                    
                                    {/* Inner Content Wrapper to Enforce Padding */}
                                    <div className="relative w-full h-full z-10">
                                        {mode === 'template_1' && stats && userProfile && mediaList ? (
                                            <div className="absolute inset-[-25px] w-[1440px] h-[1080px]">
                                                <Template1 stats={stats} user={userProfile} entries={mediaList} year={year} theme={activeTheme} />
                                            </div>
                                        ) : mode === 'template_2' && stats && userProfile && mediaList ? (
                                            <div className="absolute inset-[-25px] w-[1080px] h-[1920px]">
                                                <Template2 stats={stats} user={userProfile} entries={mediaList} year={year} theme={activeTheme} />
                                            </div>
                                        ) : mode === 'template_3' && stats && userProfile && mediaList ? (
                                            <div className="absolute inset-[-25px] w-[1920px] h-[1080px]">
                                                <Template3 stats={stats} user={userProfile} entries={mediaList} year={year} theme={activeTheme} />
                                            </div>
                                        ) : mode === 'template_4' && stats && userProfile && mediaList ? (
                                            <div className="absolute inset-[-25px] w-[1024px] h-[1024px]">
                                                <Template4 stats={stats} user={userProfile} entries={mediaList} year={year} theme={activeTheme} />
                                            </div>
                                        ) : mode === 'standard' ? (
                                            /* STANDARD GRID */
                                            <div className="relative z-10 grid gap-0 h-full w-full" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)' }}>
                                                {cards.filter(c => c.visible).map((card) => {
                                                    const Component = renderers[card.id];
                                                    if (!Component) return null;
                                                    
                                                    const spec = CARD_SPECS[card.id];
                                                    const rows = card.width === 'full' ? spec.fullH : spec.halfH;
                                                    const heightPx = rows * UNIT_SIZE;
                                                    const colSpan = getGridClass(card.width);

                                                    return (
                                                        <div 
                                                            key={card.id} 
                                                            className={`${colSpan} p-[5px] transition-all cursor-pointer ${activeCardId === card.id ? 'ring-2 ring-anilist-blue rounded-3xl z-20' : ''}`}
                                                            style={{ height: `${heightPx}px`, opacity: card.settings.opacity ?? 1 }}
                                                            onClick={() => setActiveCardId(card.id)}
                                                        >
                                                            <Component 
                                                                stats={stats} 
                                                                theme={activeTheme} 
                                                                width={card.width === 'full' || card.width === 'half' ? card.width : 'custom'} 
                                                                data={{ username, year, showUser }} 
                                                                settings={card.settings}
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            /* CUSTOM BENTO GRID */
                                            <div 
                                                className="relative w-full h-full" 
                                                ref={gridRef}
                                                onPointerMove={handlePointerMove}
                                                onPointerUp={handlePointerUp}
                                                onPointerLeave={handlePointerUp}
                                            >
                                                {validCustomLayout.map(item => {
                                                    const Component = renderers[item.type];
                                                    const isDragging = dragItem?.id === item.id;
                                                    const isResizing = resizeItem?.id === item.id;
                                                    
                                                    const pxX = item.x * UNIT_SIZE;
                                                    const pxY = item.y * UNIT_SIZE;
                                                    const pxW = item.w * UNIT_SIZE;
                                                    const pxH = item.h * UNIT_SIZE;

                                                    return (
                                                        <div 
                                                            key={item.id}
                                                            className={`absolute transition-shadow ${activeCardId === item.id ? 'z-50 ring-2 ring-anilist-blue' : 'z-10'}`}
                                                            style={{
                                                                left: `${pxX}px`,
                                                                top: `${pxY}px`,
                                                                width: `${pxW}px`,
                                                                height: `${pxH}px`,
                                                                padding: '5px',
                                                                opacity: item.settings.opacity,
                                                                transition: isDragging || isResizing ? 'none' : 'all 0.2s ease-out'
                                                            }}
                                                            onPointerDown={() => setActiveCardId(item.id)}
                                                        >
                                                            <div className="w-full h-full relative group">
                                                                <Component 
                                                                    stats={stats} 
                                                                    theme={activeTheme} 
                                                                    width="custom" 
                                                                    data={{ username, year, showUser }}
                                                                    settings={item.settings}
                                                                />
                                                                
                                                                <div className={`absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ${isDragging ? 'opacity-100' : ''}`}>
                                                                    <div 
                                                                        className="p-1.5 bg-white text-black rounded-lg shadow cursor-move"
                                                                        style={{ touchAction: 'none' }}
                                                                        onPointerDown={(e) => handlePointerDown(e, item, 'drag')}
                                                                    >
                                                                        <DragHandleIcon />
                                                                    </div>
                                                                </div>
                                                                
                                                                <div 
                                                                    className="absolute bottom-2 right-2 p-1 bg-white text-black rounded-full shadow cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity"
                                                                    style={{ touchAction: 'none' }}
                                                                    onPointerDown={(e) => handlePointerDown(e, item, 'resize')}
                                                                >
                                                                    <ResizeHandleIcon />
                                                                </div>

                                                                <div 
                                                                    className="absolute bottom-2 left-2 p-1 bg-white text-black rounded-full shadow cursor-sw-resize opacity-0 group-hover:opacity-100 transition-opacity"
                                                                    style={{ touchAction: 'none' }}
                                                                    onPointerDown={(e) => handlePointerDown(e, item, 'scale')}
                                                                    title="Scale (Maintain Ratio)"
                                                                >
                                                                    <ScaleIcon />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {(dragItem || resizeItem || showGrid) && (
                                            <div className="absolute inset-0 pointer-events-none z-[60] opacity-40" style={{ backgroundImage: `linear-gradient(to right, rgba(128,128,128,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(128,128,128,0.5) 1px, transparent 1px)`, backgroundSize: `${UNIT_SIZE}px ${UNIT_SIZE}px` }}></div>
                                        )}
                                    </div>

                                    <div className="mt-8 text-center opacity-30 text-[10px] font-black uppercase tracking-[0.3em] relative z-10 absolute bottom-4 w-full left-0">
                                        {t('generatedBy')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {showContributeModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-[#0b1622] rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100 dark:border-anilist-highlight relative">
                        <button onClick={() => setShowContributeModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                        <div className="text-center">
                            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
                                💖
                            </div>
                            <h3 className="text-2xl font-black text-gray-800 dark:text-white mb-2">Thank You!</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm leading-relaxed">
                                You have already contributed your data to the Community Diet for {year}. To ensure fair and accurate global averages, each user can only contribute once per year.
                            </p>
                            <button 
                                onClick={() => setShowContributeModal(false)}
                                className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors"
                            >
                                Got it!
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wrapped;