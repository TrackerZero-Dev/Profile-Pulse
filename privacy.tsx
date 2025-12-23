
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Privacy from './views/Privacy';
import './index.css';

const AppContent = () => {
  return (
    <Layout activePage="home">
      <Privacy />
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
