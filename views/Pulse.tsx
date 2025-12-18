
import React, { useState, useEffect, useMemo } from 'react';
import { supabase, PulseData, mapRowToPulseData, DB_Pulse, TextStyleConfig } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg } from '../services/badge';
import { analyzeAura } from '../services/gemini';
import { useApp } from '../context/AppContext';
import { CheckIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, ActivityIcon, MinusIcon, CopyIcon } from '../components/Icons';
import CustomSelect from '../components/CustomSelect';
import Dropdown from '../components/Dropdown';
import ColorPicker from '../components/ColorPicker';

type PulseTab = 'design' | 'studio' | 'privacy' | 'stats';
type SelectionView = 'picking' | 'dynamic-auth' | 'studio';

const FONT_OPTIONS = [
  { label: 'Verdana', value: 'Verdana' },
  { label: 'Orbitron', value: "'Orbitron', sans-serif" },
  { label: 'Bangers', value: "'Bangers', system-ui" },
  { label: 'Chewy', value: "'Chewy', system-ui" },
  { label: 'VT323', value: "'VT323', monospace" },
  { label: 'Press Start 2P', value: "'Press Start 2P', cursive" },
  { label: 'Cinzel', value: "'Cinzel', serif" },
  { label: 'Rye', value: "'Rye', serif" },
  { label: 'Lobster', value: "'Lobster', cursive" },
  { label: 'Dancing Script', value: "'Dancing Script', cursive" },
  { label: 'Courier New', value: "'Courier New', Courier, monospace" }
];

