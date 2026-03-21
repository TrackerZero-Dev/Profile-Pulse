import React, { ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps {
  children?: ReactNode;
  activePage: 'home' | 'pulse' | 'settings' | 'markdown' | 'wrapped' | 'privacy' | 'terms' | 'data';
}

const Layout = ({ children, activePage }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-anilist-light-bg dark:bg-anilist-dark text-anilist-light-text dark:text-anilist-text flex flex-col transition-colors duration-300">
      <Navbar activePage={activePage} />
      <main className="flex-grow flex flex-col transition-all duration-500">
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default Layout;