import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AnilistUser } from '../services/anilist';
import { getAuthTokenFromUrl, clearAuthHash, fetchAuthenticatedUser } from '../services/auth';
import { CheckIcon, CloseIcon } from '../components/Icons';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentUser: AnilistUser | null;
  isLoadingUser: boolean;
  logout: (redirectUrl?: string) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children?: ReactNode }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [currentUser, setCurrentUser] = useState<AnilistUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Theme Logic
  useEffect(() => {
    // Check local storage or system preference
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light';
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  // Auth Logic
  useEffect(() => {
    const initAuth = async () => {
      let token = localStorage.getItem('anilist_token');
      
      // Check URL for callback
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
          // Token invalid
          localStorage.removeItem('anilist_token');
        }
      }
      setIsLoadingUser(false);
    };

    initAuth();
  }, []);

  const logout = (redirectUrl: string = '/') => {
    localStorage.removeItem('anilist_token');
    localStorage.removeItem('pulse_access_key'); // Clear anonymous session as well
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
    <AppContext.Provider value={{ theme, toggleTheme, currentUser, isLoadingUser, logout, showToast }}>
      {children}
      {/* Toast Container */}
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
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};