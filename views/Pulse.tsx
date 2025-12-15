import React, { useState, useEffect } from 'react';
import { supabase, PulseData, mapRowToPulseData, DB_Pulse } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg, encodeSvgToDataUrl } from '../services/badge';
import { useApp } from '../context/AppContext';
import { CheckIcon, CopyIcon } from '../components/Icons';

type AuthMode = 'guest' | 'anilist' | 'key';

const Pulse = () => {
  const { currentUser, isLoadingUser, logout } = useApp();
  const [authMode, setAuthMode] = useState<AuthMode>('guest');
  const [keyInput, setKeyInput] = useState('');
  
  // Create New Pulse State
  const [createUsername, setCreateUsername] = useState('');
  const [createMode, setCreateMode] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [creationError, setCreationError] = useState('');

  const [copiedKey, setCopiedKey] = useState(false);
  
  // Dashboard State
  const [isLoading, setIsLoading] = useState(false);
  const [pulseData, setPulseData] = useState<PulseData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Editor State
  const [localColor, setLocalColor] = useState('#3db4f2');
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');
  const [localMetric, setLocalMetric] = useState<'views' | 'visitors'>('views');

  // Initial Load Logic
  useEffect(() => {
    if (isLoadingUser) return;
    if (currentUser) {
      setAuthMode('anilist');
      loadPulseData(currentUser.name, 'username');
    } else {
      setAuthMode('guest');
    }
  }, [currentUser, isLoadingUser]);

  // Load Data from Supabase
  const loadPulseData = async (identifier: string, type: 'username' | 'key') => {
    setIsLoading(true);
    setErrorMsg('');
    setPulseData(null);

    try {
      const query = supabase.from('pulses').select('*');
      
      if (type === 'username') {
        query.eq('username', identifier);
      } else {
        query.eq('access_key', identifier);
      }

      const { data, error } = await query.single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows found (404)
           if (type === 'key') {
             setErrorMsg('Invalid Key. Please check and try again.');
           }
        } else {
          console.error("Supabase Error:", error);
          setErrorMsg('Failed to load pulse data.');
        }
      } else if (data) {
        const mapped = mapRowToPulseData(data as DB_Pulse);
        setPulseData(mapped);
        // Sync local state for editor
        setLocalColor(mapped.settings.color);
        setLocalStyle(mapped.settings.style);
        setLocalLabel(mapped.settings.label);
        setLocalMetric(mapped.settings.displayMetric);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setAuthMode('key');
    loadPulseData(keyInput.trim(), 'key'); 
  };

  // Create a new Pulse in Supabase
  const handleCreatePulse = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = currentUser ? currentUser.name : createUsername;

    if (!targetUser.trim()) return;
    
    setIsLoading(true);
    setCreationError('');

    try {
        // 1. Check if exists
        const { data: existing } = await supabase
            .from('pulses')
            .select('username')
            .eq('username', targetUser)
            .single();

        if (existing) {
            setCreationError(`User '${targetUser}' already has a Pulse. Please login.`);
            setIsLoading(false);
            return;
        }

        // 2. Generate Key
        const newKey = crypto.randomUUID();

        // 3. Insert
        const { error } = await supabase.from('pulses').insert({
            username: targetUser,
            access_key: newKey,
            view_count: 0,
            unique_count: 0,
            color: '#3db4f2',
            style: 'flat',
            label: 'Profile Views',
            display_metric: 'views',
            owner_anilist_id: currentUser ? currentUser.id : null
        });

        if (error) {
            throw error;
        }

        setGeneratedKey(newKey);
    } catch (err: any) {
        console.error(err);
        setCreationError(err.message || 'Failed to create pulse.');
    } finally {
        setIsLoading(false);
    }
  };

  const finishCreation = () => {
      if (generatedKey) {
        setAuthMode('key');
        loadPulseData(generatedKey, 'key');
        setGeneratedKey(null);
      }
  };

  const copyToClipboard = () => {
    if (generatedKey) {
        navigator.clipboard.writeText(generatedKey);
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const saveChanges = async () => {
      if (!pulseData) return;
      setSaveStatus('saving');
      
      try {
          const { error } = await supabase
            .from('pulses')
            .update({
                color: localColor,
                style: localStyle,
                label: localLabel,
                display_metric: localMetric
            })
            .eq('username', pulseData.user_id);

          if (error) throw error;
          
          setSaveStatus('saved');
          // Update local data
          setPulseData({
              ...pulseData,
              settings: {
                  color: localColor,
                  style: localStyle,
                  label: localLabel,
                  displayMetric: localMetric
              }
          });
          setTimeout(() => setSaveStatus('idle'), 2000);
      } catch (err) {
          console.error(err);
          setSaveStatus('error');
      }
  };

  // --- Render Views ---

  // 1. Loading State
  if (isLoading || isLoadingUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 animate-pulse">
        <div className="w-16 h-16 bg-gray-200 dark:bg-anilist-gray rounded-full mb-4"></div>
        <div className="h-4 w-32 bg-gray-200 dark:bg-anilist-gray rounded"></div>
      </div>
    );
  }

  // 2. Not authenticated OR Authenticated but Data Not Found (Show Creation/Login)
  if (!pulseData) {
    const isAnilistButNoData = authMode === 'anilist' && currentUser;

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center animate-fade-in-up">
        <h2 className="text-4xl font-extrabold text-gray-800 dark:text-white mb-4">
            {isAnilistButNoData ? `Welcome, ${currentUser.name}` : "Manage your Pulse"}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-10 max-w-md">
          {isAnilistButNoData 
            ? "You don't have a tracker yet. Create one instantly below." 
            : "To create or manage your hit counter, verify your identity."}
        </p>

        {isAnilistButNoData ? (
             <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight flex flex-col items-center max-w-md w-full">
                {generatedKey ? (
                    <div className="w-full flex flex-col items-center animate-fade-in">
                        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white text-3xl mb-6 shadow-lg shadow-green-500/30">
                            <CheckIcon />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Pulse Activated!</h3>
                        <p className="text-sm text-gray-500 mb-4">Here is your backup access key.</p>
                        <div className="relative w-full mb-6">
                            <div className="bg-gray-100 dark:bg-anilist-dark p-3 pr-10 rounded border border-gray-300 dark:border-gray-700 font-mono text-xs break-all w-full select-all">
                                {generatedKey}
                            </div>
                            <button onClick={copyToClipboard} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-anilist-blue p-1 rounded">
                                {copiedKey ? <CheckIcon /> : <CopyIcon />}
                            </button>
                        </div>
                        <button onClick={finishCreation} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors">
                            Go to Dashboard
                        </button>
                    </div>
                ) : (
                    <div className="w-full flex flex-col items-center">
                        <div className="w-16 h-16 bg-anilist-blue rounded-xl flex items-center justify-center text-white text-3xl mb-6">
                            <img src={currentUser.avatar.large} alt="Avatar" className="w-full h-full rounded-xl object-cover" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Ready to track?</h3>
                        <p className="text-sm text-gray-500 mb-6">Create a pulse for <strong>{currentUser.name}</strong></p>
                        {creationError && <p className="text-red-400 text-xs mb-4">{creationError}</p>}
                        <button onClick={handleCreatePulse} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-colors">
                            Create My Pulse
                        </button>
                    </div>
                )}
             </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-2xl">
            {/* Anilist Login */}
            <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight hover:border-anilist-blue transition-all flex flex-col items-center">
                <div className="w-16 h-16 bg-anilist-blue rounded-xl flex items-center justify-center text-white text-3xl mb-6">A</div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Anilist Login</h3>
                <p className="text-sm text-gray-500 mb-6">Automatic verification. No passwords required.</p>
                <a href={ANILIST_AUTH_URL} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-colors text-center">
                Login with Anilist
                </a>
            </div>

            {/* Anonymous Actions */}
            <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight hover:border-purple-500 transition-all flex flex-col items-center relative overflow-hidden">
                {generatedKey ? (
                    <div className="absolute inset-0 bg-white dark:bg-anilist-gray z-10 p-8 flex flex-col items-center justify-center animate-fade-in">
                        <h3 className="text-green-500 font-bold text-xl mb-2">Pulse Created!</h3>
                        <p className="text-sm text-gray-500 mb-4">Save this key. You need it to edit later.</p>
                        <div className="relative w-full mb-4">
                            <div className="bg-gray-100 dark:bg-anilist-dark p-3 pr-10 rounded border border-gray-300 dark:border-gray-700 font-mono text-xs break-all w-full select-all">{generatedKey}</div>
                            <button onClick={copyToClipboard} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-anilist-blue p-1 rounded transition-colors" title="Copy Key">
                            {copiedKey ? <CheckIcon /> : <CopyIcon />}
                            </button>
                        </div>
                        <button onClick={finishCreation} className="bg-purple-500 text-white px-4 py-2 rounded-lg font-bold text-sm">Continue to Dashboard</button>
                    </div>
                ) : null}
                <div className="flex gap-4 mb-6 border-b border-gray-200 dark:border-gray-700 w-full justify-center pb-2">
                    <button onClick={() => setCreateMode(false)} className={`text-sm font-bold pb-2 ${!createMode ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-400'}`}>Existing Key</button>
                    <button onClick={() => setCreateMode(true)} className={`text-sm font-bold pb-2 ${createMode ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-400'}`}>Create New</button>
                </div>
                <div className="w-16 h-16 bg-purple-500 rounded-xl flex items-center justify-center text-white text-3xl mb-6">
                    {createMode ? '+' : '🔑'}
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{createMode ? 'New Anonymous Pulse' : 'Manage with Key'}</h3>
                <p className="text-sm text-gray-500 mb-6">{createMode ? 'Create a hit counter without logging in.' : 'Enter the secret key generated for you.'}</p>
                {errorMsg && <p className="text-red-400 text-xs mb-2">{errorMsg}</p>}
                {createMode ? (
                    <form onSubmit={handleCreatePulse} className="w-full flex gap-2 flex-col">
                        <div className="flex gap-2">
                            <input type="text" placeholder="Anilist Username..." className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-purple-500" value={createUsername} onChange={e => setCreateUsername(e.target.value)} />
                            <button className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-4 rounded-lg">{isLoading ? '...' : 'Create'}</button>
                        </div>
                        {creationError && <span className="text-red-400 text-xs">{creationError}</span>}
                    </form>
                ) : (
                    <form onSubmit={handleKeyLogin} className="w-full flex gap-2">
                        <input type="text" placeholder="Enter Key..." className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-purple-500" value={keyInput} onChange={e => setKeyInput(e.target.value)} />
                        <button className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-4 rounded-lg">Go</button>
                    </form>
                )}
            </div>
            </div>
        )}
      </div>
    );
  }

  // --- Dashboard (Data Loaded) ---

  const previewCount = localMetric === 'views' ? (pulseData?.view_count || 0) : (pulseData?.unique_count || 0);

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
        <button onClick={logout} className="text-red-400 hover:text-red-500 text-sm font-semibold">Logout</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Left: Editor */}
          <div className="md:col-span-7 space-y-6">
            <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">Appearance</h3>
              
              {/* Preview Box */}
              <div className="mb-8 p-8 bg-grid-pattern bg-gray-100 dark:bg-[#0f1925] rounded-xl flex items-center justify-center min-h-[120px] border border-gray-300 dark:border-gray-700">
                {pulseData && (
                  <img 
                    src={encodeSvgToDataUrl(generateBadgeSvg(localLabel, previewCount, localColor, localStyle))} 
                    alt="Preview" 
                    className="shadow-md"
                  />
                )}
              </div>

              {/* Controls */}
              <div className="space-y-4">
                {/* Metric Selector */}
                <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-100 dark:border-blue-900/30">
                    <label className="block text-xs font-bold text-blue-600 dark:text-blue-400 uppercase mb-2">Metric to Display</label>
                    <div className="flex gap-4">
                         <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                                type="radio" 
                                name="metric" 
                                checked={localMetric === 'views'} 
                                onChange={() => setLocalMetric('views')}
                                className="accent-anilist-blue"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Views</span>
                         </label>
                         <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                                type="radio" 
                                name="metric" 
                                checked={localMetric === 'visitors'} 
                                onChange={() => setLocalMetric('visitors')}
                                className="accent-anilist-blue"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Unique Visitors</span>
                         </label>
                    </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Label Text</label>
                  <input type="text" value={localLabel} onChange={e => setLocalLabel(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white focus:border-anilist-blue outline-none" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Style</label>
                    <div className="flex bg-gray-50 dark:bg-anilist-dark p-1 rounded-lg border border-gray-300 dark:border-gray-700">
                      <button onClick={() => setLocalStyle('flat')} className={`flex-1 py-2 text-sm font-semibold rounded ${localStyle === 'flat' ? 'bg-white dark:bg-anilist-gray shadow text-anilist-blue' : 'text-gray-500'}`}>Flat</button>
                      <button onClick={() => setLocalStyle('plastic')} className={`flex-1 py-2 text-sm font-semibold rounded ${localStyle === 'plastic' ? 'bg-white dark:bg-anilist-gray shadow text-anilist-blue' : 'text-gray-500'}`}>Plastic</button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Color</label>
                    <div className="flex gap-2">
                       <input type="color" value={localColor} onChange={e => setLocalColor(e.target.value)} className="h-10 w-full rounded cursor-pointer bg-transparent" />
                    </div>
                  </div>
                </div>
              </div>

              <button 
                onClick={saveChanges}
                disabled={saveStatus === 'saving'}
                className={`mt-6 w-full font-bold py-3 rounded-lg shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2
                    ${saveStatus === 'saved' ? 'bg-green-500 text-white' : 'bg-anilist-blue hover:bg-blue-500 text-white'}
                `}
              >
                {saveStatus === 'saving' && 'Saving...'}
                {saveStatus === 'saved' && <>Saved <CheckIcon /></>}
                {saveStatus === 'error' && 'Error Saving'}
                {saveStatus === 'idle' && 'Save Changes'}
              </button>
            </div>

            {/* Privacy Information */}
             <div className="bg-gray-50 dark:bg-gray-800/30 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 dark:text-purple-400">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">Privacy & Data</h3>
                </div>
                <div className="space-y-4 text-sm text-gray-600 dark:text-gray-400">
                    <p>
                        <strong>How we count Unique Visitors:</strong> We create a one-way cryptographic hash of the visitor's IP address combined with a daily salt. This allows us to know if a user has visited today without storing their actual IP.
                    </p>
                    <p className="flex items-start gap-2">
                        <span className="text-green-500 font-bold">✓</span>
                        <span>Visitor hashes are <strong>automatically deleted after 24 hours</strong>.</span>
                    </p>
                    <p className="flex items-start gap-2">
                        <span className="text-green-500 font-bold">✓</span>
                        <span>We store <strong>zero</strong> personal data permanently. Only the aggregate counters (Views: {pulseData?.view_count}, Visitors: {pulseData?.unique_count}) are saved.</span>
                    </p>
                </div>
             </div>
          </div>

          {/* Right: Integration */}
          <div className="md:col-span-5 space-y-6">
             <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Live Statistics</h3>
              <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 dark:bg-anilist-dark p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
                      <div className="text-3xl font-extrabold text-anilist-blue">{pulseData?.view_count}</div>
                      <div className="text-xs font-bold text-gray-500 uppercase mt-1">Total Views</div>
                  </div>
                  <div className="bg-gray-50 dark:bg-anilist-dark p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
                      <div className="text-3xl font-extrabold text-purple-500">{pulseData?.unique_count}</div>
                      <div className="text-xs font-bold text-gray-500 uppercase mt-1">Unique Visitors</div>
                  </div>
              </div>

              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Integration</h3>
              <p className="text-sm text-gray-500 mb-4">
                Copy and paste this Markdown code into your Anilist "About Me" section.
              </p>

              <div className="bg-gray-900 rounded-lg p-4 relative group">
                <code className="text-green-400 text-xs break-all font-mono">
                  [![Profile Pulse](https://your-vercel-app.vercel.app/api/pulse?user={pulseData?.user_id})](https://anilist.co/user/{pulseData?.user_id})
                </code>
                <button 
                    onClick={() => navigator.clipboard.writeText(`[![Profile Pulse](https://your-vercel-app.vercel.app/api/pulse?user=${pulseData?.user_id})](https://anilist.co/user/${pulseData?.user_id})`)}
                    className="absolute top-2 right-2 bg-white text-gray-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  Copy
                </button>
              </div>
              
              <div className="mt-4">
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Your Access Key</h4>
                  <div className="flex items-center gap-2 bg-gray-100 dark:bg-anilist-dark p-2 rounded border border-gray-300 dark:border-gray-700">
                      <span className="text-xs font-mono text-gray-500 truncate flex-1">
                          {pulseData?.access_key ? pulseData.access_key : '••••••••••••••••••••••••'}
                      </span>
                      {pulseData?.access_key && (
                         <button onClick={() => navigator.clipboard.writeText(pulseData.access_key || '')} className="text-gray-400 hover:text-anilist-blue">
                             <CopyIcon />
                         </button>
                      )}
                  </div>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};

export default Pulse;