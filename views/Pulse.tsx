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
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [creationError, setCreationError] = useState('');
  
  // Dashboard State
  const [isLoading, setIsLoading] = useState(false);
  const [pulseData, setPulseData] = useState<PulseData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Copy Feedback State
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});

  // Editor State
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');
  const [localMetric, setLocalMetric] = useState<'views' | 'visitors'>('views');
  
  // Advanced Styles
  const [leftColor, setLeftColor] = useState('#555555');
  const [rightColor, setRightColor] = useState('#3db4f2');
  const [leftTextColor, setLeftTextColor] = useState('#ffffff');
  const [rightTextColor, setRightTextColor] = useState('#ffffff');
  const [paddingX, setPaddingX] = useState(0);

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
        
        // Sync local state
        setLocalStyle(mapped.settings.style);
        setLocalLabel(mapped.settings.label);
        setLocalMetric(mapped.settings.displayMetric);
        setLeftColor(mapped.settings.leftColor);
        setRightColor(mapped.settings.rightColor);
        setLeftTextColor(mapped.settings.leftTextColor);
        setRightTextColor(mapped.settings.rightTextColor);
        setPaddingX(mapped.settings.paddingX);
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

  const handleCreatePulse = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = currentUser ? currentUser.name : createUsername;

    if (!targetUser.trim()) return;
    
    setIsLoading(true);
    setCreationError('');

    try {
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

        const newKey = crypto.randomUUID();

        const { error } = await supabase.from('pulses').insert({
            username: targetUser,
            access_key: newKey,
            view_count: 0,
            unique_count: 0,
            color: '#3db4f2',
            right_color: '#3db4f2',
            left_color: '#555555',
            style: 'flat',
            label: 'Profile Views',
            display_metric: 'views',
            owner_anilist_id: currentUser ? currentUser.id : null
        });

        if (error) throw error;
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

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates(prev => ({ ...prev, [id]: true }));
    setTimeout(() => {
        setCopiedStates(prev => ({ ...prev, [id]: false }));
    }, 2000);
  };

  const saveChanges = async () => {
      if (!pulseData) return;
      setSaveStatus('saving');
      
      try {
          const { error } = await supabase
            .from('pulses')
            .update({
                color: rightColor, // Keep legacy field in sync
                right_color: rightColor,
                left_color: leftColor,
                left_text_color: leftTextColor,
                right_text_color: rightTextColor,
                padding_x: paddingX,
                style: localStyle,
                label: localLabel,
                display_metric: localMetric
            })
            .eq('username', pulseData.user_id);

          if (error) throw error;
          
          setSaveStatus('saved');
          // Update local data object
          setPulseData({
              ...pulseData,
              settings: {
                  style: localStyle,
                  label: localLabel,
                  displayMetric: localMetric,
                  leftColor,
                  rightColor,
                  leftTextColor,
                  rightTextColor,
                  paddingX
              }
          });
          setTimeout(() => setSaveStatus('idle'), 2000);
      } catch (err) {
          console.error(err);
          setSaveStatus('error');
      }
  };

  // Simplified Integration URL - Styles managed by DB only
  const getIntegrationUrl = () => {
      if (!pulseData) return '';
      const baseUrl = 'https://profile-pulse-tau.vercel.app/api/pulse';
      const params = new URLSearchParams();
      params.append('user', pulseData.user_id);
      return `${baseUrl}?${params.toString()}`;
  };

  // --- Render Views ---

  if (isLoading || isLoadingUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 animate-pulse">
        <div className="w-16 h-16 bg-gray-200 dark:bg-anilist-gray rounded-full mb-4"></div>
        <div className="h-4 w-32 bg-gray-200 dark:bg-anilist-gray rounded"></div>
      </div>
    );
  }

  if (!pulseData) {
    const isAnilistButNoData = authMode === 'anilist' && currentUser;
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center animate-fade-in-up">
         <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-2xl">
            {isAnilistButNoData ? (
                 <div className="col-span-1 md:col-span-2 bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight flex flex-col items-center">
                    {generatedKey ? (
                        <div className="w-full flex flex-col items-center animate-fade-in max-w-md">
                            <div className="w-16 h-16 bg-green-100 text-green-500 rounded-full flex items-center justify-center mb-4">
                                <CheckIcon />
                            </div>
                            <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Pulse Created!</h3>
                            
                            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4 mb-6 w-full text-left">
                                <p className="text-sm text-orange-700 dark:text-orange-300 font-bold mb-1">⚠️ IMPORTANT</p>
                                <p className="text-xs text-orange-600 dark:text-orange-400">
                                    You must save the Access Key below. It is the <b>only way</b> to edit your counter settings or recover your account if you are not logged in with Anilist.
                                </p>
                            </div>

                            <div className="relative w-full mb-6 group">
                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 block text-left">Your Access Key</label>
                                <div className="flex items-center">
                                    <input 
                                        readOnly 
                                        value={generatedKey} 
                                        className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-l-lg py-3 px-4 font-mono text-sm text-gray-800 dark:text-gray-200 outline-none"
                                    />
                                    <button 
                                        onClick={() => copyToClipboard(generatedKey, 'creationKey')} 
                                        className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 border border-l-0 border-gray-300 dark:border-gray-700 rounded-r-lg px-4 py-3 transition-colors"
                                    >
                                        {copiedStates['creationKey'] ? <CheckIcon /> : <CopyIcon />}
                                    </button>
                                </div>
                                {copiedStates['creationKey'] && <span className="absolute -bottom-5 right-0 text-xs text-green-500 font-bold">Copied!</span>}
                            </div>
                            
                            <button onClick={finishCreation} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors shadow-lg shadow-blue-500/30">
                                Go to Dashboard
                            </button>
                        </div>
                    ) : (
                        <button onClick={handleCreatePulse} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-colors">Create My Pulse</button>
                    )}
                 </div>
            ) : (
                <>
                <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight flex flex-col items-center">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Anilist Login</h3>
                    <p className="text-xs text-gray-500 mb-6">The recommended way to manage your profile.</p>
                    <a href={ANILIST_AUTH_URL} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-colors text-center shadow-lg shadow-blue-500/20">Login via Anilist</a>
                </div>
                
                <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight flex flex-col items-center justify-between">
                   {!generatedKey ? (
                       <>
                        <div className="w-full">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Anonymous Access</h3>
                            <p className="text-xs text-gray-500 mb-6">Access via Key or Create a new anonymous counter.</p>
                            
                            <form onSubmit={handleKeyLogin} className="w-full flex gap-2 mb-6">
                                <input type="text" placeholder="Paste Access Key..." className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-purple-500 transition-colors" value={keyInput} onChange={e => setKeyInput(e.target.value)} />
                                <button className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-4 rounded-lg transition-colors">Go</button>
                            </form>
                        </div>
                        
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 w-full">
                           <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Create New</label>
                           <div className="flex gap-2">
                               <input type="text" placeholder="New Username..." className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-purple-500 transition-colors" value={createUsername} onChange={e => setCreateUsername(e.target.value)} />
                               <button onClick={handleCreatePulse} className="whitespace-nowrap bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-bold px-3 rounded-lg transition-colors">Create</button>
                           </div>
                           {creationError && <p className="text-red-500 text-xs mt-2">{creationError}</p>}
                        </div>
                       </>
                   ) : (
                        <div className="w-full flex flex-col items-center animate-fade-in">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Pulse Created!</h3>
                            
                            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3 mb-4 w-full text-left">
                                <p className="text-xs text-orange-600 dark:text-orange-400">
                                    <b>Save this key!</b> It is required to edit your settings later.
                                </p>
                            </div>

                            <div className="flex items-center w-full mb-4">
                                <input 
                                    readOnly 
                                    value={generatedKey} 
                                    className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-l-lg py-2 px-3 font-mono text-xs text-gray-800 dark:text-gray-200 outline-none"
                                />
                                <button 
                                    onClick={() => copyToClipboard(generatedKey, 'creationKeyInit')} 
                                    className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 border border-l-0 border-gray-300 dark:border-gray-700 rounded-r-lg px-3 py-2"
                                >
                                    {copiedStates['creationKeyInit'] ? <CheckIcon /> : <CopyIcon />}
                                </button>
                            </div>
                            <button onClick={finishCreation} className="w-full bg-anilist-blue text-white font-bold py-2 rounded-lg text-sm">Continue to Dashboard</button>
                        </div>
                   )}
                </div>
                </>
            )}
        </div>
      </div>
    );
  }

  // --- Dashboard (Data Loaded) ---

  const previewCount = localMetric === 'views' ? (pulseData?.view_count || 0) : (pulseData?.unique_count || 0);
  
  const previewSvg = generateBadgeSvg({
      label: localLabel,
      count: previewCount,
      style: localStyle,
      leftColor,
      rightColor,
      leftTextColor,
      rightTextColor,
      paddingX
  });
  
  const integrationUrl = getIntegrationUrl();
  const integrationMarkdown = `[![Profile Pulse](${integrationUrl})](https://profile-pulse-tau.vercel.app)`;

  return (
    <div className="w-full max-w-6xl mx-auto p-6 animate-fade-in-up">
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
                <img 
                  src={encodeSvgToDataUrl(previewSvg)} 
                  alt="Preview" 
                  className="shadow-md"
                />
              </div>

              {/* Controls */}
              <div className="space-y-6">
                
                {/* Metric & Label */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Display Metric</label>
                        <select 
                            value={localMetric}
                            onChange={(e) => setLocalMetric(e.target.value as 'views' | 'visitors')}
                            className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2.5 text-sm"
                        >
                            <option value="views">Total Views</option>
                            <option value="visitors">Unique Visitors</option>
                        </select>
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Style</label>
                        <select 
                            value={localStyle}
                            onChange={(e) => setLocalStyle(e.target.value as 'flat' | 'plastic')}
                            className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2.5 text-sm"
                        >
                            <option value="flat">Flat</option>
                            <option value="plastic">Plastic</option>
                        </select>
                     </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Label Text</label>
                  <input type="text" value={localLabel} onChange={e => setLocalLabel(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white focus:border-anilist-blue outline-none" />
                </div>

                {/* Colors Grid */}
                <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase mb-3">Colors</label>
                     <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-anilist-dark rounded-xl border border-gray-200 dark:border-gray-700">
                        {/* Left Side (Label) */}
                        <div className="space-y-3">
                            <span className="text-xs font-semibold text-gray-500 block text-center mb-1">Left Side (Label)</span>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs">Background</span>
                                <input type="color" value={leftColor} onChange={e => setLeftColor(e.target.value)} className="h-8 w-12 rounded cursor-pointer bg-transparent border-0" />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs">Text</span>
                                <input type="color" value={leftTextColor} onChange={e => setLeftTextColor(e.target.value)} className="h-8 w-12 rounded cursor-pointer bg-transparent border-0" />
                            </div>
                        </div>
                        {/* Right Side (Count) */}
                        <div className="space-y-3 border-l border-gray-200 dark:border-gray-700 pl-4">
                            <span className="text-xs font-semibold text-gray-500 block text-center mb-1">Right Side (Count)</span>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs">Background</span>
                                <input type="color" value={rightColor} onChange={e => setRightColor(e.target.value)} className="h-8 w-12 rounded cursor-pointer bg-transparent border-0" />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs">Text</span>
                                <input type="color" value={rightTextColor} onChange={e => setRightTextColor(e.target.value)} className="h-8 w-12 rounded cursor-pointer bg-transparent border-0" />
                            </div>
                        </div>
                     </div>
                </div>

                {/* Dimensions */}
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Dimensions</label>
                    <div className="flex items-center gap-4">
                        <span className="text-sm w-24">Padding X</span>
                        <input 
                            type="range" 
                            min="0" 
                            max="20" 
                            value={paddingX} 
                            onChange={e => setPaddingX(parseInt(e.target.value))} 
                            className="w-full accent-anilist-blue"
                        />
                        <span className="text-sm font-mono w-8 text-right">{paddingX}px</span>
                    </div>
                </div>

              </div>

              <button 
                onClick={saveChanges}
                disabled={saveStatus === 'saving'}
                className={`mt-8 w-full font-bold py-3 rounded-lg shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2
                    ${saveStatus === 'saved' ? 'bg-green-500 text-white' : 'bg-anilist-blue hover:bg-blue-500 text-white'}
                `}
              >
                {saveStatus === 'saving' && 'Saving...'}
                {saveStatus === 'saved' && <>Saved <CheckIcon /></>}
                {saveStatus === 'error' && 'Error Saving'}
                {saveStatus === 'idle' && 'Save Changes'}
              </button>
            </div>
          </div>

          {/* Right: Integration */}
          <div className="md:col-span-5 space-y-6">
             <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Integration</h3>
              <p className="text-sm text-gray-500 mb-4">
                Copy this code into your Anilist "About Me". The badge updates automatically when you change settings here.
              </p>

              <div className="relative w-full mb-6">
                 <textarea 
                    readOnly
                    value={integrationMarkdown}
                    className="w-full h-24 bg-gray-900 text-green-400 font-mono text-xs p-3 rounded-lg border border-gray-800 outline-none resize-none"
                 />
                 <button 
                    onClick={() => copyToClipboard(integrationMarkdown, 'markdown')}
                    className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white p-2 rounded transition-colors backdrop-blur-sm"
                 >
                    {copiedStates['markdown'] ? <CheckIcon /> : <CopyIcon />}
                 </button>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-100 dark:border-blue-900/30 mb-6">
                  <p className="text-xs text-blue-800 dark:text-blue-300">
                    <b>Note:</b> Because Anilist caches images, changes to your badge might take a few minutes to appear on your actual profile, even though the preview here updates instantly.
                  </p>
              </div>
              
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Your Access Key</h4>
                  <div className="relative w-full">
                    <input 
                        readOnly 
                        value={pulseData?.access_key || ''} 
                        type="text" // Use text so it's easily copyable
                        className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg py-3 pl-3 pr-12 font-mono text-xs text-gray-600 dark:text-gray-400 outline-none"
                    />
                    <button 
                        onClick={() => copyToClipboard(pulseData?.access_key || '', 'dashboardKey')} 
                        className="absolute top-1/2 -translate-y-1/2 right-2 text-gray-400 hover:text-anilist-blue p-2"
                    >
                        {copiedStates['dashboardKey'] ? <CheckIcon /> : <CopyIcon />}
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-2">
                    Keep this key safe. You can use it to login on other devices without an Anilist account.
                  </p>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};

export default Pulse;