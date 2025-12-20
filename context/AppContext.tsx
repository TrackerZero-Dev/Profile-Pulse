import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AnilistUser } from '../services/anilist';
import { getAuthTokenFromUrl, clearAuthHash, fetchAuthenticatedUser } from '../services/auth';
import { translations, Language } from '../services/translations';
import { CheckIcon, CloseIcon } from '../components/Icons';
import { dbService } from '../services/db';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

type Page = 'home' | 'pulse' | 'privacy' | 'terms' | 'settings';

interface AppContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  zoom: number;
  setZoom: (value: number) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations.en) => string;
  currentUser: AnilistUser | null;
  isLoadingUser: boolean;
  logout: (redirectUrl?: string) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children?: ReactNode }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [zoom, setZoom] = useState<number>(85);
  
  // Persistence fix: check localStorage synchronously
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('app_lang');
    if (saved && Object.keys(translations).includes(saved)) {
        return saved as Language;
    }
    return 'en';
  });

  const [currentPage, setCurrentPage] = useState<Page>(() => {
      const path = window.location.pathname;
      if (path === '/pulse') return 'pulse';
      if (path === '/privacy') return 'privacy';
      if (path === '/terms') return 'terms';
      if (path === '/settings') return 'settings';
      return 'home';
  });
  const [currentUser, setCurrentUser] = useState<AnilistUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Initialize from DB
  useEffect(() => {
    const initData = async () => {
      const savedTheme = await dbService.getSetting<'dark' | 'light'>('theme');
      if (savedTheme) setTheme(savedTheme);

      const savedZoom = await dbService.getSetting<number>('app_zoom');
      if (savedZoom) setZoom(savedZoom);

      const savedLang = await dbService.getSetting<Language>('app_lang');
      if (savedLang && savedLang !== language) {
          setLanguageState(savedLang);
      }

      const isRtl = language === 'ar';
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
      document.documentElement.lang = language;
    };
    initData();
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    dbService.setSetting('theme', theme);
  }, [theme]);

  useEffect(() => {
    dbService.setSetting('app_zoom', zoom);
    document.documentElement.style.fontSize = `${zoom}%`;
  }, [zoom]);

  useEffect(() => {
    const isRtl = language === 'ar';
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    dbService.setSetting('app_lang', language);
    localStorage.setItem('app_lang', language);
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('app_lang', lang); // Double save for reliability
  };

  const t = (key: keyof typeof translations.en): string => {
    return translations[language][key] || translations.en[key] || key;
  };

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  // Auth Logic
  useEffect(() => {
    const initAuth = async () => {
      let token = localStorage.getItem('anilist_token');
      const urlToken = getAuthTokenFromUrl();
      if (urlToken) {
        token = urlToken;
        localStorage.setItem('anilist_token', token);
        clearAuthHash();
      }

      if (token) {
        const user = await fetchAuthenticatedUser(token);
        if (user) {
          setCurrentUser(user as unknown as AnilistUser);
        } else {
          localStorage.removeItem('anilist_token');
        }
      }
      setIsLoadingUser(false);
    };
    initAuth();
  }, []);

  const logout = (redirectUrl: string = '/') => {
    localStorage.removeItem('anilist_token');
    localStorage.removeItem('pulse_access_key');
    setCurrentUser(null);
    window.location.href = redirectUrl;
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 3000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <AppContext.Provider value={{ 
      theme, toggleTheme, 
      zoom, setZoom, 
      language, setLanguage, t,
      currentUser, isLoadingUser, logout, showToast,
      currentPage, setCurrentPage
    }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border animate-fade-in-up
              ${toast.type === 'success' ? 'bg-white dark:bg-anilist-gray border-green-500 text-gray-800 dark:text-white' : ''}
              ${toast.type === 'error' ? 'bg-white dark:bg-anilist-gray border-red-500 text-gray-800 dark:text-white' : ''}
              ${toast.type === 'info' ? 'bg-white dark:bg-anilist-gray border-anilist-blue text-gray-800 dark:text-white' : ''}
            `}
          >
            {toast.type === 'success' && <div className="text-green-500"><CheckIcon /></div>}
            {toast.type === 'error' && <div className="text-red-500 font-bold">!</div>}
            <span className="text-sm font-medium">{toast.message}</span>
            <button onClick={() => removeToast(toast.id)} className="text-gray-400 hover:text-gray-600">
               <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) throw new Error('useApp must be used within an AppProvider');
  return context;
};