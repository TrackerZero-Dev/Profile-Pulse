
import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const Footer = () => {
  const { t } = useApp();
  
  return (
    <footer className="p-8 text-center border-t border-gray-200 dark:border-anilist-highlight/30 mt-12 bg-white/30 dark:bg-anilist-dark/30 backdrop-blur-md relative z-10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <p className="text-gray-500 dark:text-gray-600 text-xs font-medium">
          &copy; {new Date().getFullYear()} {t('developedBy')} <a href="https://anilist.co/user/7473299" target="_blank" className="font-bold hover:text-anilist-blue transition-colors">TrackerZero</a>. {t('notAffiliated')}
        </p>
        <div className="flex flex-wrap justify-center gap-6 md:gap-8">
          <Link 
            to="/privacy" 
            className="text-[10px] font-black uppercase text-gray-400 hover:text-anilist-blue transition-colors tracking-widest"
          >
            {t('privacy')}
          </Link>
          <Link 
            to="/terms" 
            className="text-[10px] font-black uppercase text-gray-400 hover:text-anilist-blue transition-colors tracking-widest"
          >
            {t('terms')}
          </Link>
          <Link 
            to="/data" 
            className="text-[10px] font-black uppercase text-gray-400 hover:text-anilist-blue transition-colors tracking-widest"
          >
            Data Transparency
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;