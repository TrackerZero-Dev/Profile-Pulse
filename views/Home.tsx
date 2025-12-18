import React, { useState } from 'react';
import { fetchAnilistUser, AnilistUser } from '../services/anilist';
import { useApp } from '../context/AppContext';
import { ANILIST_AUTH_URL } from '../services/auth';

const ToolCard = ({ title, description, status, icon }: { title: string, description: string, status: string, icon: string }) => (
  <div className="bg-anilist-light-bg dark:bg-anilist-dark p-6 rounded-xl border border-gray-200 dark:border-anilist-highlight opacity-75 hover:opacity-100 transition-all cursor-not-allowed">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-3">
        <span className="text-2xl">{icon}</span>
        <h4 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h4>
      </div>
      <span className="text-xs font-bold bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2 py-1 rounded">{status}</span>
    </div>
    <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
  </div>
);

const Home = () => {
  const { currentUser } = useApp();
  const [username, setUsername] = useState('');
  const [searchedUser, setSearchedUser] = useState<AnilistUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Use currentUser as the default display if no search has happened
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
    <div className="flex flex-col items-center p-6 w-full">
      <div className={`w-full max-w-2xl text-center transition-all duration-500 ${displayedUser ? 'mt-8' : 'mt-24 md:mt-32'}`}>
        {!displayedUser && (
          <>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-800 dark:text-white mb-4">
              Supercharge your Profile
            </h2>
            <p className="text-lg text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto md:max-w-none">
              Detailed stats, custom badges, and a live hit counter for your Anilist bio.
            </p>
          </>
        )}

        {/* Search & Login Controls */}
        <div className="w-full max-w-lg mx-auto space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Search Anilist Username..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white dark:bg-anilist-gray border-2 border-gray-200 dark:border-transparent focus:border-anilist-blue rounded-xl py-4 px-6 text-lg text-gray-900 dark:text-white placeholder-gray-400 outline-none shadow-lg transition-all"
            />
            {searchedUser && (
               <button 
                type="button"
                onClick={handleClearSearch}
                className="absolute right-20 top-2 bottom-2 text-gray-400 hover:text-gray-600 px-3"
               >
                 ✕
               </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="absolute right-2 top-2 bottom-2 bg-anilist-blue hover:bg-blue-400 text-white font-bold py-2 px-6 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? '...' : 'Go'}
            </button>
          </form>
          
          {!currentUser && !displayedUser && (
             <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
               <span>or</span>
               <a 
                 href={ANILIST_AUTH_URL}
                 className="text-anilist-blue font-bold hover:underline"
               >
                 Login with Anilist
               </a>
               <span>to manage your profile</span>
             </div>
          )}
        </div>

        {error && <div className="mt-4 text-red-500 bg-red-100 dark:bg-red-900/20 py-2 px-4 rounded-lg inline-block">{error}</div>}
      </div>

      {displayedUser && (
        <div className="w-full max-w-4xl mt-12 animate-fade-in-up">
           <div className="relative h-48 md:h-64 w-full rounded-t-2xl overflow-hidden bg-gray-200 dark:bg-anilist-gray">
              {displayedUser.bannerImage ? (
                <img src={displayedUser.bannerImage} alt="Banner" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-blue-400 to-blue-600"></div>
              )}
            </div>
            
            <div className="bg-white dark:bg-anilist-gray rounded-b-2xl p-6 md:p-8 shadow-2xl border-t border-gray-100 dark:border-anilist-highlight relative">
              <div className="flex flex-col md:flex-row items-start md:items-end -mt-20 md:-mt-24 mb-6">
                <img 
                  src={displayedUser.avatar.large} 
                  alt={displayedUser.name} 
                  className="w-32 h-32 md:w-40 md:h-40 rounded-xl border-4 border-white dark:border-anilist-gray shadow-lg bg-anilist-light-bg dark:bg-anilist-dark"
                />
                <div className="md:ml-6 mt-4 md:mt-0 mb-2 flex-grow">
                  <h2 className="text-3xl font-bold text-gray-800 dark:text-white">{displayedUser.name}</h2>
                  <a href={displayedUser.siteUrl} target="_blank" className="text-anilist-blue hover:underline text-sm">View on Anilist ↗</a>
                </div>
                {/* Show status badge if this is the logged in user */}
                {currentUser?.name === displayedUser.name && (
                  <div className="mb-4 md:mb-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-3 py-1 rounded-full text-xs font-bold border border-blue-200 dark:border-blue-800">
                    Your Profile
                  </div>
                )}
              </div>

              <div className="mt-12 border-t border-gray-200 dark:border-anilist-highlight pt-8">
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Available Tools</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <a 
                    href="/pulse"
                    className="bg-anilist-light-bg dark:bg-anilist-dark p-6 rounded-xl border border-gray-200 dark:border-anilist-highlight hover:border-anilist-blue dark:hover:border-anilist-blue transition-all cursor-pointer group block"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">📊</span>
                        <h4 className="text-lg font-bold text-gray-800 dark:text-white group-hover:text-anilist-blue transition-colors">The Pulse</h4>
                      </div>
                      <span className="text-xs font-bold bg-green-200 dark:bg-green-900 text-green-800 dark:text-green-300 px-2 py-1 rounded animate-pulse">Live</span>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {currentUser?.name === displayedUser.name 
                        ? "Manage your visitor counter and badge settings."
                        : "Get a unique visitor counter and verified badge."}
                    </p>
                  </a>
                  <ToolCard title="Markdown Studio" description="Edit your 'About Me' with live preview." status="Coming Soon" icon="📝" />
                </div>
              </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Home;