import React, { useState, useEffect } from 'react';
import { supabase, PulseData, mapRowToPulseData, DB_Pulse, TextStyleConfig } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg, BadgeConfig } from '../services/badge';
import { fetchIconSvg } from '../services/icons';
import { useApp } from '../context/AppContext';
import { CheckIcon, CopyIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, ActivityIcon, MinusIcon } from '../components/Icons';
import CustomSelect from '../components/CustomSelect';
import Dropdown from '../components/Dropdown';
import ColorPicker from '../components/ColorPicker';
import Modal from '../components/Modal';
import IconInput from '../components/IconInput';

type AuthMode = 'guest' | 'anilist' | 'key' | 'static';

// Updated with Unique and Weird Fonts
const FONT_OPTIONS = [
  { label: 'Verdana (Clean)', value: 'Verdana' },
  { label: 'Orbitron (Sci-Fi)', value: "'Orbitron', sans-serif" },
  { label: 'Bangers (Comic)', value: "'Bangers', system-ui" },
  { label: 'Creepster (Horror)', value: "'Creepster', system-ui" },
  { label: 'VT323 (Pixel)', value: "'VT323', monospace" },
  { label: 'Press Start 2P (Retro)', value: "'Press Start 2P', cursive" },
  { label: 'Cinzel (Royal)', value: "'Cinzel', serif" },
  { label: 'Chewy (Playful)', value: "'Chewy', system-ui" },
  { label: 'Rye (Western)', value: "'Rye', serif" },
  { label: 'Lobster (Fancy)', value: "'Lobster', cursive" },
  { label: 'Dancing Script (Elegant)', value: "'Dancing Script', cursive" },
  { label: 'Courier New (Code)', value: "'Courier New', Courier, monospace" }
];

