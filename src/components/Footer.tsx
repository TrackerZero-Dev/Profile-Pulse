
import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { GitHubIcon } from './Icons';

const Footer = () => {
  const { t } = useApp();
  
  return (
    <footer className="p-8 text-center border-t border-gray-200 dark:border-anilist-highlight/30 mt-12 bg-white/30 dark:bg-anilist-dark/30 backdrop-blur-md relative z-10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <p className="text-gray-500 dark:text-gray-600 text-xs font-medium leading-relaxed text-center md:text-left">
          <a
            href="https://github.com/TrackerZero-Dev/PROFILE-PULSE"
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub Repository"
            aria-label="Profile Pulse on GitHub"
            className="text-gray-400 hover:text-anilist-blue transition-colors inline-flex items-center justify-center align-middle -mt-0.5 mr-1.5 p-0.5 rounded-md hover:bg-gray-100/70 dark:hover:bg-white/5"
          >
            <GitHubIcon size={14} />
          </a>
          &copy; {new Date().getFullYear()} {t('developedBy')} <a href="https://anilist.co/user/7473299" target="_blank" rel="noopener noreferrer" className="font-bold hover:text-anilist-blue transition-colors">TrackerZero</a>. {t('notAffiliated')}
        </p>
        <div className="flex flex-wrap justify-center items-center gap-6 md:gap-8">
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