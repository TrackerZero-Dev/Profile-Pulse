
import React from 'react';
import { useApp } from '../context/AppContext';

const Terms = () => {
  const { t } = useApp();

  return (
    <div className="max-w-3xl mx-auto py-20 px-6 animate-fade-in-up">
      <h1 className="text-4xl font-black text-gray-800 dark:text-white mb-8 tracking-tighter uppercase">{t('terms')}</h1>
      
      <div className="bg-white dark:bg-anilist-gray p-8 md:p-12 rounded-[3rem] border border-gray-100 dark:border-anilist-highlight shadow-2xl space-y-8 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            1. Acceptance of Terms
          </h2>
          <p>
            By using Profile Pulse, you agree to these terms. If you do not agree, please do not use our services.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            2. {t('usageRules')}
          </h2>
          <p>
            Our tools are meant for the Anilist community. You agree not to:
          </p>
          <ul className="list-disc pl-5 mt-4 space-y-2">
            <li>Attempt to artificially inflate view counts using bots or scripts.</li>
            <li>Use the badge labels to display offensive or illegal content.</li>
            <li>Abuse our API or serverless functions in any way that disrupts the service for others.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            3. {t('disclaimer')}
          </h2>
          <p>
            Profile Pulse is provided "as is" without warranty of any kind. We are not responsible for any issues arising from the use of our generated markdown or SVGs on external platforms like Anilist.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            4. Data Collection & Transparency
          </h2>
          <p>
            We are committed to being transparent about how your data is used. By using features like the AniWrapped Community Diet, you agree to the anonymous aggregation of your genre watch times. For a full, easy-to-understand breakdown of our data practices, please review our <a href="/data" className="text-anilist-blue hover:underline">Data Transparency</a> page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-anilist-blue rounded-full"></span>
            5. {t('changesToService')}
          </h2>
          <p>
            We reserve the right to modify or discontinue any part of the service at any time. As a free community service, we maintain this project for the benefit of all Anilist users.
          </p>
        </section>

        <div className="pt-8 border-t border-gray-100 dark:border-gray-800 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          {t('lastUpdated')}: March 2026
        </div>
      </div>
    </div>
  );
};

export default Terms;
