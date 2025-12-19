import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SunIcon, MoonIcon, MenuIcon, CloseIcon, PlusIcon, MinusIcon, WorldIcon, SettingsIcon } from './Icons';
import { ANILIST_AUTH_URL, IS_LOGIN_ENABLED } from '../services/auth';
import { Language } from '../services/translations';

const Navbar = ({ activePage }: { activePage: 'home' | 'pulse' | 'settings' }) => {
  const { theme, toggleTheme, zoom, setZoom, currentUser, logout, language, setLanguage, t, setCurrentPage, currentPage } = useApp();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  
  const closeMenu = () => setIsMenuOpen(false);

  const incrementZoom = () => setZoom(Math.min(150, zoom + 5));
  const decrementZoom = () => setZoom(Math.max(50, zoom - 5));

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

  const LanguageSwitcher = ({ isMobile = false }) => (
    <div className="relative">
      <button 
        onClick={() => setShowLangMenu(!showLangMenu)} 
        className={`flex items-center gap-2 text-gray-400 hover:text-anilist-blue transition-colors uppercase text-[10px] font-black ${isMobile ? 'p-2' : ''}`}
      >
        <WorldIcon />
        {language}
      </button>
      {showLangMenu && (
        <div className={`absolute top-full mt-2 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-xl shadow-2xl overflow-hidden min-w-[140px] animate-scale-in z-[60] ${language === 'ar' ? 'left-0' : 'right-0'}`}>
          {langs.map(l => (
            <button 
              key={l.code} 
              onClick={() => { setLanguage(l.code); setShowLangMenu(false); }} 
              className={`w-full text-left px-4 py-2.5 text-xs hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${language === l.code ? 'text-anilist-blue font-bold bg-blue-50 dark:bg-blue-900/10' : 'text-gray-600 dark:text-gray-400'}`}
              style={{ direction: l.code === 'ar' ? 'rtl' : 'ltr' }}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const navigateTo = (page: any) => {
      setCurrentPage(page);
      if (page === 'home') window.location.href = '/';
      else if (page === 'pulse') window.location.href = '/pulse';
      else if (page === 'settings') window.location.href = '/settings';
      closeMenu();
  };

  return (
    <nav className="border-b border-gray-200 dark:border-anilist-highlight bg-anilist-light-card dark:bg-anilist-gray py-4 px-6 sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          <button onClick={() => navigateTo('home')} className="flex items-center gap-2 cursor-pointer group">
            <div className="w-8 h-8 bg-anilist-blue rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-md animate-pulse-soft group-hover:scale-110 transition-transform">
              P
            </div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white tracking-wide">Profile Pulse</h1>
          </button>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <button onClick={() => navigateTo('home')} className={`${currentPage === 'home' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}>{t('home')}</button>
            <button onClick={() => navigateTo('pulse')} className={`${currentPage === 'pulse' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}>{t('thePulse')}</button>
            <span className="text-gray-300 dark:text-gray-600 cursor-not-allowed">{t('markdownStudio')}</span>
            
            <LanguageSwitcher />

            {/* Zoom Control */}
            <div className="flex items-center gap-2 bg-gray-100 dark:bg-anilist-dark rounded-full px-3 py-1.5 border border-gray-200 dark:border-gray-800">
                <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter mr-1">{t('zoom')}</span>
                <button onClick={decrementZoom} className="text-gray-400 hover:text-anilist-blue transition-colors p-0.5 active:scale-90"><MinusIcon size={12} /></button>
                <input type="range" min="50" max="150" step="5" value={zoom} onChange={(e) => setZoom(parseInt(e.target.value))} className="w-16 h-1 accent-anilist-blue cursor-pointer appearance-none bg-gray-300 dark:bg-gray-700 rounded-full" />
                <button onClick={incrementZoom} className="text-gray-400 hover:text-anilist-blue transition-colors p-0.5 active:scale-90"><PlusIcon size={12} /></button>
                <span className="text-[10px] font-bold text-anilist-blue w-7 text-right">{zoom}%</span>
            </div>

            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-anilist-blue" title="Toggle Theme">
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

            <button onClick={() => navigateTo('settings')} className={`p-2 rounded-full transition-colors ${currentPage === 'settings' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600'}`} title={t('settings')}>
                <SettingsIcon />
            </button>
            
            {IS_LOGIN_ENABLED ? (
              currentUser ? (
                <div className="flex items-center gap-3 border-l border-gray-200 dark:border-gray-800 pl-4 ml-2">
                  <img src={currentUser.avatar.large} alt="User" className="w-8 h-8 rounded-full border border-anilist-blue" />
                  <button onClick={() => logout()} className="text-xs text-red-400 hover:text-red-500 font-bold uppercase">{t('logout')}</button>
                </div>
              ) : (
                 <a href={ANILIST_AUTH_URL} className="text-anilist-blue hover:underline uppercase text-[10px] font-black">{t('login')}</a>
              )
            ) : null}
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-1 md:hidden">
            <LanguageSwitcher isMobile={true} />
            <button onClick={toggleTheme} className="p-2 text-anilist-blue">
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-gray-700 dark:text-gray-300">
              {isMenuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-full left-0 w-full bg-anilist-light-card dark:bg-anilist-gray border-b border-gray-200 dark:border-anilist-highlight shadow-lg z-40 flex flex-col animate-fade-in">
            <button onClick={() => navigateTo('home')} className={`p-4 text-left font-bold ${currentPage === 'home' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}>{t('home')}</button>
            <button onClick={() => navigateTo('pulse')} className={`p-4 text-left font-bold ${currentPage === 'pulse' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}>{t('thePulse')}</button>
            <button onClick={() => navigateTo('settings')} className={`p-4 text-left font-bold ${currentPage === 'settings' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}>{t('settings')}</button>
            
            <div className="p-4 border-t border-gray-200 dark:border-gray-800 space-y-4">
               <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                      <span className="text-gray-500 text-sm font-bold uppercase tracking-widest text-[10px]">{t('zoom')}</span>
                      <span className="text-xs font-bold text-anilist-blue">{zoom}%</span>
                  </div>
                  <div className="flex items-center gap-4 bg-gray-50 dark:bg-anilist-dark/50 p-3 rounded-2xl border border-gray-100 dark:border-gray-800">
                      <button onClick={decrementZoom} className="w-8 h-8 flex items-center justify-center bg-white dark:bg-anilist-gray rounded-full shadow-sm text-gray-500 active:scale-90 border border-gray-100 dark:border-gray-800"><MinusIcon /></button>
                      <input type="range" min="50" max="150" step="5" value={zoom} onChange={(e) => setZoom(parseInt(e.target.value))} className="flex-1 h-2 accent-anilist-blue cursor-pointer appearance-none bg-gray-300 dark:bg-gray-700 rounded-full" />
                      <button onClick={incrementZoom} className="w-8 h-8 flex items-center justify-center bg-white dark:bg-anilist-gray rounded-full shadow-sm text-gray-500 active:scale-90 border border-gray-100 dark:border-gray-800"><PlusIcon /></button>
                  </div>
               </div>
            </div>

             {IS_LOGIN_ENABLED && (
               currentUser ? (
                <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                     <img src={currentUser.avatar.large} alt="User" className="w-8 h-8 rounded-full border border-anilist-blue" />
                     <span className="font-bold text-gray-800 dark:text-white">{currentUser.name}</span>
                  </div>
                  <button onClick={() => logout()} className="text-xs text-red-400 font-bold">{t('logout')}</button>
                </div>
              ) : (
                 <a href={ANILIST_AUTH_URL} className="p-4 text-center text-anilist-blue font-bold border-t border-gray-200 dark:border-gray-800 block">Login with Anilist</a>
              )
            )}
          </div>
        )}
      </nav>
  );
};

export default Navbar;