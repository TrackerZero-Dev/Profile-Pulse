
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { AnilistUser } from '../services/anilist';
import { getAuthTokenFromUrl, clearAuthHash, fetchAuthenticatedUser, IS_LOGIN_ENABLED } from '../services/auth';
import { translations, Language } from '../services/translations';
import { CheckIcon, CloseIcon, AlertCircleIcon, WarningTriangleIcon, InfoCircleIcon } from '../components/Icons';
import { dbService } from '../services/db';
import { NotificationType, subscribeNotifications } from '../services/notifications';

interface Toast {
  id: string;
  message: string;
  type: NotificationType;
}

type Page = 'home' | 'pulse' | 'privacy' | 'terms' | 'settings' | 'wrapped' | 'data';

interface AppContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations.en) => string;
  currentUser: AnilistUser | null;
  isLoadingUser: boolean;
  logout: (redirectUrl?: string) => void;
  showToast: (message: string, type?: NotificationType, duration?: number) => void;
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children?: ReactNode }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [language, setLanguageState] = useState<Language>('en');
  const [currentPage, setCurrentPage] = useState<Page>(() => {
      const path = window.location.pathname;
      if (path === '/pulse') return 'pulse';
      if (path === '/privacy') return 'privacy';
      if (path === '/terms') return 'terms';
      if (path === '/data') return 'data';
      if (path === '/settings') return 'settings';
      if (path === '/wrapped') return 'wrapped';
      return 'home';
  });
  const [currentUser, setCurrentUser] = useState<AnilistUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Critical initialization: Load all settings from DB before marking app as ready
  useEffect(() => {
    const initApp = async () => {
      try {
        const savedTheme = await dbService.getSetting<'dark' | 'light'>('theme');
        if (savedTheme) {
          setTheme(savedTheme);
          if (savedTheme === 'dark') document.documentElement.classList.add('dark');
          else document.documentElement.classList.remove('dark');
        } else {
          // Fallback to media query if nothing saved
          if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
            setTheme('dark');
            document.documentElement.classList.add('dark');
          }
        }

        document.documentElement.style.fontSize = '85%';

        const savedLang = await dbService.getSetting<Language>('app_lang') || (localStorage.getItem('app_lang') as Language);
        if (savedLang && Object.keys(translations).includes(savedLang)) {
          setLanguageState(savedLang);
          document.documentElement.dir = savedLang === 'ar' ? 'rtl' : 'ltr';
          document.documentElement.lang = savedLang;
        }

        // Auth initialization
        if (!IS_LOGIN_ENABLED) {
            // Force logout if feature is disabled
            localStorage.removeItem('anilist_token');
            setCurrentUser(null);
        } else {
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
        }
      } catch (e) {
        console.error("Initialization failed", e);
      } finally {
        setIsLoadingUser(false);
        setIsInitialized(true);
      }
    };
    initApp();
  }, []);

  // Save settings when they change
  useEffect(() => {
    if (!isInitialized) return;
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    dbService.setSetting('theme', theme);
  }, [theme, isInitialized]);

  useEffect(() => {
    if (!isInitialized) return;
    const isRtl = language === 'ar';
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    dbService.setSetting('app_lang', language);
    localStorage.setItem('app_lang', language);
  }, [language, isInitialized]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: keyof typeof translations.en): string => {
    return translations[language][key] || translations.en[key] || key;
  };

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const logout = (redirectUrl: string = '/') => {
    localStorage.removeItem('anilist_token');
    localStorage.removeItem('pulse_access_key');
    setCurrentUser(null);
    window.location.href = redirectUrl;
  };

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: NotificationType = 'info', duration?: number) => {
    const id = Math.random().toString(36).substr(2, 9);
    const timeoutMs = duration ?? (type === 'error' || type === 'warning' ? 5000 : 3000);
    setToasts(prev => {
      if (prev.some(t => t.message === message && t.type === type)) {
        return prev;
      }
      return [...prev, { id, message, type }];
    });
    setTimeout(() => removeToast(id), timeoutMs);
  }, [removeToast]);

  useEffect(() => {
    return subscribeNotifications(({ message, type, duration }) => {
      showToast(message, type, duration);
    });
  }, [showToast]);

  if (!isInitialized) {
    return (
      <div className="fixed inset-0 bg-anilist-light-bg dark:bg-anilist-dark flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-anilist-blue border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ 
      theme, toggleTheme, 
      language, setLanguage, t,
      currentUser, isLoadingUser, logout, showToast,
      currentPage, setCurrentPage
    }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[110] flex flex-col gap-2 pointer-events-none max-w-sm w-[calc(100vw-2rem)] sm:w-auto">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border animate-fade-in-up
              ${toast.type === 'success' ? 'bg-white dark:bg-anilist-gray border-green-500 text-gray-800 dark:text-white' : ''}
              ${toast.type === 'error' ? 'bg-white dark:bg-anilist-gray border-red-500 text-gray-800 dark:text-white' : ''}
              ${toast.type === 'warning' ? 'bg-amber-50 dark:bg-anilist-gray border-amber-500 text-gray-800 dark:text-white' : ''}
              ${toast.type === 'info' ? 'bg-white dark:bg-anilist-gray border-anilist-blue text-gray-800 dark:text-white' : ''}
            `}
          >
            {toast.type === 'success' && <div className="text-green-500 shrink-0"><CheckIcon /></div>}
            {toast.type === 'error' && <div className="text-red-500 shrink-0 flex items-center"><AlertCircleIcon size={18} /></div>}
            {toast.type === 'warning' && <div className="text-amber-500 shrink-0 flex items-center"><WarningTriangleIcon size={18} /></div>}
            {toast.type === 'info' && <div className="text-anilist-blue shrink-0 flex items-center"><InfoCircleIcon size={18} /></div>}
            <span className="text-sm font-medium flex-1 leading-snug">{toast.message}</span>
            <button onClick={() => removeToast(toast.id)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 shrink-0">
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
