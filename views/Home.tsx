
import React, { useState } from 'react';
import { fetchAnilistUser, AnilistUser } from '../services/anilist';
import { useApp } from '../context/AppContext';
import { ANILIST_AUTH_URL } from '../services/auth';

const ToolCard = ({ title, description, status, icon }: { title: string, description: string, status: string, icon: string }) => (
  <div className="bg-anilist-light-bg dark:bg-anilist-dark p-4 rounded-xl border border-gray-200 dark:border-anilist-highlight opacity-75 hover:opacity-100 transition-all cursor-not-allowed">
    <div className="flex items-center justify-between mb-1.5">
      <div className="flex items-center gap-2">
        <span className="text-xl">{icon}</span>
        <h4 className="text-sm font-bold text-gray-800 dark:text-white">{title}</h4>
      </div>
      <span className="text-[9px] font-black uppercase bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-1.5 py-0.5 rounded tracking-wider">{status}</span>
    </div>
    <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">{description}</p>
  </div>
);

const Home = () => {
  const { currentUser } = useApp();
  const [username, setUsername] = useState('');
  const [searchedUser, setSearchedUser] = useState<AnilistUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const displayedUser = searchedUser || currentUser;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setLoading(true);
    setError('');
    setSearchedUser(null);

    try {
      const data = await fetchAnilistUser(username);
      if (data) setSearchedUser(data);
      else setError('User not found');
    } catch (err) {
      setError('Failed to connect to Anilist API');
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchedUser(null);
    setUsername('');
  };

  return (
    <div className="flex flex-col items-center p-4 sm:p-6 w-full">
      <div className={`w-full max-w-xl text-center transition-all duration-500 ${displayedUser ? 'mt-4 sm:mt-8' : 'mt-16 sm:mt-32'}`}>
        {!displayedUser && (
          <>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-800 dark:text-white mb-3 tracking-tight">
              Pulse Up your Profile
            </h2>
            <p className="text-sm sm:text-lg text-gray-500 dark:text-gray-400 mb-8 max-w-xs sm:max-w-none mx-auto leading-relaxed">
              Dynamic counters, custom badges, and live stats for your Anilist journey.
            </p>
          </>
        )}

        <div className="w-full max-w-md mx-auto space-y-4">
          <form onSubmit={handleSearch} className="relative group">
            <input
              type="text"
              placeholder="Anilist Username..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white dark:bg-anilist-gray border-2 border-gray-100 dark:border-transparent focus:border-anilist-blue rounded-xl py-3.5 px-5 text-base sm:text-lg text-gray-900 dark:text-white placeholder-gray-400 outline-none shadow-xl transition-all"
            />
            {searchedUser && (
               <button type="button" onClick={handleClearSearch} className="absolute right-16 top-1 bottom-1 text-gray-300 hover:text-gray-500 px-3">✕</button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="absolute right-1.5 top-1.5 bottom-1.5 bg-anilist-blue hover:bg-blue-400 text-white font-black text-xs uppercase px-5 rounded-lg transition-all disabled:opacity-50"
            >
              {loading ? '...' : 'Go'}
            </button>
          </form>
          
          {!currentUser && !displayedUser && (
             <div className="flex items-center justify-center gap-2 text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-widest">
               <span>or</span>
               <a href={ANILIST_AUTH_URL} className="text-anilist-blue hover:underline">Login with Anilist</a>
             </div>
          )}
        </div>

        {error && <div className="mt-4 text-[10px] font-black uppercase text-red-500 bg-red-100 dark:bg-red-900/20 py-1.5 px-4 rounded-full inline-block tracking-widest">{error}</div>}
      </div>

      {displayedUser && (
        <div className="w-full max-w-3xl mt-8 sm:mt-12 animate-fade-in-up">
           <div className="relative h-32 sm:h-48 w-full rounded-t-2xl overflow-hidden bg-gray-200 dark:bg-anilist-gray shadow-inner">
              {displayedUser.bannerImage ? (
                <img src={displayedUser.bannerImage} alt="Banner" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-anilist-blue to-blue-600"></div>
              )}
            </div>
            
            <div className="bg-white dark:bg-anilist-gray rounded-b-2xl p-5 sm:p-8 shadow-2xl border border-t-0 border-gray-100 dark:border-anilist-highlight relative">
              <div className="flex flex-col sm:flex-row items-center sm:items-end -mt-16 sm:-mt-20 mb-6 gap-3 sm:gap-6">
                <img 
                  src={displayedUser.avatar.large} 
                  alt={displayedUser.name} 
                  className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl border-4 border-white dark:border-anilist-gray shadow-xl bg-anilist-light-bg dark:bg-anilist-dark"
                />
                <div className="text-center sm:text-left flex-grow">
                  <h2 className="text-xl sm:text-2xl font-black text-gray-800 dark:text-white uppercase tracking-tight">{displayedUser.name}</h2>
                  <a href={displayedUser.siteUrl} target="_blank" className="text-anilist-blue hover:underline text-[10px] font-bold uppercase tracking-widest opacity-80">View Profile ↗</a>
                </div>
                {currentUser?.name === displayedUser.name && (
                  <div className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-3 py-1 rounded-full text-[9px] font-black uppercase border border-blue-200 dark:border-blue-800 tracking-wider">
                    You
                  </div>
                )}
              </div>

              <div className="mt-8 border-t border-gray-100 dark:border-anilist-highlight pt-6">
                <h3 className="text-xs font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Available Pulse Tools</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <a 
                    href="/pulse"
                    className="bg-anilist-light-bg dark:bg-anilist-dark p-4 rounded-xl border border-gray-200 dark:border-anilist-highlight hover:border-anilist-blue dark:hover:border-anilist-blue transition-all cursor-pointer group block shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">📊</span>
                        <h4 className="text-sm font-bold text-gray-800 dark:text-white group-hover:text-anilist-blue transition-colors">The Pulse</h4>
                      </div>
                      <span className="text-[9px] font-black uppercase bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-300 px-1.5 py-0.5 rounded animate-pulse">Live</span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                      {currentUser?.name === displayedUser.name 
                        ? "Configure your live visitor counter and prestige styles."
                        : "Claim a unique visitor counter for your profile."}
                    </p>
                  </a>
                  <ToolCard title="Markdown Studio" description="Edit your profile bio with 1:1 live Anilist preview." status="Coming Soon" icon="📝" />
                </div>
              </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Home;
