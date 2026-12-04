
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchAnilistUser, searchAnilistUsers, AnilistUser, AnilistSearchResult } from '../services/anilist';
import { generateBadgeSvg } from '../services/badge';
import { useApp } from '../context/AppContext';
import {
  ToolIcon,
  CloseIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  UserRadarIcon,
  PaletteSwatchIcon,
  ShareLaunchIcon,
  PulseWaveformIcon,
  AnalyticsChartIcon,
  TvMediaIcon,
  HourglassTimeIcon,
  BookOpenIcon,
  BookmarkIcon,
  LockShieldIcon
} from '../components/Icons';
import { IS_LOGIN_ENABLED } from '../services/auth';

const ToolCard: React.FC<{ title: string, description: string, status: string, icon: React.ReactNode, disabled?: boolean, onClick?: () => void }> = ({ title, description, status, icon, disabled = true, onClick }) => (
  <div onClick={!disabled ? onClick : undefined} className={`p-6 rounded-[2.5rem] border transition-all duration-300 group animate-scale-in flex flex-col justify-between
    ${disabled ? 'bg-anilist-light-bg dark:bg-anilist-dark border-gray-200 dark:border-anilist-highlight opacity-75 cursor-not-allowed hover:opacity-100' : 'bg-white dark:bg-anilist-gray border-gray-100 dark:border-anilist-highlight hover:shadow-2xl hover:-translate-y-1 cursor-pointer'}
  `}>
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <span className="text-anilist-blue group-hover:scale-110 transition-transform duration-300 flex items-center justify-center">{icon}</span>
          <h4 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h4>
        </div>
        <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${disabled ? 'bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400' : 'bg-anilist-blue text-white'}`}>{status}</span>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{description}</p>
    </div>
  </div>
);

const StatItem: React.FC<{ label: string, value: string | number, subValue?: string, icon: React.ReactNode, color: string, comparison?: { diff: string, better: boolean } }> = ({ label, value, subValue, icon, color, comparison }) => (
  <div className="bg-white/50 dark:bg-anilist-dark/30 backdrop-blur-md p-4 rounded-2xl border border-white/20 dark:border-anilist-highlight/50 flex flex-col gap-3 group hover:border-anilist-blue/50 transition-all duration-300 active:scale-95 animate-scale-in">
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg shadow-sm group-hover:scale-110 transition-transform duration-500 ${color}`}>
        {icon}
      </div>
      <div className="text-[10px] font-black uppercase text-gray-400 tracking-wider leading-none">{label}</div>
    </div>
    <div>
      <div className="flex items-baseline gap-2">
        <span className="text-xl font-black text-gray-800 dark:text-white leading-none tracking-tighter">{value}</span>
        {subValue && <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold">{subValue}</span>}
      </div>
      {comparison && (
        <div className={`text-[9px] mt-1 font-bold ${comparison.better ? 'text-green-500' : 'text-orange-400'}`}>
          {comparison.better ? '↑' : '↓'} {comparison.diff}
        </div>
      )}
    </div>
  </div>
);

