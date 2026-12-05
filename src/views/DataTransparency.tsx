import React from 'react';
import { useApp } from '../context/AppContext';

const DataTransparency = () => {
  const { t } = useApp();

  return (
    <div className="max-w-3xl mx-auto py-20 px-6 animate-fade-in-up">
      <h1 className="text-4xl font-black text-gray-800 dark:text-white mb-8 tracking-tighter uppercase">Data Transparency</h1>
      
      <div className="bg-white dark:bg-anilist-gray p-8 md:p-12 rounded-[3rem] border border-gray-100 dark:border-anilist-highlight shadow-2xl space-y-8 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            How We Use Your Data
          </h2>
          <p>
            We believe in complete transparency about how your data is accessed, stored, and used. This page explains our data practices in simple, layman's terms so you know exactly what happens behind the scenes.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            AniList API Access
          </h2>
          <p>
            When you use features like AniWrapped, our app fetches your anime and manga lists directly from the public AniList API.
          </p>
          <ul className="list-disc pl-5 mt-4 space-y-2">
            <li><strong>Read-Only:</strong> We only read your public lists and activity. We never modify, delete, or add anything to your AniList account.</li>
            <li><strong>No Passwords:</strong> We never see or store your AniList password.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            Local Storage (Your Device)
          </h2>
          <p>
            To make the app faster and save your preferences, we store some data directly on your device (using your browser's LocalStorage and IndexedDB).
          </p>
          <ul className="list-disc pl-5 mt-4 space-y-2">
            <li><strong>Cached Data:</strong> We temporarily save your fetched AniList data on your device so you don't have to wait for it to load every time you refresh the page.</li>
            <li><strong>Pulse Access Tokens:</strong> When you create or load a dynamic hit counter, its access key is saved locally in your browser so you can return and edit your badge without logging in.</li>
            <li><strong>Preferences:</strong> Things like your theme choice (dark/light mode) and whether you've opted into features are saved locally.</li>
            <li><strong>Privacy:</strong> This data never leaves your device unless you explicitly choose to share it (like opting into the Community Diet).</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            Our Database (Supabase)
          </h2>
          <p>
            We use a secure database called Supabase to store data that needs to be shared or persisted across devices.
          </p>
          <ul className="list-disc pl-5 mt-4 space-y-2">
            <li><strong>Profile Pulse Badges:</strong> If you create a profile badge, we store its configuration (colors, labels, reset timezone, total views, and daily unique visitor count) so it can be displayed on your AniList profile.</li>
            <li><strong>Community Diet (Opt-In):</strong> If you choose to contribute to the AniWrapped Community Diet, we send <em>only</em> your aggregated genre watch times (e.g., Action: 5000 mins) to our database.</li>
            <li><strong>Anonymity:</strong> When you contribute to the Community Diet, your data is completely anonymized. We do not store your username, user ID, or the specific anime you watched. Your numbers are simply added to a giant, anonymous global bucket.</li>
          </ul>
        </section>

        <div className="pt-8 border-t border-gray-100 dark:border-gray-800 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          Last Updated: March 2026
        </div>
      </div>
    </div>
  );
};

export default DataTransparency;
