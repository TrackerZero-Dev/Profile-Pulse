import React from 'react';
import { useApp } from '../context/AppContext';

const Footer = () => {
  const { t } = useApp();
  
  return (
    <footer className="p-8 text-center border-t border-gray-200 dark:border-anilist-highlight/30 mt-12 bg-white/30 dark:bg-anilist-dark/30 backdrop-blur-md">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <p className="text-gray-500 dark:text-gray-600 text-xs font-medium">
          &copy; 2025 TrackerZero-Dev. Profile Pulse is not affiliated with Anilist.
        </p>
        <div className="flex gap-8">
          <a 
            href="/privacy" 
            className="text-[10px] font-black uppercase text-gray-400 hover:text-anilist-blue transition-colors tracking-widest"
          >
            {t('privacy')}
          </a>
          <a 
            href="/terms" 
            className="text-[10px] font-black uppercase text-gray-400 hover:text-anilist-blue transition-colors tracking-widest"
          >
            {t('terms')}
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;