
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SunIcon, MoonIcon, MenuIcon, CloseIcon, WorldIcon, SettingsIcon } from './Icons';
import { ANILIST_AUTH_URL, IS_LOGIN_ENABLED } from '../services/auth';
import { Language } from '../services/translations';

const Navbar = ({ activePage }: { activePage: 'home' | 'pulse' | 'settings' | 'markdown' }) => {
  const { theme, toggleTheme, currentUser, logout, language, setLanguage, t, setCurrentPage, currentPage } = useApp();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  
  const closeMenu = () => setIsMenuOpen(false);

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
      else if (page === 'markdown') window.location.href = '/markdown';
      else if (page === 'wrapped') window.location.href = '/wrapped';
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
            <button onClick={() => navigateTo('markdown')} className={`${currentPage === 'markdown' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}>{t('markdownStudio')}</button>
            <button onClick={() => navigateTo('wrapped')} className={`${currentPage === 'wrapped' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}>{t('wrapped')}</button>
            
            <LanguageSwitcher />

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
            <button onClick={() => navigateTo('markdown')} className={`p-4 text-left font-bold ${currentPage === 'markdown' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}>{t('markdownStudio')}</button>
            <button onClick={() => navigateTo('wrapped')} className={`p-4 text-left font-bold ${currentPage === 'wrapped' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}>{t('wrapped')}</button>
            <button onClick={() => navigateTo('settings')} className={`p-4 text-left font-bold ${currentPage === 'settings' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}>{t('settings')}</button>
            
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
