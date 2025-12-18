
import React, { useState, useEffect, useMemo } from 'react';
import { supabase, PulseData, mapRowToPulseData, DB_Pulse, TextStyleConfig } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg } from '../services/badge';
import { analyzeAura } from '../services/gemini';
import { useApp } from '../context/AppContext';
import { CheckIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, ActivityIcon } from '../components/Icons';
import CustomSelect from '../components/CustomSelect';
import Dropdown from '../components/Dropdown';
import ColorPicker from '../components/ColorPicker';

type PulseTab = 'design' | 'studio' | 'privacy' | 'stats';

const FONT_OPTIONS = [
  { label: 'Verdana (Clean)', value: 'Verdana' },
  { label: 'Orbitron (Sci-Fi)', value: "'Orbitron', sans-serif" },
  { label: 'Bangers (Comic)', value: "'Bangers', system-ui" },
  { label: 'Chewy (Playful)', value: "'Chewy', system-ui" },
  { label: 'VT323 (Pixel)', value: "'VT323', monospace" },
  { label: 'Press Start 2P (Retro)', value: "'Press Start 2P', cursive" },
  { label: 'Cinzel (Royal)', value: "'Cinzel', serif" },
  { label: 'Rye (Western)', value: "'Rye', serif" },
  { label: 'Lobster (Fancy)', value: "'Lobster', cursive" },
  { label: 'Dancing Script (Elegant)', value: "'Dancing Script', cursive" },
  { label: 'Courier New (Code)', value: "'Courier New', Courier, monospace" }
];

