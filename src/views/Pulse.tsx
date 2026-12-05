
// views/Pulse.tsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { PulseData, mapRowToPulseData, DB_Pulse, TextStyleConfig, getEffectiveDailyCount } from '../services/supabase';
import { ANILIST_AUTH_URL, IS_LOGIN_ENABLED } from '../services/auth';
import { generateBadgeSvg } from '../services/badge';
import { fetchIconSvg, resolveSlug } from '../services/icons';
import { useApp } from '../context/AppContext';
import { dbService, SavedBadge } from '../services/db';
import { CheckIcon, CopyIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, ActivityIcon, TrashIcon, ArrowLeftIcon, CodeBracketIcon, KeyAccessIcon } from '../components/Icons';
import CustomSelect from '../components/CustomSelect';
import Dropdown from '../components/Dropdown';
import TimezoneSelector from '../components/TimezoneSelector';
import ColorPicker from '../components/ColorPicker';
import IconInput from '../components/IconInput';
import Modal from '../components/Modal';

type ViewMode = 'selection' | 'static' | 'dynamic';
type IntegrationTab = 'markdown' | 'html' | 'url';

interface SavedPulseToken {
  username: string;
  accessKey: string;
  savedAt: number;
}

const SAVED_TOKENS_KEY = 'pulse_saved_tokens';

const readSavedPulseTokens = (): SavedPulseToken[] => {
  try {
    const raw = localStorage.getItem(SAVED_TOKENS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((t): t is SavedPulseToken => Boolean(t && typeof t.username === 'string' && typeof t.accessKey === 'string'))
      : [];
  } catch {
    return [];
  }
};

const writeSavedPulseTokens = (tokens: SavedPulseToken[]) => {
  try {
    localStorage.setItem(SAVED_TOKENS_KEY, JSON.stringify(tokens));
  } catch {}
};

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
    {label:'Daily Visitors', value:'visitors'},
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
    { name: 'Default', lBg: 'SlateGray', rBg: 'SkyBlue', lTxt: 'White', rTxt: 'White', font: 'Verdana', style: 'flat' as const },
    { name: 'Dark Violet', lBg: '#171515', rBg: 'BlueViolet', lTxt: 'White', rTxt: 'White', font: "'Orbitron', sans-serif", style: 'plastic' as const },
    { name: 'Candy', lBg: 'LightPink', rBg: 'LavenderBlush', lTxt: 'White', rTxt: 'DimGray', font: "'Chewy', system-ui", style: 'flat' as const },
    { name: 'Matrix', lBg: 'Black', rBg: 'Green', lTxt: 'Lime', rTxt: 'Black', font: "'VT323', monospace", style: 'flat' as const },
    { name: 'Cyber', lBg: '#1a1a1a', rBg: 'Gold', lTxt: 'Gold', rTxt: 'Black', font: "'Orbitron', sans-serif", style: 'flat' as const },
    { name: 'Royal', lBg: '#2c0e0e', rBg: 'GoldenRod', lTxt: 'GoldenRod', rTxt: '#2c0e0e', font: "'Cinzel', serif", style: 'plastic' as const },
    { name: 'Dracula', lBg: '#282a36', rBg: 'MediumPurple', lTxt: 'GhostWhite', rTxt: '#282a36', font: "'Courier New', monospace", style: 'plastic' as const },
    { name: 'Vapor', lBg: 'DeepPink', rBg: 'Cyan', lTxt: 'White', rTxt: 'White', font: "'Lobster', cursive", style: 'flat' as const },
    { name: 'Neon', lBg: 'Black', rBg: 'LimeGreen', lTxt: 'LimeGreen', rTxt: 'Black', font: "'Orbitron', sans-serif", style: 'flat' as const },
    { name: 'Sunset', lBg: 'Crimson', rBg: 'Tomato', lTxt: 'White', rTxt: 'White', font: "'Dancing Script', cursive", style: 'plastic' as const },
    { name: 'Ocean', lBg: 'MidnightBlue', rBg: 'SteelBlue', lTxt: 'Bisque', rTxt: 'White', font: 'Verdana', style: 'flat' as const },
    { name: 'Monochrome', lBg: 'Black', rBg: 'White', lTxt: 'White', rTxt: 'Black', font: "'Courier New', Courier, monospace", style: 'flat' as const }
];

