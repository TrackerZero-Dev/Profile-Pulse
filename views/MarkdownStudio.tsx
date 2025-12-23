
import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { CopyIcon, TrashIcon } from '../components/Icons';

// Simple Parser for Anilist specific flavors
const parseMarkdown = (text: string) => {
    let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br/>')
        .replace(/__([^__]+)__/g, '<u>$1</u>')
        .replace(/~!([^!~]+)!~/g, '<span class="anilist-spoiler">$1</span>')
        .replace(/#{1,6}\s*(.*)/g, (m, p1) => `<h1 style="font-size: 1.25rem; font-weight: 800; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.5rem; margin: 1rem 0;">${p1}</h1>`)
        .replace(/\*\*(.*)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color: #3db4f2; font-weight: bold;">$1</a>')
        .replace(/img(\d+)\(([^)]+)\)/g, '<img src="$2" style="width: $1px; border-radius: 4px; display: inline-block;" />');

    return html;
};

const MarkdownStudio = () => {
    const { t, showToast } = useApp();
    const [markdown, setMarkdown] = useState(() => localStorage.getItem('markdown_studio_draft') || '');
    const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');

    useEffect(() => {
        localStorage.setItem('markdown_studio_draft', markdown);
    }, [markdown]);

    const renderedHtml = useMemo(() => parseMarkdown(markdown), [markdown]);

    const insert = (str: string) => {
        setMarkdown(prev => prev + '\n' + str);
        showToast('Template inserted', 'info');
    };

    const TEMPLATES = [
        { label: t('header'), code: '# Your Title Here' },
        { label: t('spoiler'), code: '~! Hide some text here !~' },
        { label: t('columns'), code: 'img300(URL_HERE) img300(URL_HERE)' },
        { label: t('grid'), code: '# My Top Picks\nimg100(URL1) img100(URL2) img100(URL3)\nimg100(URL4) img100(URL5) img100(URL6)' }
    ];

    const handleCopy = () => {
        navigator.clipboard.writeText(markdown);
        showToast('Markdown copied!', 'success');
    };

    return (
        <div className="flex flex-col flex-1 h-full min-h-[calc(100vh-73px)]">
            <div className="bg-white dark:bg-anilist-gray border-b border-gray-100 dark:border-anilist-highlight p-4 sticky top-[73px] z-30 shadow-sm">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex bg-gray-100 dark:bg-anilist-dark rounded-xl p-1 shadow-inner">
                            <button onClick={() => setActiveTab('editor')} className={`px-6 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${activeTab === 'editor' ? 'bg-white dark:bg-anilist-gray text-anilist-blue shadow-md' : 'text-gray-400'}`}>{t('editor')}</button>
                            <button onClick={() => setActiveTab('preview')} className={`px-6 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${activeTab === 'preview' ? 'bg-white dark:bg-anilist-gray text-anilist-blue shadow-md' : 'text-gray-400'}`}>{t('preview')}</button>
                        </div>
                        <div className="h-4 w-px bg-gray-200 dark:bg-gray-800 hidden md:block" />
                        <div className="flex gap-1 overflow-x-auto no-scrollbar max-w-[200px] md:max-w-none">
                            {TEMPLATES.map(tmp => (
                                <button key={tmp.label} onClick={() => insert(tmp.code)} className="whitespace-nowrap px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/10 text-anilist-blue text-[10px] font-bold border border-blue-100 dark:border-blue-900/30 hover:scale-105 transition-transform">{tmp.label}</button>
                            ))}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => { if(confirm(t('clearEditor')+'?')) setMarkdown(''); }} className="p-2 text-gray-400 hover:text-red-400 transition-colors"><TrashIcon size={16}/></button>
                        <button onClick={handleCopy} className="flex items-center gap-2 bg-anilist-blue text-white px-5 py-2 rounded-xl text-xs font-black uppercase shadow-lg hover:bg-blue-500 active:scale-95 transition-all">
                            <CopyIcon /> {t('copyMarkdown')}
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-8 flex flex-col md:flex-row gap-8 overflow-hidden">
                {/* Editor Side */}
                <div className={`flex-1 flex flex-col h-full ${activeTab === 'preview' ? 'hidden md:flex' : 'flex'}`}>
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('editor')}</span>
                        <span className="text-[9px] font-bold text-anilist-blue bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded">{markdown.length} {t('chars')}</span>
                    </div>
                    <textarea 
                        value={markdown} 
                        onChange={(e) => setMarkdown(e.target.value)} 
                        placeholder={t('writeBio')} 
                        className="flex-1 w-full bg-white dark:bg-anilist-gray border border-gray-100 dark:border-anilist-highlight rounded-3xl p-6 md:p-8 text-sm font-mono text-gray-800 dark:text-gray-200 outline-none focus:border-anilist-blue shadow-2xl resize-none transition-all"
                    />
                    <p className="mt-4 text-[10px] text-gray-400 italic">{t('markdownHint')}</p>
                </div>

                {/* Preview Side */}
                <div className={`flex-1 flex flex-col h-full ${activeTab === 'editor' ? 'hidden md:flex' : 'flex'}`}>
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('preview')}</span>
                        <span className="text-[9px] font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded">{t('render11')}</span>
                    </div>
                    
                    {/* Mimic Anilist Container Styling */}
                    <div className="flex-1 bg-[#0b1622] rounded-3xl p-8 shadow-2xl overflow-y-auto border border-white/5 custom-scrollbar">
                        <div 
                            className="anilist-markdown-render text-[#bcbedc] text-sm leading-relaxed" 
                            dangerouslySetInnerHTML={{ __html: renderedHtml || `<div class="opacity-30 text-center py-20 uppercase font-black tracking-widest">${t('nothingPreview')}</div>` }} 
                        />
                    </div>
                </div>
            </div>

            <style>{`
                .anilist-markdown-render u { text-decoration: underline; }
                .anilist-markdown-render .anilist-spoiler {
                    background: #2b2d42;
                    color: transparent !important;
                    cursor: pointer;
                    transition: all 0.3s;
                    border-radius: 2px;
                    padding: 0 4px;
                }
                .anilist-markdown-render .anilist-spoiler:hover,
                .anilist-markdown-render .anilist-spoiler:active {
                    color: inherit !important;
                    background: rgba(255,255,255,0.05);
                }
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
            `}</style>
        </div>
    );
};

export default MarkdownStudio;
