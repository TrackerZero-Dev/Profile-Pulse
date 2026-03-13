
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchAnilistUser, searchAnilistUsers, AnilistUser, AnilistSearchResult } from '../services/anilist';
import { useApp } from '../context/AppContext';
import { ActivityIcon, ToolIcon } from '../components/Icons';
import { IS_LOGIN_ENABLED } from '../services/auth';

const ToolCard: React.FC<{ title: string, description: string, status: string, icon: string, disabled?: boolean, onClick?: () => void }> = ({ title, description, status, icon, disabled = true, onClick }) => (
  <div onClick={!disabled ? onClick : undefined} className={`p-6 rounded-[2.5rem] border transition-all duration-300 group animate-scale-in flex flex-col justify-between
    ${disabled ? 'bg-anilist-light-bg dark:bg-anilist-dark border-gray-200 dark:border-anilist-highlight opacity-75 cursor-not-allowed hover:opacity-100' : 'bg-white dark:bg-anilist-gray border-gray-100 dark:border-anilist-highlight hover:shadow-2xl hover:-translate-y-1 cursor-pointer'}
  `}>
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <span className="text-2xl group-hover:rotate-12 transition-transform duration-500">{icon}</span>
          <h4 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h4>
        </div>
        <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${disabled ? 'bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400' : 'bg-anilist-blue text-white'}`}>{status}</span>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{description}</p>
    </div>
  </div>
);

const StatItem: React.FC<{ label: string, value: string | number, subValue?: string, icon: string, color: string, comparison?: { diff: string, better: boolean } }> = ({ label, value, subValue, icon, color, comparison }) => (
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

const OnboardingStep: React.FC<{ number: string, title: string, desc: string, icon: React.ReactNode, delay: string, t: any }> = ({ number, title, desc, icon, delay, t }) => (
  <div className={`flex flex-col items-center text-center p-6 bg-white dark:bg-anilist-gray rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-1 group animate-fade-in-up ${delay}`}>
    <div className="w-16 h-16 rounded-[2rem] bg-blue-50 dark:bg-blue-900/20 text-anilist-blue flex items-center justify-center mb-6 text-3xl shadow-inner group-hover:scale-110 transition-transform duration-500">
      {icon}
    </div>
    <span className="text-[10px] font-black text-anilist-blue uppercase mb-2 tracking-widest bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">Step {number}</span>
    <h4 className="font-bold text-gray-800 dark:text-white mb-2">{title}</h4>
    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{desc}</p>
  </div>
);

const ToolkitSummaryItem: React.FC<{ title: string, desc: string, icon: string, link: string, status: string }> = ({ title, desc, icon, link, status }) => (
  <Link to={link} className="flex flex-col p-8 bg-white dark:bg-anilist-gray rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight hover:border-anilist-blue shadow-lg hover:shadow-2xl transition-all duration-500 group">
    <div className="flex items-center justify-between mb-6">
      <div className="w-14 h-14 bg-gray-50 dark:bg-anilist-dark rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 group-hover:rotate-6 transition-transform">
        {icon}
      </div>
      <span className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-anilist-blue text-[9px] font-black uppercase rounded-lg border border-blue-100 dark:border-blue-900/30">{status}</span>
    </div>
    <h4 className="text-xl font-bold text-gray-800 dark:text-white mb-2 group-hover:text-anilist-blue transition-colors">{title}</h4>
    <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{desc}</p>
  </Link>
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
  
  const dropdownRef = useRef<HTMLFormElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);

  const displayedUser = searchedUser || (viewSelf && currentUser ? currentUser : null);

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
            <h2 className="text-5xl md:text-7xl font-black text-gray-800 dark:text-white mb-6 tracking-tighter leading-[0.95] drop-shadow-sm animate-fade-in-up">
              {t('heroTitle1')} <br/><span className="text-anilist-blue">{t('heroTitle2')}</span>
            </h2>
            <p className="text-lg text-gray-500 dark:text-gray-400 mb-10 max-w-md mx-auto animate-fade-in-up animate-delay-100">
              {t('heroSubtitle')}
            </p>
            {IS_LOGIN_ENABLED && currentUser && (
              <div className="animate-fade-in-up animate-delay-200">
                <button 
                    onClick={() => setViewSelf(true)}
                    className="group relative inline-flex items-center justify-center px-8 py-3 font-black text-white transition-all duration-200 bg-anilist-blue text-sm uppercase tracking-wider rounded-2xl hover:bg-blue-500 hover:scale-105 shadow-lg shadow-blue-500/30"
                >
                    <span className="mr-2">⚡</span> {t('myAccount')} Dashboard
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
              <div className={`absolute right-2 top-2 bottom-2 flex gap-1 ${isSticky ? 'right-1.5 top-1.5 bottom-1.5' : ''}`}>
                  {username && <button type="button" onClick={handleClearSearch} className="text-gray-400 hover:text-gray-600 px-3 transition-colors active:scale-90">✕</button>}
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
                      ← {t('backToHome')}
                  </button>
              </div>
           )}
           <div className="relative h-48 md:h-80 w-full rounded-[3rem] overflow-hidden bg-gray-200 dark:bg-anilist-gray shadow-inner group">
              {displayedUser.bannerImage ? (
                <img src={displayedUser.bannerImage} alt="Banner" className="w-full h-full object-cover transition-transform duration-[2000ms] group-hover:scale-110" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-anilist-blue to-cyan-500"></div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-anilist-dark/90 via-anilist-dark/30 to-transparent" />
              <div className="absolute bottom-6 left-6 md:left-12 flex items-center gap-6">
                 <img src={displayedUser.avatar.large} alt={displayedUser.name} className="w-24 h-24 md:w-44 md:h-44 rounded-[2rem] transition-transform duration-500 group-hover:scale-105" />
                  <div className="text-left mb-2">
                    <h2 className="text-4xl md:text-6xl font-black text-white tracking-tighter drop-shadow-xl">{displayedUser.name}</h2>
                    <div className="flex items-center gap-3 mt-3">
                        <a href={displayedUser.siteUrl} target="_blank" className="bg-white/20 backdrop-blur-md text-white px-5 py-2 rounded-full font-black text-[11px] uppercase tracking-tighter hover:bg-white hover:text-anilist-blue transition-all duration-300 active:scale-95">{t('anilistProfile')} ↗</a>
                    </div>
                  </div>
              </div>
            </div>

            <div className="bg-white dark:bg-anilist-gray/80 backdrop-blur-xl rounded-[3rem] p-6 md:p-12 shadow-2xl border border-gray-100 dark:border-anilist-highlight relative overflow-hidden">
              {/* Statistics Grid */}
              {displayedUser.statistics?.anime ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 relative">
                    <StatItem label={t('animeTitle')} value={displayedUser.statistics.anime.count} subValue={t('seen')} icon="📺" color="bg-blue-100 dark:bg-blue-900/30 text-blue-500" comparison={getComparison('anime')} />
                    <StatItem label={t('timeSpent')} value={minutesToDays(displayedUser.statistics.anime.minutesWatched)} subValue={t('days')} icon="⏳" color="bg-purple-100 dark:bg-purple-900/30 text-purple-500" comparison={getComparison('minutes')} />
                    <StatItem label={t('mangaEntries')} value={displayedUser.statistics.manga?.count || 0} subValue={t('read')} icon="📖" color="bg-green-100 dark:bg-green-900/30 text-green-500" comparison={getComparison('manga')} />
                    <StatItem label={t('chapters')} value={displayedUser.statistics.manga?.chaptersRead || 0} icon="🔖" color="bg-orange-100 dark:bg-orange-900/30 text-orange-500" />
                  </div>
              ) : (
                  <div className="flex items-center justify-center py-10 text-gray-400 font-bold uppercase text-xs tracking-widest gap-3">
                      <span className="text-xl">🔒</span> {t('privateStats')}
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
                <div className="flex items-center justify-between mb-10">
                    <h3 className="text-2xl font-black text-gray-800 dark:text-white uppercase tracking-tighter flex items-center gap-3">
                        <div className="text-anilist-blue animate-bounce-soft"><ToolIcon /></div>
                        {t('availableTools')}
                    </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <ToolkitSummaryItem 
                    title={t('dynamicPulse')} 
                    desc={t('pulseDescUser')} 
                    icon="⚡" 
                    link="/pulse" 
                    status="HOT" 
                  />
                  <ToolkitSummaryItem 
                    title={t('markdownTitle')} 
                    desc={t('markdownDesc')} 
                    icon="✍️" 
                    link="/markdown" 
                    status="POPULAR" 
                  />
                  <ToolkitSummaryItem 
                    title={t('generateWrapped')} 
                    desc={t('wrappedDesc')} 
                    icon="📊" 
                    link="/wrapped" 
                    status="NEW" 
                  />
                </div>
              </div>
            </div>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center">
            {/* Landing Content for Anonymous Users */}
            <div className="w-full max-w-6xl mt-20 px-6">
                <div className="text-center mb-16">
                    <h3 className="text-4xl font-black text-gray-800 dark:text-white uppercase tracking-tighter mb-4">Discover the Toolkit</h3>
                    <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto font-medium">Power up your Anilist profile with our collection of specialized customization tools.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <ToolkitSummaryItem 
                      title="Hit Counter" 
                      desc="Real-time visitor tracking with dynamic SVGs. Choose from multiple badge styles." 
                      icon="⚡" 
                      link="/pulse" 
                      status="HOT" 
                    />
                    <ToolkitSummaryItem 
                      title="Markdown Studio" 
                      desc="A 1:1 rendering editor to craft the perfect 'About Me' bio with layout widgets." 
                      icon="✍️" 
                      link="/markdown" 
                      status="FREE" 
                    />
                    <ToolkitSummaryItem 
                      title="AniWrapped" 
                      desc="Generate a stunning year-in-review infographic of your anime journey." 
                      icon="📊" 
                      link="/wrapped" 
                      status="NEW" 
                    />
                    <ToolkitSummaryItem 
                      title="Custom Badges" 
                      desc="Create static or animated badges for anything. Your Pulse, Your Choice." 
                      icon="🎨" 
                      link="/pulse" 
                      status="EASY" 
                    />
                </div>
            </div>

            <div className="w-full max-w-6xl mt-32 px-6">
                <div className="text-center mb-20">
                    <h3 className="text-4xl font-black text-gray-800 dark:text-white uppercase tracking-tighter mb-4">{t('howItWorks')}</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    <OnboardingStep number="1" title={t('step1Title')} desc={IS_LOGIN_ENABLED ? t('step1Desc') : t('heroSubtitle')} icon="🛰️" delay="animate-delay-100" t={t} />
                    <OnboardingStep number="2" title={t('step2Title')} desc={t('step2Desc')} icon="🎨" delay="animate-delay-200" t={t} />
                    <OnboardingStep number="3" title={t('step3Title')} desc={t('step3Desc')} icon="🚀" delay="animate-delay-300" t={t} />
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Home;