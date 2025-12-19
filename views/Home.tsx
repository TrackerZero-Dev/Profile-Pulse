import React, { useState, useEffect, useRef } from 'react';
import { fetchAnilistUser, searchAnilistUsers, AnilistUser, AnilistSearchResult } from '../services/anilist';
import { useApp } from '../context/AppContext';
import { ActivityIcon, ToolIcon } from '../components/Icons';

const ToolCard = ({ title, description, status, icon }: { title: string, description: string, status: string, icon: string }) => (
  <div className="bg-anilist-light-bg dark:bg-anilist-dark p-6 rounded-2xl border border-gray-200 dark:border-anilist-highlight opacity-75 hover:opacity-100 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-95 cursor-not-allowed group animate-scale-in">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-3">
        <span className="text-2xl group-hover:rotate-12 transition-transform duration-500">{icon}</span>
        <h4 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h4>
      </div>
      <span className="text-[10px] font-black uppercase bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2 py-1 rounded">{status}</span>
    </div>
    <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
  </div>
);

const StatItem = ({ label, value, subValue, icon, color, comparison }: { label: string, value: string | number, subValue?: string, icon: string, color: string, comparison?: { diff: string, better: boolean } }) => (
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

const OnboardingStep = ({ number, title, desc, icon, delay }: { number: string, title: string, desc: string, icon: React.ReactNode, delay: string }) => (
  <div className={`flex flex-col items-center text-center p-6 bg-white dark:bg-anilist-gray rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-1 group animate-fade-in-up ${delay}`}>
    <div className="w-16 h-16 rounded-[2rem] bg-blue-50 dark:bg-blue-900/20 text-anilist-blue flex items-center justify-center mb-6 text-3xl shadow-inner group-hover:scale-110 transition-transform duration-500">
      {icon}
    </div>
    <span className="text-[10px] font-black text-anilist-blue uppercase mb-2 tracking-widest bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">Step {number}</span>
    <h4 className="font-bold text-gray-800 dark:text-white mb-2">{title}</h4>
    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{desc}</p>
  </div>
);

const Home = () => {
  const { currentUser } = useApp();
  const [username, setUsername] = useState('');
  const [suggestions, setSuggestions] = useState<AnilistSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchedUser, setSearchedUser] = useState<AnilistUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [recentSearches, setRecentSearches] = useState<AnilistSearchResult[]>([]);
  const [isSticky, setIsSticky] = useState(false);
  
  const dropdownRef = useRef<HTMLFormElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);

  const displayedUser = searchedUser || currentUser;

  // Handle Sticky Search on Scroll using a Sentinel approach
  useEffect(() => {
    const handleScroll = () => {
      if (markerRef.current) {
        // Sticky when the search bar hits the bottom of the navbar (approx 73px)
        setIsSticky(markerRef.current.getBoundingClientRect().top <= 73);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Persistence for Recent Searches
  useEffect(() => {
    const saved = localStorage.getItem('recent_searches_pp');
    if (saved) setRecentSearches(JSON.parse(saved));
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
    }, 300);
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
    
    setLoading(true);
    setError('');
    setShowDropdown(false);
    
    try {
      const data = await fetchAnilistUser(query);
      if (data) {
        setSearchedUser(data);
        setUsername(data.name);
        // Add to recent
        const result: AnilistSearchResult = { id: data.id, name: data.name, avatar: data.avatar };
        const newRecent = [result, ...recentSearches.filter(r => r.id !== result.id)].slice(0, 6);
        setRecentSearches(newRecent);
        localStorage.setItem('recent_searches_pp', JSON.stringify(newRecent));
      } else {
        setError('User not found');
      }
    } catch (err) {
      setError('Anilist API unavailable');
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchedUser(null);
    setUsername('');
    setSuggestions([]);
  };

  const minutesToDays = (min: number) => (min / 1440).toFixed(1);

  // Stat Comparison Helper
  const getComparison = (metric: 'anime' | 'manga' | 'minutes') => {
    if (!currentUser || !searchedUser || currentUser.id === searchedUser.id) return undefined;
    
    let diff = 0;
    if (metric === 'anime') diff = searchedUser.statistics.anime.count - currentUser.statistics.anime.count;
    if (metric === 'manga') diff = searchedUser.statistics.manga.count - currentUser.statistics.manga.count;
    if (metric === 'minutes') diff = searchedUser.statistics.anime.minutesWatched - currentUser.statistics.anime.minutesWatched;

    const label = metric === 'minutes' ? minutesToDays(Math.abs(diff)) + ' days' : Math.abs(diff).toString();
    return {
      diff: `${label} ${diff >= 0 ? 'more' : 'less'}`,
      better: diff >= 0
    };
  };

  return (
    <div className="flex flex-col items-center w-full relative pulse-bg min-h-full pb-20">
      
      {/* Animated Heartbeat Background */}
      <div className="absolute top-0 left-0 w-full h-[600px] overflow-hidden pointer-events-none opacity-10 dark:opacity-5 -z-10">
        <svg viewBox="0 0 1440 320" className="absolute bottom-0 heartbeat-svg fill-anilist-blue">
          <path d="M0,160L48,176C96,192,192,224,288,218.7C384,213,480,171,576,165.3C672,160,768,192,864,186.7C960,181,1056,139,1152,144C1248,149,1344,203,1392,229.3L1440,256L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </div>

      {/* Hero Section Text */}
      <div className={`w-full max-w-2xl px-6 text-center transition-all duration-1000 cubic-bezier(0.4, 0, 0.2, 1) ${displayedUser ? 'mt-8 scale-90 opacity-60' : 'mt-20 md:mt-32 scale-100 opacity-100'}`}>
        {!displayedUser && (
          <div className="animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full text-[10px] font-black text-anilist-blue uppercase tracking-widest mb-6 border border-blue-100 dark:border-blue-900/50 shadow-sm animate-pulse-soft">
              <span className="w-1.5 h-1.5 rounded-full bg-anilist-blue animate-ping"></span>
              The Community Pulse is live
            </div>
            <h2 className="text-5xl md:text-7xl font-black text-gray-800 dark:text-white mb-6 tracking-tighter leading-[0.95] drop-shadow-sm animate-fade-in-up">
              Your Profile, <br/><span className="text-anilist-blue">Reimagined.</span>
            </h2>
            <p className="text-lg text-gray-500 dark:text-gray-400 mb-10 max-w-md mx-auto md:max-w-none animate-fade-in-up animate-delay-100">
              Premium hit counters, dynamic badges, and deep profile insights for Anilist.
            </p>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="w-full relative z-40 mb-8">
        <div ref={markerRef} className="absolute -top-1 w-full h-1 pointer-events-none" />

        <div className={`w-full transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isSticky ? 'fixed top-[73px] left-0 right-0 z-40 px-6 py-4 sticky-search-active border-b border-gray-200 dark:border-anilist-highlight' : 'px-6'}`}>
          <div className="max-w-lg mx-auto">
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSearch(); }} 
              className="relative group animate-fade-in animate-delay-200"
              ref={dropdownRef}
            >
              <div className={`absolute -inset-1 bg-gradient-to-r from-anilist-blue to-cyan-400 rounded-3xl blur opacity-10 group-focus-within:opacity-40 transition-opacity duration-700 ${isSticky ? 'hidden' : ''}`}></div>
              <input
                type="text"
                placeholder="Find a user..."
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (searchedUser) setSearchedUser(null);
                }}
                onFocus={() => { if (suggestions.length > 0) setShowDropdown(true); }}
                className={`relative w-full bg-white dark:bg-anilist-gray border-2 border-gray-100 dark:border-anilist-highlight focus:border-anilist-blue rounded-2xl py-4 px-6 text-lg text-gray-900 dark:text-white placeholder-gray-400 outline-none shadow-2xl transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isSticky ? 'py-3 text-base shadow-sm' : ''}`}
              />
              
              <div className={`absolute right-2 top-2 bottom-2 flex gap-1 transition-all duration-500 ${isSticky ? 'right-1.5 top-1.5 bottom-1.5' : ''}`}>
                  {username && (
                    <button 
                        type="button"
                        onClick={handleClearSearch}
                        className="text-gray-400 hover:text-gray-600 px-3 transition-colors active:scale-90"
                    >
                        ✕
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-anilist-blue hover:bg-blue-400 text-white font-black py-2 px-6 rounded-xl transition-all duration-300 shadow-lg active:scale-95 disabled:opacity-50 flex items-center gap-2 group-hover:shadow-blue-500/20"
                  >
                    {loading ? <span className="animate-spin w-4 h-4 border-2 border-white/20 border-t-white rounded-full"></span> : 'GO'}
                  </button>
              </div>

              {/* Suggestions Dropdown */}
              {showDropdown && (
                <div className="absolute top-full left-0 w-full mt-2 glass border border-white/20 dark:border-anilist-highlight rounded-2xl shadow-2xl z-50 overflow-hidden animate-scale-in backdrop-blur-xl">
                  <div className="p-2 space-y-1">
                    <div className="px-3 py-1 text-[9px] font-black text-gray-400 uppercase tracking-widest">Anilist Results</div>
                    {suggestions.map(user => (
                      <button
                        key={user.id}
                        onClick={() => handleSearch(user.name)}
                        className="w-full flex items-center gap-4 p-3 hover:bg-anilist-blue/10 rounded-xl transition-all duration-300 group active:scale-95"
                      >
                        <img src={user.avatar.medium} alt="" className="w-10 h-10 rounded-lg shadow-sm border border-black/5" />
                        <span className="font-bold text-gray-700 dark:text-gray-200 group-hover:text-anilist-blue">{user.name}</span>
                        <span className="ml-auto text-xs text-gray-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all">Fetch →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>

            {/* Recent Searches */}
            {!username && recentSearches.length > 0 && !isSticky && (
              <div className="mt-6 flex flex-col items-center gap-2 animate-fade-in animate-delay-300 overflow-hidden">
                  <span className="text-[9px] font-black uppercase text-gray-400 tracking-widest mb-1">Recent Visits</span>
                  <div className="flex gap-2 overflow-x-auto no-scrollbar max-w-full px-4 pb-2">
                      {recentSearches.map(user => (
                          <button 
                              key={user.id} 
                              onClick={() => handleSearch(user.name)}
                              className="flex items-center gap-2 bg-white dark:bg-anilist-gray border border-gray-100 dark:border-anilist-highlight pl-1 pr-3 py-1 rounded-full shadow-sm hover:border-anilist-blue hover:shadow-lg transition-all duration-300 active:scale-90 flex-shrink-0"
                          >
                              <img src={user.avatar.medium} alt="" className="w-6 h-6 rounded-full" />
                              <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">{user.name}</span>
                          </button>
                      ))}
                  </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Placeholder */}
        {isSticky && <div className="h-24 w-full" />}

        {error && <div className="mt-4 text-center animate-shake"><div className="text-red-500 bg-red-100 dark:bg-red-900/20 py-2 px-4 rounded-lg inline-block text-xs font-black uppercase">{error}</div></div>}
      </div>

      {/* Profile Skeleton / Loaded Display */}
      {loading ? (
        <div className="w-full max-w-4xl mt-12 px-6 space-y-6">
            <div className="h-56 md:h-72 w-full rounded-[2.5rem] bg-gray-200 dark:bg-anilist-gray animate-pulse" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1,2,3,4].map(i => <div key={i} className="h-28 rounded-3xl bg-gray-200 dark:bg-anilist-gray animate-pulse" />)}
            </div>
        </div>
      ) : displayedUser && (
        <div className="w-full max-w-4xl mt-12 px-6 animate-scale-in">
           {/* Banner Card */}
           <div className="relative h-48 md:h-80 w-full rounded-t-[3rem] overflow-hidden bg-gray-200 dark:bg-anilist-gray shadow-inner group">
              {displayedUser.bannerImage ? (
                <img src={displayedUser.bannerImage} alt="Banner" className="w-full h-full object-cover transition-transform duration-[2000ms] cubic-bezier(0.25, 0.1, 0.25, 1) group-hover:scale-110" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-anilist-blue to-cyan-500"></div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-anilist-dark/90 via-anilist-dark/30 to-transparent" />
              
              <div className="absolute bottom-6 left-6 md:left-12 flex items-center gap-6">
                 <img 
                    src={displayedUser.avatar.large} 
                    alt={displayedUser.name} 
                    className="w-24 h-24 md:w-44 md:h-44 rounded-[2rem] transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="text-left mb-2">
                    <h2 className="text-4xl md:text-6xl font-black text-white tracking-tighter drop-shadow-xl">{displayedUser.name}</h2>
                    <div className="flex items-center gap-3 mt-3">
                        <a href={displayedUser.siteUrl} target="_blank" className="bg-white/20 backdrop-blur-md text-white px-5 py-2 rounded-full font-black text-[11px] uppercase tracking-tighter hover:bg-white hover:text-anilist-blue transition-all duration-300 active:scale-95">
                        Anilist Profile ↗
                        </a>
                        {currentUser?.id === displayedUser.id && (
                        <div className="bg-anilist-blue text-white px-5 py-2 rounded-full text-[11px] font-black uppercase tracking-tighter shadow-lg shadow-blue-500/20 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
                            MY ACCOUNT
                        </div>
                        )}
                    </div>
                  </div>
              </div>
            </div>
            
            {/* Stats Container */}
            <div className="bg-white dark:bg-anilist-gray/80 backdrop-blur-xl rounded-b-[3rem] p-6 md:p-12 shadow-2xl border border-gray-100 dark:border-anilist-highlight relative overflow-hidden">
              
              <div className="absolute -top-24 -right-24 w-80 h-80 bg-anilist-blue/10 rounded-full blur-3xl animate-pulse-soft"></div>
              <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-cyan-400/10 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: '1.5s' }}></div>

              {/* Statistics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 relative">
                <StatItem 
                  label="Anime Title" 
                  value={displayedUser.statistics.anime.count} 
                  subValue="seen"
                  icon="📺" 
                  color="bg-blue-100 dark:bg-blue-900/30 text-blue-500"
                  comparison={getComparison('anime')}
                />
                <StatItem 
                  label="Time Spent" 
                  value={minutesToDays(displayedUser.statistics.anime.minutesWatched)} 
                  subValue="days"
                  icon="⏳" 
                  color="bg-purple-100 dark:bg-purple-900/30 text-purple-500"
                  comparison={getComparison('minutes')}
                />
                <StatItem 
                  label="Manga Entries" 
                  value={displayedUser.statistics.manga.count} 
                  subValue="read"
                  icon="📖" 
                  color="bg-green-100 dark:bg-green-900/30 text-green-500"
                  comparison={getComparison('manga')}
                />
                <StatItem 
                  label="Chapters" 
                  value={displayedUser.statistics.manga.chaptersRead} 
                  icon="🔖" 
                  color="bg-orange-100 dark:bg-orange-900/30 text-orange-500" 
                />
              </div>

              {/* Pulse Tools Area */}
              <div className="mt-16 border-t border-gray-100 dark:border-anilist-highlight pt-12">
                <div className="flex items-center justify-between mb-10">
                    <h3 className="text-2xl font-black text-gray-800 dark:text-white uppercase tracking-tighter flex items-center gap-3">
                        <div className="text-anilist-blue animate-bounce-slow"><ToolIcon /></div>
                        Available Tools
                    </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <a 
                    href="/pulse"
                    className="p-10 rounded-[3rem] border-2 border-transparent hover:border-anilist-blue bg-gray-50 dark:bg-anilist-dark shadow-inner hover:shadow-2xl transition-all duration-500 cursor-pointer group active:scale-[0.98] relative overflow-hidden"
                  >
                    <div className="absolute -top-4 -right-4 p-4 opacity-[0.03] group-hover:opacity-10 group-hover:-translate-x-2 group-hover:translate-y-2 transition-all duration-700">
                        <ActivityIcon />
                    </div>
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-gradient-to-br from-anilist-blue to-cyan-400 rounded-3xl flex items-center justify-center text-white shadow-xl group-hover:rotate-6 transition-all duration-500">
                          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M2 12H5L8 19L12 5L15 12H18M22 12H20" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                        <div>
                            <h4 className="text-2xl font-black text-gray-800 dark:text-white">The Pulse</h4>
                            <span className="text-[10px] font-black text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full">● HIT COUNTER</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors">
                      {currentUser?.id === displayedUser.id 
                        ? "Manage your live visitor counts, unique hits, and badge styles for your Anilist bio."
                        : `Instantly generate tracking badges and view counters for ${displayedUser.name}.`}
                    </p>
                  </a>
                  <ToolCard title="Markdown Studio" description="Craft the perfect bio with a 1:1 Anilist render engine and layout widgets." status="SOON" icon="✍️" />
                </div>
              </div>
            </div>
        </div>
      )}

      {/* Onboarding Steps */}
      {!displayedUser && !loading && (
        <div className="w-full max-w-6xl mt-32 px-6 pb-20">
            <div className="text-center mb-20 animate-fade-in animate-delay-300">
                <h3 className="text-4xl font-black text-gray-800 dark:text-white uppercase tracking-tighter mb-4">How it Works</h3>
                <p className="text-gray-500 max-w-md mx-auto">Get your custom profile pulse active in three simple steps.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                <OnboardingStep 
                    number="1" 
                    title="Connect Profile" 
                    desc="Search your username or log in via Anilist to pull your data into our high-performance dashboard."
                    icon="🛰️"
                    delay="animate-delay-100"
                />
                <OnboardingStep 
                    number="2" 
                    title="Design Assets" 
                    desc="Customize colors, animations, and icons. Our real-time editor shows exactly how it looks."
                    icon="🎨"
                    delay="animate-delay-200"
                />
                <OnboardingStep 
                    number="3" 
                    title="Embed Anywhere" 
                    desc="Copy the dynamic Markdown link and paste it into your Anilist 'About Me'. It updates automatically."
                    icon="🚀"
                    delay="animate-delay-300"
                />
            </div>
        </div>
      )}
    </div>
  );
};

export default Home;