const StyleControls = ({ config, setConfig }: { config: TextStyleConfig, setConfig: React.Dispatch<React.SetStateAction<TextStyleConfig>> }) => (
    <div className="flex flex-col gap-3">
        <CustomSelect options={FONT_OPTIONS} value={config.fontFamily} onChange={(val) => setConfig({ ...config, fontFamily: val })} />
        <div className="flex bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
            {[ {Icon: BoldIcon, field: 'isBold'}, {Icon: ItalicIcon, field: 'isItalic'}, {Icon: UnderlineIcon, field: 'isUnderline'}, {Icon: StrikethroughIcon, field: 'isStrikethrough'} ].map((btn, idx) => (
                <button key={idx} onClick={() => setConfig({ ...config, [btn.field]: !config[btn.field as keyof TextStyleConfig] })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors ${idx > 0 ? 'border-l border-gray-200 dark:border-gray-700' : ''} ${config[btn.field as keyof TextStyleConfig] ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><btn.Icon /></button>
            ))}
        </div>
    </div>
);

const Pulse = () => {
  const { currentUser, isLoadingUser, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<PulseTab>('design');
  const [previewEnv, setPreviewEnv] = useState<'light' | 'dark'>('dark');
  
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

  // Achievements
  const isLegend = (currentUser?.statistics?.anime?.minutesWatched || 0) > 100000;
  const isReader = (currentUser?.statistics?.manga?.chaptersRead || 0) > 1000;

  useEffect(() => {
    if (currentUser && !pulseData && !isLoadingPulse) {
        loadPulseData(currentUser.name);
    }
  }, [currentUser]);

  const loadPulseData = async (user: string) => {
    setIsLoadingPulse(true);
    try {
        const { data, error } = await supabase.from('pulses').select('*').eq('username', user).single();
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
        } else if (error && error.code !== 'PGRST116') {
             console.error("Supabase error:", error);
        }
    } catch (e) {
        console.error("Pulse data load error:", e);
    } finally {
        setIsLoadingPulse(false);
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

  const renderTrend = () => {
      const history = pulseData?.view_history || [10, 5, 8, 12, 19, 3, 7];
      const max = Math.max(...history, 1);
      const points = history.map((v, i) => `${(i * 100) / 6},${100 - (v * 90) / max}`).join(' ');
      return (
          <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight">
              <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold flex items-center gap-2"><ActivityIcon /> Pulse Check</h3>
                  <span className="text-[10px] uppercase font-black text-gray-400">Last 7 Days</span>
              </div>
              <svg viewBox="0 -10 100 120" className="w-full h-32 overflow-visible">
                  <polyline points={points} fill="none" stroke="#3db4f2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  {history.map((v, i) => (
                      <circle key={i} cx={(i * 100) / 6} cy={100 - (v * 90) / max} r="3" fill="#3db4f2" />
                  ))}
              </svg>
          </div>
      );
  };

  // 1. Initial Auth Loading State
  if (isLoadingUser) {
      return (
        <div className="flex-1 min-h-[60vh] flex flex-col items-center justify-center p-6 gap-4 bg-anilist-dark">
            <div className="w-12 h-12 border-4 border-anilist-blue border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest animate-pulse">Authenticating...</p>
        </div>
      );
  }

  // 2. Not Logged In Fallback
  if (!currentUser) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 text-center bg-anilist-dark">
            <div className="w-20 h-20 bg-anilist-highlight rounded-3xl flex items-center justify-center text-anilist-blue text-4xl mb-8 animate-bounce">P</div>
            <h2 className="text-3xl font-black mb-4 text-white uppercase tracking-tight">Pulse Studio Locked</h2>
            <p className="text-gray-400 mb-10 max-w-sm leading-relaxed">Connect your Anilist account to manage your hit counter, unlock legendary themes, and track your profile growth.</p>
            <a href={ANILIST_AUTH_URL} className="bg-anilist-blue hover:bg-blue-400 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest shadow-[0_0_20px_rgba(61,180,242,0.4)] transition-all transform hover:scale-105">
                Login with Anilist
            </a>
            <p className="mt-8 text-[10px] text-gray-600 uppercase font-bold">Privacy First • No Password Required</p>
        </div>
      );
  }

  // 3. Authenticated - Main Dashboard
  return (
    <div className="w-full pb-20 animate-fade-in bg-anilist-light-bg dark:bg-anilist-dark min-h-screen">
        <div className="sticky top-[73px] z-40 border-b border-gray-200 dark:border-anilist-highlight py-8 px-6 transition-all shadow-xl flex flex-col items-center gap-6" style={{ backgroundColor: previewEnv === 'dark' ? '#0b1622' : '#edf1f5' }}>
            <div className="flex items-center gap-4">
                <button onClick={() => setPreviewEnv('light')} className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest transition-all ${previewEnv === 'light' ? 'bg-anilist-blue text-white scale-110 shadow-lg' : 'bg-gray-200 dark:bg-gray-800 text-gray-500 opacity-50'}`}>LIGHT MODE</button>
                <button onClick={() => setPreviewEnv('dark')} className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest transition-all ${previewEnv === 'dark' ? 'bg-anilist-blue text-white scale-110 shadow-lg' : 'bg-gray-200 dark:bg-gray-800 text-gray-500 opacity-50'}`}>DARK MODE</button>
            </div>
            <div className="drop-shadow-[0_10px_15px_rgba(0,0,0,0.2)] scale-[1.7] py-6 transition-transform" dangerouslySetInnerHTML={{ __html: previewSvg }} />
        </div>

        <div className="max-w-6xl mx-auto p-6 mt-12">
            <div className="flex gap-3 mb-10 overflow-x-auto pb-4 no-scrollbar">
                {(['design', 'studio', 'privacy', 'stats'] as PulseTab[]).map(t => (
                    <button key={t} onClick={() => setActiveTab(t)} className={`px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all whitespace-nowrap ${activeTab === t ? 'bg-anilist-blue text-white shadow-xl translate-y-[-2px]' : 'bg-white dark:bg-anilist-gray text-gray-400 hover:text-gray-600 hover:bg-gray-50 dark:hover:bg-anilist-highlight'}`}>{t}</button>
                ))}
            </div>

            {activeTab === 'design' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-8 space-y-8">
                        <div className="bg-white dark:bg-anilist-gray p-8 rounded-[2rem] border border-gray-100 dark:border-anilist-highlight shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-6">
                                <button onClick={handleMagicAura} disabled={isAnalyzing} className="bg-gradient-to-br from-purple-600 to-anilist-blue text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-tighter shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2">
                                    {isAnalyzing ? 'Magic in Progress...' : '✨ AI Magic Aura'}
                                </button>
                            </div>
                            <div className="mb-10">
                                <h3 className="text-xl font-black uppercase tracking-tighter mb-6 text-gray-800 dark:text-white flex items-center gap-3">
                                    <div className="w-1 h-6 bg-anilist-blue rounded-full"></div>
                                    Badge Configuration
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <Dropdown label="Primary Metric" options={[{label:'Page Views',value:'views'},{label:'Unique Visitors',value:'visitors'},{label:'Smart Carousel (Both)',value:'carousel'}]} value={localMetric} onChange={v => setLocalMetric(v as any)} />
                                    <Dropdown label="Aura Style" options={[{label:'Flat Minimal',value:'flat'},{label:'Glossy Plastic',value:'plastic'},...(isLegend ? [{label:'✨ Legendary Gold', value:'gold'}] : [])]} value={localStyle} onChange={v => setLocalStyle(v as any)} />
                                </div>
                            </div>
                            <div className="space-y-8">
                                <div className="bg-gray-50/50 dark:bg-anilist-dark/50 p-8 rounded-[1.5rem] border border-gray-100 dark:border-gray-800">
                                    <span className="text-[10px] font-black uppercase text-gray-400 block mb-6 tracking-widest">Color Palette</span>
                                    <div className="grid grid-cols-2 gap-6">
                                        <ColorPicker label="Left Wing" color={leftColor} onChange={setLeftColor} />
                                        <ColorPicker label="Right Wing" color={rightColor} onChange={setRightColor} />
                                        <ColorPicker label="Left Text" color={leftTextColor} onChange={setLeftTextColor} />
                                        <ColorPicker label="Right Text" color={rightTextColor} onChange={setRightTextColor} />
                                    </div>
                                </div>
                                <div className="bg-gray-50/50 dark:bg-anilist-dark/50 p-8 rounded-[1.5rem] border border-gray-100 dark:border-gray-800">
                                    <span className="text-[10px] font-black uppercase text-gray-400 block mb-6 tracking-widest">Typography</span>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-bold text-gray-500 uppercase">Label Font</label>
                                            <StyleControls config={leftStyle} setConfig={setLeftStyle} />
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-bold text-gray-500 uppercase">Value Font</label>
                                            <StyleControls config={rightStyle} setConfig={setRightStyle} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="lg:col-span-4 space-y-8">
                        <div className="bg-white dark:bg-anilist-gray p-8 rounded-[2rem] border border-gray-100 dark:border-anilist-highlight shadow-xl">
                            <h4 className="font-black uppercase text-[10px] tracking-widest text-gray-400 mb-6">Achievement Progress</h4>
                            <div className="space-y-4">
                                <div className={`p-6 rounded-2xl border-2 flex items-center justify-between transition-all ${isLegend ? 'border-yellow-500/50 bg-yellow-500/5 text-yellow-600' : 'opacity-40 border-gray-100 dark:border-gray-800'}`}>
                                    <div>
                                        <span className="text-sm font-black block uppercase">Gold Prestige</span>
                                        <span className="text-[9px] uppercase font-bold">{isLegend ? 'UNLOCKED' : '100k Mins REQ'}</span>
                                    </div>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isLegend ? 'bg-yellow-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'}`}>
                                        {isLegend ? <CheckIcon /> : '🔒'}
                                    </div>
                                </div>
                                <div className={`p-6 rounded-2xl border-2 flex items-center justify-between transition-all ${isReader ? 'border-blue-500/50 bg-blue-500/5 text-blue-600' : 'opacity-40 border-gray-100 dark:border-gray-800'}`}>
                                    <div>
                                        <span className="text-sm font-black block uppercase">Legendary Reader</span>
                                        <span className="text-[9px] uppercase font-bold">{isReader ? 'UNLOCKED' : '1k Chaps REQ'}</span>
                                    </div>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isReader ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'}`}>
                                        {isReader ? <CheckIcon /> : '🔒'}
                                    </div>
                                </div>
                            </div>
                        </div>
                        {renderTrend()}
                    </div>
                </div>
            )}

            {activeTab === 'studio' && (
                <div className="bg-white dark:bg-anilist-gray p-10 rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight shadow-2xl animate-fade-in">
                    <h3 className="text-2xl font-black mb-4 uppercase tracking-tighter text-gray-800 dark:text-white">Layout Studio</h3>
                    <p className="text-sm text-gray-500 mb-10 leading-relaxed max-w-lg">Embed your pulse counter directly into your profile's 'About Me'. Copy the optimized markdown block below.</p>
                    <div className="space-y-6">
                        <div className="flex items-center justify-between px-2">
                             <label className="text-[10px] font-black uppercase text-anilist-blue tracking-widest">Profile Markdown Block</label>
                             <span className="text-[9px] text-gray-400 uppercase font-bold">Auto-Centered</span>
                        </div>
                        <div className="relative group">
                            <textarea readOnly value={`<center>\n| Pulse | Anilist Profile |\n| --- | --- |\n| ![](${window.location.origin}/api/pulse/${currentUser.name}.svg) | [${currentUser.name}](https://anilist.co/user/${currentUser.name}) |\n</center>`} className="w-full h-40 bg-gray-900 text-blue-400 font-mono text-xs p-8 rounded-3xl outline-none resize-none border-4 border-gray-800 group-focus-within:border-anilist-blue transition-colors" />
                            <button onClick={() => { navigator.clipboard.writeText(`<center>\n| Pulse | Anilist Profile |\n| --- | --- |\n| ![](${window.location.origin}/api/pulse/${currentUser.name}.svg) | [${currentUser.name}](https://anilist.co/user/${currentUser.name}) |\n</center>`); showToast('Copied to clipboard!', 'success'); }} className="absolute bottom-4 right-4 bg-anilist-blue text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase shadow-xl hover:scale-105 active:scale-95 transition-all">Copy Block</button>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'privacy' && (
                <div className="bg-white dark:bg-anilist-gray p-10 rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight shadow-2xl animate-fade-in">
                    <h3 className="text-2xl font-black mb-4 uppercase tracking-tighter text-gray-800 dark:text-white">Privacy Center</h3>
                    <p className="text-sm text-gray-500 mb-10">We never store personal data. Choose how your pulse counter operates.</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { id: 'public', title: 'Vanity Mode', desc: 'Increments on every single page load. Perfect for big numbers.', icon: '🚀' },
                            { id: 'unique', title: 'Privacy Sync', desc: 'Uses temporary 24h IP hashing to filter repeat visits.', icon: '🛡️' },
                            { id: 'ghost', title: 'Ghost Mode', desc: 'Counter is static. No tracking or incrementing occurs.', icon: '👻' }
                        ].map(m => (
                            <button key={m.id} onClick={() => setPrivacyMode(m.id as any)} className={`p-8 rounded-[2rem] text-left border-2 transition-all relative group ${privacyMode === m.id ? 'border-anilist-blue bg-anilist-blue/5 shadow-inner translate-y-[-4px]' : 'border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700'}`}>
                                <div className="text-3xl mb-4">{m.icon}</div>
                                <span className={`block font-black text-lg mb-3 uppercase tracking-tighter ${privacyMode === m.id ? 'text-anilist-blue' : 'text-gray-800 dark:text-white'}`}>{m.title}</span>
                                <p className="text-xs text-gray-500 leading-relaxed mb-6">{m.desc}</p>
                                {privacyMode === m.id && (
                                    <div className="absolute top-4 right-4 text-anilist-blue scale-125"><CheckIcon /></div>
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
