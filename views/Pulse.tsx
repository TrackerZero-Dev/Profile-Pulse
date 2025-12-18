// views/Pulse.tsx
import React, { useState, useEffect } from 'react';
import { supabase, PulseData, mapRowToPulseData, DB_Pulse, TextStyleConfig } from '../services/supabase';
import { ANILIST_AUTH_URL } from '../services/auth';
import { generateBadgeSvg } from '../services/badge';
import { fetchIconSvg } from '../services/icons';
import { useApp } from '../context/AppContext';
import { CheckIcon, CopyIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon } from '../components/Icons';
import CustomSelect from '../components/CustomSelect';
import Dropdown from '../components/Dropdown';
import ColorPicker from '../components/ColorPicker';
import IconInput from '../components/IconInput';

type ViewMode = 'selection' | 'static' | 'dynamic';
type IntegrationTab = 'markdown' | 'html' | 'url';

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

const STYLE_OPTIONS = [
  { label: 'Flat', value: 'flat' },
  { label: 'Plastic', value: 'plastic' }
];

const METRIC_OPTIONS = [
    {label:'Views', value:'views'},
    {label:'Visitors', value:'visitors'},
    {label:'Cycle (Animate)', value:'cycle'}
];

const ANIMATION_OPTIONS = [
    {label:'Typing (Reveal)', value:'typing'},
    {label:'Terminal (Underscore)', value:'terminal'},
    {label:'Fade (Smooth)', value:'fade'},
    {label:'Slide (Vertical)', value:'slide'},
    {label:'Zoom (Pulse)', value:'zoom'}
];

