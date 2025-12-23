
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import Home from './views/Home';
import Privacy from './views/Privacy';
import Terms from './views/Terms';
import './index.css';

const AppContent = () => {
  const { currentPage } = useApp();

  const renderView = () => {
    switch (currentPage) {
      case 'privacy': return <Privacy />;
      case 'terms': return <Terms />;
      default: return <Home />;
    }
  };

  const activePage = (currentPage === 'home' || currentPage === 'privacy' || currentPage === 'terms') ? 'home' : 'pulse';

  return (
    <Layout activePage={activePage as any}>
      {renderView()}
    </Layout>
  );
};

const App = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