const GenreTag: React.FC<{ label: string, count: number, colorClass: string }> = ({ label, count, colorClass }) => (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border border-black/5 dark:border-white/5 shadow-sm transition-transform hover:scale-105 ${colorClass}`}>
        <span className="text-xs font-bold truncate">{label}</span>
        <span className="text-[9px] font-black opacity-60 bg-black/10 dark:bg-white/10 px-1.5 rounded-md">{count}</span>
    </div>
);

const FavoriteCard: React.FC<{ item: any }> = ({ item }) => (
  <div className="flex-shrink-0 w-24 md:w-32 group cursor-pointer">
    <div className="aspect-[2/3] rounded-xl overflow-hidden shadow-md border border-black/5 dark:border-white/10 mb-2 relative">
      <img src={item.coverImage?.medium || item.image?.medium} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
      <div className="absolute inset-0 bg-anilist-blue/20 opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
    <p className="text-[10px] font-bold text-gray-700 dark:text-gray-300 truncate group-hover:text-anilist-blue transition-colors">
      {item.title?.english || item.title?.romaji || item.name?.full}
    </p>
  </div>
);

const WorkflowStep: React.FC<{
  index: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  artifact: React.ReactNode;
}> = ({ index, title, desc, icon, artifact }) => (
  <div className="py-8 px-2 sm:px-6 lg:px-8 flex flex-col justify-between gap-6 group">
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-bold tracking-wider text-anilist-blue tabular-nums">{index}</span>
        <div className="text-anilist-blue/85 group-hover:text-anilist-blue group-hover:scale-105 transition-all duration-200">
          {icon}
        </div>
      </div>
      <div className="space-y-2">
        <h4 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">{title}</h4>
        <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{desc}</p>
      </div>
    </div>
    <div className="pt-4 border-t border-gray-200/70 dark:border-anilist-highlight/60">
      {artifact}
    </div>
  </div>
);

const WrappedMiniPreview = () => (
  <div className="bg-[#0b1622] text-white p-5 rounded-t-xl border-t border-x border-white/10 shadow-inner select-none">
    <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#3db4f2] to-cyan-400 flex items-center justify-center text-[11px] font-black text-[#0b1622]">
          AW
        </div>
        <div>
          <div className="text-[11px] font-bold tracking-tight text-white">AniWrapped 2026</div>
          <div className="text-[9px] text-gray-400 font-mono tabular-nums">142 Anime · 1,840 Episodes</div>
        </div>
      </div>
      <div className="text-[10px] font-mono text-[#3db4f2] tabular-nums">4:3 · 9:16 · 16:9 · 1:1</div>
    </div>

    <div className="grid grid-cols-12 gap-3">
      <div className="col-span-7 bg-[#151f2e] rounded-lg p-3 border border-white/5 space-y-2">
        <div className="flex items-center justify-between text-[9px] text-gray-400 font-semibold">
          <span>Top Genres</span>
          <span className="font-mono text-[#3db4f2] tabular-nums">86.4 hrs</span>
        </div>
        <div className="space-y-1.5">
          {[
            { label: 'Action', pct: '86%', color: '#3db4f2' },
            { label: 'Drama', pct: '68%', color: '#818cf8' },
            { label: 'Sci-Fi', pct: '52%', color: '#34d399' },
          ].map((g) => (
            <div key={g.label} className="space-y-0.5">
              <div className="flex justify-between text-[9px] text-gray-300">
                <span>{g.label}</span>
                <span className="font-mono text-gray-400 tabular-nums">{g.pct}</span>
              </div>
              <div className="h-1.5 w-full bg-[#0b1622] rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: g.pct, backgroundColor: g.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-5 bg-[#151f2e] rounded-lg p-3 border border-white/5 flex flex-col justify-between">
        <div className="flex items-center justify-between text-[9px] text-gray-400 font-semibold">
          <span>Activity Pulse</span>
          <span className="font-mono text-emerald-400 tabular-nums">8.4 avg</span>
        </div>
        <svg viewBox="0 0 120 44" className="w-full h-11 overflow-visible my-1" aria-hidden="true">
          <polyline
            fill="none"
            stroke="#3db4f2"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points="4,36 22,28 40,32 58,14 76,20 94,8 116,12"
          />
          <circle cx="94" cy="8" r="2.8" fill="#3db4f2" />
        </svg>
        <div className="flex items-center justify-between text-[8px] font-mono text-gray-400 tabular-nums">
          <span>JAN</span>
          <span>JUN</span>
          <span>DEC</span>
        </div>
      </div>
    </div>
  </div>
);

const Home = () => {
  const { currentUser, t, setCurrentPage } = useApp();
  const [username, setUsername] = useState('');
  const [suggestions, setSuggestions] = useState<AnilistSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchedUser, setSearchedUser] = useState<AnilistUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [recentSearches, setRecentSearches] = useState<AnilistSearchResult[]>([]);
  const [isSticky, setIsSticky] = useState(false);
  const [viewSelf, setViewSelf] = useState(false);
  const [hitBadgeSvg, setHitBadgeSvg] = useState('');
  const [customBadgeSvg, setCustomBadgeSvg] = useState('');
  
  const dropdownRef = useRef<HTMLFormElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);

  const displayedUser = searchedUser || (viewSelf && currentUser ? currentUser : null);

  useEffect(() => {
    let active = true;
    const baseStyle = { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false };
    const rightStyle = { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false };
    Promise.all([
      generateBadgeSvg({
        label: 'Profile Views',
        count: '1,428',
        style: 'flat',
        leftColor: '#151f2e',
        rightColor: '#3db4f2',
        leftTextColor: '#ffffff',
        rightTextColor: '#ffffff',
        minDigits: 0,
        leftStyle: baseStyle,
        rightStyle,
        renderLeft: true,
        renderRight: true,
        standalone: false,
      }),
      generateBadgeSvg({
        label: 'Watching',
        count: 'Frieren',
        style: 'plastic',
        leftColor: '#1e1b4b',
        rightColor: '#ec4899',
        leftTextColor: '#ffffff',
        rightTextColor: '#ffffff',
        minDigits: 0,
        leftStyle: baseStyle,
        rightStyle,
        renderLeft: true,
        renderRight: true,
        standalone: false,
      }),
    ]).then(([hit, custom]) => {
      if (active) {
        setHitBadgeSvg(hit);
        setCustomBadgeSvg(custom);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (markerRef.current) {
        setIsSticky(markerRef.current.getBoundingClientRect().top <= 73);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('recent_searches_pp');
    if (saved) setRecentSearches(JSON.parse(saved).slice(0, 5));
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (username.length >= 2 && !searchedUser) {
        setIsSearching(true);
        const results = await searchAnilistUsers(username);
        setSuggestions(results);
        setShowDropdown(results.length > 0);
        setIsSearching(false);
      } else {
        setSuggestions([]);
        setShowDropdown(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [username, searchedUser]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = async (targetName?: string) => {
    const query = targetName || username;
    if (!query.trim()) return;
    setLoading(true); setError(''); setShowDropdown(false);
    setViewSelf(false);
    try {
      const data = await fetchAnilistUser(query);
      if (data) {
        setSearchedUser(data);
        setUsername(data.name);
        const result: AnilistSearchResult = { id: data.id, name: data.name, avatar: data.avatar };
        const newRecent = [result, ...recentSearches.filter(r => r.id !== result.id)].slice(0, 5);
        setRecentSearches(newRecent);
        localStorage.setItem('recent_searches_pp', JSON.stringify(newRecent));
      } else {
        setError(t('userNotFound'));
      }
    } catch (err) {
      setError(t('apiUnavailable'));
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchedUser(null);
    setUsername('');
    setSuggestions([]);
    setViewSelf(false);
  };

  const minutesToDays = (min: number) => (min / 1440).toFixed(1);

  const getComparison = (metric: 'anime' | 'manga' | 'minutes') => {
    if (!currentUser || !searchedUser || currentUser.id === searchedUser.id) return undefined;
    if (!currentUser.statistics?.anime || !searchedUser.statistics?.anime) return undefined;
    
    let diff = 0;
    if (metric === 'anime') diff = (searchedUser.statistics.anime?.count || 0) - (currentUser.statistics.anime?.count || 0);
    if (metric === 'manga' && currentUser.statistics.manga && searchedUser.statistics.manga) diff = (searchedUser.statistics.manga?.count || 0) - (currentUser.statistics.manga?.count || 0);
    if (metric === 'minutes') diff = (searchedUser.statistics.anime?.minutesWatched || 0) - (currentUser.statistics.anime?.minutesWatched || 0);
    
    const label = metric === 'minutes' ? minutesToDays(Math.abs(diff)) + ' ' + t('days') : Math.abs(diff).toString();
    return {
      diff: `${label} ${diff >= 0 ? t('more') : t('less')}`,
      better: diff >= 0
    };
  };

  const GENRE_COLORS = [
    'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
    'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
    'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400'
  ];

  const navigate = useNavigate();

  const navigateTo = (page: string) => {
      if (page === 'home') navigate('/');
      else navigate(`/${page}`);
  };

  return (
    <div className="flex flex-col items-center w-full relative pulse-bg min-h-full pb-20">
      <div className="absolute top-0 left-0 w-full h-[600px] overflow-hidden pointer-events-none opacity-10 dark:opacity-5 -z-10">
        <svg viewBox="0 0 1440 320" className="absolute bottom-0 heartbeat-svg fill-anilist-blue">
          <path d="M0,160L48,176C96,192,192,224,288,218.7C384,213,480,171,576,165.3C672,160,768,192,864,186.7C960,181,1056,139,1152,144C1248,149,1344,203,1392,229.3L1440,256L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </div>

      <div className={`w-full max-w-2xl px-6 text-center transition-all duration-1000 ${displayedUser ? 'mt-8 scale-90 opacity-60 hidden md:block' : 'mt-20 md:mt-32 scale-100 opacity-100'}`}>
        {!displayedUser && (
          <div className="animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full text-[10px] font-black text-anilist-blue uppercase tracking-widest mb-6 border border-blue-100 dark:border-blue-900/50 shadow-sm animate-pulse-soft">
              <span className="w-1.5 h-1.5 rounded-full bg-anilist-blue animate-ping"></span>
              {t('liveCounter')}
            </div>
            <h2 className="text-5xl md:text-7xl font-black text-gray-800 dark:text-white mb-6 tracking-tighter leading-[0.95] drop-shadow-sm animate-fade-in-up text-balance">
              {t('heroTitle1')} <br/><span className="text-anilist-blue">{t('heroTitle2')}</span>
            </h2>
            <p className="text-lg text-gray-500 dark:text-gray-400 mb-10 max-w-md mx-auto animate-fade-in-up animate-delay-100">
              {t('heroSubtitle')}
            </p>
            {IS_LOGIN_ENABLED && currentUser && (
              <div className="animate-fade-in-up animate-delay-200">
                <button 
                    onClick={() => setViewSelf(true)}
                    className="group relative inline-flex items-center justify-center gap-2 px-8 py-3 font-black text-white transition-all duration-200 bg-anilist-blue text-sm uppercase tracking-wider rounded-2xl hover:bg-blue-500 hover:scale-105 shadow-lg shadow-blue-500/30"
                >
                    <PulseWaveformIcon size={18} />
                    <span>{t('myAccount')} Dashboard</span>
                </button>
                <p className="mt-3 text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('loggedInAs')} {currentUser.name}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="w-full relative z-40 mb-8">
        <div ref={markerRef} className="absolute -top-1 w-full h-1 pointer-events-none" />
        <div className={`w-full transition-all duration-500 ${isSticky ? 'fixed top-[73px] left-0 right-0 z-40 px-6 py-4 sticky-search-active border-b border-gray-200 dark:border-anilist-highlight' : 'px-6'}`}>
          <div className="max-w-lg mx-auto relative">
            <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="relative group animate-fade-in animate-delay-200 z-50" ref={dropdownRef}>
              <div className={`absolute -inset-1 bg-gradient-to-r from-anilist-blue to-cyan-400 rounded-3xl blur opacity-10 group-focus-within:opacity-40 transition-opacity duration-700 ${isSticky ? 'hidden' : ''}`}></div>
              <input type="text" placeholder={t('findUser')} value={username} onChange={(e) => { setUsername(e.target.value); if (searchedUser) setSearchedUser(null); }} className={`relative w-full bg-white dark:bg-anilist-gray border-2 border-gray-100 dark:border-anilist-highlight focus:border-anilist-blue rounded-2xl py-4 px-6 text-lg text-gray-900 dark:text-white outline-none shadow-2xl transition-all duration-500 ${isSticky ? 'py-3 text-base shadow-sm' : ''}`} />
              <div className={`absolute right-2 top-2 bottom-2 flex items-center gap-1 ${isSticky ? 'right-1.5 top-1.5 bottom-1.5' : ''}`}>
                  {username && <button type="button" onClick={handleClearSearch} className="text-gray-400 hover:text-gray-600 px-2.5 transition-colors active:scale-90 flex items-center justify-center" aria-label="Clear search"><CloseIcon size={16} /></button>}
                  <button type="submit" disabled={loading} className="bg-anilist-blue hover:bg-blue-400 text-white font-black py-2 px-6 rounded-xl transition-all duration-300 shadow-lg active:scale-95 disabled:opacity-50">{t('go')}</button>
              </div>
              {showDropdown && (
                <div className="absolute top-full left-0 w-full mt-2 glass border border-white/20 dark:border-anilist-highlight rounded-2xl shadow-2xl z-[100] overflow-hidden animate-scale-in backdrop-blur-xl">
                  <div className="p-2 space-y-1">
                    <div className="px-3 py-1 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('anilistResults')}</div>
                    {suggestions.map(user => (
                      <button key={user.id} onClick={() => handleSearch(user.name)} className="w-full flex items-center gap-4 p-3 hover:bg-anilist-blue/10 rounded-xl transition-all duration-300 group">
                        <img src={user.avatar.medium} alt="" className="w-10 h-10 rounded-lg shadow-sm border border-black/5" />
                        <span className="font-bold text-gray-700 dark:text-gray-200 group-hover:text-anilist-blue">{user.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>

            {!displayedUser && recentSearches.length > 0 && (
                <div className="mt-6 flex flex-wrap justify-center gap-2 animate-fade-in animate-delay-500 relative z-10">
                    {recentSearches.map(r => (
                        <button 
                            key={r.id} 
                            onClick={() => handleSearch(r.name)}
                            className="flex items-center gap-2 bg-white/50 dark:bg-anilist-gray/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-gray-100 dark:border-anilist-highlight hover:border-anilist-blue transition-all group"
                        >
                            <img src={r.avatar.medium} className="w-5 h-5 rounded-full" alt="" />
                            <span className="text-xs font-bold text-gray-600 dark:text-gray-300 group-hover:text-anilist-blue">{r.name}</span>
                        </button>
                    ))}
                </div>
            )}
          </div>
        </div>
        {isSticky && <div className="h-24 w-full" />}
        {error && <div className="mt-4 text-center animate-shake"><div className="text-red-500 bg-red-100 dark:bg-red-900/20 py-2 px-4 rounded-lg inline-block text-xs font-black uppercase">{error}</div></div>}
      </div>

      {loading ? (
        <div className="w-full max-w-4xl mt-12 px-6 space-y-6">
            <div className="h-56 md:h-72 w-full rounded-[2.5rem] bg-gray-200 dark:bg-anilist-gray animate-pulse" />
        </div>
      ) : displayedUser ? (
        <div className="w-full max-w-4xl mt-12 px-6 animate-scale-in space-y-8">
           {viewSelf && !searchedUser && (
              <div className="flex justify-start">
                  <button onClick={() => setViewSelf(false)} className="flex items-center gap-2 text-gray-500 hover:text-anilist-blue transition-colors text-[10px] font-black uppercase tracking-widest bg-gray-100 dark:bg-anilist-gray/50 px-4 py-2 rounded-xl">
                      <ArrowLeftIcon size={14} />
                      <span>{t('backToHome')}</span>
                  </button>
              </div>
           )}
           <div className="relative h-48 md:h-80 w-full rounded-[3rem] overflow-hidden bg-gray-200 dark:bg-anilist-gray shadow-inner group">
              {displayedUser.bannerImage ? (
                <img src={displayedUser.bannerImage} alt="Banner" referrerPolicy="no-referrer" className="w-full h-full object-cover transition-transform duration-[2000ms] group-hover:scale-110" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-anilist-blue to-cyan-500"></div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-anilist-dark/90 via-anilist-dark/30 to-transparent" />
              <div className="absolute bottom-6 left-6 md:left-12 flex items-center gap-6">
                 <img src={displayedUser.avatar.large} alt={displayedUser.name} referrerPolicy="no-referrer" className="w-24 h-24 md:w-44 md:h-44 rounded-[2rem] object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="text-left mb-2">
                    <h2 className="text-4xl md:text-6xl font-black text-white tracking-tighter drop-shadow-xl">{displayedUser.name}</h2>
                    <div className="flex items-center gap-3 mt-3">
                        <a href={displayedUser.siteUrl} target="_blank" className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md text-white px-5 py-2 rounded-full font-black text-[11px] uppercase tracking-tighter hover:bg-white hover:text-anilist-blue transition-all duration-300 active:scale-95">
                          <span>{t('anilistProfile')}</span>
                          <ArrowUpRightIcon size={13} />
                        </a>
                    </div>
                  </div>
              </div>
            </div>

            <div className="bg-white dark:bg-anilist-gray/80 backdrop-blur-xl rounded-[3rem] p-6 md:p-12 shadow-2xl border border-gray-100 dark:border-anilist-highlight relative overflow-hidden">
              {/* Statistics Grid */}
              {displayedUser.statistics?.anime ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 relative">
                    <StatItem label={t('animeTitle')} value={displayedUser.statistics.anime.count} subValue={t('seen')} icon={<TvMediaIcon size={18} />} color="bg-blue-100 dark:bg-blue-900/30 text-blue-500" comparison={getComparison('anime')} />
                    <StatItem label={t('timeSpent')} value={minutesToDays(displayedUser.statistics.anime.minutesWatched)} subValue={t('days')} icon={<HourglassTimeIcon size={18} />} color="bg-purple-100 dark:bg-purple-900/30 text-purple-500" comparison={getComparison('minutes')} />
                    <StatItem label={t('mangaEntries')} value={displayedUser.statistics.manga?.count || 0} subValue={t('read')} icon={<BookOpenIcon size={18} />} color="bg-green-100 dark:bg-green-900/30 text-green-500" comparison={getComparison('manga')} />
                    <StatItem label={t('chapters')} value={displayedUser.statistics.manga?.chaptersRead || 0} icon={<BookmarkIcon size={18} />} color="bg-orange-100 dark:bg-orange-900/30 text-orange-500" />
                  </div>
              ) : (
                  <div className="flex items-center justify-center py-10 text-gray-400 font-bold uppercase text-xs tracking-widest gap-3">
                      <LockShieldIcon size={18} />
                      <span>{t('privateStats')}</span>
                  </div>
              )}

              {/* Genres & Studios Breakdown */}
              {displayedUser.statistics?.anime && displayedUser.statistics.anime.genres && (
                <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-4">
                        <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('topGenres')}</h4>
                        <div className="flex flex-wrap gap-2">
                            {displayedUser.statistics.anime.genres.map((g, idx) => (
                                <GenreTag key={g.genre} label={g.genre} count={g.count} colorClass={GENRE_COLORS[idx % GENRE_COLORS.length]} />
                            ))}
                        </div>
                    </div>
                    {displayedUser.statistics.anime.studios && (
                      <div className="space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Fav Studios</h4>
                          <div className="space-y-2">
                              {displayedUser.statistics.anime.studios.map((s, idx) => (
                                  <div key={s.studio.name} className="flex items-center justify-between group">
                                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300 group-hover:text-anilist-blue transition-colors truncate">{s.studio.name}</span>
                                      <div className="flex-1 border-b border-dotted border-gray-200 dark:border-gray-800 mx-2" />
                                      <span className="text-[10px] font-black text-gray-400">{s.count} titles</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                    )}
                </div>
              )}

              {/* Favourites Section */}
              <div className="mt-16 space-y-12">
                 {displayedUser.favourites?.anime?.nodes && displayedUser.favourites.anime.nodes.length > 0 && (
                   <div className="space-y-6">
                      <div className="flex items-center justify-between">
                          <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('animeFavs')}</h4>
                          <span className="w-12 h-px bg-gray-100 dark:bg-gray-800 flex-1 ml-4" />
                      </div>
                      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                          {displayedUser.favourites.anime.nodes.map(node => <FavoriteCard key={node.id} item={node} />)}
                      </div>
                   </div>
                 )}

                 {displayedUser.favourites?.manga?.nodes && displayedUser.favourites.manga.nodes.length > 0 && (
                   <div className="space-y-6">
                      <div className="flex items-center justify-between">
                          <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('mangaFavs')}</h4>
                          <span className="w-12 h-px bg-gray-100 dark:bg-gray-800 flex-1 ml-4" />
                      </div>
                      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                          {displayedUser.favourites.manga.nodes.map(node => <FavoriteCard key={node.id} item={node} />)}
                      </div>
                   </div>
                 )}
              </div>

              {/* Tools Section */}
              <div className="mt-16 border-t border-gray-100 dark:border-anilist-highlight pt-12">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                        <span className="text-anilist-blue"><ToolIcon /></span>
                        {t('availableTools')}
                    </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 rounded-2xl border border-gray-200 dark:border-anilist-highlight bg-white/70 dark:bg-anilist-dark/40 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-anilist-highlight overflow-hidden">
                  <Link to="/pulse" className="p-7 flex flex-col justify-between gap-6 hover:bg-blue-50/40 dark:hover:bg-anilist-blue/5 transition-colors group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span className="font-mono font-bold text-anilist-blue">01 · Dynamic SVG</span>
                        <span className="text-anilist-blue"><PulseWaveformIcon size={22} /></span>
                      </div>
                      <h4 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-anilist-blue transition-colors">{t('dynamicPulse')}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{t('pulseDescUser')}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-anilist-blue">
                      <span>Open Counter Studio</span>
                      <ArrowUpRightIcon size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </span>
                  </Link>
                  <Link to="/wrapped" className="p-7 flex flex-col justify-between gap-6 hover:bg-blue-50/40 dark:hover:bg-anilist-blue/5 transition-colors group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span className="font-mono font-bold text-anilist-blue">02 · Year-in-Review</span>
                        <span className="text-anilist-blue"><AnalyticsChartIcon size={22} /></span>
                      </div>
                      <h4 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-anilist-blue transition-colors">{t('generateWrapped')}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{t('wrappedDesc')}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-anilist-blue">
                      <span>Generate Infographic</span>
                      <ArrowUpRightIcon size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center">
            {/* Discover the Toolkit — Asymmetric Editorial Showcase */}
            <section className="w-full max-w-6xl mt-20 px-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                    <div>
                        <p className="text-xs font-bold tracking-wide text-anilist-blue mb-2">Profile Pulse Suite</p>
                        <h3 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tight text-balance">
                            Discover the Toolkit
                        </h3>
                    </div>
                    <p className="text-sm md:text-base text-gray-500 dark:text-gray-400 max-w-md leading-relaxed">
                        Purpose-built visual modules for your AniList bio and year-in-review exports.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {/* Marquee Feature: AniWrapped */}
                    <Link
                        to="/wrapped"
                        className="lg:col-span-7 rounded-2xl border border-gray-200/90 dark:border-anilist-highlight bg-white/90 dark:bg-anilist-gray/85 hover:border-anilist-blue/70 transition-colors duration-200 flex flex-col justify-between overflow-hidden group"
                    >
                        <div className="p-7 md:p-9 space-y-5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                    <span className="font-mono font-bold text-anilist-blue tabular-nums">01</span>
                                    <span aria-hidden="true">·</span>
                                    <span>Year-in-Review</span>
                                    <span aria-hidden="true">·</span>
                                    <span>4 Poster Layouts</span>
                                    <span aria-hidden="true">·</span>
                                    <span>2× PNG</span>
                                </div>
                                <span className="text-anilist-blue group-hover:scale-105 transition-transform duration-200">
                                    <AnalyticsChartIcon size={24} />
                                </span>
                            </div>

                            <div className="space-y-2.5">
                                <h4 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white tracking-tight group-hover:text-anilist-blue transition-colors">
                                    AniWrapped
                                </h4>
                                <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 leading-relaxed max-w-xl">
                                    Turn your AniList history into high-resolution bento infographics with adaptive banner palettes, studio rankings, and watch-time curves.
                                </p>
                            </div>

                            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-anilist-blue pt-1">
                                <span>Open AniWrapped</span>
                                <ArrowUpRightIcon size={15} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                            </div>
                        </div>

                        <div className="px-6 md:px-8 pt-2">
                            <WrappedMiniPreview />
                        </div>
                    </Link>

                    {/* Right Architectural Stack: Hit Counter + Custom Badges */}
                    <div className="lg:col-span-5 rounded-2xl border border-gray-200/90 dark:border-anilist-highlight bg-white/90 dark:bg-anilist-gray/85 divide-y divide-gray-200/90 dark:divide-anilist-highlight flex flex-col overflow-hidden">
                        <Link
                            to="/pulse"
                            className="flex-1 p-7 flex flex-col justify-between gap-5 hover:bg-blue-50/40 dark:hover:bg-anilist-blue/5 transition-colors duration-200 group"
                        >
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                        <span className="font-mono font-bold text-anilist-blue tabular-nums">02</span>
                                        <span aria-hidden="true">·</span>
                                        <span>Live SVG</span>
                                        <span aria-hidden="true">·</span>
                                        <span>Views & Visitors</span>
                                    </div>
                                    <span className="text-anilist-blue group-hover:scale-105 transition-transform duration-200">
                                        <PulseWaveformIcon size={22} />
                                    </span>
                                </div>
                                <h4 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight group-hover:text-anilist-blue transition-colors">
                                    Hit Counter
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                                    Real-time profile visitor tracking with daily unique deduplication and instant SVG updates.
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-4 pt-2">
                                <div className="min-h-[24px] flex items-center">
                                    {hitBadgeSvg ? (
                                        <div dangerouslySetInnerHTML={{ __html: hitBadgeSvg }} />
                                    ) : (
                                        <span className="font-mono text-xs text-gray-400">Profile Views · 1,428</span>
                                    )}
                                </div>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-anilist-blue whitespace-nowrap shrink-0">
                                    <span>Configure</span>
                                    <ArrowUpRightIcon size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                </span>
                            </div>
                        </Link>

                        <Link
                            to="/pulse"
                            className="flex-1 p-7 flex flex-col justify-between gap-5 hover:bg-blue-50/40 dark:hover:bg-anilist-blue/5 transition-colors duration-200 group"
                        >
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                        <span className="font-mono font-bold text-anilist-blue tabular-nums">03</span>
                                        <span aria-hidden="true">·</span>
                                        <span>Static & Cycling</span>
                                        <span aria-hidden="true">·</span>
                                        <span>12 Fonts</span>
                                    </div>
                                    <span className="text-anilist-blue group-hover:scale-105 transition-transform duration-200">
                                        <PaletteSwatchIcon size={22} />
                                    </span>
                                </div>
                                <h4 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight group-hover:text-anilist-blue transition-colors">
                                    Custom Badges
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                                    Craft static or animated two-state badges with custom typography, icons, and color pairs.
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-4 pt-2">
                                <div className="min-h-[24px] flex items-center">
                                    {customBadgeSvg ? (
                                        <div dangerouslySetInnerHTML={{ __html: customBadgeSvg }} />
                                    ) : (
                                        <span className="font-mono text-xs text-gray-400">Watching · Frieren</span>
                                    )}
                                </div>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-anilist-blue whitespace-nowrap shrink-0">
                                    <span>Design</span>
                                    <ArrowUpRightIcon size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                </span>
                            </div>
                        </Link>
                    </div>
                </div>
            </section>

            {/* How it Works — Continuous Architectural Flow */}
            <section className="w-full max-w-6xl mt-28 px-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                    <div>
                        <p className="text-xs font-bold tracking-wide text-anilist-blue mb-2">Three-Step Workflow</p>
                        <h3 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tight text-balance">
                            {t('howItWorks')}
                        </h3>
                    </div>
                    <p className="text-sm md:text-base text-gray-500 dark:text-gray-400 max-w-md leading-relaxed">
                        From profile lookup to live markdown embed in under a minute—no complex setup required.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 border-y border-gray-200/90 dark:border-anilist-highlight divide-y lg:divide-y-0 lg:divide-x divide-gray-200/90 dark:divide-anilist-highlight">
                    <WorkflowStep
                        index="01"
                        title={t('step1Title')}
                        desc={IS_LOGIN_ENABLED ? t('step1Desc') : t('heroSubtitle')}
                        icon={<UserRadarIcon size={26} />}
                        artifact={
                            <div className="flex items-center justify-between text-xs font-mono text-gray-500 dark:text-gray-400">
                                <span className="truncate">anilist.co/user/TrackerZero</span>
                                <span className="text-anilist-blue font-semibold shrink-0 ml-2">Lookup</span>
                            </div>
                        }
                    />
                    <WorkflowStep
                        index="02"
                        title={t('step2Title')}
                        desc={t('step2Desc')}
                        icon={<PaletteSwatchIcon size={26} />}
                        artifact={
                            <div className="flex items-center justify-between text-xs font-mono text-gray-500 dark:text-gray-400">
                                <div className="flex items-center gap-1.5">
                                    <span className="w-3.5 h-3.5 rounded-sm bg-[#3db4f2] inline-block border border-black/10" />
                                    <span className="w-3.5 h-3.5 rounded-sm bg-[#0b1622] inline-block border border-white/15" />
                                    <span className="w-3.5 h-3.5 rounded-sm bg-[#ec4899] inline-block border border-black/10" />
                                    <span className="ml-1">13 Themes</span>
                                </div>
                                <span className="text-anilist-blue font-semibold">Live Preview</span>
                            </div>
                        }
                    />
                    <WorkflowStep
                        index="03"
                        title={t('step3Title')}
                        desc={t('step3Desc')}
                        icon={<ShareLaunchIcon size={26} />}
                        artifact={
                            <div className="flex items-center justify-between text-xs font-mono text-gray-500 dark:text-gray-400">
                                <span className="truncate">[![Pulse](.../pulse.svg)](...)</span>
                                <span className="text-anilist-blue font-semibold shrink-0 ml-2">Markdown</span>
                            </div>
                        }
                    />
                </div>
            </section>
        </div>
      )}
    </div>
  );
};

export default Home;