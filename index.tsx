
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Home from './views/Home';

const App = () => {
  return (
    <AppProvider>
      <Layout activePage="home">
        <Home />
      </Layout>
    </AppProvider>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
    