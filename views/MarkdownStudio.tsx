
import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { CopyIcon, TrashIcon } from '../components/Icons';

// Enhanced Parser for AniList specific flavors (Thread 6125)
const parseMarkdown = (text: string) => {
    if (!text) return '';
    
    let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br/>')
        // Alignment
        .replace(/center\(([\s\S]*?)\)/gi, '<div style="text-align: center; display: block; width: 100%;">$1</div>')
        .replace(/right\(([\s\S]*?)\)/gi, '<div style="text-align: right; display: block; width: 100%;">$1</div>')
        // Underline & Strike
        .replace(/__([^__]+)__/g, '<u>$1</u>')
        .replace(/~~([^~~]+)~~/g, '<del>$1</del>')
        // Spoilers
        .replace(/~!([^!~]+)!~/g, '<span class="anilist-spoiler" onclick="this.classList.toggle(\'revealed\')">$1</span>')
        // Mentions
        .replace(/@([a-zA-Z0-9_-]+)/g, '<a href="https://anilist.co/user/$1" target="_blank" style="color: #3db4f2; font-weight: 800;">@$1</a>')
        // Headers
        .replace(/^# (.*$)/gm, '<h1 style="font-size: 1.4rem; font-weight: 800; color: #fff; margin-top: 1.5rem; margin-bottom: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.2rem;">$1</h1>')
        .replace(/^## (.*$)/gm, '<h2 style="font-size: 1.2rem; font-weight: 800; color: #fff; margin-top: 1.2rem; margin-bottom: 0.4rem;">$1</h2>')
        // Bold / Italic
        .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        // Links
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color: #3db4f2; font-weight: bold; text-decoration: none;">$1</a>')
        // Custom Image Widths: img200(url)
        .replace(/img(\d+)\(([^)]+)\)/g, '<img src="$2" style="width: $1px; border-radius: 4px; display: inline-block; vertical-align: middle; margin: 4px;" />');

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
        setMarkdown(prev => prev + (prev.endsWith('\n') || prev === '' ? '' : '\n') + str);
    };

    const TEMPLATES = [
        { label: t('header'), code: '# My Custom Profile' },
        { label: 'Center', code: 'center(This text will be centered)' },
        { label: t('spoiler'), code: '~! Click to see the secret !~' },
        { label: 'Mention', code: '@AnilistUser' },
        { label: t('grid'), code: 'center(\nimg150(URL1) img150(URL2) img150(URL3)\n)' }
    ];

    const handleCopy = () => {
        navigator.clipboard.writeText(markdown);
        showToast('Markdown copied!', 'success');
    };

    return (
        <div className="flex flex-col flex-1 h-full min-h-[calc(100vh-73px)] bg-gray-50 dark:bg-anilist-dark">
            <div className="bg-white dark:bg-anilist-gray border-b border-gray-100 dark:border-anilist-highlight p-4 sticky top-[73px] z-30 shadow-sm transition-colors">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex bg-gray-100 dark:bg-anilist-dark rounded-xl p-1 shadow-inner">
                            <button onClick={() => setActiveTab('editor')} className={`px-6 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${activeTab === 'editor' ? 'bg-white dark:bg-anilist-gray text-anilist-blue shadow-md' : 'text-gray-400'}`}>{t('editor')}</button>
                            <button onClick={() => setActiveTab('preview')} className={`px-6 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${activeTab === 'preview' ? 'bg-white dark:bg-anilist-gray text-anilist-blue shadow-md' : 'text-gray-400'}`}>{t('preview')}</button>
                        </div>
                        <div className="h-4 w-px bg-gray-200 dark:bg-gray-800 hidden lg:block" />
                        <div className="flex gap-1 overflow-x-auto no-scrollbar max-w-[200px] md:max-w-none">
                            {TEMPLATES.map(tmp => (
                                <button key={tmp.label} onClick={() => insert(tmp.code)} className="whitespace-nowrap px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/10 text-anilist-blue text-[10px] font-bold border border-blue-100 dark:border-blue-900/30 hover:bg-anilist-blue hover:text-white transition-all">{tmp.label}</button>
                            ))}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => { if(confirm(t('clearEditor')+'?')) setMarkdown(''); }} className="p-2 text-gray-400 hover:text-red-400 transition-colors" title="Clear Editor"><TrashIcon size={16}/></button>
                        <button onClick={handleCopy} className="flex items-center gap-2 bg-anilist-blue text-white px-5 py-2 rounded-xl text-xs font-black uppercase shadow-lg hover:bg-blue-500 active:scale-95 transition-all">
                            <CopyIcon /> {t('copyMarkdown')}
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col md:flex-row gap-8 overflow-hidden">
                {/* Editor Side */}
                <div className={`flex-1 flex flex-col h-full min-h-[400px] ${activeTab === 'preview' ? 'hidden md:flex' : 'flex'}`}>
                    <div className="flex items-center justify-between mb-3 px-2">
                        <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('editor')}</span>
                        <span className="text-[9px] font-bold text-anilist-blue bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded">{markdown.length} {t('chars')}</span>
                    </div>
                    <textarea 
                        value={markdown} 
                        onChange={(e) => setMarkdown(e.target.value)} 
                        placeholder={t('writeBio')} 
                        className="flex-1 w-full bg-white dark:bg-anilist-gray border border-gray-100 dark:border-anilist-highlight rounded-[2.5rem] p-6 md:p-8 text-sm font-mono text-gray-800 dark:text-gray-200 outline-none focus:border-anilist-blue shadow-2xl resize-none transition-all placeholder-gray-400"
                    />
                    <p className="mt-4 px-4 text-[10px] text-gray-400 italic">{t('markdownHint')}</p>
                </div>

                {/* Preview Side */}
                <div className={`flex-1 flex flex-col h-full min-h-[400px] ${activeTab === 'editor' ? 'hidden md:flex' : 'flex'}`}>
                    <div className="flex items-center justify-between mb-3 px-2">
                        <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('preview')}</span>
                        <span className="text-[9px] font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded">1:1 PROFILE RENDER</span>
                    </div>
                    
                    {/* Mimic AniList Container Styling precisely */}
                    <div className="flex-1 bg-[#0b1622] rounded-[2.5rem] p-8 shadow-2xl overflow-y-auto border border-white/5 custom-scrollbar transition-all duration-500">
                        <div 
                            className="anilist-markdown-render text-[#bcbedc] text-sm leading-[1.6] font-sans" 
                            style={{ fontFamily: "'Overpass', 'Segoe UI', sans-serif" }}
                            dangerouslySetInnerHTML={{ __html: renderedHtml || `<div class="opacity-30 text-center py-20 uppercase font-black tracking-widest text-xs">${t('nothingPreview')}</div>` }} 
                        />
                    </div>
                    <p className="mt-4 px-4 text-[10px] text-gray-400 italic text-right">Preview mimics AniList Dark Theme</p>
                </div>
            </div>

            <style>{`
                .anilist-markdown-render u { text-decoration: underline; }
                .anilist-markdown-render del { text-decoration: line-through; opacity: 0.7; }
                .anilist-markdown-render .anilist-spoiler {
                    background: #2b2d42;
                    color: transparent !important;
                    cursor: pointer;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    border-radius: 3px;
                    padding: 0 6px;
                    margin: 0 2px;
                    display: inline-block;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                }
                .anilist-markdown-render .anilist-spoiler:hover,
                .anilist-markdown-render .anilist-spoiler.revealed {
                    color: #bcbedc !important;
                    background: rgba(255,255,255,0.04);
                }
                .anilist-markdown-render a {
                    transition: opacity 0.2s;
                }
                .anilist-markdown-render a:hover {
                    opacity: 0.8;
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
