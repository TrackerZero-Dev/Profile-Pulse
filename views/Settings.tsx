import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TrashIcon, SunIcon, MoonIcon, MinusIcon, PlusIcon, WorldIcon } from '../components/Icons';
import { dbService } from '../services/db';
import { Language } from '../services/translations';

const Settings = () => {
  const { theme, toggleTheme, zoom, setZoom, t, showToast, language, setLanguage } = useApp();
  const [pruneDays, setPruneDays] = useState(30);

  const langs: {code: Language, label: string}[] = [
    { code: 'en', label: 'English' },
    { code: 'ar', label: 'العربية' },
    { code: 'es', label: 'Español' },
    { code: 'pt', label: 'Português' },
    { code: 'fr', label: 'Français' },
    { code: 'de', label: 'Deutsch' },
    { code: 'it', label: 'Italiano' },
    { code: 'ru', label: 'Русский' },
    { code: 'zh', label: '简体中文' },
    { code: 'ja', label: '日本語' }
  ];

  const handleClearData = async () => {
    if (confirm(t('clearDataDesc'))) {
        localStorage.clear();
        sessionStorage.clear();
        await dbService.clearAll();
        showToast('Application reset. Reloading...', 'success');
        setTimeout(() => {
            window.location.href = '/';
        }, 1500);
    }
  };

  const handleExport = async () => {
      try {
          const data = await dbService.exportData();
          const blob = new Blob([data], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `ProfilePulse_Backup_${new Date().toISOString().split('T')[0]}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('Data exported successfully', 'success');
      } catch (e) {
          showToast('Export failed', 'error');
      }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = async (event) => {
          try {
              const json = event.target?.result as string;
              await dbService.importData(json);
              showToast('Data imported successfully. Reloading...', 'success');
              setTimeout(() => window.location.reload(), 1500);
          } catch (err) {
              showToast('Invalid backup file', 'error');
          }
      };
      reader.readAsText(file);
  };

  const handlePrune = async () => {
      if (confirm(`This will delete all manual badge drafts older than ${pruneDays} days. Recent auto-saves are not affected. Continue?`)) {
          const count = await dbService.pruneDrafts(pruneDays);
          showToast(`Pruned ${count} old records`, 'info');
      }
  };

  const incrementZoom = () => setZoom(Math.min(150, zoom + 5));
  const decrementZoom = () => setZoom(Math.max(50, zoom - 5));

  const stats = [
      { label: 'Theme', value: theme === 'dark' ? 'Dark Mode' : 'Light Mode' },
      { label: 'Scale', value: `${zoom}%` },
      { label: 'Language', value: document.documentElement.lang.toUpperCase() }
  ];

  return (
    <div className="max-w-3xl mx-auto py-12 px-6 animate-fade-in-up pb-24">
      <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-anilist-blue/10 text-anilist-blue rounded-2xl flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V11a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
          </div>
          <h1 className="text-4xl font-black text-gray-800 dark:text-white tracking-tighter uppercase">{t('settings')}</h1>
      </div>
      
      <div className="space-y-6">
        {/* Appearance Section */}
        <div className="bg-white dark:bg-anilist-gray rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight shadow-xl overflow-hidden">
            <div className="p-8 border-b border-gray-100 dark:border-gray-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-anilist-blue rounded-full"></span>
                    {t('appearance')}
                </h3>
                
                <div className="space-y-8">
                    {/* Theme Toggle */}
                    <div className="flex items-center justify-between group">
                        <div>
                            <p className="font-bold text-gray-700 dark:text-gray-200">Dark Mode</p>
                            <p className="text-xs text-gray-500">Switch between light and dark themes</p>
                        </div>
                        <button onClick={toggleTheme} className="w-14 h-8 bg-gray-100 dark:bg-anilist-dark rounded-full relative p-1 transition-colors border border-gray-200 dark:border-gray-700">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all shadow-md ${theme === 'dark' ? 'translate-x-6 bg-anilist-blue text-white' : 'translate-x-0 bg-white text-gray-500'}`}>
                                {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
                            </div>
                        </button>
                    </div>

                    {/* Zoom Slider */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-bold text-gray-700 dark:text-gray-200">{t('zoom')}</p>
                                <p className="text-xs text-gray-500">Adjust the interface scale</p>
                            </div>
                            <span className="text-sm font-black text-anilist-blue">{zoom}%</span>
                        </div>
                        <div className="flex items-center gap-4 bg-gray-50 dark:bg-anilist-dark/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <button onClick={decrementZoom} className="w-10 h-10 flex items-center justify-center bg-white dark:bg-anilist-gray rounded-full shadow-sm text-gray-500 active:scale-90 border border-gray-100 dark:border-gray-800 hover:text-anilist-blue transition-colors">
                                <MinusIcon />
                            </button>
                            <input type="range" min="50" max="150" step="5" value={zoom} onChange={(e) => setZoom(parseInt(e.target.value))} className="flex-1 h-2 accent-anilist-blue cursor-pointer appearance-none bg-gray-300 dark:bg-gray-700 rounded-full" />
                            <button onClick={incrementZoom} className="w-10 h-10 flex items-center justify-center bg-white dark:bg-anilist-gray rounded-full shadow-sm text-gray-500 active:scale-90 border border-gray-100 dark:border-gray-800 hover:text-anilist-blue transition-colors">
                                <PlusIcon />
                            </button>
                        </div>
                    </div>

                    {/* Language Settings */}
                    <div className="space-y-4">
                        <div>
                            <p className="font-bold text-gray-700 dark:text-gray-200">{t('language')}</p>
                            <p className="text-xs text-gray-500">Select your preferred display language</p>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {langs.map(l => (
                                <button 
                                    key={l.code}
                                    onClick={() => setLanguage(l.code)}
                                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${language === l.code ? 'bg-anilist-blue text-white border-anilist-blue shadow-md' : 'bg-white dark:bg-anilist-dark border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-anilist-blue'}`}
                                >
                                    {l.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            
            <div className="p-8 bg-gray-50 dark:bg-anilist-dark/30 grid grid-cols-3 gap-4">
                {stats.map(s => (
                    <div key={s.label} className="text-center">
                        <p className="text-[9px] font-black uppercase text-gray-400 mb-1">{s.label}</p>
                        <p className="text-xs font-bold text-gray-800 dark:text-white">{s.value}</p>
                    </div>
                ))}
            </div>
        </div>

        {/* Data Management Section */}
        <div className="bg-white dark:bg-anilist-gray rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight shadow-xl p-8 space-y-6">
             <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <span className="w-1.5 h-6 bg-green-500 rounded-full"></span>
                Data Management
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="space-y-4 p-5 rounded-2xl bg-gray-50 dark:bg-anilist-dark/50 border border-gray-100 dark:border-gray-800">
                    <div>
                        <p className="font-bold text-gray-700 dark:text-gray-200 text-sm">Backup & Portability</p>
                        <p className="text-[10px] text-gray-500 mt-1">Export your settings and badge collection as a JSON file.</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleExport} className="flex-1 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-gray-700 py-2 rounded-xl text-xs font-bold text-anilist-blue hover:bg-anilist-blue hover:text-white transition-all">Export</button>
                        <label className="flex-1 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-gray-700 py-2 rounded-xl text-xs font-bold text-anilist-blue hover:bg-anilist-blue hover:text-white transition-all text-center cursor-pointer">
                            Import
                            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                        </label>
                    </div>
                </div>

                <div className="space-y-4 p-5 rounded-2xl bg-gray-50 dark:bg-anilist-dark/50 border border-gray-100 dark:border-gray-800">
                    <div>
                        <p className="font-bold text-gray-700 dark:text-gray-200 text-sm">Prune Drafts</p>
                        <p className="text-[10px] text-gray-500 mt-1">Remove manual drafts older than the specified days.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <input 
                            type="number" 
                            min="1" 
                            max="365" 
                            value={pruneDays} 
                            onChange={e => setPruneDays(parseInt(e.target.value))}
                            className="w-16 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-gray-700 p-2 rounded-xl text-xs font-bold outline-none"
                        />
                        <button onClick={handlePrune} className="flex-1 bg-orange-50 dark:bg-orange-900/20 text-orange-500 border border-orange-100 dark:border-orange-900/30 py-2 rounded-xl text-xs font-bold hover:bg-orange-500 hover:text-white transition-all">Prune Records</button>
                    </div>
                </div>
            </div>
        </div>

        {/* Data & Reset Section */}
        <div className="bg-white dark:bg-anilist-gray rounded-[2.5rem] border border-gray-100 dark:border-anilist-highlight shadow-xl p-8 space-y-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <span className="w-1.5 h-6 bg-red-500 rounded-full"></span>
                {t('dataPrivacy')}
            </h3>
            
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/30 flex gap-4">
                <div className="text-anilist-blue flex-shrink-0 mt-0.5">ℹ</div>
                <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed">
                    {t('localOnly')}
                </p>
            </div>

            <div className="pt-4 space-y-4">
                <div className="flex items-start justify-between gap-6">
                    <div className="flex-1">
                        <p className="font-bold text-gray-700 dark:text-gray-200">{t('clearData')}</p>
                        <p className="text-xs text-gray-500 leading-relaxed mt-1">{t('clearDataDesc')}</p>
                    </div>
                    <button 
                        onClick={handleClearData}
                        className="bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white p-3 rounded-xl transition-all active:scale-95 group"
                        title={t('resetApp')}
                    >
                        <TrashIcon />
                    </button>
                </div>
            </div>
        </div>
        
        <div className="text-center pt-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Profile Pulse v1.2.6</p>
        </div>
      </div>
    </div>
  );
};

export default Settings;