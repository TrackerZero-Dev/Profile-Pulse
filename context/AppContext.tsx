import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AnilistUser } from '../services/anilist';
import { getAuthTokenFromUrl, clearAuthHash, fetchAuthenticatedUser } from '../services/auth';

interface AppContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentUser: AnilistUser | null;
  isLoadingUser: boolean;
  logout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children?: ReactNode }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [currentUser, setCurrentUser] = useState<AnilistUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);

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

  const logout = () => {
    localStorage.removeItem('anilist_token');
    localStorage.removeItem('pulse_access_key'); // Clear anonymous session as well
    setCurrentUser(null);
    window.location.href = '/';
  };

  return (
    <AppContext.Provider value={{ theme, toggleTheme, currentUser, isLoadingUser, logout }}>
      {children}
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