const StyleControls = ({ config, setConfig }: { config: TextStyleConfig, setConfig: React.Dispatch<React.SetStateAction<TextStyleConfig>> }) => (
    <div className="flex flex-col gap-2">
        <CustomSelect options={FONT_OPTIONS} value={config.fontFamily} onChange={(val) => setConfig({ ...config, fontFamily: val })} />
        <div className="flex bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
            {[ {Icon: BoldIcon, field: 'isBold'}, {Icon: ItalicIcon, field: 'isItalic'}, {Icon: UnderlineIcon, field: 'isUnderline'}, {Icon: StrikethroughIcon, field: 'isStrikethrough'} ].map((btn, idx) => (
                <button key={idx} onClick={() => setConfig({ ...config, [btn.field]: !config[btn.field as keyof TextStyleConfig] })} className={`flex-1 p-1.5 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors ${idx > 0 ? 'border-l border-gray-200 dark:border-gray-700' : ''} ${config[btn.field as keyof TextStyleConfig] ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><btn.Icon /></button>
            ))}
        </div>
    </div>
);

const Pulse = () => {
  const { currentUser, isLoadingUser, showToast, loginAsAnonymous } = useApp();
  const [view, setView] = useState<SelectionView>('picking');
  const [activeTab, setActiveTab] = useState<PulseTab>('design');
  const [previewEnv, setPreviewEnv] = useState<'light' | 'dark'>('dark');
  
  // Selection/Auth States
  const [authMode, setAuthMode] = useState<'login' | 'create'>('login');
  const [usernameInput, setUsernameInput] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const [pulseData, setPulseData] = useState<PulseData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingPulse, setIsLoadingPulse] = useState(false);

  // Editor States
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic' | 'gold'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');
  const [localMetric, setLocalMetric] = useState<'views' | 'visitors' | 'carousel'>('views');
  const [privacyMode, setPrivacyMode] = useState<'public' | 'unique' | 'ghost'>('unique');
  const [leftColor, setLeftColor] = useState('#555555');
  const [rightColor, setRightColor] = useState('#3db4f2');
  const [leftTextColor, setLeftTextColor] = useState('#ffffff');
  const [rightTextColor, setRightTextColor] = useState('#ffffff');
  const [leftStyle, setLeftStyle] = useState<TextStyleConfig>({ fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false });
  const [rightStyle, setRightStyle] = useState<TextStyleConfig>({ fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false });

  // Achievements - Locked for anonymous
  const isLegend = currentUser && !('isAnonymous' in currentUser) && (currentUser?.statistics?.anime?.minutesWatched || 0) > 100000;
  const isReader = currentUser && !('isAnonymous' in currentUser) && (currentUser?.statistics?.manga?.chaptersRead || 0) > 1000;

  useEffect(() => {
    if (currentUser) {
        setView('studio');
        loadPulseData(currentUser.name);
    }
  }, [currentUser]);

  const loadPulseData = async (user: string) => {
    setIsLoadingPulse(true);
    try {
        const { data } = await supabase.from('pulses').select('*').eq('username', user).single();
        if (data) {
            const m = mapRowToPulseData(data as DB_Pulse);
            setPulseData(m);
            const s = m.settings;
            setLocalStyle(s.style as any || 'flat');
            setLocalLabel(s.label || 'Profile Views');
            setLocalMetric(s.displayMetric || 'views');
            setLeftColor(s.leftColor || '#555555');
            setRightColor(s.rightColor || '#3db4f2');
            setLeftTextColor(s.leftTextColor || '#ffffff');
            setRightTextColor(s.rightTextColor || '#ffffff');
            setLeftStyle(s.leftStyle);
            setRightStyle(s.rightStyle);
            setPrivacyMode(s.privacyMode || 'unique');
        }
    } catch (e) {
        console.error("Pulse data load error:", e);
    } finally {
        setIsLoadingPulse(false);
    }
  };

  const handleCreateUsername = async () => {
      if (!usernameInput.trim()) return;
      setIsSubmitting(true);
      try {
          const { data: existing } = await supabase.from('pulses').select('username').eq('username', usernameInput).single();
          if (existing) {
              showToast("Username already taken", "error");
          } else {
              const accessKey = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
              const { error } = await supabase.from('pulses').insert({
                  username: usernameInput,
                  access_key: accessKey,
                  view_count: 0,
                  unique_count: 0,
                  label: 'Profile Pulse',
                  display_metric: 'views',
                  style: 'flat'
              });
              if (error) throw error;
              setNewKey(accessKey);
              showToast("Username created! Copy your access key.", "success");
          }
      } catch (err) {
          showToast("Failed to create username", "error");
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleAccessKeyLogin = async () => {
    if (!usernameInput.trim() || !keyInput.trim()) return;
    setIsSubmitting(true);
    try {
        const { data, error } = await supabase.from('pulses').select('*').eq('username', usernameInput).eq('access_key', keyInput).single();
        if (data) {
            localStorage.setItem('pulse_access_user', usernameInput);
            localStorage.setItem('pulse_access_key', keyInput);
            window.location.reload(); // AppContext will pick it up (would ideally update state but reload is robust)
        } else {
            showToast("Invalid username or key", "error");
        }
    } catch (err) {
        showToast("Login failed", "error");
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleMagicAura = async () => {
    if (!currentUser) return;
    setIsAnalyzing(true);
    try {
        const aura = await analyzeAura(currentUser.avatar.large);
        if (aura) {
            setLeftColor(aura.lBg); setRightColor(aura.rBg);
            setLeftTextColor(aura.lTxt); setRightTextColor(aura.rTxt);
            setLeftStyle(p => ({ ...p, fontFamily: aura.fontFamily }));
            setRightStyle(p => ({ ...p, fontFamily: aura.fontFamily }));
            setLocalStyle(aura.style as any);
            showToast(`AI Aura Applied: ${aura.vibeDescription}`, 'success');
        }
    } catch (e) {
        showToast("AI Aura analysis failed", "error");
    } finally {
        setIsAnalyzing(false);
    }
  };

  const previewSvg = useMemo(() => {
      try {
          return generateBadgeSvg({
              label: localLabel,
              count: pulseData?.view_count || 0,
              secondaryCount: pulseData?.unique_count || 0,
              isCarousel: localMetric === 'carousel',
              style: localStyle as any,
              leftColor, rightColor, leftTextColor, rightTextColor,
              minDigits: 0, leftStyle, rightStyle,
              renderLeft: true, renderRight: true, standalone: true
          }).replace('<?xml version="1.0" encoding="UTF-8"?>', '');
      } catch (err) {
          return `<svg width="100" height="20"><rect width="100" height="20" fill="#f00"/><text y="14" x="5" fill="#fff" font-size="10">Preview Error</text></svg>`;
      }
  }, [localLabel, pulseData, localMetric, localStyle, leftColor, rightColor, leftTextColor, rightTextColor, leftStyle, rightStyle]);

  const carouselSelectionBadge = useMemo(() => {
      return generateBadgeSvg({
          label: 'Dynamic Pulse', count: 1337, secondaryCount: 42,
          isCarousel: true, style: 'flat', leftColor: '#555', rightColor: '#3db4f2',
          leftTextColor: '#fff', rightTextColor: '#fff', minDigits: 0,
          leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false },
          rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
          renderLeft: true, renderRight: true, standalone: false
      });
  }, []);

  const staticSelectionBadge = useMemo(() => {
      return generateBadgeSvg({
          label: 'Static Label', count: 'Offline', 
          isCarousel: false, style: 'flat', leftColor: '#555', rightColor: '#bcbedc',
          leftTextColor: '#fff', rightTextColor: '#0b1622', minDigits: 0,
          leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false },
          rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false },
          renderLeft: true, renderRight: true, standalone: false
      });
  }, []);

  if (isLoadingUser || isLoadingPulse) {
      return (
        <div className="flex-1 min-h-[60vh] flex flex-col items-center justify-center p-6 gap-4 bg-anilist-dark text-white">
            <div className="w-10 h-10 border-4 border-anilist-blue border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest animate-pulse">Syncing Pulse...</p>
        </div>
      );
  }

  // View 1: Selection Screen
  if (view === 'picking') {
      return (
          <div className="flex-1 flex flex-col items-center py-16 px-6 bg-anilist-dark overflow-y-auto">
              <div className="max-w-4xl w-full text-center">
                  <h2 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-tight mb-4">Choose Your Pulse</h2>
                  <p className="text-gray-400 mb-12 max-w-lg mx-auto">Select how you want to track your profile. Connect with live stats or keep it simple with a custom label.</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Static Section */}
                      <div className="bg-anilist-gray border border-anilist-highlight rounded-3xl p-8 flex flex-col items-center text-center group hover:border-gray-500 transition-all">
                          <div className="w-16 h-16 bg-anilist-dark rounded-2xl flex items-center justify-center text-gray-500 mb-6 group-hover:scale-110 transition-transform">
                              <MinusIcon />
                          </div>
                          <h3 className="text-xl font-bold text-white mb-3 uppercase tracking-wide">Static Pulse</h3>
                          <p className="text-sm text-gray-500 mb-8 leading-relaxed">A fixed, non-updating badge for status messages, labels, or simple decorative elements on your profile.</p>
                          <div className="mb-8 scale-125 opacity-80" dangerouslySetInnerHTML={{ __html: staticSelectionBadge }} />
                          <button 
                            onClick={loginAsAnonymous}
                            className="mt-auto w-full bg-white/5 border-2 border-white/10 text-gray-300 px-6 py-3 rounded-xl font-bold uppercase text-xs tracking-widest hover:bg-white/10 transition-all"
                          >
                              Configure Label
                          </button>
                      </div>

                      {/* Dynamic Section */}
                      <div className="bg-anilist-gray border border-anilist-blue/30 rounded-3xl p-8 flex flex-col items-center text-center group hover:border-anilist-blue transition-all relative overflow-hidden shadow-[0_0_40px_rgba(61,180,242,0.1)]">
                          <div className="w-16 h-16 bg-anilist-blue/10 rounded-2xl flex items-center justify-center text-anilist-blue mb-6 group-hover:scale-110 transition-transform">
                              <ActivityIcon />
                          </div>
                          <h3 className="text-xl font-bold text-white mb-3 uppercase tracking-wide">Dynamic Pulse</h3>
                          <p className="text-sm text-gray-400 mb-8 leading-relaxed">A live hit counter that tracks unique visits and page views. Unlocks prestige styles and AI theme analysis.</p>
                          <div className="mb-8 scale-150 drop-shadow-[0_0_10px_rgba(61,180,242,0.5)]" dangerouslySetInnerHTML={{ __html: carouselSelectionBadge }} />
                          <button 
                            onClick={() => setView('dynamic-auth')}
                            className="mt-auto w-full bg-anilist-blue text-white px-6 py-3 rounded-xl font-bold uppercase text-xs tracking-widest shadow-lg hover:scale-105 transition-all"
                          >
                              Connect Live Tracker
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  // View 2: Dynamic Auth
  if (view === 'dynamic-auth') {
      return (
          <div className="flex-1 flex flex-col items-center py-16 px-6 bg-anilist-dark">
              <div className="max-w-md w-full bg-anilist-gray border border-anilist-highlight p-8 rounded-3xl shadow-2xl relative">
                  <button onClick={() => setView('picking')} className="absolute top-6 left-6 text-gray-500 hover:text-white transition-colors">← Back</button>
                  <div className="text-center mt-6">
                      <div className="w-14 h-14 bg-anilist-blue/10 text-anilist-blue rounded-2xl flex items-center justify-center mx-auto mb-6"><ActivityIcon /></div>
                      <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Initialize Pulse</h3>
                      <p className="text-sm text-gray-500 mb-8">Choose your connection method below.</p>
                  </div>

                  {newKey ? (
                      <div className="bg-green-500/10 border border-green-500/30 p-6 rounded-2xl text-center">
                          <span className="text-[10px] font-black uppercase text-green-500 block mb-4 tracking-widest">User Registered!</span>
                          <p className="text-xs text-gray-300 mb-4">Copy this access key to login later. We don't store passwords!</p>
                          <div className="bg-black/40 p-3 rounded-lg flex items-center justify-between gap-3 font-mono text-[10px] text-anilist-blue border border-white/5 break-all">
                              {newKey}
                              <button onClick={() => { navigator.clipboard.writeText(newKey); showToast('Copied!', 'success'); }} className="text-white hover:scale-110"><CopyIcon /></button>
                          </div>
                          <button onClick={() => { setAuthMode('login'); setNewKey(null); }} className="mt-6 w-full bg-anilist-blue text-white py-3 rounded-xl font-bold uppercase text-xs">Continue to Login</button>
                      </div>
                  ) : (
                      <div className="space-y-6">
                          <a href={ANILIST_AUTH_URL} className="w-full bg-[#3db4f2] text-white flex items-center justify-center gap-3 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg hover:scale-105 transition-all">
                              Login with Anilist
                          </a>
                          
                          <div className="flex items-center gap-4 py-2">
                              <div className="h-px bg-anilist-highlight flex-grow"></div>
                              <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest">or standalone</span>
                              <div className="h-px bg-anilist-highlight flex-grow"></div>
                          </div>

                          <div className="flex gap-2 p-1 bg-anilist-dark rounded-xl mb-4 border border-anilist-highlight">
                              <button onClick={() => setAuthMode('login')} className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${authMode === 'login' ? 'bg-anilist-highlight text-anilist-blue' : 'text-gray-500'}`}>Use Key</button>
                              <button onClick={() => setAuthMode('create')} className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${authMode === 'create' ? 'bg-anilist-highlight text-anilist-blue' : 'text-gray-500'}`}>New User</button>
                          </div>

                          <div className="space-y-4 animate-fade-in">
                              <input 
                                type="text" 
                                placeholder="Desired Username" 
                                value={usernameInput}
                                onChange={e => setUsernameInput(e.target.value)}
                                className="w-full bg-anilist-dark border border-anilist-highlight focus:border-anilist-blue rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition-all" 
                              />
                              {authMode === 'login' && (
                                <input 
                                  type="password" 
                                  placeholder="Access Key" 
                                  value={keyInput}
                                  onChange={e => setKeyInput(e.target.value)}
                                  className="w-full bg-anilist-dark border border-anilist-highlight focus:border-anilist-blue rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition-all" 
                                />
                              )}
                              <button 
                                onClick={authMode === 'create' ? handleCreateUsername : handleAccessKeyLogin}
                                disabled={isSubmitting}
                                className="w-full bg-white/5 hover:bg-white/10 border-2 border-white/10 text-white py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest transition-all disabled:opacity-50"
                              >
                                  {isSubmitting ? '...' : authMode === 'create' ? 'Create Account' : 'Verify Access'}
                              </button>
                          </div>
                      </div>
                  )}
              </div>
          </div>
      );
  }

  // View 3: Studio
  return (
    <div className="w-full pb-20 animate-fade-in bg-anilist-light-bg dark:bg-anilist-dark min-h-screen">
        <div className="sticky top-[73px] z-40 border-b border-gray-200 dark:border-anilist-highlight py-4 px-4 transition-all shadow-md flex flex-col items-center gap-3" style={{ backgroundColor: previewEnv === 'dark' ? '#0b1622' : '#edf1f5' }}>
            <div className="flex items-center gap-2">
                <button onClick={() => setPreviewEnv('light')} className={`px-2.5 py-1 rounded-full text-[9px] font-black tracking-widest transition-all ${previewEnv === 'light' ? 'bg-anilist-blue text-white shadow-sm' : 'bg-gray-200 dark:bg-gray-800 text-gray-500 opacity-50'}`}>LIGHT</button>
                <button onClick={() => setPreviewEnv('dark')} className={`px-2.5 py-1 rounded-full text-[9px] font-black tracking-widest transition-all ${previewEnv === 'dark' ? 'bg-anilist-blue text-white shadow-sm' : 'bg-gray-200 dark:bg-gray-800 text-gray-500 opacity-50'}`}>DARK</button>
            </div>
            <div className="drop-shadow-lg scale-125 sm:scale-150 py-2 transition-transform" dangerouslySetInnerHTML={{ __html: previewSvg }} />
            {currentUser && 'isAnonymous' in currentUser && (
                <span className="text-[8px] font-black bg-yellow-500/10 text-yellow-600 px-2 py-0.5 rounded-full uppercase border border-yellow-500/20 tracking-wider">Static Label Mode</span>
            )}
        </div>

        <div className="max-w-6xl mx-auto p-4 sm:p-6 mt-4">
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar">
                {(['design', 'studio', 'privacy', 'stats'] as PulseTab[]).map(t => (
                    <button key={t} onClick={() => setActiveTab(t)} className={`px-5 py-2.5 rounded-xl font-black uppercase text-[10px] tracking-wider transition-all whitespace-nowrap ${activeTab === t ? 'bg-anilist-blue text-white shadow-md' : 'bg-white dark:bg-anilist-gray text-gray-400 hover:text-gray-600'}`}>{t}</button>
                ))}
            </div>

            {activeTab === 'design' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8">
                    <div className="lg:col-span-8 space-y-5 sm:space-y-8">
                        <div className="bg-white dark:bg-anilist-gray p-5 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-gray-100 dark:border-anilist-highlight shadow-xl relative overflow-hidden">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-10">
                                <h3 className="text-lg font-black uppercase tracking-tighter text-gray-800 dark:text-white flex items-center gap-2">
                                    <div className="w-1 h-5 bg-anilist-blue rounded-full"></div>
                                    Configuration
                                </h3>
                                <button onClick={handleMagicAura} disabled={isAnalyzing} className="w-full sm:w-auto bg-gradient-to-br from-purple-600 to-anilist-blue text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider shadow hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                                    {isAnalyzing ? '...' : '✨ AI Aura'}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                                <Dropdown label="Metric" options={[{label:'Page Views',value:'views'},{label:'Visitors',value:'visitors'},{label:'Carousel',value:'carousel'}]} value={localMetric} onChange={v => setLocalMetric(v as any)} />
                                <Dropdown label="Aura" options={[{label:'Minimal',value:'flat'},{label:'Glossy',value:'plastic'},...(isLegend ? [{label:'✨ Gold', value:'gold'}] : [])]} value={localStyle} onChange={v => setLocalStyle(v as any)} />
                            </div>

                            <div className="space-y-6">
                                <div className="bg-gray-50/50 dark:bg-anilist-dark/50 p-4 sm:p-6 rounded-xl border border-gray-100 dark:border-gray-800">
                                    <span className="text-[9px] font-black uppercase text-gray-400 block mb-4 tracking-widest">Colors</span>
                                    <div className="grid grid-cols-2 gap-3 sm:gap-6">
                                        <ColorPicker label="Left BG" color={leftColor} onChange={setLeftColor} />
                                        <ColorPicker label="Right BG" color={rightColor} onChange={setRightColor} />
                                        <ColorPicker label="Left Txt" color={leftTextColor} onChange={setLeftTextColor} />
                                        <ColorPicker label="Right Txt" color={rightTextColor} onChange={setRightTextColor} />
                                    </div>
                                </div>
                                <div className="bg-gray-50/50 dark:bg-anilist-dark/50 p-4 sm:p-6 rounded-xl border border-gray-100 dark:border-gray-800">
                                    <span className="text-[9px] font-black uppercase text-gray-400 block mb-4 tracking-widest">Typography</span>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div className="space-y-3">
                                            <label className="text-[9px] font-bold text-gray-500 uppercase">Label Style</label>
                                            <StyleControls config={leftStyle} setConfig={setLeftStyle} />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-[9px] font-bold text-gray-500 uppercase">Value Style</label>
                                            <StyleControls config={rightStyle} setConfig={setRightStyle} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="lg:col-span-4 space-y-5 sm:space-y-8">
                        <div className="bg-white dark:bg-anilist-gray p-5 sm:p-6 rounded-2xl border border-gray-100 dark:border-anilist-highlight shadow-lg">
                            <h4 className="font-black uppercase text-[9px] tracking-widest text-gray-400 mb-4">Account Status</h4>
                            <div className="space-y-3">
                                <div className={`p-4 rounded-xl border flex items-center justify-between transition-all ${isLegend ? 'border-yellow-500/50 bg-yellow-500/5 text-yellow-600' : 'opacity-40 border-gray-100 dark:border-gray-800'}`}>
                                    <div className="flex flex-col">
                                        <span className="text-xs font-black uppercase">Gold Prestige</span>
                                        <span className="text-[8px] uppercase font-bold text-gray-500">{isLegend ? 'UNLOCKED' : '100k Mins'}</span>
                                    </div>
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${isLegend ? 'bg-yellow-500 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}>
                                        {isLegend ? <CheckIcon /> : '🔒'}
                                    </div>
                                </div>
                            </div>
                            {currentUser && 'isAnonymous' in currentUser && (
                                <p className="mt-4 text-[9px] text-gray-500 italic text-center">Static labels don't track stats.</p>
                            )}
                        </div>
                        {currentUser && !('isAnonymous' in currentUser) && (
                            <div className="animate-fade-in">{pulseData?.view_history && <div className="bg-white dark:bg-anilist-gray p-5 rounded-2xl border border-gray-200 dark:border-anilist-highlight">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="font-bold text-sm flex items-center gap-2 text-gray-800 dark:text-white"><ActivityIcon /> Trend</h3>
                                </div>
                                <div className="h-24 bg-anilist-dark/20 rounded flex items-center justify-center text-[10px] uppercase font-black text-gray-600 tracking-widest">Active Data Stream</div>
                            </div>}</div>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'studio' && (
                <div className="bg-white dark:bg-anilist-gray p-6 sm:p-10 rounded-2xl border border-gray-100 dark:border-anilist-highlight shadow-xl animate-fade-in">
                    <h3 className="text-xl font-black mb-2 uppercase tracking-tighter text-gray-800 dark:text-white">Layout Studio</h3>
                    <p className="text-xs text-gray-500 mb-8 leading-relaxed">Copy this markdown block into your bio to show your pulse.</p>
                    <div className="space-y-4">
                        <div className="relative">
                            <textarea readOnly value={`<center>\n| Pulse | Anilist Profile |\n| --- | --- |\n| ![](${window.location.origin}/api/pulse/${currentUser?.name}.svg) | [${currentUser?.name}](https://anilist.co/user/${currentUser?.name}) |\n</center>`} className="w-full h-32 bg-gray-900 text-blue-400 font-mono text-[10px] p-4 rounded-xl outline-none resize-none border-2 border-gray-800" />
                            <button onClick={() => { navigator.clipboard.writeText(`<center>\n| Pulse | Anilist Profile |\n| --- | --- |\n| ![](${window.location.origin}/api/pulse/${currentUser?.name}.svg) | [${currentUser?.name}](https://anilist.co/user/${currentUser?.name}) |\n</center>`); showToast('Copied!', 'success'); }} className="absolute bottom-3 right-3 bg-anilist-blue text-white px-3 py-1.5 rounded-lg text-[9px] font-black uppercase shadow-lg active:scale-90 transition-all">Copy</button>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'privacy' && (
                <div className="bg-white dark:bg-anilist-gray p-6 sm:p-10 rounded-2xl border border-gray-100 dark:border-anilist-highlight shadow-xl animate-fade-in">
                    <h3 className="text-xl font-black mb-2 uppercase tracking-tighter text-gray-800 dark:text-white">Privacy</h3>
                    <p className="text-xs text-gray-500 mb-8">We never store personal data. Choose your mode.</p>
                    <div className="grid grid-cols-1 gap-4">
                        {[
                            { id: 'public', title: 'Vanity Mode', desc: 'Increments on every load.', icon: '🚀' },
                            { id: 'unique', title: 'Privacy Sync', desc: 'Repeat visits are filtered.', icon: '🛡️' },
                            { id: 'ghost', title: 'Ghost Mode', desc: 'Counter is static.', icon: '👻' }
                        ].map(m => (
                            <button key={m.id} onClick={() => setPrivacyMode(m.id as any)} className={`p-5 rounded-xl text-left border-2 transition-all relative ${privacyMode === m.id ? 'border-anilist-blue bg-anilist-blue/5 shadow-sm translate-y-[-2px]' : 'border-gray-100 dark:border-gray-800 hover:border-gray-200'}`}>
                                <div className="flex items-center gap-3 mb-2">
                                    <span className="text-xl">{m.icon}</span>
                                    <span className={`font-black text-sm uppercase tracking-tight ${privacyMode === m.id ? 'text-anilist-blue' : 'text-gray-800 dark:text-white'}`}>{m.title}</span>
                                </div>
                                <p className="text-[10px] text-gray-500 leading-relaxed">{m.desc}</p>
                                {privacyMode === m.id && (
                                    <div className="absolute top-4 right-4 text-anilist-blue scale-90"><CheckIcon /></div>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};

export default Pulse;
