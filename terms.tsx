
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Terms from './views/Terms';
import './index.css';

const AppContent = () => {
  return (
    <Layout activePage="home">
      <Terms />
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
