
import React, { useState, useEffect } from 'react';
import { supabase, PulseData, mapRowToPulseData, DB_Pulse, TextStyleConfig } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg, BadgeConfig } from '../services/badge';
import { fetchIconSvg } from '../services/icons';
import { analyzeAura } from '../services/gemini';
import { useApp } from '../context/AppContext';
import { CheckIcon, CopyIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, ActivityIcon } from '../components/Icons';
import CustomSelect from '../components/CustomSelect';
import Dropdown from '../components/Dropdown';
import ColorPicker from '../components/ColorPicker';
import Modal from '../components/Modal';
import IconInput from '../components/IconInput';

type PulseTab = 'design' | 'studio' | 'privacy' | 'stats';

const FONT_OPTIONS = [
  { label: 'Verdana (Clean)', value: 'Verdana' },
  { label: 'Orbitron (Sci-Fi)', value: "'Orbitron', sans-serif" },
  { label: 'Bangers (Comic)', value: "'Bangers', system-ui" },
  { label: 'Chewy (Playful)', value: "'Chewy', system-ui" },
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
    { name: 'Neon Cyber', lBg: '#1a1a1a', rBg: '#39ff14', lTxt: '#39ff14', rTxt: '#000000', font: "'Orbitron', sans-serif", style: 'flat' as const },
    { name: 'Cottage', lBg: '#fdf0d5', rBg: '#669bbc', lTxt: '#003049', rTxt: '#ffffff', font: "'Dancing Script', cursive", style: 'flat' as const },
    { name: 'Classic Manga', lBg: '#ffffff', rBg: '#000000', lTxt: '#000000', rTxt: '#ffffff', font: "'Bangers', system-ui", style: 'flat' as const },
    { name: 'Dark Shonen', lBg: '#171515', rBg: '#7A37CC', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Orbitron', sans-serif", style: 'plastic' as const },
    { name: 'Pastel Aura', lBg: '#ff9a9e', rBg: '#fecfef', lTxt: '#ffffff', rTxt: '#555555', font: "'Chewy', system-ui", style: 'flat' as const },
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
  const { currentUser, isLoadingUser, logout, showToast } = useApp();
  const [viewMode, setViewMode] = useState<'selection' | 'dynamic'>('selection');
  const [activeTab, setActiveTab] = useState<PulseTab>('design');
  const [previewEnv, setPreviewEnv] = useState<'light' | 'dark'>('dark');
  
  const [pulseData, setPulseData] = useState<PulseData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Editor States
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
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
  const isLegend = (currentUser?.statistics.anime.minutesWatched || 0) > 100000;
  const isReader = (currentUser?.statistics.manga.chaptersRead || 0) > 1000;

  useEffect(() => {
    if (currentUser) {
        setViewMode('dynamic');
        loadPulseData(currentUser.name);
    }
  }, [currentUser]);

  const loadPulseData = async (user: string) => {
    setIsLoading(true);
    const { data } = await supabase.from('pulses').select('*').eq('username', user).single();
    if (data) {
        const m = mapRowToPulseData(data as DB_Pulse);
        setPulseData(m);
        const s = m.settings;
        setLocalStyle(s.style); setLocalLabel(s.label); setLocalMetric(s.displayMetric);
        setLeftColor(s.leftColor); setRightColor(s.rightColor); setLeftTextColor(s.leftTextColor); setRightTextColor(s.rightTextColor);
        setLeftStyle(s.leftStyle); setRightStyle(s.rightStyle); setPrivacyMode(s.privacyMode);
    }
    setIsLoading(false);
  };

  const handleMagicAura = async () => {
    if (!currentUser) return;
    setIsAnalyzing(true);
    const aura = await analyzeAura(currentUser.avatar.large);
    if (aura) {
        setLeftColor(aura.lBg); setRightColor(aura.rBg);
        setLeftTextColor(aura.lTxt); setRightTextColor(aura.rTxt);
        setLeftStyle(p => ({ ...p, fontFamily: aura.fontFamily }));
        setRightStyle(p => ({ ...p, fontFamily: aura.fontFamily }));
        setLocalStyle(aura.style);
        showToast(`AI Aura Applied: ${aura.vibeDescription}`, 'success');
    }
    setIsAnalyzing(false);
  };

  const previewSvg = generateBadgeSvg({
      label: localLabel,
      count: pulseData?.view_count || 0,
      secondaryCount: pulseData?.unique_count || 0,
      isCarousel: localMetric === 'carousel',
      style: localStyle,
      leftColor, rightColor, leftTextColor, rightTextColor,
      minDigits: 0, leftStyle, rightStyle,
      renderLeft: true, renderRight: true, standalone: true
  }).replace('<?xml version="1.0" encoding="UTF-8"?>', '');

  const renderTrend = () => {
      const history = pulseData?.view_history || [10, 5, 8, 12, 19, 3, 7];
      const max = Math.max(...history);
      const points = history.map((v, i) => `${(i * 100) / 6},${100 - (v * 90) / max}`).join(' ');
      return (
          <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight">
              <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold flex items-center gap-2"><ActivityIcon /> Pulse Check</h3>
                  <span className="text-[10px] uppercase font-black text-gray-400">Last 7 Days</span>
              </div>
              <svg viewBox="0 0 100 100" className="w-full h-32 overflow-visible">
                  <polyline points={points} fill="none" stroke="#3db4f2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  {history.map((v, i) => (
                      <circle key={i} cx={(i * 100) / 6} cy={100 - (v * 90) / max} r="3" fill="#3db4f2" />
                  ))}
              </svg>
          </div>
      );
  };

  if (viewMode === 'selection' || !currentUser) {
      return <div className="max-w-md mx-auto py-20 px-6 text-center"><h2 className="text-3xl font-black mb-6">Access Pulse Studio</h2><a href={ANILIST_AUTH_URL} className="bg-anilist-blue text-white px-8 py-4 rounded-2xl font-bold block">Login with Anilist</a></div>;
  }

  return (
    <div className="w-full pb-20">
        <div className="sticky top-[73px] z-40 border-b border-gray-200 dark:border-anilist-highlight py-6 px-6 transition-all shadow-xl flex flex-col items-center gap-4" style={{ backgroundColor: previewEnv === 'dark' ? '#0b1622' : '#edf1f5' }}>
            <div className="flex items-center gap-4 mb-2">
                <button onClick={() => setPreviewEnv('light')} className={`px-3 py-1 rounded-full text-[10px] font-bold ${previewEnv === 'light' ? 'bg-anilist-blue text-white' : 'bg-gray-200 dark:bg-gray-800'}`}>LIGHT MODE</button>
                <button onClick={() => setPreviewEnv('dark')} className={`px-3 py-1 rounded-full text-[10px] font-bold ${previewEnv === 'dark' ? 'bg-anilist-blue text-white' : 'bg-gray-200 dark:bg-gray-800'}`}>DARK MODE</button>
            </div>
            <div className="drop-shadow-2xl scale-125" dangerouslySetInnerHTML={{ __html: previewSvg }} />
        </div>

        <div className="max-w-6xl mx-auto p-6 mt-8">
            <div className="flex gap-2 mb-8 overflow-x-auto pb-2 no-scrollbar">
                {(['design', 'studio', 'privacy', 'stats'] as PulseTab[]).map(t => (
                    <button key={t} onClick={() => setActiveTab(t)} className={`px-6 py-3 rounded-2xl font-black uppercase text-xs transition-all whitespace-nowrap ${activeTab === t ? 'bg-anilist-blue text-white shadow-lg' : 'bg-white dark:bg-anilist-gray text-gray-400 hover:text-gray-600'}`}>{t}</button>
                ))}
            </div>

            {activeTab === 'design' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-8 space-y-8">
                        <div className="bg-white dark:bg-anilist-gray p-8 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4">
                                <button onClick={handleMagicAura} disabled={isAnalyzing} className="bg-gradient-to-r from-purple-500 to-anilist-blue text-white px-4 py-2 rounded-xl text-xs font-black uppercase shadow-lg hover:scale-105 transition-transform disabled:opacity-50">
                                    {isAnalyzing ? 'Analyzing...' : '✨ Magic Aura'}
                                </button>
                            </div>
                            <div className="mb-8"><h3 className="text-xl font-black uppercase tracking-tight mb-4">Core Styling</h3><div className="grid grid-cols-2 gap-4"><Dropdown label="Metric" options={[{label:'Views',value:'views'},{label:'Visitors',value:'visitors'},{label:'Carousel (Both)',value:'carousel'}]} value={localMetric} onChange={v => setLocalMetric(v as any)} /><Dropdown label="Style" options={[{label:'Flat',value:'flat'},{label:'Plastic',value:'plastic'},...(isLegend ? [{label:'✨ Legendary Gold', value:'gold'}] : [])]} value={localStyle} onChange={v => setLocalStyle(v as any)} /></div></div>
                            <div className="space-y-6">
                                <div className="border border-gray-100 dark:border-gray-800 p-6 rounded-2xl"><span className="text-[10px] font-black uppercase text-gray-400 block mb-4">Palette</span><div className="grid grid-cols-2 gap-4"><ColorPicker label="Left BG" color={leftColor} onChange={setLeftColor} /><ColorPicker label="Right BG" color={rightColor} onChange={setRightColor} /><ColorPicker label="Left Text" color={leftTextColor} onChange={setLeftTextColor} /><ColorPicker label="Right Text" color={rightTextColor} onChange={setRightTextColor} /></div></div>
                                <div className="border border-gray-100 dark:border-gray-800 p-6 rounded-2xl"><span className="text-[10px] font-black uppercase text-gray-400 block mb-4">Typography</span><div className="grid grid-cols-2 gap-6"><StyleControls config={leftStyle} setConfig={setLeftStyle} /><StyleControls config={rightStyle} setConfig={setRightStyle} /></div></div>
                            </div>
                        </div>
                    </div>
                    <div className="lg:col-span-4 space-y-6">
                        <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight">
                            <h4 className="font-black uppercase text-xs text-gray-400 mb-4">Unlocked Themes</h4>
                            <div className="space-y-3">
                                <div className={`p-4 rounded-xl border ${isLegend ? 'border-yellow-500/30 bg-yellow-500/10' : 'opacity-30 border-gray-200'}`}>
                                    <span className="text-sm font-bold block">Gold Prestige</span>
                                    <span className="text-[10px] uppercase font-black">{isLegend ? 'UNLOCKED' : '100k MINS WATCHED REQ'}</span>
                                </div>
                                <div className={`p-4 rounded-xl border ${isReader ? 'border-blue-500/30 bg-blue-500/10' : 'opacity-30 border-gray-200'}`}>
                                    <span className="text-sm font-bold block">Legendary Reader</span>
                                    <span className="text-[10px] uppercase font-black">{isReader ? 'UNLOCKED' : '1000 CHAPTERS REQ'}</span>
                                </div>
                            </div>
                        </div>
                        {renderTrend()}
                    </div>
                </div>
            )}

            {activeTab === 'studio' && (
                <div className="bg-white dark:bg-anilist-gray p-8 rounded-3xl border border-gray-200 dark:border-anilist-highlight">
                    <h3 className="text-xl font-black mb-6 uppercase tracking-tight">Layout Studio</h3>
                    <p className="text-sm text-gray-500 mb-8">Generate advanced markdown grids for your 'About Me'.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <label className="block text-xs font-bold uppercase text-gray-400">Grid Template</label>
                            <div className="grid grid-cols-3 gap-2">
                                {['1x1', '2x1', '3x1'].map(g => <button key={g} className="bg-gray-100 dark:bg-gray-800 p-3 rounded-xl font-bold">{g}</button>)}
                            </div>
                            <textarea readOnly value={`<center>\n| Pulse | Anilist |\n| --- | --- |\n| ![](${window.location.origin}/api/pulse/${currentUser.name}.svg) | [Profile](https://anilist.co/user/${currentUser.name}) |\n</center>`} className="w-full h-32 bg-gray-900 text-green-400 font-mono text-[10px] p-4 rounded-2xl outline-none resize-none" />
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'privacy' && (
                <div className="bg-white dark:bg-anilist-gray p-8 rounded-3xl border border-gray-200 dark:border-anilist-highlight">
                    <h3 className="text-xl font-black mb-6 uppercase tracking-tight">Privacy Center</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { id: 'public', title: 'Legacy Mode', desc: 'Increments on every refresh. Pure vanity.' },
                            { id: 'unique', title: 'Privacy First', desc: 'IP hashes (deleted in 24h) ensure only real visits count.' },
                            { id: 'ghost', title: 'Ghost Mode', desc: 'Disable tracking entirely while keeping the badge.' }
                        ].map(m => (
                            <button key={m.id} onClick={() => setPrivacyMode(m.id as any)} className={`p-6 rounded-2xl text-left border-2 transition-all ${privacyMode === m.id ? 'border-anilist-blue bg-anilist-blue/5' : 'border-gray-100 dark:border-gray-800'}`}>
                                <span className="block font-bold text-lg mb-2">{m.title}</span>
                                <p className="text-xs text-gray-500 leading-relaxed">{m.desc}</p>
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