const PRESET_THEMES = [
    { name: 'Default', lBg: '#555555', rBg: '#3db4f2', lTxt: '#ffffff', rTxt: '#ffffff', font: 'Verdana', style: 'flat' as const },
    { name: 'Dark Violet', lBg: '#171515', rBg: '#7A37CC', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Orbitron', sans-serif", style: 'plastic' as const },
    { name: 'Matrix', lBg: '#000000', rBg: '#00cc00', lTxt: '#00ff41', rTxt: '#000000', font: "'VT323', monospace", style: 'flat' as const },
    { name: 'Vaporwave', lBg: '#ff71ce', rBg: '#01cdfe', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Lobster', cursive", style: 'flat' as const },
    { name: 'Dracula', lBg: '#2c3e50', rBg: '#e74c3c', lTxt: '#ecf0f1', rTxt: '#ffffff', font: "'Dancing Script', cursive", style: 'plastic' as const },
    { name: 'Royal Gold', lBg: '#2c0e0e', rBg: '#d4af37', lTxt: '#d4af37', rTxt: '#2c0e0e', font: "'Cinzel', serif", style: 'plastic' as const },
    { name: 'Candy', lBg: '#ff9a9e', rBg: '#fecfef', lTxt: '#ffffff', rTxt: '#555555', font: "'Chewy', system-ui", style: 'flat' as const },
    { name: 'Steampunk', lBg: '#2b2b2b', rBg: '#cd7f32', lTxt: '#cd7f32', rTxt: '#000000', font: "'Rye', serif", style: 'plastic' as const },
    { name: 'Toxic', lBg: '#202020', rBg: '#ccff00', lTxt: '#ccff00', rTxt: '#000000', font: "'Press Start 2P', cursive", style: 'flat' as const },
    { name: 'Hot Dog', lBg: '#d62828', rBg: '#fcbf49', lTxt: '#ffffff', rTxt: '#003049', font: "'Bangers', system-ui", style: 'plastic' as const },
    { name: 'Horror', lBg: '#000000', rBg: '#880000', lTxt: '#ff0000', rTxt: '#ffffff', font: "'Creepster', system-ui", style: 'plastic' as const },
    { name: 'Monochrome', lBg: '#000000', rBg: '#ffffff', lTxt: '#ffffff', rTxt: '#000000', font: "'Courier New', Courier, monospace", style: 'flat' as const },
];

const METRIC_OPTIONS = [
  { label: 'Total Views', value: 'views' },
  { label: 'Unique Visitors', value: 'visitors' }
];

const STYLE_OPTIONS = [
  { label: 'Flat', value: 'flat' },
  { label: 'Plastic', value: 'plastic' }
];

const StyleControls = ({ config, setConfig }: { config: TextStyleConfig, setConfig: React.Dispatch<React.SetStateAction<TextStyleConfig>> }) => (
    <div className="flex flex-col gap-3">
        <CustomSelect 
            options={FONT_OPTIONS}
            value={config.fontFamily}
            onChange={(val) => setConfig({ ...config, fontFamily: val })}
        />
        <div className="flex bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
            <button onClick={() => setConfig({ ...config, isBold: !config.isBold })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors ${config.isBold ? 'bg-anilist-blue text-white hover:bg-anilist-blue' : 'text-gray-600 dark:text-gray-400'}`}><BoldIcon /></button>
            <button onClick={() => setConfig({ ...config, isItalic: !config.isItalic })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isItalic ? 'bg-anilist-blue text-white hover:bg-anilist-blue' : 'text-gray-600 dark:text-gray-400'}`}><ItalicIcon /></button>
            <button onClick={() => setConfig({ ...config, isUnderline: !config.isUnderline })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isUnderline ? 'bg-anilist-blue text-white hover:bg-anilist-blue' : 'text-gray-600 dark:text-gray-400'}`}><UnderlineIcon /></button>
            <button onClick={() => setConfig({ ...config, isStrikethrough: !config.isStrikethrough })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isStrikethrough ? 'bg-anilist-blue text-white hover:bg-anilist-blue' : 'text-gray-600 dark:text-gray-400'}`}><StrikethroughIcon /></button>
        </div>
    </div>
);

// --- DYNAMIC PULSE COMPONENT ---
const DynamicPulse = () => {
  const { currentUser, isLoadingUser, logout, showToast } = useApp();
  const [authMode, setAuthMode] = useState<AuthMode>('guest');
  const [keyInput, setKeyInput] = useState('');
  
  const [createUsername, setCreateUsername] = useState('');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [creationError, setCreationError] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [pulseData, setPulseData] = useState<PulseData | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Editor State
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');
  const [localMetric, setLocalMetric] = useState<'views' | 'visitors'>('views');
  
  // Static Mode: "Message" field instead of metric
  const [staticMessage, setStaticMessage] = useState('Badge');
  
  const [leftColor, setLeftColor] = useState('#555555');
  const [rightColor, setRightColor] = useState('#3db4f2');
  const [leftTextColor, setLeftTextColor] = useState('#ffffff');
  const [rightTextColor, setRightTextColor] = useState('#ffffff');
  const [minDigits, setMinDigits] = useState(0);

  const [leftStyle, setLeftStyle] = useState<TextStyleConfig>({
      fontFamily: FONT_OPTIONS[0].value, isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false
  });
  const [rightStyle, setRightStyle] = useState<TextStyleConfig>({
      fontFamily: FONT_OPTIONS[0].value, isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false
  });

  const [renderLeft, setRenderLeft] = useState(true);
  const [renderRight, setRenderRight] = useState(true);

  // Icon State
  const [iconLS, setIconLS] = useState(''); // Left Start
  const [iconLE, setIconLE] = useState(''); // Left End
  const [iconRS, setIconRS] = useState(''); // Right Start
  const [iconRE, setIconRE] = useState(''); // Right End
  
  // Icon Previews (SVG content)
  const [iconSvgs, setIconSvgs] = useState<{ls?: string, le?: string, rs?: string, re?: string}>({});

  // Initial Load Logic
  useEffect(() => {
    if (isLoadingUser) return;
    if (currentUser) {
      setAuthMode('anilist');
      loadPulseData(currentUser.name, 'username');
    } else {
      const persistedKey = localStorage.getItem('pulse_access_key');
      if (persistedKey) {
        setAuthMode('key');
        loadPulseData(persistedKey, 'key');
      } else {
        setAuthMode('guest');
      }
    }
  }, [currentUser, isLoadingUser]);

  // Load Icons for Preview when slugs change
  useEffect(() => {
    let active = true;
    const loadIcons = async () => {
        const fetches = [
            iconLS ? fetchIconSvg(iconLS) : Promise.resolve(undefined),
            iconLE ? fetchIconSvg(iconLE) : Promise.resolve(undefined),
            iconRS ? fetchIconSvg(iconRS) : Promise.resolve(undefined),
            iconRE ? fetchIconSvg(iconRE) : Promise.resolve(undefined),
        ];
        const [ls, le, rs, re] = await Promise.all(fetches);
        if (active) {
            setIconSvgs({ 
                ls: ls || undefined, 
                le: le || undefined, 
                rs: rs || undefined, 
                re: re || undefined 
            });
        }
    };
    const timer = setTimeout(loadIcons, 500); // Debounce
    return () => { active = false; clearTimeout(timer); };
  }, [iconLS, iconLE, iconRS, iconRE]);

  const loadPulseData = async (identifier: string, type: 'username' | 'key') => {
    setIsLoading(true);
    setPulseData(null);

    try {
      const query = supabase.from('pulses').select('*');
      if (type === 'username') query.eq('username', identifier);
      else query.eq('access_key', identifier);

      const { data, error } = await query.single();

      if (error) {
        // If key invalid or user not found
        if (type === 'key') {
           localStorage.removeItem('pulse_access_key');
           showToast('Invalid access key or session expired.', 'error');
           setAuthMode('guest');
        } else if (type === 'username') {
           // User logged in via Anilist but has no Pulse yet
           // We can prompt creation
        }
      } else if (data) {
        const mapped = mapRowToPulseData(data as DB_Pulse);
        setPulseData(mapped);
        
        const s = mapped.settings;
        setLocalStyle(s.style);
        setLocalLabel(s.label);
        setLocalMetric(s.displayMetric);
        setLeftColor(s.leftColor);
        setRightColor(s.rightColor);
        setLeftTextColor(s.leftTextColor);
        setRightTextColor(s.rightTextColor);
        setMinDigits(s.minDigits);
        
        setLeftStyle(s.leftStyle);
        setRightStyle(s.rightStyle);
        setRenderLeft(s.renderLeft);
        setRenderRight(s.renderRight);

        setIconLS(s.icons.leftStart || '');
        setIconLE(s.icons.leftEnd || '');
        setIconRS(s.icons.rightStart || '');
        setIconRE(s.icons.rightEnd || '');
      }
    } catch (err) {
      console.error(err);
      showToast('Connection error.', 'error');
      setAuthMode('guest');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setAuthMode('key');
    localStorage.setItem('pulse_access_key', keyInput.trim());
    loadPulseData(keyInput.trim(), 'key'); 
  };

  const handleCreatePulse = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = currentUser ? currentUser.name : createUsername;
    if (!targetUser.trim()) return;
    
    setIsLoading(true);
    setCreationError('');

    try {
        const { data: existing } = await supabase.from('pulses').select('username').eq('username', targetUser).single();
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
            style: 'flat',
            label: 'Profile Views',
            display_metric: 'views',
            owner_anilist_id: currentUser ? currentUser.id : null
        });

        if (error) throw error;
        setGeneratedKey(newKey);
    } catch (err: any) {
        setCreationError(err.message || 'Failed to create pulse.');
    } finally {
        setIsLoading(false);
    }
  };

  const finishCreation = () => {
      if (generatedKey) {
        setAuthMode('key');
        localStorage.setItem('pulse_access_key', generatedKey);
        loadPulseData(generatedKey, 'key');
        setGeneratedKey(null);
      }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates(prev => ({ ...prev, [id]: true }));
    showToast('Copied to clipboard!', 'success');
    setTimeout(() => setCopiedStates(prev => ({ ...prev, [id]: false })), 2000);
  };

  const applyTheme = (t: typeof PRESET_THEMES[0]) => {
      setLeftColor(t.lBg);
      setRightColor(t.rBg);
      setLeftTextColor(t.lTxt);
      setRightTextColor(t.lTxt === '#ffffff' ? t.rTxt : t.rTxt); // Keep consistency
      setLocalStyle(t.style);
      setLeftStyle(prev => ({ ...prev, fontFamily: t.font }));
      setRightStyle(prev => ({ ...prev, fontFamily: t.font }));
  };

  const resetCounts = async () => {
      if (!pulseData) return;
      try {
          const { error } = await supabase
              .from('pulses')
              .update({ view_count: 0, unique_count: 0 })
              .eq('username', pulseData.user_id);
          
          if (error) throw error;

          setPulseData({
              ...pulseData,
              view_count: 0,
              unique_count: 0
          });
          setIsResetModalOpen(false);
          showToast('Counts reset to zero.', 'success');
      } catch (err) {
          showToast('Failed to reset counts.', 'error');
      }
  };

  const saveChanges = async () => {
      if (!pulseData) return;
      setSaveStatus('saving');
      
      try {
          const { error } = await supabase
            .from('pulses')
            .update({
                color: rightColor, right_color: rightColor,
                left_color: leftColor, left_text_color: leftTextColor, right_text_color: rightTextColor,
                min_digits: minDigits, style: localStyle, label: localLabel, display_metric: localMetric,
                
                left_font_family: leftStyle.fontFamily, left_is_bold: leftStyle.isBold, left_is_italic: leftStyle.isItalic,
                left_is_underline: leftStyle.isUnderline, left_is_strikethrough: leftStyle.isStrikethrough,

                right_font_family: rightStyle.fontFamily, right_is_bold: rightStyle.isBold, right_is_italic: rightStyle.isItalic,
                right_is_underline: rightStyle.isUnderline, right_is_strikethrough: rightStyle.isStrikethrough,

                render_left: renderLeft, render_right: renderRight,

                left_icon_start: iconLS || null, left_icon_end: iconLE || null,
                right_icon_start: iconRS || null, right_icon_end: iconRE || null
            })
            .eq('username', pulseData.user_id);

          if (error) throw error;
          
          setSaveStatus('saved');
          // Update local data
          setPulseData({
              ...pulseData,
              settings: {
                  ...pulseData.settings,
                  style: localStyle, label: localLabel, displayMetric: localMetric,
                  leftColor, rightColor, leftTextColor, rightTextColor, minDigits,
                  leftStyle, rightStyle, renderLeft, renderRight,
                  icons: { leftStart: iconLS, leftEnd: iconLE, rightStart: iconRS, rightEnd: iconRE }
              }
          });
          showToast('Changes saved!', 'success');
          setTimeout(() => setSaveStatus('idle'), 2000);
      } catch (err) {
          console.error(err);
          setSaveStatus('error');
          showToast('Failed to save changes.', 'error');
      }
  };

  const getIntegrationUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://profile-pulse-tau.vercel.app';
    
    // Helper to sanitize font family to primary name only to avoid URL length and default matching issues
    const cleanFont = (f: string) => f.split(',')[0].replace(/['"]/g, '').trim();

    if (authMode === 'static') {
        const params = new URLSearchParams();
        params.append('label', localLabel);
        params.append('message', staticMessage);
        params.append('style', localStyle);
        params.append('leftColor', leftColor);
        params.append('rightColor', rightColor);
        params.append('leftTextColor', leftTextColor);
        params.append('rightTextColor', rightTextColor);
        
        // Fonts - Explicitly send all booleans to avoid default mismatch
        params.append('leftFont', cleanFont(leftStyle.fontFamily));
        params.append('leftBold', leftStyle.isBold ? '1' : '0');
        params.append('leftItalic', leftStyle.isItalic ? '1' : '0');
        params.append('leftUnderline', leftStyle.isUnderline ? '1' : '0');
        params.append('leftStrikethrough', leftStyle.isStrikethrough ? '1' : '0');

        params.append('rightFont', cleanFont(rightStyle.fontFamily));
        params.append('rightBold', rightStyle.isBold ? '1' : '0');
        params.append('rightItalic', rightStyle.isItalic ? '1' : '0');
        params.append('rightUnderline', rightStyle.isUnderline ? '1' : '0');
        params.append('rightStrikethrough', rightStyle.isStrikethrough ? '1' : '0');

        params.append('renderLeft', renderLeft ? '1' : '0');
        params.append('renderRight', renderRight ? '1' : '0');

        // Icons
        if(iconLS) params.append('lLogoStart', iconLS);
        if(iconLE) params.append('lLogoEnd', iconLE);
        if(iconRS) params.append('rLogoStart', iconRS);
        if(iconRE) params.append('rLogoEnd', iconRE);
        
        return `${origin}/api/pulse?${params.toString()}`;
    }

    if (!pulseData) return '';
    return `${origin}/api/pulse/${encodeURIComponent(pulseData.user_id)}.svg`;
  };

  if (isLoading || isLoadingUser) {
    return <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 animate-pulse"><div className="w-16 h-16 bg-gray-200 dark:bg-anilist-gray rounded-full mb-4"></div><div className="h-4 w-32 bg-gray-200 dark:bg-anilist-gray rounded"></div></div>;
  }

  // --- AUTH / GUEST VIEW ---
  if (!pulseData && authMode !== 'static') {
     return (
        <div className="w-full max-w-lg mx-auto mt-16 px-6 pb-20">
            <h1 className="text-3xl font-extrabold text-center mb-8 text-gray-800 dark:text-white">Access Your Pulse</h1>
            
            {generatedKey ? (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl p-6 text-center shadow-xl">
                    <div className="w-16 h-16 bg-green-100 dark:bg-green-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckIcon />
                    </div>
                    <h3 className="text-xl font-bold text-green-800 dark:text-green-200 mb-2">Pulse Created!</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">You can now access your dashboard with this key. Save it somewhere safe!</p>
                    <div className="bg-white dark:bg-black/30 p-4 rounded-lg border border-green-200 dark:border-green-800 mb-6 font-mono font-bold text-lg break-all select-all text-gray-800 dark:text-white">
                        {generatedKey}
                    </div>
                    <button onClick={finishCreation} className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl shadow-lg transition-transform hover:scale-105">
                        Go to Dashboard
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Method 1: Login */}
                    <div className="bg-white dark:bg-anilist-gray rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-anilist-highlight">
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Option 1: Login</h3>
                         {currentUser ? (
                             <div className="text-center">
                                 <p className="mb-4 text-gray-600 dark:text-gray-300">Logged in as <span className="font-bold text-anilist-blue">{currentUser.name}</span></p>
                                 <button onClick={handleCreatePulse} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-xl">
                                     {creationError ? 'Retry Creation' : 'Create / Access Pulse'}
                                 </button>
                                 {creationError && <p className="mt-2 text-xs text-red-500">{creationError}</p>}
                             </div>
                         ) : (
                            <a href={ANILIST_AUTH_URL} className="block w-full text-center bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors">
                                Login with Anilist
                            </a>
                         )}
                    </div>

                    {/* Method 2: Access Key */}
                    <div className="bg-white dark:bg-anilist-gray rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-anilist-highlight">
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Option 2: Access Key</h3>
                        <form onSubmit={handleKeyLogin}>
                            <input 
                                type="text" 
                                placeholder="Enter your Access Key..." 
                                value={keyInput}
                                onChange={e => setKeyInput(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-3 mb-4 text-gray-900 dark:text-white focus:border-anilist-blue outline-none"
                            />
                            <button type="submit" className="w-full bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-800 dark:text-white font-bold py-3 rounded-xl transition-colors">
                                Access Dashboard
                            </button>
                        </form>
                    </div>
                    
                    {/* Method 3: Static Pulse */}
                    <div className="text-center pt-2">
                         <div className="relative flex py-5 items-center">
                            <div className="flex-grow border-t border-gray-300 dark:border-gray-700"></div>
                            <span className="flex-shrink-0 mx-4 text-gray-400 text-xs uppercase font-bold">Or</span>
                            <div className="flex-grow border-t border-gray-300 dark:border-gray-700"></div>
                        </div>
                         <button onClick={() => setAuthMode('static')} className="text-sm font-bold text-gray-600 dark:text-gray-300 hover:text-anilist-blue dark:hover:text-white transition-colors border border-gray-300 dark:border-gray-700 px-6 py-3 rounded-xl w-full hover:border-anilist-blue">
                            Create Static Badge (No Account)
                         </button>
                    </div>

                     {/* Method 4: Create Anonymous */}
                     {!currentUser && (
                         <div className="text-center pt-4">
                             <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Don't have an Anilist account?</p>
                             <form onSubmit={handleCreatePulse} className="flex gap-2">
                                <input 
                                    type="text" 
                                    placeholder="Choose a username..." 
                                    value={createUsername}
                                    onChange={e => setCreateUsername(e.target.value)}
                                    className="flex-1 bg-transparent border-b border-gray-300 dark:border-gray-700 py-2 px-2 text-sm text-gray-800 dark:text-white outline-none focus:border-anilist-blue"
                                />
                                <button type="submit" className="text-sm font-bold text-anilist-blue hover:underline">Create Pulse</button>
                             </form>
                             {creationError && <p className="mt-2 text-xs text-red-500 text-left">{creationError}</p>}
                         </div>
                     )}
                </div>
            )}
        </div>
     )
  }

  // --- DASHBOARD VIEW ---
  const isStatic = authMode === 'static';
  const previewCount = isStatic ? staticMessage : (localMetric === 'views' ? (pulseData?.view_count || 0) : (pulseData?.unique_count || 0));
  
  const previewConfig: BadgeConfig = {
      label: localLabel,
      count: previewCount,
      style: localStyle,
      leftColor, rightColor, leftTextColor, rightTextColor, 
      minDigits,
      leftStyle, rightStyle,
      renderLeft, renderRight,
      logos: {
          leftStart: iconSvgs.ls,
          leftEnd: iconSvgs.le,
          rightStart: iconSvgs.rs,
          rightEnd: iconSvgs.re
      },
      // IMPORTANT: Enforce standalone mode to inject @import styles, ensuring preview matches width maps.
      standalone: true
  };

  // Strip XML header from standalone SVG for React rendering
  const previewSvg = generateBadgeSvg(previewConfig).replace('<?xml version="1.0" encoding="UTF-8"?>', '');
  
  const integrationUrl = getIntegrationUrl();
  const integrationMarkdown = `[![${localLabel}](${integrationUrl})](${typeof window !== 'undefined' ? window.location.origin : 'https://profile-pulse-tau.vercel.app'})`;

  return (
    <div className="relative z-0 grid grid-cols-1 md:grid-cols-12 gap-8 animate-fade-in-up">
          <Modal 
            isOpen={isResetModalOpen} 
            onClose={() => setIsResetModalOpen(false)}
            title="Reset Counter?"
          >
              <div className="bg-red-50 dark:bg-red-900/10 p-4 rounded-xl mb-6 border border-red-100 dark:border-red-900/30">
                  <p className="text-sm text-red-800 dark:text-red-200 font-medium">Irreversible Action</p>
              </div>
              <div className="flex gap-3">
                  <button onClick={() => setIsResetModalOpen(false)} className="flex-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 font-bold py-3 rounded-xl text-gray-800 dark:text-white">Cancel</button>
                  <button onClick={resetCounts} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl shadow-lg">Yes, Reset</button>
              </div>
          </Modal>

          <div className="md:col-span-7 space-y-6">
            <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
                  <div className="flex items-center gap-3">
                      {isStatic && <button onClick={() => setAuthMode('guest')} className="text-xs text-anilist-blue hover:underline">← Back</button>}
                      <h3 className="text-lg font-bold text-gray-800 dark:text-white">{isStatic ? 'Static Badge Generator' : `${pulseData?.user_id}'s Dashboard`}</h3>
                  </div>
                  {!isStatic && <button onClick={() => logout('/pulse')} className="text-red-400 hover:text-red-500 text-xs font-bold">Logout</button>}
              </div>
              
              <div className="mb-8 p-8 bg-grid-pattern bg-gray-100 dark:bg-[#0f1925] rounded-xl flex items-center justify-center min-h-[120px] border border-gray-300 dark:border-gray-700 overflow-x-auto">
                <div className="shadow-md [&>svg]:block" dangerouslySetInnerHTML={{ __html: previewSvg }} />
              </div>

              <div className="space-y-6">
                
                {/* Themes */}
                <div>
                   <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Preset Themes</label>
                   <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {PRESET_THEMES.map(theme => (
                          <button key={theme.name} onClick={() => applyTheme(theme)} className="relative h-10 w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:scale-105 transition-transform">
                             <div className="absolute inset-0 flex"><div className="w-1/2 h-full" style={{ backgroundColor: theme.lBg }}></div><div className="w-1/2 h-full" style={{ backgroundColor: theme.rBg }}></div></div>
                          </button>
                      ))}
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                     {/* Static text removed from here, Metric Dropdown remains for dynamic */}
                     {!isStatic && (
                        <Dropdown label="Metric" options={METRIC_OPTIONS} value={localMetric} onChange={(val) => setLocalMetric(val as any)} />
                     )}
                     <Dropdown label="Style" options={STYLE_OPTIONS} value={localStyle} onChange={(val) => setLocalStyle(val as any)} />
                </div>
                
                <div className="text-right">
                    <a href="https://simpleicons.org/" target="_blank" rel="noreferrer" className="text-[10px] text-anilist-blue hover:underline">Find icon slugs on simpleicons.org</a>
                </div>

                {/* Left Side Settings */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                     <div className="flex items-center justify-between mb-3">
                         <span className="text-xs font-bold text-gray-500 uppercase">Left Side</span>
                         <label className="flex items-center gap-2 cursor-pointer"><span className="text-xs text-gray-400">Show</span><input type="checkbox" checked={renderLeft} onChange={e => setRenderLeft(e.target.checked)} className="accent-anilist-blue"/></label>
                     </div>
                     <div className={`space-y-4 ${!renderLeft ? 'opacity-50 pointer-events-none' : ''}`}>
                         <div>
                            <label className="block text-xs font-bold text-gray-400 mb-1">Label Text</label>
                            <input type="text" value={localLabel} onChange={e => setLocalLabel(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-sm text-gray-900 dark:text-white" />
                         </div>
                         <div className="grid grid-cols-2 gap-3"><ColorPicker color={leftColor} onChange={setLeftColor} label="BG" /><ColorPicker color={leftTextColor} onChange={setLeftTextColor} label="Text" align="right" /></div>
                         <div className="grid grid-cols-2 gap-3">
                             <IconInput label="Icon Start" value={iconLS} onChange={setIconLS} />
                             <IconInput label="Icon End" value={iconLE} onChange={setIconLE} />
                         </div>
                         <StyleControls config={leftStyle} setConfig={setLeftStyle} />
                     </div>
                </div>

                {/* Right Side Settings */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                     <div className="flex items-center justify-between mb-3">
                         <span className="text-xs font-bold text-gray-500 uppercase">Right Side</span>
                         <label className="flex items-center gap-2 cursor-pointer"><span className="text-xs text-gray-400">Show</span><input type="checkbox" checked={renderRight} onChange={e => setRenderRight(e.target.checked)} className="accent-anilist-blue"/></label>
                     </div>
                     <div className={`space-y-4 ${!renderRight ? 'opacity-50 pointer-events-none' : ''}`}>
                         {isStatic && (
                           <div>
                               <label className="block text-xs font-bold text-gray-400 mb-1">Right Text</label>
                               <input type="text" value={staticMessage} onChange={e => setStaticMessage(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-sm text-gray-900 dark:text-white" />
                           </div>
                         )}
                         <div className="grid grid-cols-2 gap-3"><ColorPicker color={rightColor} onChange={setRightColor} label="BG" /><ColorPicker color={rightTextColor} onChange={setRightTextColor} label="Text" align="right" /></div>
                         <div className="grid grid-cols-2 gap-3">
                             <IconInput label="Icon Start" value={iconRS} onChange={setIconRS} />
                             <IconInput label="Icon End" value={iconRE} onChange={setIconRE} />
                         </div>
                         <StyleControls config={rightStyle} setConfig={setRightStyle} />
                     </div>
                </div>

                {!isStatic && (
                  <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Minimum Digits</label>
                      <input type="number" min="0" max="10" value={minDigits} onChange={e => setMinDigits(Math.min(10, Math.max(0, parseInt(e.target.value) || 0)))} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white"/>
                  </div>
                )}
              </div>
              
              {!isStatic && (
                  <button onClick={saveChanges} disabled={saveStatus === 'saving'} className={`mt-8 w-full font-bold py-3 rounded-lg shadow-lg transition-all ${saveStatus === 'saved' ? 'bg-green-500 text-white' : 'bg-anilist-blue hover:bg-blue-500 text-white'}`}>
                    {saveStatus === 'saving' && 'Saving...'}
                    {saveStatus === 'saved' && <>Saved <CheckIcon /></>}
                    {saveStatus === 'idle' && 'Save Changes'}
                  </button>
              )}
            </div>
          </div>

          <div className="md:col-span-5 space-y-6">
             <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Integration</h3>
              <p className="text-sm text-gray-500 mb-4">{isStatic ? 'Copy this URL to use your badge anywhere.' : 'Copy into your Anilist "About Me".'}</p>
              
              <div className="relative w-full mb-6">
                 <textarea readOnly value={integrationMarkdown} className="w-full h-24 bg-gray-900 text-green-400 font-mono text-xs p-3 rounded-lg border border-gray-800 outline-none resize-none" />
                 <button onClick={() => copyToClipboard(integrationMarkdown, 'markdown')} className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white p-2 rounded transition-colors backdrop-blur-sm">{copiedStates['markdown'] ? <CheckIcon /> : <CopyIcon />}</button>
              </div>
              
              {!isStatic && (
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                      <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Your Access Key</h4>
                      <div className="relative w-full">
                        <input readOnly value={pulseData?.access_key || ''} type="text" className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg py-3 pl-3 pr-12 font-mono text-xs text-gray-600 dark:text-gray-400 outline-none" />
                        <button onClick={() => copyToClipboard(pulseData?.access_key || '', 'dashboardKey')} className="absolute top-1/2 -translate-y-1/2 right-2 text-gray-400 hover:text-anilist-blue p-2">{copiedStates['dashboardKey'] ? <CheckIcon /> : <CopyIcon />}</button>
                      </div>
                  </div>
              )}
            </div>
            
            {!isStatic && (
                <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-red-200 dark:border-red-900/50">
                <h3 className="text-lg font-bold text-red-500 mb-4">Danger Zone</h3>
                <button onClick={() => setIsResetModalOpen(true)} className="w-full border border-red-300 text-red-500 hover:bg-red-50 font-bold py-2 rounded-lg text-sm transition-colors">Reset Counts to 0</button>
                </div>
            )}
          </div>
      </div>
  );
};

const Pulse = () => {
    // Basic wrapper to keep the file clean
    return <div className="w-full max-w-6xl mx-auto p-6"><DynamicPulse /></div>;
}

export default Pulse;