import React, { useState, useEffect } from 'react';
import { supabase, PulseData, mapRowToPulseData, DB_Pulse, TextStyleConfig } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg, BadgeConfig } from '../services/badge';
import { useApp } from '../context/AppContext';
import { CheckIcon, CopyIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, ActivityIcon, MinusIcon } from '../components/Icons';
import CustomSelect from '../components/CustomSelect';
import Dropdown from '../components/Dropdown';
import ColorPicker from '../components/ColorPicker';
import Modal from '../components/Modal';

type AuthMode = 'guest' | 'anilist' | 'key';

// Updated with Unique and Weird Fonts
const FONT_OPTIONS = [
  { label: 'Verdana (Clean)', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Orbitron (Sci-Fi)', value: "'Orbitron', sans-serif" },
  { label: 'Bangers (Comic)', value: "'Bangers', system-ui" },
  { label: 'Creepster (Horror)', value: "'Creepster', system-ui" },
  { label: 'VT323 (Pixel)', value: "'VT323', monospace" },
  { label: 'Cinzel (Royal)', value: "'Cinzel', serif" },
  { label: 'Chewy (Playful)', value: "'Chewy', system-ui" },
  { label: 'Rye (Western)', value: "'Rye', serif" },
  { label: 'Lobster (Fancy)', value: "'Lobster', cursive" },
  { label: 'Dancing Script (Elegant)', value: "'Dancing Script', cursive" },
  { label: 'Courier New (Code)', value: "'Courier New', Courier, monospace" }
];

const PRESET_THEMES = [
    { name: 'Default', lBg: '#555555', rBg: '#3db4f2', lTxt: '#ffffff', rTxt: '#ffffff', font: 'Verdana, Geneva, sans-serif', style: 'flat' as const },
    { name: 'Dark Violet', lBg: '#171515', rBg: '#7A37CC', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Orbitron', sans-serif", style: 'plastic' as const },
    { name: 'Matrix', lBg: '#000000', rBg: '#00cc00', lTxt: '#00ff41', rTxt: '#000000', font: "'VT323', monospace", style: 'flat' as const },
    { name: 'Vaporwave', lBg: '#ff71ce', rBg: '#01cdfe', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Lobster', cursive", style: 'flat' as const },
    { name: 'Dracula', lBg: '#2c3e50', rBg: '#e74c3c', lTxt: '#ecf0f1', rTxt: '#ffffff', font: "'Dancing Script', cursive", style: 'plastic' as const },
    { name: 'Royal Gold', lBg: '#2c0e0e', rBg: '#d4af37', lTxt: '#d4af37', rTxt: '#2c0e0e', font: "'Cinzel', serif", style: 'plastic' as const },
    { name: 'Candy', lBg: '#ff9a9e', rBg: '#fecfef', lTxt: '#ffffff', rTxt: '#555555', font: "'Chewy', system-ui", style: 'flat' as const },
    { name: 'Steampunk', lBg: '#2b2b2b', rBg: '#cd7f32', lTxt: '#cd7f32', rTxt: '#000000', font: "'Rye', serif", style: 'plastic' as const },
    { name: 'Toxic', lBg: '#202020', rBg: '#ccff00', lTxt: '#ccff00', rTxt: '#000000', font: "'VT323', monospace", style: 'flat' as const },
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

// Helper Component for Styling Buttons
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

// --- STATIC PULSE COMPONENT ---
const StaticPulse = () => {
    const { showToast } = useApp();
    const [label, setLabel] = useState('My Badge');
    const [message, setMessage] = useState('Awesome');
    const [style, setStyle] = useState<'flat' | 'plastic'>('flat');
    const [leftColor, setLeftColor] = useState('#555555');
    const [rightColor, setRightColor] = useState('#3db4f2');
    const [leftTextColor, setLeftTextColor] = useState('#ffffff');
    const [rightTextColor, setRightTextColor] = useState('#ffffff');
    
    const [leftStyle, setLeftStyle] = useState<TextStyleConfig>({
        fontFamily: FONT_OPTIONS[0].value, isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false
    });
    const [rightStyle, setRightStyle] = useState<TextStyleConfig>({
        fontFamily: FONT_OPTIONS[0].value, isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false
    });
    
    const [renderLeft, setRenderLeft] = useState(true);
    const [renderRight, setRenderRight] = useState(true);
    const [copied, setCopied] = useState(false);

    const applyTheme = (t: typeof PRESET_THEMES[0]) => {
        setLeftColor(t.lBg);
        setRightColor(t.rBg);
        setLeftTextColor(t.lTxt);
        setRightTextColor(t.rTxt);
        setStyle(t.style);
        setLeftStyle(prev => ({ ...prev, fontFamily: t.font }));
        setRightStyle(prev => ({ ...prev, fontFamily: t.font }));
    };

    const previewConfig: BadgeConfig = {
        label, count: message, style,
        leftColor, rightColor, leftTextColor, rightTextColor,
        minDigits: 0,
        leftStyle, rightStyle,
        renderLeft, renderRight
    };

    const previewSvg = generateBadgeSvg(previewConfig);

    const getIntegrationUrl = () => {
        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://profile-pulse-tau.vercel.app';
        const params = new URLSearchParams();
        
        params.append('label', label);
        params.append('message', message);
        params.append('style', style);
        params.append('leftColor', leftColor);
        params.append('rightColor', rightColor);
        params.append('leftTextColor', leftTextColor);
        params.append('rightTextColor', rightTextColor);
        
        if (leftStyle.fontFamily) params.append('leftFont', leftStyle.fontFamily);
        if (rightStyle.fontFamily) params.append('rightFont', rightStyle.fontFamily);
        
        if (leftStyle.isBold) params.append('leftBold', 'true');
        if (leftStyle.isItalic) params.append('leftItalic', 'true');
        if (leftStyle.isUnderline) params.append('leftUnderline', 'true');
        if (leftStyle.isStrikethrough) params.append('leftStrikethrough', 'true');

        if (rightStyle.isBold) params.append('rightBold', 'true');
        if (rightStyle.isItalic) params.append('rightItalic', 'true');
        if (rightStyle.isUnderline) params.append('rightUnderline', 'true');
        if (rightStyle.isStrikethrough) params.append('rightStrikethrough', 'true');

        if (!renderLeft) params.append('renderLeft', 'false');
        if (!renderRight) params.append('renderRight', 'false');

        return `${origin}/api/pulse.svg?${params.toString()}`;
    };

    const integrationUrl = getIntegrationUrl();
    const markdown = `[![${label}](${integrationUrl})](https://profile-pulse-tau.vercel.app)`;

    const copyMarkdown = () => {
        navigator.clipboard.writeText(markdown);
        setCopied(true);
        showToast('Copied to clipboard!', 'success');
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 animate-fade-in-up">
            <div className="md:col-span-7 space-y-6">
                 <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">Badge Builder</h3>
                    
                    <div className="mb-8 p-8 bg-grid-pattern bg-gray-100 dark:bg-[#0f1925] rounded-xl flex items-center justify-center min-h-[120px] border border-gray-300 dark:border-gray-700 overflow-x-auto">
                        <div className="shadow-md [&>svg]:block" dangerouslySetInnerHTML={{ __html: previewSvg }} />
                    </div>

                    <div className="space-y-6">
                        {/* Themes */}
                        <div>
                           <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Preset Themes</label>
                           <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                              {PRESET_THEMES.map(theme => (
                                  <button 
                                    key={theme.name} 
                                    onClick={() => applyTheme(theme)}
                                    className="group relative h-10 w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:scale-105 transition-transform"
                                    title={theme.name}
                                  >
                                     <div className="absolute inset-0 flex">
                                         <div className="w-1/2 h-full" style={{ backgroundColor: theme.lBg }}></div>
                                         <div className="w-1/2 h-full" style={{ backgroundColor: theme.rBg }}></div>
                                     </div>
                                  </button>
                              ))}
                           </div>
                        </div>

                        {/* Global */}
                        <Dropdown 
                           label="Style"
                           options={STYLE_OPTIONS}
                           value={style}
                           onChange={(val) => setStyle(val as any)}
                        />

                        {/* Left Side */}
                        <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                             <div className="flex items-center justify-between mb-3">
                                 <span className="text-xs font-bold text-gray-500 uppercase">Left Label</span>
                                 <label className="flex items-center gap-2 cursor-pointer">
                                    <span className="text-xs text-gray-400">Show</span>
                                    <input type="checkbox" checked={renderLeft} onChange={e => setRenderLeft(e.target.checked)} className="accent-anilist-blue"/>
                                 </label>
                             </div>
                             
                             <div className={`space-y-3 ${!renderLeft ? 'opacity-50 pointer-events-none' : ''}`}>
                                 <input type="text" value={label} onChange={e => setLabel(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-sm" placeholder="Label Text" />
                                 <div className="grid grid-cols-2 gap-3">
                                    <ColorPicker color={leftColor} onChange={setLeftColor} label="BG" />
                                    <ColorPicker color={leftTextColor} onChange={setLeftTextColor} label="Text" align="right" />
                                 </div>
                                 <StyleControls config={leftStyle} setConfig={setLeftStyle} />
                             </div>
                        </div>

                         {/* Right Side */}
                         <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                             <div className="flex items-center justify-between mb-3">
                                 <span className="text-xs font-bold text-gray-500 uppercase">Right Message</span>
                                 <label className="flex items-center gap-2 cursor-pointer">
                                    <span className="text-xs text-gray-400">Show</span>
                                    <input type="checkbox" checked={renderRight} onChange={e => setRenderRight(e.target.checked)} className="accent-anilist-blue"/>
                                 </label>
                             </div>
                             
                             <div className={`space-y-3 ${!renderRight ? 'opacity-50 pointer-events-none' : ''}`}>
                                 <input type="text" value={message} onChange={e => setMessage(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-sm" placeholder="Message Text" />
                                 <div className="grid grid-cols-2 gap-3">
                                    <ColorPicker color={rightColor} onChange={setRightColor} label="BG" />
                                    <ColorPicker color={rightTextColor} onChange={setRightTextColor} label="Text" align="right" />
                                 </div>
                                 <StyleControls config={rightStyle} setConfig={setRightStyle} />
                             </div>
                        </div>
                    </div>
                 </div>
            </div>

            <div className="md:col-span-5 space-y-6">
                <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
                   <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Integration</h3>
                   <p className="text-sm text-gray-500 mb-4">Use this code on Github, Anilist, or any markdown file.</p>
                   
                   <div className="relative w-full mb-4">
                      <textarea readOnly value={markdown} className="w-full h-32 bg-gray-900 text-green-400 font-mono text-xs p-3 rounded-lg border border-gray-800 outline-none resize-none break-all" />
                      <button onClick={copyMarkdown} className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white p-2 rounded transition-colors backdrop-blur-sm">{copied ? <CheckIcon /> : <CopyIcon />}</button>
                   </div>
                   
                   <p className="text-xs text-gray-400 italic">
                       * This badge is static. It does not track stats. Use the Dynamic Pulse tab if you want a visitor counter.
                   </p>
                </div>
            </div>
        </div>
    );
};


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
  
  // Modal State
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Editor State
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');
  const [localMetric, setLocalMetric] = useState<'views' | 'visitors'>('views');
  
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

  const loadPulseData = async (identifier: string, type: 'username' | 'key') => {
    setIsLoading(true);
    setPulseData(null);

    try {
      const query = supabase.from('pulses').select('*');
      if (type === 'username') query.eq('username', identifier);
      else query.eq('access_key', identifier);

      const { data, error } = await query.single();

      if (error) {
        if (error.code === 'PGRST116' && type === 'key') {
           localStorage.removeItem('pulse_access_key');
           setAuthMode('guest');
        } else {
          console.error("Supabase Error:", error);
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
      }
    } catch (err) {
      console.error(err);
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
      setRightTextColor(t.rTxt);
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
          console.error(err);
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
                color: rightColor,
                right_color: rightColor,
                left_color: leftColor,
                left_text_color: leftTextColor,
                right_text_color: rightTextColor,
                min_digits: minDigits,
                style: localStyle,
                label: localLabel,
                display_metric: localMetric,
                
                left_font_family: leftStyle.fontFamily,
                left_is_bold: leftStyle.isBold,
                left_is_italic: leftStyle.isItalic,
                left_is_underline: leftStyle.isUnderline,
                left_is_strikethrough: leftStyle.isStrikethrough,

                right_font_family: rightStyle.fontFamily,
                right_is_bold: rightStyle.isBold,
                right_is_italic: rightStyle.isItalic,
                right_is_underline: rightStyle.isUnderline,
                right_is_strikethrough: rightStyle.isStrikethrough,

                render_left: renderLeft,
                render_right: renderRight
            })
            .eq('username', pulseData.user_id);

          if (error) throw error;
          
          setSaveStatus('saved');
          // Update local data
          setPulseData({
              ...pulseData,
              settings: {
                  style: localStyle, label: localLabel, displayMetric: localMetric,
                  leftColor, rightColor, leftTextColor, rightTextColor, minDigits,
                  leftStyle, rightStyle, renderLeft, renderRight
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
    if (!pulseData) return '';
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://profile-pulse-tau.vercel.app';
    // Use the clean path with explicit .svg extension for better compatibility
    return `${origin}/api/pulse/${encodeURIComponent(pulseData.user_id)}.svg`;
  };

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
                              <div className="w-16 h-16 bg-green-100 text-green-500 rounded-full flex items-center justify-center mb-4"><CheckIcon /></div>
                              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Pulse Created!</h3>
                              <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4 mb-6 w-full text-left">
                                  <p className="text-sm text-orange-700 dark:text-orange-300 font-bold mb-1">⚠️ IMPORTANT</p>
                                  <p className="text-xs text-orange-600 dark:text-orange-400">You must save the Access Key below.</p>
                              </div>
                              <div className="relative w-full mb-6 group">
                                  <div className="flex items-center">
                                      <input readOnly value={generatedKey} className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-l-lg py-3 px-4 font-mono text-sm text-gray-800 dark:text-gray-200 outline-none" />
                                      <button onClick={() => copyToClipboard(generatedKey, 'creationKey')} className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 border border-l-0 border-gray-300 dark:border-gray-700 rounded-r-lg px-4 py-3">{copiedStates['creationKey'] ? <CheckIcon /> : <CopyIcon />}</button>
                                  </div>
                              </div>
                              <button onClick={finishCreation} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors">Go to Dashboard</button>
                          </div>
                      ) : (
                          <button onClick={handleCreatePulse} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-colors">Create My Pulse</button>
                      )}
                   </div>
              ) : (
                  <>
                  <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight flex flex-col items-center">
                      <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Anilist Login</h3>
                      <a href={ANILIST_AUTH_URL} className="w-full bg-anilist-blue hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl mt-4 text-center">Login via Anilist</a>
                  </div>
                  <div className="bg-white dark:bg-anilist-gray p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight flex flex-col items-center justify-between">
                     {!generatedKey ? (
                         <>
                          <div className="w-full">
                              <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Anonymous Access</h3>
                              <form onSubmit={handleKeyLogin} className="w-full flex gap-2 mb-6 mt-4">
                                  <input type="text" placeholder="Paste Access Key..." className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm" value={keyInput} onChange={e => setKeyInput(e.target.value)} />
                                  <button className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-4 rounded-lg">Go</button>
                              </form>
                          </div>
                          <div className="border-t border-gray-200 dark:border-gray-700 pt-4 w-full">
                             <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Create New</label>
                             <div className="flex gap-2">
                                 <input type="text" placeholder="New Username..." className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm" value={createUsername} onChange={e => setCreateUsername(e.target.value)} />
                                 <button onClick={handleCreatePulse} className="whitespace-nowrap bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-bold px-3 rounded-lg">Create</button>
                             </div>
                             {creationError && <p className="text-red-500 text-xs mt-2">{creationError}</p>}
                          </div>
                         </>
                     ) : (
                          <div className="w-full flex flex-col items-center animate-fade-in">
                              <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Pulse Created!</h3>
                              <div className="flex items-center w-full mb-4">
                                  <input readOnly value={generatedKey} className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-l-lg py-2 px-3 font-mono text-xs text-gray-800 dark:text-gray-200 outline-none" />
                                  <button onClick={() => copyToClipboard(generatedKey, 'creationKeyInit')} className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 border border-l-0 border-gray-300 dark:border-gray-700 rounded-r-lg px-3 py-2">{copiedStates['creationKeyInit'] ? <CheckIcon /> : <CopyIcon />}</button>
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

  // Dashboard View
  const previewCount = localMetric === 'views' ? (pulseData?.view_count || 0) : (pulseData?.unique_count || 0);
  
  const previewConfig: BadgeConfig = {
      label: localLabel,
      count: previewCount,
      style: localStyle,
      leftColor, rightColor, leftTextColor, rightTextColor, 
      minDigits,
      leftStyle, rightStyle,
      renderLeft, renderRight
  };

  const previewSvg = generateBadgeSvg(previewConfig);
  const integrationMarkdown = `[![Profile Pulse](${getIntegrationUrl()})](https://profile-pulse-tau.vercel.app)`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 animate-fade-in-up">
          <Modal 
            isOpen={isResetModalOpen} 
            onClose={() => setIsResetModalOpen(false)}
            title="Reset Counter?"
          >
              <div className="bg-red-50 dark:bg-red-900/10 p-4 rounded-xl mb-6 border border-red-100 dark:border-red-900/30">
                  <p className="text-sm text-red-800 dark:text-red-200 font-medium">
                      This action is irreversible.
                  </p>
                  <p className="text-xs text-red-600 dark:text-red-300 mt-1">
                      Your total views and unique visitors will be set to 0.
                  </p>
              </div>
              <div className="flex gap-3">
                  <button onClick={() => setIsResetModalOpen(false)} className="flex-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold py-3 rounded-xl transition-colors">
                      Cancel
                  </button>
                  <button onClick={resetCounts} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-red-500/20 transition-colors">
                      Yes, Reset
                  </button>
              </div>
          </Modal>

          <div className="md:col-span-7 space-y-6">
            <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white">{pulseData.user_id}'s Dashboard</h3>
                  <button onClick={logout} className="text-red-400 hover:text-red-500 text-xs font-bold">Logout</button>
              </div>
              
              <div className="mb-8 p-8 bg-grid-pattern bg-gray-100 dark:bg-[#0f1925] rounded-xl flex items-center justify-center min-h-[120px] border border-gray-300 dark:border-gray-700 overflow-x-auto">
                <div 
                  className="shadow-md [&>svg]:block" 
                  dangerouslySetInnerHTML={{ __html: previewSvg }} 
                />
              </div>

              <div className="space-y-6">
                
                {/* Themes */}
                <div>
                   <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Preset Themes</label>
                   <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {PRESET_THEMES.map(theme => (
                          <button 
                            key={theme.name} 
                            onClick={() => applyTheme(theme)}
                            className="group relative h-10 w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:scale-105 transition-transform"
                            title={theme.name}
                          >
                             <div className="absolute inset-0 flex">
                                 <div className="w-1/2 h-full" style={{ backgroundColor: theme.lBg }}></div>
                                 <div className="w-1/2 h-full" style={{ backgroundColor: theme.rBg }}></div>
                             </div>
                          </button>
                      ))}
                   </div>
                </div>

                {/* Global Settings */}
                <div className="grid grid-cols-2 gap-4">
                     <Dropdown 
                        label="Metric"
                        options={METRIC_OPTIONS}
                        value={localMetric}
                        onChange={(val) => setLocalMetric(val as any)}
                     />
                     <Dropdown 
                        label="Style"
                        options={STYLE_OPTIONS}
                        value={localStyle}
                        onChange={(val) => setLocalStyle(val as any)}
                     />
                </div>

                {/* Left Side Settings */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                     <div className="flex items-center justify-between mb-3">
                         <span className="text-xs font-bold text-gray-500 uppercase">Left Side</span>
                         <label className="flex items-center gap-2 cursor-pointer">
                            <span className="text-xs text-gray-400">Show</span>
                            <input type="checkbox" checked={renderLeft} onChange={e => setRenderLeft(e.target.checked)} className="accent-anilist-blue"/>
                         </label>
                     </div>
                     
                     <div className={`space-y-3 ${!renderLeft ? 'opacity-50 pointer-events-none' : ''}`}>
                         <div>
                            <label className="block text-xs font-bold text-gray-400 mb-1">Label Text</label>
                            <input type="text" value={localLabel} onChange={e => setLocalLabel(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-sm" placeholder="Label Text" />
                         </div>
                         
                         <div className="grid grid-cols-2 gap-3">
                            <ColorPicker color={leftColor} onChange={setLeftColor} label="BG" />
                            <ColorPicker color={leftTextColor} onChange={setLeftTextColor} label="Text" align="right" />
                         </div>
                         <StyleControls config={leftStyle} setConfig={setLeftStyle} />
                     </div>
                </div>

                {/* Right Side Settings */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                     <div className="flex items-center justify-between mb-3">
                         <span className="text-xs font-bold text-gray-500 uppercase">Right Side</span>
                         <label className="flex items-center gap-2 cursor-pointer">
                            <span className="text-xs text-gray-400">Show</span>
                            <input type="checkbox" checked={renderRight} onChange={e => setRenderRight(e.target.checked)} className="accent-anilist-blue"/>
                         </label>
                     </div>
                     
                     <div className={`space-y-3 ${!renderRight ? 'opacity-50 pointer-events-none' : ''}`}>
                         <div className="grid grid-cols-2 gap-3">
                            <ColorPicker color={rightColor} onChange={setRightColor} label="BG" />
                            <ColorPicker color={rightTextColor} onChange={setRightTextColor} label="Text" align="right" />
                         </div>
                         <StyleControls config={rightStyle} setConfig={setRightStyle} />
                     </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Minimum Digits (001)</label>
                    <input 
                      type="number" 
                      min="0" 
                      max="10" 
                      value={minDigits} 
                      onChange={e => setMinDigits(Math.min(10, Math.max(0, parseInt(e.target.value) || 0)))} 
                      className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2.5 text-sm"
                    />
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

          <div className="md:col-span-5 space-y-6">
             <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-anilist-highlight">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Integration</h3>
              <p className="text-sm text-gray-500 mb-4">Copy into your Anilist "About Me".</p>
              <div className="relative w-full mb-6">
                 <textarea readOnly value={integrationMarkdown} className="w-full h-24 bg-gray-900 text-green-400 font-mono text-xs p-3 rounded-lg border border-gray-800 outline-none resize-none" />
                 <button onClick={() => copyToClipboard(integrationMarkdown, 'markdown')} className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white p-2 rounded transition-colors backdrop-blur-sm">{copiedStates['markdown'] ? <CheckIcon /> : <CopyIcon />}</button>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Your Access Key</h4>
                  <div className="relative w-full">
                    <input readOnly value={pulseData?.access_key || ''} type="text" className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg py-3 pl-3 pr-12 font-mono text-xs text-gray-600 dark:text-gray-400 outline-none" />
                    <button onClick={() => copyToClipboard(pulseData?.access_key || '', 'dashboardKey')} className="absolute top-1/2 -translate-y-1/2 right-2 text-gray-400 hover:text-anilist-blue p-2">{copiedStates['dashboardKey'] ? <CheckIcon /> : <CopyIcon />}</button>
                  </div>
              </div>
            </div>

            <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl shadow-lg border border-red-200 dark:border-red-900/50">
               <h3 className="text-lg font-bold text-red-500 mb-4">Danger Zone</h3>
               <p className="text-xs text-gray-500 mb-4">Once you reset your counts, they cannot be recovered.</p>
               <button onClick={() => setIsResetModalOpen(true)} className="w-full border border-red-300 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 font-bold py-2 rounded-lg text-sm transition-colors">
                  Reset Counts to 0
               </button>
            </div>
          </div>
      </div>
  );
};

// --- MAIN WRAPPER ---

const Pulse = () => {
  const [activeTab, setActiveTab] = useState<'dynamic' | 'static'>('dynamic');

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
       
       <div className="flex items-center justify-center mb-8">
           <div className="bg-white dark:bg-anilist-gray p-1 rounded-xl shadow-lg border border-gray-200 dark:border-anilist-highlight inline-flex">
                <button 
                  onClick={() => setActiveTab('dynamic')}
                  className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'dynamic' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-anilist-dark'}`}
                >
                    <ActivityIcon />
                    Dynamic Pulse
                </button>
                <button 
                  onClick={() => setActiveTab('static')}
                  className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'static' ? 'bg-anilist-blue text-white shadow-md' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-anilist-dark'}`}
                >
                    <MinusIcon />
                    Static Pulse
                </button>
           </div>
       </div>

       {activeTab === 'dynamic' ? <DynamicPulse /> : <StaticPulse />}
    </div>
  );
};

export default Pulse;