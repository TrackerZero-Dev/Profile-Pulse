
import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Home from './views/Home';
import Pulse from './views/Pulse';
import MarkdownStudio from './views/MarkdownStudio';
import Wrapped from './views/Wrapped';
import Settings from './views/Settings';
import Privacy from './views/Privacy';
import Terms from './views/Terms';
import DataTransparency from './views/DataTransparency';
import './index.css';

const ScrollRestoration = () => {
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem(`scroll-${location.pathname}`, window.scrollY.toString());
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    const savedPosition = sessionStorage.getItem(`scroll-${location.pathname}`);
    if (savedPosition !== null) {
      const targetY = parseInt(savedPosition, 10);
      window.scrollTo(0, targetY);
      
      const timeoutId = setTimeout(() => {
        window.scrollTo(0, targetY);
      }, 100);
      
      return () => clearTimeout(timeoutId);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  return null;
};

const AppContent = () => {
  const location = useLocation();
  const path = location.pathname;
  
  let activePage = 'home';
  if (path === '/pulse') activePage = 'pulse';
  if (path === '/markdown') activePage = 'markdown';
  if (path === '/wrapped') activePage = 'wrapped';
  if (path === '/settings') activePage = 'settings';
  if (path === '/data') activePage = 'data';

  return (
    <Layout activePage={activePage as any}>
      <ScrollRestoration />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/pulse" element={<Pulse />} />
        <Route path="/markdown" element={<MarkdownStudio />} />
        <Route path="/wrapped" element={<Wrapped />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/data" element={<DataTransparency />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  );
};

const App = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AppProvider>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