const PRESET_THEMES = [
    { name: 'Default', lBg: '#555555', rBg: '#3db4f2', lTxt: '#ffffff', rTxt: '#ffffff', font: 'Verdana', style: 'flat' as const },
    { name: 'Dark Violet', lBg: '#171515', rBg: '#7A37CC', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Orbitron', sans-serif", style: 'plastic' as const },
    { name: 'Candy', lBg: '#ff9a9e', rBg: '#fecfef', lTxt: '#ffffff', rTxt: '#555555', font: "'Chewy', system-ui", style: 'flat' as const },
    { name: 'Matrix', lBg: '#000000', rBg: '#00cc00', lTxt: '#00ff41', rTxt: '#000000', font: "'VT323', monospace", style: 'flat' as const },
    { name: 'Cyber', lBg: '#1a1a1a', rBg: '#fce300', lTxt: '#fce300', rTxt: '#000000', font: "'Orbitron', sans-serif", style: 'flat' as const },
    { name: 'Royal', lBg: '#2c0e0e', rBg: '#d4af37', lTxt: '#d4af37', rTxt: '#2c0e0e', font: "'Cinzel', serif", style: 'plastic' as const },
    { name: 'Dracula', lBg: '#282a36', rBg: '#bd93f9', lTxt: '#f8f8f2', rTxt: '#282a36', font: "'Courier New', monospace", style: 'plastic' as const },
    { name: 'Vapor', lBg: '#ff71ce', rBg: '#01cdfe', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Lobster', cursive", style: 'flat' as const },
    { name: 'Neon', lBg: '#000000', rBg: '#39ff14', lTxt: '#39ff14', rTxt: '#000000', font: "'Orbitron', sans-serif", style: 'flat' as const },
    { name: 'Sunset', lBg: '#ff5e62', rBg: '#ff9966', lTxt: '#ffffff', rTxt: '#ffffff', font: "'Dancing Script', cursive", style: 'plastic' as const },
    { name: 'Ocean', lBg: '#003049', rBg: '#669bbc', lTxt: '#fdf0d5', rTxt: '#ffffff', font: 'Verdana', style: 'flat' as const },
    { name: 'Monochrome', lBg: '#000000', rBg: '#ffffff', lTxt: '#ffffff', rTxt: '#000000', font: "'Courier New', Courier, monospace", style: 'flat' as const }
];

// Added React import at the top and now StyleControls can correctly use React namespace types
const StyleControls = ({ config, setConfig }: { config: TextStyleConfig, setConfig: React.Dispatch<React.SetStateAction<TextStyleConfig>> }) => (
    <div className="flex flex-col gap-3">
        <CustomSelect 
            options={FONT_OPTIONS}
            value={config.fontFamily}
            onChange={(val) => setConfig({ ...config, fontFamily: val })}
        />
        <div className="flex bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
            <button onClick={() => setConfig({ ...config, isBold: !config.isBold })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors ${config.isBold ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><BoldIcon /></button>
            <button onClick={() => setConfig({ ...config, isItalic: !config.isItalic })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isItalic ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><ItalicIcon /></button>
            <button onClick={() => setConfig({ ...config, isUnderline: !config.isUnderline })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isUnderline ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><UnderlineIcon /></button>
            <button onClick={() => setConfig({ ...config, isStrikethrough: !config.isStrikethrough })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isStrikethrough ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><StrikethroughIcon /></button>
        </div>
    </div>
);

const Pulse = () => {
  const { currentUser, isLoadingUser, logout, showToast } = useApp();
  const [viewMode, setViewMode] = useState<ViewMode>('selection');
  
  const [pulseData, setPulseData] = useState<PulseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [createUsername, setCreateUsername] = useState('');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [creationError, setCreationError] = useState('');

  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [localLabel, setLocalLabel] = useState('Profile Views');
  const [localMetric, setLocalMetric] = useState<'views' | 'visitors' | 'cycle'>('views');
  const [localAnim, setLocalAnim] = useState<'typing' | 'terminal' | 'fade' | 'slide' | 'zoom'>('typing');
  const [cycleInterval, setCycleInterval] = useState(5);
  const [staticMessage, setStaticMessage] = useState('Awesome');
  const [leftColor, setLeftColor] = useState('#555555');
  const [rightColor, setRightColor] = useState('#3db4f2');
  const [leftTextColor, setLeftTextColor] = useState('#ffffff');
  const [rightTextColor, setRightTextColor] = useState('#ffffff');
  const [minDigits, setMinDigits] = useState(0);
  const [renderLeft, setRenderLeft] = useState(true);
  const [renderRight, setRenderRight] = useState(true);
  const [leftStyle, setLeftStyle] = useState<TextStyleConfig>({ fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false });
  const [rightStyle, setRightStyle] = useState<TextStyleConfig>({ fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false });

  const [iconLS, setIconLS] = useState('');
  const [iconLE, setIconLE] = useState('');
  const [iconRS, setIconRS] = useState('');
  const [iconRE, setIconRE] = useState('');
  const [iconSvgs, setIconSvgs] = useState<{ls?: string, le?: string, rs?: string, re?: string}>({});

  const [activeIntegrationTab, setActiveIntegrationTab] = useState<IntegrationTab>('markdown');
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [animCounter, setAnimCounter] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setAnimCounter(prev => (prev + 1) % 1000), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
        const fetches = [
            iconLS ? fetchIconSvg(iconLS) : Promise.resolve(undefined),
            iconLE ? fetchIconSvg(iconLE) : Promise.resolve(undefined),
            iconRS ? fetchIconSvg(iconRS) : Promise.resolve(undefined),
            iconRE ? fetchIconSvg(iconRE) : Promise.resolve(undefined),
        ];
        const [ls, le, rs, re] = await Promise.all(fetches);
        if (active) setIconSvgs({ ls: ls || undefined, le: le || undefined, rs: rs || undefined, re: re || undefined });
    };
    const t = setTimeout(load, 500);
    return () => { active = false; clearTimeout(t); };
  }, [iconLS, iconLE, iconRS, iconRE]);

  useEffect(() => {
    if (isLoadingUser) return;
    if (currentUser) {
        setViewMode('dynamic');
        // We need a key to select. Let's try finding by username first (this might fail if key not in memory)
        const persistedKey = localStorage.getItem('pulse_access_key');
        if (persistedKey) {
            loadPulseData(persistedKey, 'key');
        } else {
             // Fallback: If logged in with Anilist but no key, search by username with public access (if allowed)
             // But our new policy blocks this. So we must ask for key once or look it up via owner_anilist_id.
             // For now, let's look for a key linked to this user's anilist name if we can't find one.
             loadPulseData(currentUser.name, 'username');
        }
    }
  }, [currentUser, isLoadingUser]);

  const loadPulseData = async (id: string, type: 'username' | 'key') => {
    setIsLoading(true);
    try {
      // The key is required for ALL selects now due to RLS
      const key = type === 'key' ? id : localStorage.getItem('pulse_access_key');
      
      const q = supabase.from('pulses').select('*', { 
          headers: key ? { 'x-pulse-access-key': key } : {} 
      });
      
      if (type === 'username') q.eq('username', id); else q.eq('access_key', id);
      
      const { data, error } = await q.single();
      
      if (!error && data) {
        const m = mapRowToPulseData(data as DB_Pulse);
        setPulseData(m);
        // Persist the key for session
        if (data.access_key) localStorage.setItem('pulse_access_key', data.access_key);
        
        const s = m.settings;
        setLocalStyle(s.style); setLocalLabel(s.label); setLocalMetric(s.displayMetric); setLocalAnim(s.animationType);
        setLeftColor(s.leftColor); setRightColor(s.rightColor); setLeftTextColor(s.leftTextColor); setRightTextColor(s.rightTextColor);
        setMinDigits(s.minDigits); setLeftStyle(s.leftStyle); setRightStyle(s.rightStyle);
        setRenderLeft(s.renderLeft); setRenderRight(s.renderRight); setCycleInterval(s.cycleInterval);
        setIconLS(s.icons.leftStart || ''); setIconLE(s.icons.leftEnd || ''); setIconRS(s.icons.rightStart || ''); setIconRE(s.icons.rightEnd || '');
      } else if (type === 'key') {
          localStorage.removeItem('pulse_access_key');
          showToast('Invalid Access Key or unauthorized', 'error');
          setViewMode('selection');
          setPulseData(null);
      }
    } catch (e) {
      console.error(e);
    } finally { setIsLoading(false); }
  };

  const handleEnterDynamic = () => {
      const persistedKey = localStorage.getItem('pulse_access_key');
      setViewMode('dynamic');
      if (persistedKey && !currentUser && !pulseData) {
          loadPulseData(persistedKey, 'key');
      }
  };

  // Fixed React.FormEvent error by importing React
  const handleCreatePulse = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = currentUser ? currentUser.name : createUsername;
    if (!user.trim()) return;
    setIsLoading(true); setCreationError('');
    try {
        // Checking existence is tricky now since Select is locked. 
        // We'll rely on DB unique constraints.
        const key = crypto.randomUUID();
        const { error } = await supabase.from('pulses').insert({ 
            username: user, 
            access_key: key, 
            style: 'flat', 
            label: 'Profile Views', 
            display_metric: 'views', 
            animation_type: 'typing', 
            owner_anilist_id: currentUser?.id, 
            cycle_interval: 5 
        });
        
        if (error) {
            if (error.code === '23505') setCreationError('User already has a Pulse');
            else throw error;
            return;
        }
        setGeneratedKey(key);
    } catch (err: any) { setCreationError(err.message || 'Failed to create'); } finally { setIsLoading(false); }
  };

  const saveChanges = async () => {
    if (!pulseData) return;
    const key = localStorage.getItem('pulse_access_key') || pulseData.access_key;
    if (!key) return;

    setSaveStatus('saving');
    try {
      const { error } = await supabase.from('pulses').update({
        color: rightColor, right_color: rightColor, left_color: leftColor, left_text_color: leftTextColor, right_text_color: rightTextColor,
        min_digits: minDigits, style: localStyle, label: localLabel, display_metric: localMetric, animation_type: localAnim, cycle_interval: cycleInterval,
        left_font_family: leftStyle.fontFamily, left_is_bold: leftStyle.isBold, left_is_italic: leftStyle.isItalic, left_is_underline: leftStyle.isUnderline, left_is_strikethrough: leftStyle.isStrikethrough,
        right_font_family: rightStyle.fontFamily, right_is_bold: rightStyle.isBold, right_is_italic: rightStyle.isItalic, right_is_underline: rightStyle.isUnderline, right_is_strikethrough: rightStyle.isStrikethrough,
        render_left: renderLeft, render_right: renderRight, left_icon_start: iconLS || null, left_icon_end: iconLE || null, right_icon_start: iconRS || null, right_icon_end: iconRE || null
      }, { 
          headers: { 'x-pulse-access-key': key } 
      }).eq('username', pulseData.user_id);

      if (error) throw error;

      setSaveStatus('saved'); showToast('Saved', 'success'); setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (e) { 
        console.error(e);
        setSaveStatus('error'); 
        showToast('Error saving - Check permissions', 'error'); 
    }
  };

  const applyTheme = (t: typeof PRESET_THEMES[0]) => {
      setLeftColor(t.lBg); setRightColor(t.rBg);
      setLeftTextColor(t.lTxt); setRightTextColor(t.rTxt);
      setLocalStyle(t.style);
      setLeftStyle(prev => ({ ...prev, fontFamily: t.font }));
      setRightStyle(prev => ({ ...prev, fontFamily: t.font }));
  };

  const getIntegrationUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://profile-pulse-tau.vercel.app';
    const cleanFont = (f: string) => f.split(',')[0].replace(/['"]/g, '').trim();
    if (viewMode === 'static') {
        const p = new URLSearchParams();
        p.append('label', localLabel); p.append('message', staticMessage); p.append('style', localStyle);
        p.append('leftColor', leftColor); p.append('rightColor', rightColor);
        p.append('leftTextColor', leftTextColor); p.append('rightTextColor', rightTextColor);
        p.append('leftFont', cleanFont(leftStyle.fontFamily)); p.append('rightFont', cleanFont(rightStyle.fontFamily));
        if (leftStyle.isBold) p.append('leftBold', '1'); if (leftStyle.isItalic) p.append('leftItalic', '1'); if (leftStyle.isUnderline) p.append('leftUnderline', '1'); if (leftStyle.isStrikethrough) p.append('leftStrike', '1');
        if (rightStyle.isBold) p.append('rightBold', '1'); if (rightStyle.isItalic) p.append('rightItalic', '1'); if (rightStyle.isUnderline) p.append('rightUnderline', '1'); if (rightStyle.isStrikethrough) p.append('rightStrike', '1');
        if (!renderLeft) p.append('renderLeft', '0'); if (!renderRight) p.append('renderRight', '0');
        if (iconLS) p.append('lIconS', iconLS); if (iconLE) p.append('lIconE', iconLE); if (iconRS) p.append('rIconS', iconRS); if (iconRE) p.append('rIconE', iconRE);
        return `${origin}/api/pulse?${p.toString()}`;
    }
    return `${origin}/api/pulse/${encodeURIComponent(pulseData?.user_id || '')}.svg`;
  };

  const copy = (txt: string, id: string) => {
    navigator.clipboard.writeText(txt); setCopiedStates(p => ({...p, [id]: true})); showToast('Copied', 'success'); setTimeout(() => setCopiedStates(p => ({...p, [id]: false})), 2000);
  };

  if (isLoadingUser) return <div className="flex items-center justify-center min-h-[60vh] animate-pulse"><div className="w-12 h-12 bg-anilist-blue rounded-full"></div></div>;

  if (viewMode === 'selection') {
      const dynBadge = generateBadgeSvg({ label: 'Views', count: animCounter, style: 'flat', leftColor: '#555', rightColor: '#3db4f2', leftTextColor: '#fff', rightTextColor: '#fff', minDigits: 0, leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false }, rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false }, renderLeft: true, renderRight: true, standalone: true }).replace('<?xml version="1.0" encoding="UTF-8"?>', '');
      const statBadge = generateBadgeSvg({ label: 'Hello', count: 'World', style: 'flat', leftColor: '#ff71ce', rightColor: '#01cdfe', leftTextColor: '#fff', rightTextColor: '#fff', minDigits: 0, leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false }, rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false }, renderLeft: true, renderRight: true, standalone: true }).replace('<?xml version="1.0" encoding="UTF-8"?>', '');
      return (
          <div className="max-w-4xl mx-auto py-16 px-6">
              <h1 className="text-4xl font-extrabold text-center mb-12 text-gray-800 dark:text-white">Access Your Pulse</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white dark:bg-anilist-gray rounded-3xl p-8 border border-gray-200 dark:border-anilist-highlight shadow-xl hover:scale-[1.02] transition-all flex flex-col">
                      <div className="h-20 flex items-center justify-center mb-6" dangerouslySetInnerHTML={{ __html: statBadge }} />
                      <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Static Pulse</h2>
                      <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm leading-relaxed flex-grow">Create a custom permanent badge for anything. No registration needed. Full styling control with icons and fonts.</p>
                      <button onClick={() => setViewMode('static')} className="w-full bg-gray-100 dark:bg-gray-800 hover:bg-anilist-blue hover:text-white py-4 rounded-2xl font-bold transition-all">Go Static</button>
                  </div>
                  <div className="bg-white dark:bg-anilist-gray rounded-3xl p-8 border-2 border-anilist-blue shadow-xl hover:scale-[1.02] transition-all flex flex-col relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-anilist-blue text-white text-[10px] px-4 py-1 font-black uppercase">Live Counter</div>
                      <div className="h-20 flex items-center justify-center mb-6" dangerouslySetInnerHTML={{ __html: dynBadge }} />
                      <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Dynamic Pulse</h2>
                      <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm leading-relaxed flex-grow">A live hit counter for your Anilist profile. Track total views or unique visitors automatically. Updates in real-time on your profile.</p>
                      <button onClick={handleEnterDynamic} className="w-full bg-anilist-blue text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-blue-500 transition-all">Setup Dynamic</button>
                  </div>
              </div>
          </div>
      );
  }

  const isStatic = viewMode === 'static';
  const isCycle = localMetric === 'cycle';
  
  const previewCount = isStatic ? staticMessage : (localMetric === 'views' ? (pulseData?.view_count || 123) : (pulseData?.unique_count || 45));
  const previewSvg = generateBadgeSvg({ 
    label: isCycle ? 'Views' : localLabel, 
    count: isCycle ? (pulseData?.view_count || 123) : previewCount, 
    style: localStyle, leftColor, rightColor, leftTextColor, rightTextColor, minDigits, leftStyle, rightStyle, renderLeft, renderRight, 
    isCycle, secondLabel: 'Visitors', secondCount: (pulseData?.unique_count || 45), animationType: localAnim, cycleInterval,
    logos: { leftStart: iconSvgs.ls, leftEnd: iconSvgs.le, rightStart: iconSvgs.rs, rightEnd: iconSvgs.re }, 
    standalone: true 
  }).replace('<?xml version="1.0" encoding="UTF-8"?>', '');

  const url = getIntegrationUrl();
  const snippets = {
      markdown: `[![Badge](${url})](https://profile-pulse.vercel.app)`,
      html: `<img src="${url}" alt="Badge">`,
      url: url
  };

  if (isLoading) return <div className="flex items-center justify-center min-h-[60vh] animate-pulse"><div className="w-12 h-12 bg-anilist-blue rounded-full"></div></div>;

  if (!isStatic && !pulseData) {
      return (
          <div className="max-w-md mx-auto py-20 px-6">
              <button onClick={() => setViewMode('selection')} className="mb-6 text-anilist-blue text-sm hover:underline">← Back</button>
              {generatedKey ? (
                  <div className="bg-green-50 dark:bg-green-900/20 p-8 rounded-3xl border border-green-200 dark:border-green-900 text-center">
                      <h3 className="text-xl font-bold text-green-700 dark:text-green-300 mb-4">Pulse Created!</h3>
                      <p className="text-sm text-gray-600 mb-4">Save your access key:</p>
                      <div className="bg-white dark:bg-black/30 p-4 rounded-xl font-mono text-xs break-all mb-6 select-all border border-green-100">{generatedKey}</div>
                      <button onClick={() => { localStorage.setItem('pulse_access_key', generatedKey); loadPulseData(generatedKey, 'key'); setGeneratedKey(null); }} className="w-full bg-green-500 text-white font-bold py-3 rounded-xl">Enter Dashboard</button>
                  </div>
              ) : (
                  <div className="space-y-6">
                      <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl border border-gray-200 dark:border-anilist-highlight">
                          <h3 className="font-bold mb-4">Login via Access Key</h3>
                          <form onSubmit={(e) => { e.preventDefault(); if(keyInput.trim()){ loadPulseData(keyInput, 'key'); } }}>
                              <input type="text" value={keyInput} onChange={e => setKeyInput(e.target.value)} placeholder="Enter Key..." className="w-full bg-gray-50 dark:bg-anilist-dark p-3 rounded-xl border border-gray-200 dark:border-gray-700 mb-4 outline-none focus:border-anilist-blue text-sm" />
                              <button type="submit" className="w-full bg-anilist-blue text-white font-bold py-3 rounded-xl">Access Dashboard</button>
                          </form>
                      </div>
                      <div className="text-center text-xs text-gray-400 font-bold uppercase tracking-widest">OR</div>
                      <div className="bg-white dark:bg-anilist-gray p-6 rounded-2xl border border-gray-200 dark:border-anilist-highlight">
                          <h3 className="font-bold mb-4">New Dynamic Pulse</h3>
                          {currentUser ? (
                              <button onClick={handleCreatePulse} className="w-full bg-anilist-blue text-white py-3 rounded-xl font-bold">Create for {currentUser.name}</button>
                          ) : (
                              <><a href={ANILIST_AUTH_URL} className="block w-full text-center bg-anilist-blue text-white py-3 rounded-xl font-bold mb-4">Login with Anilist</a><form onSubmit={handleCreatePulse} className="flex gap-2"><input type="text" value={createUsername} onChange={e => setCreateUsername(e.target.value)} placeholder="Choose a name..." className="flex-1 bg-transparent border-b border-gray-300 dark:border-gray-700 py-2 text-sm outline-none focus:border-anilist-blue" /><button type="submit" className="text-anilist-blue font-bold text-sm">Create</button></form></>
                          )}
                          {creationError && <p className="mt-2 text-[10px] text-red-500 uppercase font-black">{creationError}</p>}
                      </div>
                  </div>
              )}
          </div>
      );
  }

  return (
    <div className="w-full space-y-0">
        <div className="max-w-6xl mx-auto p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => setViewMode('selection')} className="text-anilist-blue hover:underline text-sm font-bold">← Modes</button>
                <h2 className="text-2xl font-black text-gray-800 dark:text-white uppercase tracking-tighter">{isStatic ? 'Static Editor' : `${pulseData?.user_id}'s Pulse`}</h2>
            </div>
            {!isStatic && <button onClick={() => logout('/pulse')} className="text-red-400 font-bold text-xs uppercase hover:underline">Logout</button>}
        </div>

        <div className="sticky top-[73px] z-40 bg-white/90 dark:bg-anilist-dark/90 backdrop-blur-xl border-y border-gray-200 dark:border-anilist-highlight py-4 px-6 transition-all shadow-xl">
            <div className="max-w-6xl mx-auto">
                <div className="p-4 bg-grid-pattern rounded-2xl flex items-center min-h-[100px] border border-gray-100 dark:border-gray-800 shadow-inner overflow-x-auto overflow-y-hidden">
                    <div className="mx-auto flex-shrink-0 drop-shadow-2xl py-2" dangerouslySetInnerHTML={{ __html: previewSvg }} />
                </div>
            </div>
        </div>

        <div className="max-w-6xl mx-auto p-6 pt-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up pb-20">
                <div className="lg:col-span-7 space-y-8">
                    <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl space-y-8">
                        <div className="space-y-4">
                           <label className="block text-[10px] font-black uppercase text-gray-400">Quick Themes</label>
                           <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                              {PRESET_THEMES.map(t => (
                                  <button key={t.name} onClick={() => applyTheme(t)} title={t.name} className="aspect-video w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:scale-105 transition-transform relative group">
                                     <div className="absolute inset-0 flex"><div className="w-1/2 h-full" style={{ backgroundColor: t.lBg }}></div><div className="w-1/2 h-full" style={{ backgroundColor: t.rBg }}></div></div>
                                     <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center scale-75"><CheckIcon /></div>
                                  </button>
                              ))}
                           </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Dropdown label="Global Style" options={STYLE_OPTIONS} value={localStyle} onChange={v => setLocalStyle(v as any)} />
                            {!isStatic && <Dropdown label="Display Metric" options={METRIC_OPTIONS} value={localMetric} onChange={v => setLocalMetric(v as any)} />}
                        </div>

                        {isCycle && (
                          <div className="bg-blue-50 dark:bg-blue-900/10 p-6 rounded-2xl border border-blue-100 dark:border-blue-900/50 space-y-6">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <Dropdown label="Animation Type" options={ANIMATION_OPTIONS} value={localAnim} onChange={v => setLocalAnim(v as any)} />
                                  <div className="space-y-3">
                                      <div className="flex justify-between items-center">
                                          <label className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400">Animation Cycle Time</label>
                                          <span className="text-xs font-mono font-bold text-blue-600">{cycleInterval}s</span>
                                      </div>
                                      <input 
                                          type="range" min="2" max="20" step="1" 
                                          value={cycleInterval} onChange={e => setCycleInterval(parseInt(e.target.value))}
                                          className="w-full accent-anilist-blue"
                                      />
                                  </div>
                              </div>
                              <p className="text-[10px] text-blue-500/70 italic bg-white/50 dark:bg-black/20 p-2 rounded-lg border border-blue-100/50">Cycle mode alternates between Total Views and Unique Visitors automatically using the selected animation style.</p>
                          </div>
                        )}

                        <div className="space-y-6">
                            <div className="border border-gray-100 dark:border-gray-800 p-4 rounded-2xl">
                                <div className="flex items-center justify-between mb-4"><span className="text-[10px] font-black uppercase text-gray-400">Left Segment</span><input type="checkbox" checked={renderLeft} onChange={e => setRenderLeft(e.target.checked)} className="accent-anilist-blue" /></div>
                                <div className={`space-y-4 ${!renderLeft && 'opacity-30 pointer-events-none'}`}>
                                    <input 
                                        value={isCycle ? 'Views / Visitors' : localLabel} 
                                        onChange={e => setLocalLabel(e.target.value)} 
                                        placeholder={isCycle ? "Labels auto-cycle" : "Label..."} 
                                        disabled={isCycle}
                                        className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-2.5 rounded-xl text-sm outline-none disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:text-gray-400" 
                                    />
                                    <div className="grid grid-cols-2 gap-3"><ColorPicker label="Background" color={leftColor} onChange={setLeftColor} /><ColorPicker label="Text" color={leftTextColor} onChange={setLeftTextColor} align="right" /></div>
                                    <div className="grid grid-cols-2 gap-3"><IconInput label="Icon Start" value={iconLS} onChange={setIconLS} /><IconInput label="Icon End" value={iconLE} onChange={setIconLE} /></div>
                                    <StyleControls config={leftStyle} setConfig={setLeftStyle} />
                                </div>
                            </div>
                            <div className="border border-gray-100 dark:border-gray-800 p-4 rounded-2xl">
                                <div className="flex items-center justify-between mb-4"><span className="text-[10px] font-black uppercase text-gray-400">Right Segment</span><input type="checkbox" checked={renderRight} onChange={e => setRenderRight(e.target.checked)} className="accent-anilist-blue" /></div>
                                <div className={`space-y-4 ${!renderRight && 'opacity-30 pointer-events-none'}`}>
                                    {isStatic && <input value={staticMessage} onChange={e => setStaticMessage(e.target.value)} placeholder="Message..." className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-2.5 rounded-xl text-sm outline-none" />}
                                    <div className="grid grid-cols-2 gap-3"><ColorPicker label="Background" color={rightColor} onChange={setRightColor} /><ColorPicker label="Text" color={rightTextColor} onChange={setRightTextColor} align="right" /></div>
                                    <div className="grid grid-cols-2 gap-3"><IconInput label="Icon Start" value={iconRS} onChange={setIconRS} /><IconInput label="Icon End" value={iconRE} onChange={setIconRE} /></div>
                                    <StyleControls config={rightStyle} setConfig={setRightStyle} />
                                </div>
                            </div>
                        </div>
                        {!isStatic && <button onClick={saveChanges} className="w-full bg-anilist-blue text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-blue-500 transition-all">{saveStatus === 'saving' ? 'Saving...' : 'Save Settings'}</button>}
                    </div>
                </div>
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl">
                        <h3 className="font-bold mb-4">Integration</h3>
                        <div className="flex border-b border-gray-100 dark:border-gray-800 mb-6">
                            {(['markdown', 'html', 'url'] as const).map(t => <button key={t} onClick={() => setActiveIntegrationTab(t)} className={`px-4 py-2 text-xs font-black uppercase border-b-2 transition-all ${activeIntegrationTab === t ? 'border-anilist-blue text-anilist-blue' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>{t}</button>)}
                        </div>
                        <div className="relative group">
                            <textarea readOnly value={snippets[activeIntegrationTab]} className="w-full h-32 bg-gray-900 text-green-400 font-mono text-[10px] p-4 rounded-2xl outline-none resize-none shadow-inner" />
                            <button onClick={() => copy(snippets[activeIntegrationTab], 'main')} className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 p-2.5 rounded-xl border border-white/5 transition-all text-white"><CopyIcon /></button>
                        </div>
                    </div>
                    {!isStatic && (
                        <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight">
                            <h3 className="font-bold mb-3 text-sm">Dashboard Access Key</h3>
                            <div className="flex gap-2"><input readOnly value={pulseData?.access_key} className="flex-1 bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 p-2 rounded-xl text-[10px] font-mono outline-none" /><button onClick={() => copy(pulseData?.access_key || '', 'key')} className="bg-gray-100 dark:bg-gray-800 p-2 rounded-xl text-white"><CopyIcon /></button></div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};

export default Pulse;