const StyleControls = ({ config, setConfig }: { config: TextStyleConfig, setConfig: React.Dispatch<React.SetStateAction<TextStyleConfig>> }) => (
    <div className="flex flex-col gap-3">
        <CustomSelect options={FONT_OPTIONS} value={config.fontFamily} onChange={(val) => setConfig({ ...config, fontFamily: val })} />
        <div className="flex bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
            <button onClick={() => setConfig({ ...config, isBold: !config.isBold })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors ${config.isBold ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><BoldIcon /></button>
            <button onClick={() => setConfig({ ...config, isItalic: !config.isItalic })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isItalic ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><ItalicIcon /></button>
            <button onClick={() => setConfig({ ...config, isUnderline: !config.isUnderline })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isUnderline ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><UnderlineIcon /></button>
            <button onClick={() => setConfig({ ...config, isStrikethrough: !config.isStrikethrough })} className={`flex-1 p-2 flex justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border-l border-gray-200 dark:border-gray-700 ${config.isStrikethrough ? 'bg-anilist-blue text-white' : 'text-gray-600'}`}><StrikethroughIcon /></button>
        </div>
    </div>
);

const BadgePreview = ({ config, isStatic, previewLabel, previewCount, previewLabel2, previewCount2 }: any) => {
    const [svg, setSvg] = useState<string>('');

    useEffect(() => {
        let isMounted = true;
        
        const loadPreview = async () => {
            const [ls, le, rs, re] = await Promise.all([
                config.iconLS ? fetchIconSvg(resolveSlug(config.iconLS)) : Promise.resolve(null),
                config.iconLE ? fetchIconSvg(resolveSlug(config.iconLE)) : Promise.resolve(null),
                config.iconRS ? fetchIconSvg(resolveSlug(config.iconRS)) : Promise.resolve(null),
                config.iconRE ? fetchIconSvg(resolveSlug(config.iconRE)) : Promise.resolve(null),
            ]);
            
            if (!isMounted) return;
            
            generateBadgeSvg({
                label: previewLabel, 
                count: previewCount, 
                style: config.localStyle, 
                leftColor: config.leftColor, rightColor: config.rightColor, 
                leftTextColor: config.leftTextColor, rightTextColor: config.rightTextColor, 
                minDigits: config.minDigits, 
                leftStyle: config.leftStyle, rightStyle: config.rightStyle, 
                renderLeft: config.renderLeft, renderRight: config.renderRight, 
                isCycle: isStatic ? config.enableStaticAnim : (config.localMetric === 'cycle'),
                secondLabel: previewLabel2, 
                secondCount: previewCount2, 
                animationType: config.localAnim, 
                cycleInterval: config.cycleInterval,
                logos: { leftStart: ls || undefined, leftEnd: le || undefined, rightStart: rs || undefined, rightEnd: re || undefined },
                standalone: false
            }).then(res => {
                if (isMounted) setSvg(res);
            });
        };
        
        loadPreview();

        return () => { isMounted = false; };
    }, [config, isStatic, previewLabel, previewCount, previewLabel2, previewCount2]);

    return <div className="scale-[0.8] origin-left" dangerouslySetInnerHTML={{ __html: svg }} />;
};

const Pulse = () => {
  const { currentUser, isLoadingUser, logout, showToast, t, theme, language } = useApp();
  const [viewMode, setViewMode] = useState<ViewMode>('selection');
  const [pulseData, setPulseData] = useState<PulseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [createUsername, setCreateUsername] = useState('');
  const [creationError, setCreationError] = useState('');
  
  // Settings Shared
  const [localStyle, setLocalStyle] = useState<'flat' | 'plastic'>('flat');
  const [primaryLabel, setPrimaryLabel] = useState('Profile Views');
  const [leftColor, setLeftColor] = useState('SlateGray');
  const [rightColor, setRightColor] = useState('SkyBlue');
  const [leftTextColor, setLeftTextColor] = useState('White');
  const [rightTextColor, setRightTextColor] = useState('White');
  const [renderLeft, setRenderLeft] = useState(true);
  const [renderRight, setRenderRight] = useState(true);
  const [minDigits, setMinDigits] = useState(0);
  const [leftStyle, setLeftStyle] = useState<TextStyleConfig>({ fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false });
  const [rightStyle, setRightStyle] = useState<TextStyleConfig>({ fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false });
  
  // Animation specific
  const [localAnim, setLocalAnim] = useState<'typing' | 'terminal' | 'fade' | 'slide' | 'zoom'>('typing');
  const [cycleInterval, setCycleInterval] = useState(5);
  
  // Dynamic specific
  const [localMetric, setLocalMetric] = useState<'views' | 'visitors' | 'cycle'>('views');
  const [secondaryLabel, setSecondaryLabel] = useState('Daily Visitors');
  const [resetTimezone, setResetTimezone] = useState('UTC');
  
  // Static specific
  const [staticMessage, setStaticMessage] = useState('Awesome');
  const [enableStaticAnim, setEnableStaticAnim] = useState(false);
  const [staticLabel2, setStaticLabel2] = useState('Static');
  const [staticMessage2, setStaticMessage2] = useState('Badge');

  // Icons
  const [iconLS, setIconLS] = useState('');
  const [iconLE, setIconLE] = useState('');
  const [iconRS, setIconRS] = useState('');
  const [iconRE, setIconRE] = useState('');
  const [iconSvgs, setIconSvgs] = useState<{ls?: string, le?: string, rs?: string, re?: string}>({});
  
  const [activeIntegrationTab, setActiveIntegrationTab] = useState<IntegrationTab>('markdown');
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [animCounter, setAnimCounter] = useState(0);

  // Import Feature
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [showAccessKeyModal, setShowAccessKeyModal] = useState(false);
  const [newAccessKey, setNewAccessKey] = useState('');

  // Saved Badges List
  const [savedDrafts, setSavedDrafts] = useState<SavedBadge[]>([]);
  const [savedTokens, setSavedTokens] = useState<SavedPulseToken[]>(() => readSavedPulseTokens());

  const persistTokenLocally = useCallback((username: string, accessKey: string) => {
      if (!accessKey) return;
      localStorage.setItem('pulse_access_key', accessKey);
      setSavedTokens(prev => {
          const cleanUser = username.trim() || 'Unknown';
          const filtered = prev.filter(item => item.accessKey !== accessKey && item.username.toLowerCase() !== cleanUser.toLowerCase());
          const updated = [{ username: cleanUser, accessKey, savedAt: Date.now() }, ...filtered];
          writeSavedPulseTokens(updated);
          return updated;
      });
  }, []);

  const removeSavedTokenLocally = useCallback((accessKey: string) => {
      if (localStorage.getItem('pulse_access_key') === accessKey) {
          localStorage.removeItem('pulse_access_key');
      }
      setSavedTokens(prev => {
          const updated = prev.filter(item => item.accessKey !== accessKey);
          writeSavedPulseTokens(updated);
          return updated;
      });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setAnimCounter(prev => (prev + 1) % 1000), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadSavedDrafts();
  }, [viewMode]); 

  const loadSavedDrafts = async () => {
      const drafts = await dbService.getAllBadges();
      setSavedDrafts(drafts.sort((a,b) => b.updatedAt - a.updatedAt));
  };

  const handleSaveBadge = async (isAuto = false) => {
      const config = {
          localStyle, primaryLabel, secondaryLabel, localLabel: primaryLabel, dynamicLabel2: secondaryLabel,
          leftColor, rightColor, leftTextColor, rightTextColor, renderLeft, renderRight, minDigits, leftStyle, rightStyle,
          localAnim, cycleInterval, localMetric, resetTimezone, staticMessage, enableStaticAnim, staticLabel2, staticMessage2, 
          iconLS, iconLE, iconRS, iconRE, viewMode
      };
      
      const type = viewMode === 'static' ? 'static' : 'dynamic';
      const id = isAuto ? `recent_${type}` : `${type}_${Date.now()}`;
      const name = isAuto ? `${t('autoSave')} ${type === 'static' ? t('staticPulse') : t('dynamicPulse')}` : (viewMode === 'static' ? `${primaryLabel} : ${staticMessage}` : `${pulseData?.user_id || 'User'}'s Pulse`);
      
      await dbService.saveBadge({ id, name, config, updatedAt: Date.now(), type });
      if (!isAuto) {
          showToast('Badge saved to drafts', 'success');
      }
      loadSavedDrafts();
  };

  // Auto-save effect
  useEffect(() => {
      if (viewMode === 'selection') return;
      const timer = setTimeout(() => {
          handleSaveBadge(true);
      }, 1000);
      return () => clearTimeout(timer);
  }, [viewMode, localStyle, primaryLabel, secondaryLabel, leftColor, rightColor, leftTextColor, rightTextColor, renderLeft, renderRight, minDigits, leftStyle, rightStyle, localAnim, cycleInterval, localMetric, resetTimezone, staticMessage, enableStaticAnim, staticLabel2, staticMessage2, iconLS, iconLE, iconRS, iconRE]);

  const loadBadgeConfig = (saved: SavedBadge) => {
      const c = saved.config;
      const targetMode = c.viewMode || (saved.type === 'static' ? 'static' : 'dynamic');
      setViewMode(targetMode);

      if (c.localStyle) setLocalStyle(c.localStyle);
      if (c.primaryLabel !== undefined) setPrimaryLabel(c.primaryLabel);
      else if (c.localLabel !== undefined) setPrimaryLabel(c.localLabel);
      if (c.leftColor) setLeftColor(c.leftColor);
      if (c.rightColor) setRightColor(c.rightColor);
      if (c.leftTextColor) setLeftTextColor(c.leftTextColor);
      if (c.rightTextColor) setRightTextColor(c.rightTextColor);
      if (c.renderLeft !== undefined) setRenderLeft(c.renderLeft);
      if (c.renderRight !== undefined) setRenderRight(c.renderRight);
      if (c.minDigits !== undefined) setMinDigits(c.minDigits);
      if (c.leftStyle) setLeftStyle(c.leftStyle);
      if (c.rightStyle) setRightStyle(c.rightStyle);
      if (c.localAnim) setLocalAnim(c.localAnim);
      if (c.cycleInterval) setCycleInterval(c.cycleInterval);
      if (c.localMetric) setLocalMetric(c.localMetric);
      if (c.secondaryLabel !== undefined) setSecondaryLabel(c.secondaryLabel);
      else if (c.dynamicLabel2 !== undefined) setSecondaryLabel(c.dynamicLabel2);
      if (c.resetTimezone) setResetTimezone(c.resetTimezone);
      if (c.staticMessage) setStaticMessage(c.staticMessage);
      if (c.enableStaticAnim !== undefined) setEnableStaticAnim(c.enableStaticAnim);
      if (c.staticLabel2) setStaticLabel2(c.staticLabel2);
      if (c.staticMessage2) setStaticMessage2(c.staticMessage2);
      setIconLS(c.iconLS || ''); setIconLE(c.iconLE || ''); setIconRS(c.iconRS || ''); setIconRE(c.iconRE || '');
      
      showToast(`${targetMode === 'static' ? t('staticPulse') : t('dynamicPulse')} loaded`, 'info');
  };

  const handleImportFromCode = () => {
    let urlStr = importCode.trim();
    const mdMatch = importCode.match(/!\[.*?\]\((.*?)\)/);
    const htmlMatch = importCode.match(/src=["'](.*?)["']/);
    
    if (mdMatch) urlStr = mdMatch[1];
    else if (htmlMatch) urlStr = htmlMatch[1];

    try {
      if (!urlStr.startsWith('http')) {
        urlStr = window.location.origin + (urlStr.startsWith('/') ? '' : '/') + urlStr;
      }
      
      const url = new URL(urlStr);
      const params = url.searchParams;

      const p = (key: string) => params.get(key);

      const normalizeColor = (raw: string | null) => {
          if (!raw) return null;
          const c = raw.trim();
          if (/^[0-9a-fA-F]{3,8}$/.test(c)) return `#${c}`;
          return c;
      };

      const mapToFullFont = (fontName: string | null) => {
          if (!fontName) return null;
          const query = fontName.toLowerCase().replace(/['"]/g, '').trim();
          const found = FONT_OPTIONS.find(o => o.value.toLowerCase().includes(query) || o.label.toLowerCase().includes(query));
          return found ? found.value : null;
      };

      const cleanAndDetect = (text: string) => {
          let cleanText = text;
          const styles = { bold: false, italic: false, underline: false };
          
          if (/\*\*|__/.test(cleanText)) {
              styles.bold = true;
              cleanText = cleanText.replace(/\*\*|__/g, '');
          }
          if (/\*|_/.test(cleanText)) {
              styles.italic = true;
              cleanText = cleanText.replace(/\*|_/g, '');
          }
          if (/<u>|<\/u>/.test(cleanText)) {
              styles.underline = true;
              cleanText = cleanText.replace(/<u>|<\/u>/g, '');
          }
          return { cleanText, styles };
      };

      // ... (Shields.io logic remains similar but abbreviated for this snippet if needed)

      if (params.has('primary_label') || params.has('label')) {
          const raw = p('primary_label') || p('label')!;
          const d = cleanAndDetect(raw);
          setPrimaryLabel(d.cleanText);
          setLeftStyle(prev => ({ ...prev, isBold: params.has('leftBold') ? p('leftBold') === '1' : d.styles.bold }));
      }
      if (params.has('secondary_label')) {
          const d = cleanAndDetect(p('secondary_label')!);
          setSecondaryLabel(d.cleanText);
      }
      if (params.has('message')) {
          const d = cleanAndDetect(p('message')!);
          setStaticMessage(d.cleanText);
          setRightStyle(prev => ({ ...prev, isBold: params.has('rightBold') ? p('rightBold') === '1' : d.styles.bold }));
      }
      if (params.has('style')) setLocalStyle(p('style') as any);
      
      const lCol = normalizeColor(params.get('leftColor'));
      if (lCol) setLeftColor(lCol);
      const rCol = normalizeColor(params.get('rightColor'));
      if (rCol) setRightColor(rCol);
      const lTCol = normalizeColor(params.get('leftTextColor'));
      if (lTCol) setLeftTextColor(lTCol);
      const rTCol = normalizeColor(params.get('rightTextColor'));
      if (rTCol) setRightTextColor(rTCol);

      const lFont = mapToFullFont(p('leftFont'));
      if (lFont) setLeftStyle(prev => ({ ...prev, fontFamily: lFont }));
      const rFont = mapToFullFont(p('rightFont'));
      if (rFont) setRightStyle(prev => ({ ...prev, fontFamily: rFont }));

      if (params.has('leftBold')) setLeftStyle(prev => ({ ...prev, isBold: p('leftBold') === '1' }));
      if (params.has('rightBold')) setRightStyle(prev => ({ ...prev, isBold: p('rightBold') === '1' }));
      if (params.has('leftItalic')) setLeftStyle(prev => ({ ...prev, isItalic: p('leftItalic') === '1' }));
      if (params.has('rightItalic')) setRightStyle(prev => ({ ...prev, isItalic: p('rightItalic') === '1' }));

      if (params.has('minDigits')) setMinDigits(parseInt(p('minDigits')!));
      if (params.has('renderLeft')) setRenderLeft(p('renderLeft') === '1');
      if (params.has('renderRight')) setRenderRight(p('renderRight') === '1');
      if (params.has('isCycle')) setEnableStaticAnim(p('isCycle') === '1');
      if (params.has('label2')) setStaticLabel2(p('label2')!);
      if (params.has('message2')) setStaticMessage2(p('message2')!);
      if (params.has('anim')) setLocalAnim(p('anim') as any);
      if (params.has('cycleInterval')) setCycleInterval(parseInt(p('cycleInterval')!));
      if (params.has('lIconS')) setIconLS(p('lIconS')!);
      if (params.has('lIconE')) setIconLE(p('lIconE')!);
      if (params.has('rIconS')) setIconRS(p('rIconS')!);
      if (params.has('rIconE')) setIconRE(p('rIconE')!);
      
      if (url.pathname.includes('/api/pulse/') && !url.hostname.includes('shields.io')) {
          setLocalMetric('views');
      }

      showToast('Settings imported', 'success');
      setIsImportModalOpen(false);
      setImportCode('');
    } catch (e) {
      showToast('Invalid badge URL', 'error');
    }
  };

  const deleteBadgeDraft = async (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (confirm('Delete this draft?')) {
          await dbService.deleteBadge(id);
          loadSavedDrafts();
      }
  };

  // Effect to load icon SVG strings for the preview generator
  useEffect(() => {
    let active = true;
    const loadIcons = async () => {
        try {
          const [ls, le, rs, re] = await Promise.all([
              iconLS ? fetchIconSvg(resolveSlug(iconLS)) : Promise.resolve(null),
              iconLE ? fetchIconSvg(resolveSlug(iconLE)) : Promise.resolve(null),
              iconRS ? fetchIconSvg(resolveSlug(iconRS)) : Promise.resolve(null),
              iconRE ? fetchIconSvg(resolveSlug(iconRE)) : Promise.resolve(null),
          ]);
          if (active) {
            setIconSvgs({ 
                ls: ls || undefined, 
                le: le || undefined, 
                rs: rs || undefined, 
                re: re || undefined 
            });
          }
        } catch (e) {
          console.error("Failed to load icons for preview", e);
        }
    };
    
    const timeoutId = setTimeout(loadIcons, 300);
    return () => { active = false; clearTimeout(timeoutId); };
  }, [iconLS, iconLE, iconRS, iconRE]); // Removed color deps

  const loadPulseData = useCallback(async (id: string, type: 'username' | 'key') => {
    setIsLoading(true);
    setPulseData(null);
    try {
      const queryParam = type === 'username' ? `owner_id=${id}` : `key=${id}`;
      const fetchUrl = `${window.location.origin}/api/pulse?format=json&${queryParam}`;
      
      const response = await fetch(fetchUrl);
      
      if (response.ok) {
        const data = await response.json();
        const m = mapRowToPulseData(data as DB_Pulse);
        setPulseData(m);
        const localMatch = readSavedPulseTokens().find(t => t.username.toLowerCase() === m.user_id.toLowerCase())?.accessKey || '';
        const resolvedKey = data.access_key || (type === 'key' ? id.trim() : localMatch);
        if (resolvedKey) persistTokenLocally(m.user_id, resolvedKey);
        const s = m.settings;
        setLocalStyle(s.style);
        setPrimaryLabel(s.primaryLabel || s.label || 'Profile Views');
        setSecondaryLabel(s.secondaryLabel || s.secondLabel || 'Daily Visitors');
        setLocalMetric(s.displayMetric);
        setLocalAnim(s.animationType);
        setResetTimezone(s.resetTimezone || 'UTC');
        setLeftColor(s.leftColor); setRightColor(s.rightColor); setLeftTextColor(s.leftTextColor); setRightTextColor(s.rightTextColor);
        setMinDigits(s.minDigits); setLeftStyle(s.leftStyle); setRightStyle(s.rightStyle);
        setRenderLeft(s.renderLeft); setRenderRight(s.renderRight); setCycleInterval(s.cycleInterval);
        setIconLS(s.icons.leftStart || ''); setIconLE(s.icons.leftEnd || ''); setIconRS(s.icons.rightStart || ''); setIconRE(s.icons.rightEnd || '');
      } else {
          if (type === 'key') {
              removeSavedTokenLocally(id.trim());
              showToast('Invalid key or unauthorized', 'error');
              setPulseData(null);
          }
      }
    } catch (e) { 
    } finally { 
        setIsLoading(false); 
    }
  }, [showToast, persistTokenLocally, removeSavedTokenLocally]);

  useEffect(() => {
    if (isLoadingUser) return;
    if (IS_LOGIN_ENABLED && currentUser) {
        if (viewMode === 'dynamic') {
            loadPulseData(String(currentUser.id), 'username');
        }
    } else {
        const persistedKey = localStorage.getItem('pulse_access_key');
        if (persistedKey && viewMode === 'dynamic') {
            loadPulseData(persistedKey, 'key');
        }
    }
  }, [currentUser, isLoadingUser, viewMode, loadPulseData]);


  const handleEnterDynamic = () => {
      setViewMode('dynamic');
  };

  const handleCreatePulse = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = (IS_LOGIN_ENABLED && currentUser) ? currentUser.name : createUsername;
    if (!user.trim()) return;
    setIsLoading(true); setCreationError('');
    try {
        const response = await fetch('/api/pulse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user, owner_anilist_id: currentUser?.id })
        });
        
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${response.status}`);
        }
        
        const { key } = await response.json();
        
        persistTokenLocally(user.trim(), key);
        await loadPulseData(key, 'key');
        setViewMode('dynamic');
        
        if (!IS_LOGIN_ENABLED || !currentUser) {
            setNewAccessKey(key);
            setShowAccessKeyModal(true);
        }
    } catch (err: any) { setCreationError(err.message || 'Failed to create'); } finally { setIsLoading(false); }
  };

  const saveChanges = async () => {
    if (!pulseData) return;
    const key =
      localStorage.getItem('pulse_access_key') ||
      pulseData.access_key ||
      savedTokens.find(t => t.username.toLowerCase() === pulseData.user_id.toLowerCase())?.accessKey;
    if (!key) {
      showToast('Access key required to save changes', 'error');
      return;
    }
    setSaveStatus('saving');
    
    try {
      const updateData = {
        color: rightColor, right_color: rightColor, left_color: leftColor, left_text_color: leftTextColor, right_text_color: rightTextColor,
        min_digits: minDigits, style: localStyle,
        primary_label: primaryLabel, secondary_label: secondaryLabel,
        label: primaryLabel, second_label: secondaryLabel,
        display_metric: localMetric, animation_type: localAnim, cycle_interval: cycleInterval,
        reset_timezone: resetTimezone,
        left_font_family: leftStyle.fontFamily, left_is_bold: leftStyle.isBold, left_is_italic: leftStyle.isItalic, left_is_underline: leftStyle.isUnderline, left_is_strikethrough: leftStyle.isStrikethrough,
        right_font_family: rightStyle.fontFamily, right_is_bold: rightStyle.isBold, right_is_italic: rightStyle.isItalic, right_is_underline: rightStyle.isUnderline, right_is_strikethrough: rightStyle.isStrikethrough,
        render_left: renderLeft, render_right: renderRight, left_icon_start: iconLS || null, left_icon_end: iconLE || null, right_icon_start: iconRS || null, right_icon_end: iconRE || null,
      };

      const response = await fetch('/api/pulse', {
          method: 'PATCH',
          headers: {
              'Content-Type': 'application/json',
              'x-pulse-access-key': key
          },
          body: JSON.stringify(updateData)
      });

      if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP ${response.status}`);
      }

      setPulseData(prev => prev ? {
          ...prev,
          daily_unique_count: getEffectiveDailyCount(prev.daily_unique_count, prev.daily_reset_date, resetTimezone),
          last_updated: new Date().toISOString(),
          settings: {
              ...prev.settings,
              primaryLabel,
              secondaryLabel,
              label: primaryLabel,
              secondLabel: secondaryLabel,
              resetTimezone,
              displayMetric: localMetric
          }
      } : prev);
      
      setSaveStatus('saved'); 
      showToast(t('saveSettings') + ' - Success', 'success'); 
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (e: any) { 
      console.error(e);
      setSaveStatus('error'); 
      showToast(e.message || 'Error saving - Check permissions', 'error'); 
    }
  };

  const applyTheme = (t: typeof PRESET_THEMES[0]) => {
      setLeftColor(t.lBg); setRightColor(t.rBg); setLeftTextColor(t.lTxt); setRightTextColor(t.rTxt); setLocalStyle(t.style);
      setLeftStyle(prev => ({ ...prev, fontFamily: t.font })); setRightStyle(prev => ({ ...prev, fontFamily: t.font }));
  };

  const getIntegrationUrl = () => {
    let origin = window.location.origin;
    if (origin.includes('run.app')) {
        origin = 'https://profilepulse-ani.vercel.app';
    }
    const cleanFont = (f: string) => f.split(',')[0].replace(/['"]/g, '').trim();
    if (viewMode === 'static') {
        const p = new URLSearchParams();
        p.append('label', primaryLabel); p.append('message', staticMessage); p.append('style', localStyle);
        p.append('leftColor', leftColor.replace('#', '')); p.append('rightColor', rightColor.replace('#', '')); p.append('leftTextColor', leftTextColor.replace('#', '')); p.append('rightTextColor', rightTextColor.replace('#', ''));
        p.append('leftFont', cleanFont(leftStyle.fontFamily)); p.append('rightFont', cleanFont(rightStyle.fontFamily));
        if (minDigits > 0) p.append('minDigits', minDigits.toString());
        if (leftStyle.isBold) p.append('leftBold', '1'); 
        if (leftStyle.isItalic) p.append('leftItalic', '1');
        if (leftStyle.isUnderline) p.append('leftUnderline', '1');
        if (leftStyle.isStrikethrough) p.append('leftStrike', '1');
        
        if (!rightStyle.isBold) p.append('rightBold', '0'); 
        if (rightStyle.isItalic) p.append('rightItalic', '1');
        if (rightStyle.isUnderline) p.append('rightUnderline', '1');
        if (rightStyle.isStrikethrough) p.append('rightStrike', '1');
        
        if (!renderLeft) p.append('renderLeft', '0'); 
        if (!renderRight) p.append('renderRight', '0');
        if (iconLS) p.append('lIconS', iconLS); if (iconLE) p.append('lIconE', iconLE); if (iconRS) p.append('rIconS', iconRS); if (iconRE) p.append('rIconE', iconRE);
        if (enableStaticAnim) {
            p.append('isCycle', '1');
            p.append('label2', staticLabel2);
            p.append('message2', staticMessage2);
            p.append('anim', localAnim);
            p.append('cycleInterval', cycleInterval.toString());
        }
        return `${origin}/api/pulse.svg?${p.toString()}`;
    }
    return `${origin}/api/pulse/${encodeURIComponent(pulseData?.user_id || '')}.svg`;
  };

  const copy = (txt: string, id: string) => {
    navigator.clipboard.writeText(txt); setCopiedStates(p => ({...p, [id]: true})); showToast(t('copyCode'), 'success'); setTimeout(() => setCopiedStates(p => ({...p, [id]: false})), 2000);
  };

  const isStatic = viewMode === 'static';
  const isDynamic = viewMode === 'dynamic';

  const [dynBadge, setDynBadge] = useState('');
  const [statBadge, setStatBadge] = useState('');

  useEffect(() => {
    let isMounted = true;
    generateBadgeSvg({ label: Math.floor(animCounter / 5) % 2 === 0 ? 'Views' : 'Daily Visitors', count: animCounter % 10, style: 'flat', leftColor: 'SlateGray', rightColor: 'SkyBlue', leftTextColor: 'White', rightTextColor: 'White', minDigits: 0, leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false }, rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false }, renderLeft: true, renderRight: true, standalone: true }).then(res => {
        if (isMounted) setDynBadge(res.replace('<?xml version="1.0" encoding="UTF-8"?>', ''));
    });
    return () => { isMounted = false; };
  }, [animCounter]);

  useEffect(() => {
    let isMounted = true;
    generateBadgeSvg({ label: 'Hello', count: 'World', style: 'flat', leftColor: 'DeepPink', rightColor: 'Cyan', leftTextColor: 'White', rightTextColor: 'White', minDigits: 0, leftStyle: { fontFamily: 'Verdana', isBold: false, isItalic: false, isUnderline: false, isStrikethrough: false }, rightStyle: { fontFamily: 'Verdana', isBold: true, isItalic: false, isUnderline: false, isStrikethrough: false }, renderLeft: true, renderRight: true, standalone: true }).then(res => {
        if (isMounted) setStatBadge(res.replace('<?xml version="1.0" encoding="UTF-8"?>', ''));
    });
    return () => { isMounted = false; };
  }, []);

  const isCycle = isDynamic ? (localMetric === 'cycle') : enableStaticAnim;
  
  const previewLabel = primaryLabel;
  const previewCount = isStatic
    ? staticMessage
    : (localMetric === 'visitors'
        ? (pulseData ? pulseData.daily_unique_count : 45)
        : (pulseData ? pulseData.view_count : 123));
  
  const previewLabel2 = isStatic ? staticLabel2 : secondaryLabel;
  const previewCount2 = isStatic ? staticMessage2 : (pulseData ? pulseData.daily_unique_count : 45);

  const [previewSvg, setPreviewSvg] = useState('');

  useEffect(() => {
    let isMounted = true;
    generateBadgeSvg({ 
        label: previewLabel, 
        count: previewCount, 
        style: localStyle, 
        leftColor, rightColor, leftTextColor, rightTextColor, minDigits, leftStyle, rightStyle, renderLeft, renderRight, 
        isCycle, 
        secondLabel: previewLabel2, 
        secondCount: previewCount2, 
        animationType: localAnim, 
        cycleInterval, 
        logos: { leftStart: iconSvgs.ls, leftEnd: iconSvgs.le, rightStart: iconSvgs.rs, rightEnd: iconSvgs.re }, 
        standalone: false
    }).then(res => {
        if (isMounted) setPreviewSvg(res);
    });
    return () => { isMounted = false; };
  }, [previewLabel, previewCount, localStyle, leftColor, rightColor, leftTextColor, rightTextColor, minDigits, leftStyle, rightStyle, renderLeft, renderRight, isCycle, previewLabel2, previewCount2, localAnim, cycleInterval, iconSvgs]);

  if (isLoadingUser) return <div className="flex items-center justify-center min-h-[60vh] animate-pulse"><div className="w-12 h-12 bg-anilist-blue rounded-full"></div></div>;



  if (viewMode === 'selection') {
      return (
          <div className="max-w-4xl mx-auto py-16 px-6">
              <h1 className="text-4xl font-extrabold text-center mb-12 text-gray-800 dark:text-white uppercase tracking-tighter">{t('accessPulse')}</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white dark:bg-anilist-gray rounded-3xl p-8 border border-gray-200 dark:border-anilist-highlight shadow-xl hover:scale-[1.02] transition-all flex flex-col">
                      <div className="h-20 flex items-center justify-center mb-6" dangerouslySetInnerHTML={{ __html: statBadge }} />
                      <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">{t('staticPulse')}</h2>
                      <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm leading-relaxed flex-grow">{t('staticPulseDesc')}</p>
                      <button onClick={() => setViewMode('static')} className="w-full bg-gray-100 dark:bg-gray-800 hover:bg-anilist-blue hover:text-white py-4 rounded-2xl font-bold transition-all">{t('goStatic')}</button>
                  </div>
                  <div className="bg-white dark:bg-anilist-gray rounded-3xl p-8 border-2 border-anilist-blue shadow-xl hover:scale-[1.02] transition-all flex flex-col relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-anilist-blue text-white text-[10px] px-4 py-1 font-black uppercase">{t('liveCounter')}</div>
                      <div className="h-20 flex items-center justify-center mb-6" dangerouslySetInnerHTML={{ __html: dynBadge }} />
                      <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">{t('dynamicPulse')}</h2>
                      <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm leading-relaxed flex-grow">{t('dynamicPulseDesc')}</p>
                      <button onClick={handleEnterDynamic} className="w-full bg-anilist-blue text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-blue-500 transition-all">{t('setupDynamic')}</button>
                  </div>
              </div>
          </div>
      );
  }



  if (isDynamic && !pulseData && !isLoading) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-6 text-center animate-fade-in-up">
        <button onClick={() => setViewMode('selection')} className="text-anilist-blue hover:underline text-sm font-bold mb-8 inline-flex items-center gap-1.5"><ArrowLeftIcon size={15} /> {t('backToTools')}</button>
        <h1 className="text-4xl font-black text-gray-800 dark:text-white uppercase tracking-tighter mb-4">{t('setupDynamic')}</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-12">Choose how you'd like to access or create your dynamic Pulse badge.</p>

        <div className="space-y-8">
          {IS_LOGIN_ENABLED && (
            <div className="bg-white dark:bg-anilist-gray rounded-3xl p-8 border-2 border-anilist-blue shadow-lg">
              <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-2">{t('recommended')}: {t('linkAnilist')}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">{t('linkAnilistDesc')}</p>
              {currentUser ? (
                <div className="flex flex-col items-center gap-4">
                  <p className="text-sm">{t('loggedInAs')} <span className="font-bold text-anilist-blue">{currentUser.name}</span>.</p>
                  <button onClick={() => loadPulseData(String(currentUser.id), 'username')} className="bg-anilist-blue text-white py-3 px-8 rounded-xl font-bold shadow-lg hover:bg-blue-500">{t('manageMyPulse')}</button>
                </div>
              ) : (
                <a href={ANILIST_AUTH_URL} className="inline-block bg-anilist-blue text-white py-3 px-8 rounded-xl font-bold shadow-lg hover:bg-blue-500 transition-all">{t('login')} with Anilist</a>
              )}
            </div>
          )}

          <div className="bg-white dark:bg-anilist-gray rounded-3xl p-8 border border-gray-200 dark:border-anilist-highlight">
            <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-2">{t('haveKey')}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">{t('haveKeyDesc')}</p>
            <form onSubmit={e => { e.preventDefault(); loadPulseData(keyInput.trim(), 'key'); }} className="flex gap-2">
              <input value={keyInput} onChange={e => setKeyInput(e.target.value)} placeholder={t('enterKey')} className="flex-1 bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-3 rounded-xl text-sm outline-none focus:border-anilist-blue" />
              <button type="submit" disabled={!keyInput} className="bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-white py-3 px-6 rounded-xl font-bold hover:bg-anilist-blue hover:text-white disabled:opacity-50 transition-all">{t('load')}</button>
            </form>
            {savedTokens.length > 0 && (
              <div className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-800 text-left">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Saved on this device</p>
                <div className="space-y-2">
                  {savedTokens.map(token => (
                    <div key={token.accessKey} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-800">
                      <button
                        type="button"
                        onClick={() => loadPulseData(token.accessKey, 'key')}
                        className="flex-1 flex items-center justify-between text-left group"
                      >
                        <span className="text-sm font-bold text-gray-800 dark:text-white group-hover:text-anilist-blue transition-colors">{token.username}</span>
                        <span className="text-[11px] font-mono text-gray-400">••••{token.accessKey.slice(-6)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSavedTokenLocally(token.accessKey)}
                        className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                        title="Remove saved token"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-anilist-gray rounded-3xl p-8 border border-gray-200 dark:border-anilist-highlight">
            <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-2">{t('createNew')}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">{t('createNewDesc')}</p>
            <form onSubmit={handleCreatePulse} className="flex gap-2">
              <input value={createUsername} onChange={e => setCreateUsername(e.target.value)} placeholder="Anilist Username..." className="flex-1 bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-3 rounded-xl text-sm outline-none focus:border-anilist-blue" />
              <button type="submit" disabled={!createUsername || isLoading} className="bg-gray-800 dark:bg-gray-100 text-white dark:text-black py-3 px-6 rounded-xl font-bold hover:bg-black disabled:opacity-50 transition-all">
                {isLoading ? <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin mx-auto" /> : t('create')}
              </button>
            </form>
            {creationError && <p className="text-red-500 text-xs mt-4">{creationError}</p>}
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-[60vh] animate-pulse"><div className="w-12 h-12 bg-anilist-blue rounded-full"></div></div>;
  }
  


  const url = getIntegrationUrl();
  const snippets = { markdown: `[![Badge](${url})](https://profilepulse-ani.vercel.app)`, html: `<img src="${url}" alt="Badge">`, url: url };

  // Helper variables for managing saved drafts
  const recentStatic = savedDrafts.find(d => d.id === 'recent_static');
  const manualStatic = savedDrafts.filter(d => d.type === 'static' && d.id !== 'recent_static');
  
  const recentDynamic = savedDrafts.find(d => d.id === 'recent_dynamic');
  const manualDynamic = savedDrafts.filter(d => d.type === 'dynamic' && d.id !== 'recent_dynamic');

  return (
    <div className="w-full space-y-0" key={language}>
        {/* Header Section with Scroll Fix */}
        <div className="w-full overflow-x-auto no-scrollbar border-b border-transparent">
            <div className="max-w-6xl mx-auto p-6 flex items-center justify-between min-w-max gap-8">
                <div className="flex items-center gap-4">
                    <button onClick={() => setViewMode('selection')} className="text-anilist-blue hover:underline text-sm font-bold whitespace-nowrap inline-flex items-center gap-1.5"><ArrowLeftIcon size={15} /> {t('availableTools')}</button>
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-anilist-blue flex-shrink-0"></span>
                        <h2 className="text-2xl font-black text-gray-800 dark:text-white uppercase tracking-tighter whitespace-nowrap">{isStatic ? t('staticPulse') : `${pulseData?.user_id || 'User'}'s ${t('dynamicPulse')}`}</h2>
                    </div>
                </div>
                <div className="flex items-center gap-4 ml-4">
                    <button onClick={() => handleSaveBadge(false)} className="bg-white/50 dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight px-4 py-2 rounded-xl text-xs font-bold text-anilist-blue hover:bg-anilist-blue hover:text-white transition-all shadow-sm uppercase tracking-tighter whitespace-nowrap">{t('manualSave')}</button>
                    {isDynamic && <button onClick={() => { localStorage.removeItem('pulse_access_key'); setPulseData(null); }} className="text-red-400 font-bold text-xs uppercase hover:underline whitespace-nowrap">{t('switchUser')}</button>}
                </div>
            </div>
        </div>

        <div className="sticky top-[73px] z-40 bg-white/90 dark:bg-anilist-dark/90 backdrop-blur-xl border-y border-gray-200 dark:border-anilist-highlight py-4 px-6 shadow-xl">
            <div className="max-w-6xl mx-auto">
                <div className="p-4 bg-grid-pattern rounded-2xl flex items-center min-h-[100px] border border-gray-100 dark:border-gray-800 shadow-inner overflow-x-auto overflow-y-hidden">
                    <div key={`${previewLabel}-${previewCount}-${previewLabel2}-${previewCount2}-${isCycle}-${localAnim}-${cycleInterval}-${iconLS}-${iconLE}-${iconRS}-${iconRE}-${leftTextColor}-${rightTextColor}`} className="mx-auto flex-shrink-0 drop-shadow-2xl py-2" dangerouslySetInnerHTML={{ __html: previewSvg }} />
                </div>
            </div>
        </div>

        <div className="max-w-6xl mx-auto p-6 pt-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up pb-20">
                <div className="lg:col-span-7 space-y-8">
                    {/* Theme Presets */}
                    <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl">
                        <h4 className="text-[10px] font-black uppercase text-gray-400 mb-4 tracking-widest">{t('themePresets')}</h4>
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                           {PRESET_THEMES.map(th => (
                               <button key={th.name} onClick={() => applyTheme(th)} title={th.name} className="aspect-video w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:scale-105 transition-transform relative group">
                                  <div className="absolute inset-0 flex"><div className="w-1/2 h-full" style={{ backgroundColor: th.lBg }}></div><div className="w-1/2 h-full" style={{ backgroundColor: th.rBg }}></div></div>
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center scale-75 text-green-400"><CheckIcon /></div>
                                </button>
                           ))}
                        </div>
                    </div>

                    {/* Global Configuration */}
                    <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl space-y-8">
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Dropdown label={t('globalStyle')} options={STYLE_OPTIONS} value={localStyle} onChange={v => setLocalStyle(v as any)} />
                                {isDynamic && <Dropdown label={t('displayMetric')} options={METRIC_OPTIONS} value={localMetric} onChange={v => setLocalMetric(v as any)} />}
                            </div>
                            {isDynamic && (
                                <div className="space-y-3">
                                    <TimezoneSelector
                                        label={t('resetTimezone')}
                                        value={resetTimezone}
                                        onChange={setResetTimezone}
                                        onDetect={(tz) => showToast(`Reset timezone set to ${tz}`, 'info')}
                                    />
                                    {pulseData && (
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-gray-500 dark:text-gray-400">
                                            <span>Views: <strong className="text-gray-800 dark:text-gray-200">{pulseData.view_count.toLocaleString()}</strong></span>
                                            <span aria-hidden="true">·</span>
                                            <span>Daily Visitors: <strong className="text-anilist-blue">{pulseData.daily_unique_count.toLocaleString()}</strong></span>
                                            {pulseData.last_updated && (
                                                <>
                                                    <span aria-hidden="true">·</span>
                                                    <span>Updated {new Date(pulseData.last_updated).toLocaleDateString()}</span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="space-y-6">
                            {/* LEFT SIDE CONFIG */}
                            <div className="border border-gray-100 dark:border-gray-800 p-5 rounded-2xl space-y-6 bg-gray-50/30 dark:bg-black/5">
                                <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2">
                                    <span className="text-[10px] font-black uppercase text-anilist-blue">{t('leftSegment')}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase">{t('enable')}</span>
                                        <input type="checkbox" checked={renderLeft} onChange={e => setRenderLeft(e.target.checked)} className="accent-anilist-blue" />
                                    </div>
                                </div>
                                
                                <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${!renderLeft && 'opacity-30 pointer-events-none'}`}>
                                    <div className="space-y-4">
                                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">
                                            {isDynamic && isCycle ? `${t('primaryLabel')} (Total Views)` : t('primaryLabel')}
                                        </label>
                                        <input value={primaryLabel} onChange={e => setPrimaryLabel(e.target.value)} maxLength={80} placeholder="Profile Views" className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-2.5 rounded-xl text-sm outline-none focus:border-anilist-blue" />
                                        
                                        <div className="grid grid-cols-2 gap-3">
                                          <ColorPicker label={t('background')} color={leftColor} onChange={setLeftColor} />
                                          <ColorPicker label={t('text')} color={leftTextColor} onChange={setLeftTextColor} align="right" />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-1">
                                            <h5 className="text-[9px] font-bold uppercase text-gray-400 tracking-widest">{t('icons')}</h5>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                          <IconInput label={t('iconStart')} value={iconLS} onChange={setIconLS} />
                                          <IconInput label={t('iconEnd')} value={iconLE} onChange={setIconLE} />
                                        </div>
                                        <StyleControls config={leftStyle} setConfig={setLeftStyle} />
                                    </div>
                                </div>
                            </div>

                            {/* RIGHT SIDE CONFIG */}
                            <div className="border border-gray-100 dark:border-gray-800 p-5 rounded-2xl space-y-6 bg-gray-50/30 dark:bg-black/5">
                                <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2">
                                    <span className="text-[10px] font-black uppercase text-anilist-blue">{t('rightSegment')}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase">{t('enable')}</span>
                                        <input type="checkbox" checked={renderRight} onChange={e => setRenderRight(e.target.checked)} className="accent-anilist-blue" />
                                    </div>
                                </div>
                                
                                <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${!renderRight && 'opacity-30 pointer-events-none'}`}>
                                    <div className="space-y-4">
                                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">
                                            {isDynamic && isCycle ? `${t('rightMessage')} (Total Views)` : t('rightMessage')}
                                        </label>
                                        {isStatic ? (
                                            <input value={staticMessage} onChange={e => setStaticMessage(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-2.5 rounded-xl text-sm outline-none focus:border-anilist-blue" />
                                        ) : (
                                            <div className="w-full bg-gray-100 dark:bg-anilist-dark/50 p-2.5 rounded-xl text-xs font-mono text-gray-500 border border-gray-200 dark:border-gray-800">
                                                {localMetric === 'visitors' ? '{Daily Visitors}' : '{Total Views}'}
                                            </div>
                                        )}
                                        
                                        <div className="grid grid-cols-2 gap-3">
                                          <ColorPicker label={t('background')} color={rightColor} onChange={setRightColor} />
                                          <ColorPicker label={t('text')} color={rightTextColor} onChange={setRightTextColor} align="right" />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-1">
                                            <h5 className="text-[9px] font-bold uppercase text-gray-400 tracking-widest">{t('icons')}</h5>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                          <IconInput label={t('iconStart')} value={iconRS} onChange={setIconRS} />
                                          <IconInput label={t('iconEnd')} value={iconRE} onChange={setIconRE} />
                                        </div>
                                        <StyleControls config={rightStyle} setConfig={setRightStyle} />
                                    </div>
                                </div>
                            </div>

                            {/* Static Animation Toggle */}
                            {isStatic && (
                                <div className="flex items-center justify-between p-4 bg-anilist-blue/5 rounded-2xl border border-anilist-blue/20">
                                    <div className="flex items-center gap-3">
                                        <div className="text-anilist-blue"><ActivityIcon /></div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-800 dark:text-white">{t('staticAnimation')}</p>
                                            <p className="text-[10px] text-gray-500">{t('staticAnimDesc')}</p>
                                        </div>
                                    </div>
                                    <input type="checkbox" checked={enableStaticAnim} onChange={e => setEnableStaticAnim(e.target.checked)} className="w-6 h-6 accent-anilist-blue" />
                                </div>
                            )}

                            {/* State 2 Configuration */}
                            {isCycle && (
                                <div className="border-2 border-dashed border-anilist-blue/30 p-5 rounded-2xl space-y-6 bg-anilist-blue/5 animate-fade-in">
                                    <div className="flex items-center justify-between border-b border-anilist-blue/20 pb-2">
                                        <span className="text-[10px] font-black uppercase text-anilist-blue">
                                            {isStatic ? `${t('state2')} (Alternating)` : `${t('state2')} (Daily Visitors)`}
                                        </span>
                                    </div>
                                    
                                    {isStatic ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <label className="block text-[10px] font-black uppercase text-gray-400">Left Label 2</label>
                                                <input value={staticLabel2} onChange={e => setStaticLabel2(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-2.5 rounded-xl text-sm outline-none" />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="block text-[10px] font-black uppercase text-gray-400">Right Message 2</label>
                                                <input value={staticMessage2} onChange={e => setStaticMessage2(e.target.value)} className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-2.5 rounded-xl text-sm outline-none" />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="space-y-2">
                                                    <label className="block text-[10px] font-black uppercase text-gray-400">
                                                        {t('secondaryLabel')} (Daily Visitors)
                                                    </label>
                                                    <input value={secondaryLabel} onChange={e => setSecondaryLabel(e.target.value)} maxLength={80} placeholder="Daily Visitors" className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 p-2.5 rounded-xl text-sm outline-none focus:border-anilist-blue" />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="block text-[10px] font-black uppercase text-gray-400">Right Value (Daily Visitors)</label>
                                                    <div className="w-full bg-gray-100 dark:bg-anilist-dark/50 p-2.5 rounded-xl text-xs font-mono text-gray-500 border border-gray-200 dark:border-gray-800">
                                                        {'{Daily Visitors}'}
                                                    </div>
                                                </div>
                                            </div>
                                            <p className="text-xs text-gray-500">
                                                Alternates between <span className="text-anilist-blue font-bold">{primaryLabel || 'Profile Views'}</span> (Total Views) and <span className="text-anilist-blue font-bold">{secondaryLabel || 'Daily Visitors'}</span> (Daily Visitors).
                                            </p>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-anilist-blue/10">
                                        <Dropdown label="Animation Type" options={ANIMATION_OPTIONS} value={localAnim} onChange={v => setLocalAnim(v as any)} />
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <label className="block text-[10px] font-black uppercase text-gray-400">{t('cycleDuration')}</label>
                                                <span className="text-xs font-black text-anilist-blue">{cycleInterval}s</span>
                                            </div>
                                            <input type="range" min="2" max="20" value={cycleInterval} onChange={e => setCycleInterval(parseInt(e.target.value))} className="w-full h-1.5 accent-anilist-blue bg-gray-200 dark:bg-gray-700 rounded-full appearance-none cursor-pointer" />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {isDynamic && (
                            <button onClick={saveChanges} className="w-full bg-anilist-blue text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-blue-500 transition-all flex items-center justify-center gap-2">
                                {saveStatus === 'saving' ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        {t('saving')}
                                    </>
                                ) : t('saveSettings')}
                            </button>
                        )}
                    </div>
                </div>

                {/* Snippets Column */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-8 h-8 rounded-lg bg-green-500/10 text-green-500 flex items-center justify-center">
                                <CodeBracketIcon size={18} />
                            </div>
                            <h4 className="font-bold text-gray-800 dark:text-white uppercase text-sm tracking-tight">{t('integrationSnippet')}</h4>
                        </div>
                        <div className="flex border-b border-gray-100 dark:border-gray-800 mb-6">
                            {(['markdown', 'html', 'url'] as const).map(tab => <button key={tab} onClick={() => setActiveIntegrationTab(tab)} className={`px-4 py-2 text-xs font-black uppercase border-b-2 transition-all ${activeIntegrationTab === tab ? 'border-anilist-blue text-anilist-blue' : 'border-transparent text-gray-400'}`}>{tab}</button>)}
                        </div>
                        <div className="relative group">
                            <textarea readOnly value={snippets[activeIntegrationTab]} className="w-full h-32 bg-gray-100 dark:bg-gray-900 text-green-700 dark:text-green-400 font-mono text-[10px] p-4 rounded-2xl outline-none resize-none shadow-inner border border-gray-200 dark:border-white/5 transition-colors duration-300" />
                            <button 
                                onClick={() => copy(snippets[activeIntegrationTab], 'main')} 
                                className={`absolute top-4 right-4 p-2.5 rounded-xl transition-all duration-300 flex items-center justify-center shadow-md
                                    ${copiedStates['main'] 
                                        ? 'bg-green-500 text-white scale-110' 
                                        : 'bg-white/10 hover:bg-white/20 dark:bg-white/5 dark:hover:bg-white/10 text-gray-400 dark:text-white'}
                                `}
                            >
                                {copiedStates['main'] ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                            </button>
                        </div>
                        <p className="mt-4 text-[10px] text-gray-400 text-center leading-relaxed">
                            {isDynamic ? t('changesInstant') : t('copyPaste')}
                        </p>
                        {isDynamic && (localStorage.getItem('pulse_access_key') || pulseData?.access_key) && (
                            <button 
                                onClick={() => {
                                    setNewAccessKey(localStorage.getItem('pulse_access_key') || pulseData?.access_key || '');
                                    setShowAccessKeyModal(true);
                                }}
                                className="w-full mt-4 py-3 rounded-xl font-bold text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all flex items-center justify-center gap-2"
                            >
                                <KeyAccessIcon size={16} />
                                View Access Key
                            </button>
                        )}
                    </div>

                    <div className="space-y-6">
                        {isStatic && (
                            <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl space-y-6 animate-scale-in">
                                <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-anilist-blue"></div>
                                        <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('staticPulses')}</h4>
                                    </div>
                                    <button onClick={() => setIsImportModalOpen(true)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-anilist-highlight text-anilist-blue transition-colors" title="Import from code/URL">
                                        <CodeBracketIcon size={16} />
                                    </button>
                                </div>
                                
                                <div className="space-y-4">
                                    {recentStatic && (
                                        <div className="space-y-2">
                                            <h5 className="text-[9px] font-black text-anilist-blue uppercase tracking-tighter opacity-70">{t('currentWork')}</h5>
                                            <div onClick={() => loadBadgeConfig(recentStatic)} className="p-3 bg-blue-50/20 dark:bg-blue-900/5 border border-anilist-blue/30 rounded-xl cursor-pointer hover:bg-blue-50/30 transition-all">
                                                <div className="flex justify-between items-start mb-2">
                                                    <p className="text-[10px] font-black text-gray-500 uppercase">{t('autoSave')}</p>
                                                    <p className="text-[9px] text-gray-400">{(new Date(recentStatic.updatedAt)).toLocaleTimeString()}</p>
                                                </div>
                                                <BadgePreview config={recentStatic.config} isStatic={true} previewLabel={recentStatic.config.primaryLabel ?? recentStatic.config.localLabel ?? 'Profile Views'} previewCount={recentStatic.config.staticMessage} previewLabel2={recentStatic.config.staticLabel2} previewCount2={recentStatic.config.staticMessage2} />
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <h5 className="text-[9px] font-black text-gray-400 uppercase tracking-tighter opacity-70">{t('myCollection')} ({manualStatic.length})</h5>
                                        <div className="space-y-3 max-h-64 overflow-y-auto no-scrollbar pr-1">
                                            {manualStatic.length === 0 && !recentStatic && <p className="text-[10px] text-gray-400 italic">{t('noBadges')}</p>}
                                            {manualStatic.map(draft => (
                                                <div key={draft.id} onClick={() => loadBadgeConfig(draft)} className="group relative p-3 bg-gray-50/50 dark:bg-black/20 border border-gray-100 dark:border-white/5 rounded-xl cursor-pointer hover:border-anilist-blue transition-all">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <p className="text-xs font-bold text-gray-700 dark:text-gray-200 truncate pr-8">{(new Date(draft.updatedAt)).toLocaleString()}</p>
                                                        <button onClick={(e) => deleteBadgeDraft(draft.id, e)} className="absolute top-2 right-2 p-1.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><TrashIcon size={12}/></button>
                                                    </div>
                                                    <BadgePreview config={draft.config} isStatic={true} previewLabel={draft.config.primaryLabel ?? draft.config.localLabel ?? 'Profile Views'} previewCount={draft.config.staticMessage} previewLabel2={draft.config.staticLabel2} previewCount2={draft.config.staticMessage2} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {isDynamic && (
                            <div className="bg-white dark:bg-anilist-gray p-6 rounded-3xl border border-gray-200 dark:border-anilist-highlight shadow-xl space-y-6 animate-scale-in">
                                <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                        <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('dynamicPulses')}</h4>
                                    </div>
                                    <button onClick={() => setIsImportModalOpen(true)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-anilist-highlight text-anilist-blue transition-colors" title="Import from code/URL">
                                        <CodeBracketIcon size={16} />
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {recentDynamic && (
                                        <div className="space-y-2">
                                            <h5 className="text-[9px] font-black text-green-500 uppercase tracking-tighter opacity-70">{t('currentWork')}</h5>
                                            <div onClick={() => loadBadgeConfig(recentDynamic)} className="p-3 bg-green-50/20 dark:bg-blue-900/5 border border-green-500/30 rounded-xl cursor-pointer hover:bg-green-50/30 transition-all">
                                                <div className="flex justify-between items-start mb-2">
                                                    <p className="text-[10px] font-black text-gray-500 uppercase">{t('autoSave')}</p>
                                                    <p className="text-[9px] text-gray-400">{(new Date(recentDynamic.updatedAt)).toLocaleTimeString()}</p>
                                                </div>
                                                <BadgePreview config={recentDynamic.config} isStatic={false} previewLabel={recentDynamic.config.primaryLabel ?? recentDynamic.config.localLabel ?? 'Profile Views'} previewCount="123" previewLabel2={recentDynamic.config.secondaryLabel ?? recentDynamic.config.dynamicLabel2 ?? 'Daily Visitors'} previewCount2="45" />
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <h5 className="text-[9px] font-black text-gray-400 uppercase tracking-tighter opacity-70">{t('myCollection')} ({manualDynamic.length})</h5>
                                        <div className="space-y-3 max-h-64 overflow-y-auto no-scrollbar pr-1">
                                            {manualDynamic.length === 0 && !recentDynamic && <p className="text-[10px] text-gray-400 italic">{t('noBadges')}</p>}
                                            {manualDynamic.map(draft => (
                                                <div key={draft.id} onClick={() => loadBadgeConfig(draft)} className="group relative p-3 bg-gray-50/50 dark:bg-black/20 border border-gray-100 dark:border-white/5 rounded-xl cursor-pointer hover:border-green-500 transition-all">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <p className="text-xs font-bold text-gray-700 dark:text-gray-200 truncate pr-8">{(new Date(draft.updatedAt)).toLocaleString()}</p>
                                                        <button onClick={(e) => deleteBadgeDraft(draft.id, e)} className="absolute top-2 right-2 p-1.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><TrashIcon size={12}/></button>
                                                    </div>
                                                    <BadgePreview config={draft.config} isStatic={false} previewLabel={draft.config.primaryLabel ?? draft.config.localLabel ?? 'Profile Views'} previewCount="123" previewLabel2={draft.config.secondaryLabel ?? draft.config.dynamicLabel2 ?? 'Daily Visitors'} previewCount2="45" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>

        <Modal isOpen={isImportModalOpen} onClose={() => { setIsImportModalOpen(false); setImportCode(''); }} title={t('importSettings')}>
            {/* ... Modal Content ... */}
            <div className="space-y-4">
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    {t('pasteSnippet')}
                </p>
                <div className="space-y-2">
                    <label className="block text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('inputCode')}</label>
                    <textarea 
                        value={importCode}
                        onChange={(e) => setImportCode(e.target.value)}
                        placeholder="[![Badge](https://.../api/pulse?label=Hi...)]"
                        className="w-full h-32 bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-xs font-mono text-anilist-blue outline-none focus:border-anilist-blue transition-all shadow-inner"
                    />
                </div>
                <div className="flex gap-3 pt-2">
                    <button onClick={() => { setIsImportModalOpen(false); setImportCode(''); }} className="flex-1 py-3 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">{t('cancel')}</button>
                    <button 
                        onClick={handleImportFromCode} 
                        disabled={!importCode.trim()}
                        className="flex-1 py-3 rounded-xl font-bold text-sm bg-anilist-blue text-white shadow-lg hover:bg-blue-500 transition-all disabled:opacity-50"
                    >
                        {t('import')}
                    </button>
                </div>
            </div>
        </Modal>

        <Modal isOpen={showAccessKeyModal} onClose={() => setShowAccessKeyModal(false)} title="Save Your Access Key!" hideCloseButton>
            <div className="space-y-4">
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700/50 rounded-xl">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                        Please save this access key somewhere safe. You will need it to edit your pulse settings in the future.
                    </p>
                </div>
                <div className="space-y-2">
                    <label className="block text-[10px] font-black uppercase text-gray-400 tracking-widest">Your Access Key</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="text" 
                            readOnly 
                            value={newAccessKey} 
                            className="flex-1 bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-800 rounded-xl p-3 text-sm font-mono text-anilist-blue outline-none"
                        />
                        <button 
                            onClick={() => {
                                navigator.clipboard.writeText(newAccessKey);
                                showToast('Access key copied to clipboard!', 'success');
                            }}
                            className="p-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl transition-colors text-gray-600 dark:text-gray-300"
                            title="Copy to clipboard"
                        >
                            <CopyIcon size={18} />
                        </button>
                    </div>
                </div>
                <div className="pt-4">
                    <button 
                        onClick={() => setShowAccessKeyModal(false)} 
                        className="w-full py-3 rounded-xl font-bold text-sm bg-anilist-blue text-white shadow-lg hover:bg-blue-500 transition-all"
                    >
                        I have saved it
                    </button>
                </div>
            </div>
        </Modal>
    </div>
  );
};

export default Pulse;
