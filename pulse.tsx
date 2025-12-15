
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Pulse from './views/Pulse';

const App = () => {
  return (
    <AppProvider>
      <Layout activePage="pulse">
        <Pulse />
      </Layout>
    </AppProvider>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
    