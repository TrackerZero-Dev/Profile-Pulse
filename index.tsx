import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { fetchAnilistUser, AnilistUser } from './services/anilist';
import { supabase, PulseData } from './services/supabase';
import { ANILIST_AUTH_URL, getAuthTokenFromUrl, clearAuthHash, fetchAuthenticatedUser } from './services/auth';
import { generateBadgeSvg, encodeSvgToDataUrl } from './services/badge';

// --- Types ---

type View = 'home' | 'pulse';
type AuthMode = 'guest' | 'anilist' | 'key';

// --- App Component ---

const App = () => {
  const [currentView, setCurrentView] = useState<View>('home');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Auth State
  const [anilistToken, setAnilistToken] = useState<string | null>(localStorage.getItem('anilist_token'));
  const [currentUser, setCurrentUser] = useState<AnilistUser | null>(null);

  // Handle Theme
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  // Handle Auth Callback
  useEffect(() => {
    const token = getAuthTokenFromUrl();
    if (token) {
      setAnilistToken(token);
      localStorage.setItem('anilist_token', token);
      clearAuthHash();
      // We don't force view change here anymore to allow natural flow, 
      // but usually users land on Home after auth redirect.
    }
  }, []);

  // Fetch Logged In User
  useEffect(() => {
    if (anilistToken && !currentUser) {
      fetchAuthenticatedUser(anilistToken).then(user => {
        if (user) {
          setCurrentUser(user as unknown as AnilistUser); // Cast because our fetch returns a subset, but it's compatible for display
        } else {
          // Invalid token
          setAnilistToken(null);
          localStorage.removeItem('anilist_token');
        }
      });
    }
  }, [anilistToken]);

  const handleLogout = () => {
    setAnilistToken(null);
    setCurrentUser(null);
    localStorage.removeItem('anilist_token');
    setCurrentView('home');
  };

  return (
    <div className="min-h-screen bg-anilist-light-bg dark:bg-anilist-dark text-anilist-light-text dark:text-anilist-text flex flex-col transition-colors duration-300">
      {/* Navbar */}
      <nav className="border-b border-gray-200 dark:border-anilist-highlight bg-anilist-light-card dark:bg-anilist-gray py-4 px-6 sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('home')}>
            <div className="w-8 h-8 bg-anilist-blue rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-md">
              P
            </div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white tracking-wide">Profile Pulse</h1>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <button 
              onClick={() => setCurrentView('home')} 
              className={`${currentView === 'home' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}
            >
              Home
            </button>
            <button 
              onClick={() => setCurrentView('pulse')} 
              className={`${currentView === 'pulse' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}
            >
              The Pulse
            </button>
            <span className="text-gray-300 dark:text-gray-600 cursor-not-allowed">Markdown Studio</span>
            <span className="text-gray-300 dark:text-gray-600 cursor-not-allowed">Wrapped</span>
            
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-anilist-blue">
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            
            {currentUser ? (
              <div className="flex items-center gap-3">
                <img src={currentUser.avatar.large} alt="User" className="w-8 h-8 rounded-full border border-anilist-blue" />
                <button onClick={handleLogout} className="text-xs text-red-400 hover:text-red-500">Logout</button>
              </div>
            ) : (
               <a href={ANILIST_AUTH_URL} className="text-anilist-blue hover:underline">Login</a>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-3 md:hidden">
            <button onClick={toggleTheme} className="p-2 text-anilist-blue">
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-gray-700 dark:text-gray-300">
              {isMenuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </nav>

      {/* Content Router */}
      <main className="flex-grow flex flex-col transition-all duration-500">
        {currentView === 'home' ? (
          <HomeView onChangeView={setCurrentView} currentUser={currentUser} />
        ) : (
          <PulseView 
            token={anilistToken} 
            user={currentUser} 
            onLogout={handleLogout}
          />
        )}
      </main>

      <footer className="p-6 text-center text-gray-500 dark:text-gray-600 text-sm border-t border-gray-200 dark:border-transparent mt-8">
        <p>&copy; 2025 TrackerZero-Dev. Profile Pulse is not affiliated with Anilist.</p>
      </footer>
    </div>
  );
};

// --- Home View ---

interface HomeViewProps {
  onChangeView: (v: View) => void;
  currentUser: AnilistUser | null;
}

const HomeView = ({ onChangeView, currentUser }: HomeViewProps) => {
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
                  <div 
                    onClick={() => onChangeView('pulse')}
                    className="bg-anilist-light-bg dark:bg-anilist-dark p-6 rounded-xl border border-gray-200 dark:border-anilist-highlight hover:border-anilist-blue dark:hover:border-anilist-blue transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">📊</span>
                        <h4 className="text-lg font-bold text-gray-800 dark:text-white group-hover:text-anilist-blue transition-colors">The Pulse</h4>
                      </div>
                      <span className="text-xs font-bold bg-green-200 dark:bg-green-900 text-green-800 dark:text-green-300 px-2 py-1 rounded">Live</span>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {currentUser?.name === displayedUser.name 
                        ? "Manage your visitor counter and badge settings."
                        : "Get a unique visitor counter and verified badge."}
                    </p>
                  </div>
                  <ToolCard title="Markdown Studio" description="Edit your 'About Me' with live preview." status="Coming Soon" icon="📝" />
                </div>
              </div>
            </div>
        </div>
      )}
    </div>
  );
};

// --- Pulse Dashboard View ---

const PulseView = ({ token, user, onLogout }: { token: string | null, user: any, onLogout: () => void }) => {
  const [authMode, setAuthMode] = useState<AuthMode>('guest'); // guest, anilist, key
  const [keyInput, setKeyInput] = useState('');
  
  // Create New Pulse State
  const [createUsername, setCreateUsername] = useState('');
  const [createMode, setCreateMode] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  const [error, setError] = useState('');
  
  // Dashboard State
  const [isLoading, setIsLoading] = useState(false);
  const [pulseData, setPulseData] = useState<PulseData | null>(null);

  // Editor State
  const [localColor, setLocalColor] = useState('#3db4f2');
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');

  // Initial Load Logic
  useEffect(() => {
    if (token && user) {
      setAuthMode('anilist');
      loadPulseData(user.name);
    } else {
      setAuthMode('guest');
    }
  }, [token, user]);

  const loadPulseData = async (username: string) => {
    setIsLoading(true);
    // Simulate Fetching from Supabase
    setTimeout(() => {
      setPulseData({
        user_id: username,
        view_count: 42069,
        settings: {
          color: '#3db4f2',
          style: 'flat',
          label: 'Profile Views'
        }
      });
      setIsLoading(false);
    }, 800);
  };

  const handleKeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setAuthMode('key');
    loadPulseData("GuestUser"); 
  };

  const handleCreatePulse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createUsername.trim()) return;
    
    // Simulate Creation
    setIsLoading(true);
    setTimeout(() => {
        // Generate a fake key
        const newKey = "550e8400-e29b-41d4-a716-446655440000";
        setGeneratedKey(newKey);
        setIsLoading(false);
    }, 1000);
  };

  const finishCreation = () => {
      setAuthMode('key');
      loadPulseData(createUsername);
      setGeneratedKey(null);
  };

  // --- Render Sub-Views ---

  if (authMode === 'guest') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center animate-fade-in-up">
        <h2 className="text-4xl font-extrabold text-gray-800 dark:text-white mb-4">Manage your Pulse</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-10 max-w-md">
          To create or manage your hit counter, verify your identity. <br/>
          We support both Anilist Login (Recommended) and Anonymous Keys.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-2xl">
          {/* Anilist Login */}
          <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight hover:border-anilist-blue transition-all flex flex-col items-center">
            <div className="w-16 h-16 bg-anilist-blue rounded-xl flex items-center justify-center text-white text-3xl mb-6">A</div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Anilist Login</h3>
            <p className="text-sm text-gray-500 mb-6">Automatic verification. No passwords required.</p>
            <a 
              href={ANILIST_AUTH_URL}
              className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-colors"
            >
              Login with Anilist
            </a>
          </div>

          {/* Anonymous Actions */}
          <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight hover:border-purple-500 transition-all flex flex-col items-center relative overflow-hidden">
             
             {generatedKey ? (
                 <div className="absolute inset-0 bg-white dark:bg-anilist-gray z-10 p-8 flex flex-col items-center justify-center animate-fade-in">
                     <h3 className="text-green-500 font-bold text-xl mb-2">Pulse Created!</h3>
                     <p className="text-sm text-gray-500 mb-4">Save this key. You need it to edit your pulse later.</p>
                     <div className="bg-gray-100 dark:bg-anilist-dark p-3 rounded border border-gray-300 dark:border-gray-700 font-mono text-xs break-all w-full mb-4 select-all">
                         {generatedKey}
                     </div>
                     <button onClick={finishCreation} className="bg-purple-500 text-white px-4 py-2 rounded-lg font-bold text-sm">
                         Continue to Dashboard
                     </button>
                 </div>
             ) : null}

             {/* Header / Tabs */}
             <div className="flex gap-4 mb-6 border-b border-gray-200 dark:border-gray-700 w-full justify-center pb-2">
                 <button 
                    onClick={() => setCreateMode(false)}
                    className={`text-sm font-bold pb-2 ${!createMode ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-400'}`}
                 >
                    Existing Key
                 </button>
                 <button 
                    onClick={() => setCreateMode(true)}
                    className={`text-sm font-bold pb-2 ${createMode ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-400'}`}
                 >
                    Create New
                 </button>
             </div>
            
            <div className="w-16 h-16 bg-purple-500 rounded-xl flex items-center justify-center text-white text-3xl mb-6">
                {createMode ? '+' : '🔑'}
            </div>
            
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                {createMode ? 'New Anonymous Pulse' : 'Manage with Key'}
            </h3>
            <p className="text-sm text-gray-500 mb-6">
                {createMode ? 'Create a hit counter without logging in.' : 'Enter the secret key generated for you.'}
            </p>
            
            {createMode ? (
                <form onSubmit={handleCreatePulse} className="w-full flex gap-2">
                    <input 
                        type="text" 
                        placeholder="Anilist Username..." 
                        className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-purple-500"
                        value={createUsername}
                        onChange={e => setCreateUsername(e.target.value)}
                    />
                    <button className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-4 rounded-lg">
                        {isLoading ? '...' : 'Create'}
                    </button>
                </form>
            ) : (
                <form onSubmit={handleKeyLogin} className="w-full flex gap-2">
                    <input 
                        type="text" 
                        placeholder="Enter Key..." 
                        className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-purple-500"
                        value={keyInput}
                        onChange={e => setKeyInput(e.target.value)}
                    />
                    <button className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-4 rounded-lg">Go</button>
                </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- Dashboard ---

  return (
    <div className="w-full max-w-5xl mx-auto p-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
            {pulseData?.user_id}'s Pulse
          </h2>
          <p className="text-sm text-gray-500">Manage your counter styles and integration.</p>
        </div>
        <button 
          onClick={onLogout}
          className="text-red-400 hover:text-red-500 text-sm font-semibold"
        >
          Logout
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-gray-500">Loading Configuration...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Left: Editor */}
          <div className="md:col-span-7 space-y-6">
            <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">Appearance</h3>
              
              {/* Preview Box */}
              <div className="mb-8 p-8 bg-grid-pattern bg-gray-100 dark:bg-[#0f1925] rounded-xl flex items-center justify-center min-h-[120px] border border-gray-300 dark:border-gray-700">
                {pulseData && (
                  <img 
                    src={encodeSvgToDataUrl(generateBadgeSvg(localLabel, pulseData.view_count, localColor, localStyle))} 
                    alt="Preview" 
                    className="shadow-md"
                  />
                )}
              </div>

              {/* Controls */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Label Text</label>
                  <input 
                    type="text" 
                    value={localLabel} 
                    onChange={e => setLocalLabel(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white focus:border-anilist-blue outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Style</label>
                    <div className="flex bg-gray-50 dark:bg-anilist-dark p-1 rounded-lg border border-gray-300 dark:border-gray-700">
                      <button 
                        onClick={() => setLocalStyle('flat')}
                        className={`flex-1 py-2 text-sm font-semibold rounded ${localStyle === 'flat' ? 'bg-white dark:bg-anilist-gray shadow text-anilist-blue' : 'text-gray-500'}`}
                      >
                        Flat
                      </button>
                      <button 
                         onClick={() => setLocalStyle('plastic')}
                         className={`flex-1 py-2 text-sm font-semibold rounded ${localStyle === 'plastic' ? 'bg-white dark:bg-anilist-gray shadow text-anilist-blue' : 'text-gray-500'}`}
                      >
                        Plastic
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Color</label>
                    <div className="flex gap-2">
                       <input 
                        type="color" 
                        value={localColor}
                        onChange={e => setLocalColor(e.target.value)}
                        className="h-10 w-full rounded cursor-pointer bg-transparent"
                       />
                    </div>
                  </div>
                </div>
              </div>

              <button className="mt-6 w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-lg shadow-lg transition-all transform active:scale-95">
                Save Changes
              </button>
              <p className="text-xs text-center text-gray-400 mt-2">Connecting to Supabase...</p>
            </div>
          </div>

          {/* Right: Integration */}
          <div className="md:col-span-5 space-y-6">
             <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Integration</h3>
              <p className="text-sm text-gray-500 mb-4">
                Copy and paste this Markdown code into your Anilist "About Me" section.
              </p>

              <div className="bg-gray-900 rounded-lg p-4 relative group">
                <code className="text-green-400 text-xs break-all font-mono">
                  [![Profile Pulse](https://your-vercel-app.vercel.app/api/badge?user={pulseData?.user_id})](https://anilist.co/user/{pulseData?.user_id})
                </code>
                <button className="absolute top-2 right-2 bg-white text-gray-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                  Copy
                </button>
              </div>

              <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <h4 className="text-yellow-800 dark:text-yellow-200 font-bold text-sm mb-1">Privacy Notice</h4>
                <p className="text-yellow-700 dark:text-yellow-300 text-xs">
                  Visitor IP addresses are hashed immediately and stored for only 24 hours to prevent spam. No personal data is permanently logged.
                </p>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

// --- Shared Components ---

const StatCard = ({ label, value, color }: { label: string, value: string | number, color: string }) => (
  <div className="bg-anilist-light-bg dark:bg-anilist-dark p-4 rounded-xl text-center border border-gray-200 dark:border-anilist-highlight transition-colors duration-300">
    <div className={`text-2xl font-bold ${color}`}>{value}</div>
    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold mt-1">{label}</div>
  </div>
);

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

// --- Icons ---

const SunIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5"></circle>
    <line x1="12" y1="1" x2="12" y2="3"></line>
    <line x1="12" y1="21" x2="12" y2="23"></line>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
    <line x1="1" y1="12" x2="3" y2="12"></line>
    <line x1="21" y1="12" x2="23" y2="12"></line>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
  </svg>
);

const MoonIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
  </svg>
);

const MenuIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="12" x2="21" y2="12"></line>
    <line x1="3" y1="6" x2="21" y2="6"></line>
    <line x1="3" y1="18" x2="21" y2="18"></line>
  </svg>
);

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
