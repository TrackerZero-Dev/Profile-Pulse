
import React, { useState, useEffect } from 'react';
import { PulseData } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg, encodeSvgToDataUrl } from '../services/badge';
import { useApp } from '../context/AppContext';
import { CheckIcon, CopyIcon } from '../components/Icons';

type AuthMode = 'guest' | 'anilist' | 'key';

const Pulse = () => {
  const { currentUser, isLoadingUser, logout } = useApp();
  const [authMode, setAuthMode] = useState<AuthMode>('guest'); // guest, anilist, key
  const [keyInput, setKeyInput] = useState('');
  
  // Create New Pulse State
  const [createUsername, setCreateUsername] = useState('');
  const [createMode, setCreateMode] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState(false);
  
  // Dashboard State
  const [isLoading, setIsLoading] = useState(false);
  const [pulseData, setPulseData] = useState<PulseData | null>(null);

  // Editor State
  const [localColor, setLocalColor] = useState('#3db4f2');
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');

  // Initial Load Logic
  useEffect(() => {
    if (isLoadingUser) return;
    if (currentUser) {
      setAuthMode('anilist');
      loadPulseData(currentUser.name);
    } else {
      setAuthMode('guest');
    }
  }, [currentUser, isLoadingUser]);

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

  const copyToClipboard = () => {
    if (generatedKey) {
        navigator.clipboard.writeText(generatedKey);
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  // --- Render Sub-Views ---

  if (authMode === 'guest' && !isLoadingUser) {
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
                     
                     <div className="relative w-full mb-4">
                        <div className="bg-gray-100 dark:bg-anilist-dark p-3 pr-10 rounded border border-gray-300 dark:border-gray-700 font-mono text-xs break-all w-full select-all">
                            {generatedKey}
                        </div>
                        <button 
                           onClick={copyToClipboard}
                           className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-anilist-blue p-1 rounded transition-colors"
                           title="Copy Key"
                        >
                           {copiedKey ? <CheckIcon /> : <CopyIcon />}
                        </button>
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
          onClick={logout}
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

export default Pulse;
    