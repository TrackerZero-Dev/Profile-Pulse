import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SunIcon, MoonIcon, MenuIcon, CloseIcon } from './Icons';
import { ANILIST_AUTH_URL } from '../services/auth';

const Navbar = ({ activePage }: { activePage: 'home' | 'pulse' }) => {
  const { theme, toggleTheme, currentUser, logout } = useApp();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <nav className="border-b border-gray-200 dark:border-anilist-highlight bg-anilist-light-card dark:bg-anilist-gray py-4 px-6 sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          <a href="/" className="flex items-center gap-2 cursor-pointer group">
            <div className="w-8 h-8 bg-anilist-blue rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-md animate-pulse-soft group-hover:scale-110 transition-transform">
              P
            </div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white tracking-wide">Profile Pulse</h1>
          </a>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <a 
              href="/" 
              className={`${activePage === 'home' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}
            >
              Home
            </a>
            <a 
              href="/pulse" 
              className={`${activePage === 'pulse' ? 'text-anilist-blue' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'} transition-colors`}
            >
              The Pulse
            </a>
            <span className="text-gray-300 dark:text-gray-600 cursor-not-allowed">Markdown Studio</span>
            <span className="text-gray-300 dark:text-gray-600 cursor-not-allowed">Wrapped</span>
            
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-anilist-blue">
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            
            {currentUser ? (
              <div className="flex items-center gap-3">
                <img src={currentUser.avatar.large} alt="User" className="w-8 h-8 rounded-full border border-anilist-blue" />
                <button onClick={() => logout()} className="text-xs text-red-400 hover:text-red-500">Logout</button>
              </div>
            ) : (
               <a href={ANILIST_AUTH_URL} className="text-anilist-blue hover:underline">Login</a>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-3 md:hidden">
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
            <a 
              href="/"
              className={`p-4 text-left font-bold ${activePage === 'home' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}
            >
              Home
            </a>
            <a 
              href="/pulse"
              className={`p-4 text-left font-bold ${activePage === 'pulse' ? 'text-anilist-blue bg-blue-50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}`}
            >
              The Pulse
            </a>
            <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex justify-between items-center">
               <span className="text-gray-500 text-sm">Theme</span>
               <button onClick={toggleTheme} className="bg-gray-200 dark:bg-gray-800 p-2 rounded-full">
                  {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
               </button>
            </div>
             {currentUser ? (
              <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <img src={currentUser.avatar.large} alt="User" className="w-8 h-8 rounded-full border border-anilist-blue" />
                   <span className="font-bold text-gray-800 dark:text-white">{currentUser.name}</span>
                </div>
                <button onClick={() => { logout(); closeMenu(); }} className="text-xs text-red-400 font-bold">Logout</button>
              </div>
            ) : (
               <a href={ANILIST_AUTH_URL} className="p-4 text-center text-anilist-blue font-bold border-t border-gray-200 dark:border-gray-800 block">Login with Anilist</a>
            )}
          </div>
        )}
      </nav>
  );
};

export default Navbar;