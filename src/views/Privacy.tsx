
import React from 'react';
import { useApp } from '../context/AppContext';

const Privacy = () => {
  const { t } = useApp();

  return (
    <div className="max-w-3xl mx-auto py-20 px-6 animate-fade-in-up">
      <h1 className="text-4xl font-black text-gray-800 dark:text-white mb-8 tracking-tighter uppercase">{t('privacy')}</h1>
      
      <div className="bg-white dark:bg-anilist-gray p-8 md:p-12 rounded-[3rem] border border-gray-100 dark:border-anilist-highlight shadow-2xl space-y-8 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            {t('overview')}
          </h2>
          <p>
            Profile Pulse is built with a "Privacy First" philosophy. We believe you shouldn't have to sacrifice your data to customize your profile. Our tools are designed to work with minimal data retention.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            {t('dynamicPulse')}
          </h2>
          <p>
            Our hit counter uses your IP address to differentiate between "Total Views" and "Daily Visitors" (which resets daily in the badge owner's selected timezone).
          </p>
          <ul className="list-disc pl-5 mt-4 space-y-2">
            <li><strong>IP Hashing</strong>: We never store your raw IP address. Instead, we use a secure cryptographic salt to create a one-way hash.</li>
            <li><strong>Automatic Deletion</strong>: Visitor hash records expire as each day rolls over (and stale hashes are purged within 36 hours). We only keep the aggregate total view count and today's daily unique visitor count.</li>
            <li><strong>No Tracking</strong>: We do not use cookies for tracking or sell your data to third parties.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            Anilist Integration
          </h2>
          <p>
            When you log in via Anilist, we only request basic "Read" permissions to access your username and avatar for visual customization. We do not store your credentials.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            {t('dataStorage')}
          </h2>
          <p>
            Configuration settings for your badges are stored in our Supabase database. This includes colors, labels, and fonts. These are public by nature as they are intended for embeddable SVGs.
          </p>
          <p className="mt-4">
            If you opt-in to the AniWrapped Community Diet, we also store anonymized, aggregated genre watch times. We do not store any personally identifiable information with this data.
          </p>
          <p className="mt-4">
            For a complete, easy-to-understand breakdown of how your data is accessed and stored, please read our <a href="/data" className="text-anilist-blue hover:underline">Data Transparency</a> page.
          </p>
        </section>

        <div className="pt-8 border-t border-gray-100 dark:border-gray-800 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          {t('lastUpdated')}: March 2026
        </div>
      </div>
    </div>
  );
};

export default Privacy;
