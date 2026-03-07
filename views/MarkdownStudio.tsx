
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
    CopyIcon, TrashIcon, BoldIcon, ItalicIcon, 
    StrikethroughIcon, LinkIcon, ImageIcon, YoutubeIcon, WebMIcon,
    GridIcon, QuoteIcon, CodeIcon, HeaderIcon, EyeIcon, ListIcon, OrderedListIcon,
    AlignCenterIcon
} from '../components/Icons';
import Modal from '../components/Modal';

// Robust Parser for Anilist specific flavors
const parseMarkdown = (text: string) => {
    let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    // 1. Anilist Specific Syntax
    
    // Center: ~~~ text ~~~
    html = html.replace(/~~~([\s\S]*?)~~~/g, '<div style="text-align: center;">$1</div>');

    // YouTube: youtube(ID) -> iframe
    html = html.replace(/youtube\(([a-zA-Z0-9_-]+)\)/g, '<div class="youtube-embed"><iframe width="100%" height="315" src="https://www.youtube.com/embed/$1" frameborder="0" allowfullscreen></iframe></div>');

    // WebM: webm(url) -> video
    html = html.replace(/webm\((.*?)\)/g, '<video controls src="$1" style="max-width: 100%; border-radius: 4px; display: block; margin: 10px 0;"></video>');

    // Images: img100(url), img33%(url) - NO DECIMALS
    // Strictly integer width for pixels, or integer percentage
    html = html.replace(/img(\d+%?)\((.*?)\)/g, (match, width, url) => {
        const w = width.includes('%') ? width : width + 'px';
        return `<img src="${url}" style="width: ${w}; max-width: 100%; border-radius: 4px; display: inline-block; vertical-align: middle; margin: 2px;" />`;
    });

    // Standard Image: img(url) or ![alt](url)
    html = html.replace(/img\((.*?)\)/g, '<img src="$1" style="max-width: 100%; border-radius: 4px; display: inline-block; margin: 5px 0;" />');
    html = html.replace(/!\[([^\]]*)\]\((.*?)\)/g, '<img src="$2" alt="$1" style="max-width: 100%; border-radius: 4px; display: inline-block; margin: 5px 0;" />');

    // 2. Standard Formatting
    
    // Headers (## Title)
    html = html.replace(/^### (.*$)/gm, '<h3 style="font-size: 1.1em; font-weight: bold; margin-top: 1em; margin-bottom: 0.5em;">$1</h3>');
    html = html.replace(/^## (.*$)/gm, '<h2 style="font-size: 1.4em; font-weight: 800; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.2em; margin-top: 1em; margin-bottom: 0.5em;">$1</h2>');
    html = html.replace(/^# (.*$)/gm, '<h1 style="font-size: 1.7em; font-weight: 900; margin-top: 1em; margin-bottom: 0.5em;">$1</h1>');

    // Bold, Italic, Strike
    html = html.replace(/__([^__]+)__/g, '<b>$1</b>'); 
    html = html.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
    html = html.replace(/_([^_]+)_/g, '<i>$1</i>');
    html = html.replace(/\*([^*]+)\*/g, '<i>$1</i>');
    html = html.replace(/~~(.*?)~~/g, '<strike>$1</strike>');
    
    // Spoilers: ~!text!~
    html = html.replace(/~!([\s\S]*?)!~/g, '<span class="anilist-spoiler" onclick="this.classList.toggle(\'revealed\')">$1</span>');

    // Links: [text](url)
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color: #3db4f2; text-decoration: none; font-weight: bold;">$1</a>');

    // Blockquotes: > text
    html = html.replace(/^> (.*$)/gm, '<blockquote style="border-left: 4px solid #3db4f2; padding-left: 10px; margin: 10px 0; opacity: 0.8; background: rgba(0,0,0,0.1); padding: 8px;">$1</blockquote>');

    // Code
    html = html.replace(/`([^`]+)`/g, '<code style="background: rgba(0,0,0,0.3); padding: 2px 4px; border-radius: 3px; font-family: monospace;">$1</code>');

    // Lists (Basic rendering)
    html = html.replace(/^\d+\.\s+(.*)$/gm, '<div style="margin-left: 20px;">$1</div>');
    html = html.replace(/^[\-\*]\s+(.*)$/gm, '<div style="margin-left: 20px;">• $1</div>');

    // Line breaks
    html = html.replace(/\n/g, '<br/>');

    return html;
};

// --- LINTER ---
interface LintError {
    line: number | string;
    msg: string;
}

const lintMarkdown = (text: string): LintError[] => {
    const errors: LintError[] = [];
    const lines = text.split('\n');
    
    lines.forEach((line, idx) => {
        const lineNum = idx + 1;
        // Check for decimal widths in images which are not supported
        if (/img[\d.]+\./.test(line)) {
            errors.push({ line: lineNum, msg: "Image widths must be integers (no decimals allowed)." });
        }
        
        // Check for unclosed links (basic)
        if ((line.match(/\[/g) || []).length !== (line.match(/\]/g) || []).length) {
             errors.push({ line: lineNum, msg: "Potential unclosed link bracket." });
        }
    });

    // Global checks
    const spoilerOpen = (text.match(/~!/g) || []).length;
    const spoilerClose = (text.match(/!~/g) || []).length;
    if (spoilerOpen !== spoilerClose) {
        errors.push({ line: 'Global', msg: `Unmatched Spoilers: ${spoilerOpen} opened vs ${spoilerClose} closed.` });
    }

    const centerTags = (text.match(/~~~/g) || []).length;
    if (centerTags % 2 !== 0) {
        errors.push({ line: 'Global', msg: "Unclosed Center tag (~~~)." });
    }

    return errors;
};

const MarkdownStudio = () => {
    const { t, showToast } = useApp();
    const [markdown, setMarkdown] = useState(() => localStorage.getItem('markdown_studio_draft') || '');
    const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
    
    // Modal States
    const [modalType, setModalType] = useState<'grid' | 'image' | 'youtube' | 'webm' | null>(null);
    
    // Inputs
    const [gridCols, setGridCols] = useState(3);
    const [gridUrls, setGridUrls] = useState('');
    const [imgUrl, setImgUrl] = useState('');
    const [imgWidth, setImgWidth] = useState('');
    const [mediaUrl, setMediaUrl] = useState('');

    const textAreaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        localStorage.setItem('markdown_studio_draft', markdown);
    }, [markdown]);

    const renderedHtml = useMemo(() => parseMarkdown(markdown), [markdown]);
    const lintErrors = useMemo(() => lintMarkdown(markdown), [markdown]);

    const insertAtCursor = (textToInsert: string, wrapPattern?: [string, string]) => {
        if (!textAreaRef.current) return;
        
        const start = textAreaRef.current.selectionStart;
        const end = textAreaRef.current.selectionEnd;
        const text = markdown;
        
        let newText = '';
        let newCursorPos = 0;

        if (wrapPattern) {
            const selectedText = text.substring(start, end);
            const replacement = `${wrapPattern[0]}${selectedText || 'text'}${wrapPattern[1]}`;
            newText = text.substring(0, start) + replacement + text.substring(end);
            newCursorPos = start + wrapPattern[0].length + (selectedText ? selectedText.length : 4); 
        } else {
            newText = text.substring(0, start) + textToInsert + text.substring(end);
            newCursorPos = start + textToInsert.length;
        }

        setMarkdown(newText);
        
        setTimeout(() => {
            if (textAreaRef.current) {
                textAreaRef.current.focus();
                textAreaRef.current.setSelectionRange(newCursorPos, newCursorPos);
            }
        }, 0);
    };

    // --- Action Handlers ---

    const handleGridGenerate = () => {
        let lines = gridUrls.split('\n').filter(l => l.trim().length > 0);
        const placeholderUrl = 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/default.jpg';
        
        if (lines.length === 0) {
            lines = Array(gridCols).fill(placeholderUrl);
        } else if (lines.length < gridCols) {
            const missing = gridCols - lines.length;
            for(let i=0; i<missing; i++) lines.push(placeholderUrl);
        }
        
        const rawWidth = (100 / gridCols) - 1;
        const widthVal = Math.floor(rawWidth * 100) / 100; // Keep decimal for calc but regex needs to allow it? User said remove decimal support for image.
        // If user wants no decimals, we floor it.
        const widthInt = Math.floor(rawWidth);
        const widthStr = `${widthInt}%`;
        
        const gridMarkdown = lines.map(url => `img${widthStr}(${url.trim()})`).join(' ');
        insertAtCursor(`\n${gridMarkdown}\n`);
        
        setModalType(null);
        setGridUrls('');
        showToast('Grid inserted', 'success');
    };

    const handleImageInsert = () => {
        if (!imgUrl) return;
        let snippet = '';
        // Strict integer check
        const safeWidth = imgWidth.trim().split('.')[0]; 
        if (safeWidth) {
            snippet = `img${safeWidth}(${imgUrl})`;
        } else {
            snippet = `img(${imgUrl})`;
        }
        insertAtCursor(snippet);
        setModalType(null);
        setImgUrl(''); setImgWidth('');
    };

    const handleYoutubeInsert = () => {
        if (!mediaUrl) return;
        let id = mediaUrl;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = mediaUrl.match(regExp);
        if (match && match[2].length === 11) {
            id = match[2];
        }
        insertAtCursor(`youtube(${id})`);
        setModalType(null);
        setMediaUrl('');
    };

    const handleWebmInsert = () => {
        if (!mediaUrl) return;
        insertAtCursor(`webm(${mediaUrl})`);
        setModalType(null);
        setMediaUrl('');
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(markdown);
        showToast('Markdown copied!', 'success');
    };

    const ToolbarButton = ({ onClick, icon, title, active = false }: any) => (
        <button 
            onClick={onClick} 
            className={`p-2 rounded hover:bg-white dark:hover:bg-gray-700 transition-colors ${active ? 'text-anilist-blue' : 'text-gray-500 dark:text-gray-400'}`} 
            title={title}
        >
            {icon}
        </button>
    );

    const Separator = () => <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1"></div>;

    return (
        <div className="flex flex-col flex-1 h-full min-h-[calc(100vh-73px)] relative">
            {/* ANILIST STYLE TOOLBAR */}
            <div className="bg-white dark:bg-anilist-gray border-b border-gray-100 dark:border-anilist-highlight p-2 sticky top-[73px] z-30 shadow-sm transition-colors">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                    
                    <div className="flex flex-wrap gap-1 items-center bg-gray-100 dark:bg-anilist-dark rounded-lg p-1">
                        {/* Group 1: Formatting */}
                        <ToolbarButton onClick={() => insertAtCursor('', ['__', '__'])} icon={<BoldIcon />} title="Bold" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['_', '_'])} icon={<ItalicIcon />} title="Italic" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['~~', '~~'])} icon={<StrikethroughIcon />} title="Strike" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['~!', '!~'])} icon={<EyeIcon />} title="Spoiler" />
                        
                        <Separator />

                        {/* Group 2: Media */}
                        <ToolbarButton onClick={() => insertAtCursor('', ['[', '](url)'])} icon={<LinkIcon />} title="Link" />
                        <ToolbarButton onClick={() => setModalType('image')} icon={<ImageIcon />} title="Image" />
                        <ToolbarButton onClick={() => setModalType('youtube')} icon={<YoutubeIcon />} title="Youtube" />
                        <ToolbarButton onClick={() => setModalType('webm')} icon={<WebMIcon />} title="WebM" />

                        <Separator />

                        {/* Group 3: Structure */}
                        <ToolbarButton onClick={() => insertAtCursor('', ['1. ', ''])} icon={<OrderedListIcon />} title="Ordered List" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['- ', ''])} icon={<ListIcon />} title="Unordered List" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['## ', ''])} icon={<HeaderIcon />} title="Header" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['~~~', '~~~'])} icon={<AlignCenterIcon />} title="Center" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['>', ''])} icon={<QuoteIcon />} title="Quote" />
                        <ToolbarButton onClick={() => insertAtCursor('', ['`', '`'])} icon={<CodeIcon />} title="Code" />
                    </div>

                    <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                        <button onClick={() => setModalType('grid')} className="p-2 rounded hover:bg-white dark:hover:bg-gray-700 text-anilist-blue font-bold flex items-center gap-1 text-xs uppercase" title="Grid Generator"><GridIcon /> Grid</button>
                        <div className="flex gap-2">
                            <button onClick={() => { if(confirm(t('clearEditor')+'?')) setMarkdown(''); }} className="p-2 text-gray-400 hover:text-red-400 transition-colors"><TrashIcon size={16}/></button>
                            <button onClick={handleCopy} className="flex items-center gap-2 bg-anilist-blue text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase shadow-lg hover:bg-blue-500 active:scale-95 transition-all">
                                <CopyIcon /> {t('copyMarkdown')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-6 flex flex-col md:flex-row gap-6 overflow-hidden">
                {/* Editor Side */}
                <div className={`flex-1 flex flex-col h-full ${activeTab === 'preview' ? 'hidden md:flex' : 'flex'}`}>
                    <div className="flex items-center justify-between mb-2 px-1">
                        <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('editor')}</span>
                        <div className="flex gap-2">
                            {lintErrors.length > 0 && <span className="text-[10px] font-black text-red-500 bg-red-100 dark:bg-red-900/30 px-2 py-0.5 rounded">{lintErrors.length} Issues</span>}
                            <span className="text-[9px] font-bold text-anilist-blue bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded">{markdown.length} {t('chars')}</span>
                        </div>
                    </div>
                    <div className="flex-1 relative flex flex-col">
                        <textarea 
                            ref={textAreaRef}
                            value={markdown} 
                            onChange={(e) => setMarkdown(e.target.value)} 
                            placeholder={t('writeBio')} 
                            className="flex-1 w-full bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-t-2xl p-6 font-mono text-sm text-gray-800 dark:text-gray-200 outline-none focus:border-anilist-blue shadow-sm resize-none transition-all leading-relaxed"
                        />
                        {/* LINTER STATUS BAR */}
                        <div className="bg-gray-50 dark:bg-black/20 border-x border-b border-gray-200 dark:border-anilist-highlight rounded-b-2xl p-2 max-h-32 overflow-y-auto">
                            {lintErrors.length === 0 ? (
                                <div className="text-[10px] text-green-500 font-bold px-2 flex items-center gap-2">
                                    <span>✓</span> All checks passed
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {lintErrors.map((err, i) => (
                                        <div key={i} className="text-[10px] text-red-500 px-2 flex gap-2 font-mono">
                                            <span className="font-bold w-12 text-right">{typeof err.line === 'number' ? `Line ${err.line}` : err.line}:</span>
                                            <span>{err.msg}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Preview Side */}
                <div className={`flex-1 flex flex-col h-full ${activeTab === 'editor' ? 'hidden md:flex' : 'flex'}`}>
                    <div className="flex items-center justify-between mb-2 px-1">
                        <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t('preview')}</span>
                        <div className="flex bg-gray-100 dark:bg-anilist-dark rounded-lg p-0.5 shadow-inner">
                            <button onClick={() => setActiveTab('editor')} className={`md:hidden px-3 py-1 rounded text-[9px] font-black uppercase ${activeTab === 'editor' ? 'bg-white dark:bg-gray-700 text-anilist-blue' : 'text-gray-400'}`}>{t('editor')}</button>
                            <button onClick={() => setActiveTab('preview')} className={`px-3 py-1 rounded text-[9px] font-black uppercase ${activeTab === 'preview' ? 'bg-white dark:bg-gray-700 text-anilist-blue' : 'text-gray-400'}`}>{t('preview')}</button>
                        </div>
                    </div>
                    
                    {/* Mimic Anilist Container Styling */}
                    <div className="flex-1 bg-[#0b1622] rounded-2xl p-6 shadow-2xl overflow-y-auto border border-white/5 custom-scrollbar relative">
                        <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-5 bg-[url('/noise.png')]"></div>
                        <div 
                            className="anilist-markdown-render text-[#bcbedc] text-sm leading-relaxed relative z-10" 
                            dangerouslySetInnerHTML={{ __html: renderedHtml || `<div class="opacity-30 text-center py-20 uppercase font-black tracking-widest flex flex-col items-center gap-4"><div class="text-4xl">👀</div>${t('nothingPreview')}</div>` }} 
                        />
                    </div>
                </div>
            </div>

            {/* MODALS */}
            
            {/* Grid Modal */}
            <Modal isOpen={modalType === 'grid'} onClose={() => setModalType(null)} title="Layout Grid Generator">
                <div className="space-y-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        Create a perfectly aligned image grid for your bio.
                    </p>
                    <div>
                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">Columns</label>
                        <div className="flex bg-gray-100 dark:bg-anilist-dark rounded-xl p-1">
                            {[2, 3, 4, 5].map(n => (
                                <button 
                                    key={n} 
                                    onClick={() => setGridCols(n)}
                                    className={`flex-1 py-2 rounded-lg text-xs font-bold ${gridCols === n ? 'bg-white dark:bg-anilist-gray text-anilist-blue shadow-sm' : 'text-gray-500'}`}
                                >
                                    {n}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">Image URLs (One per line)</label>
                        <textarea 
                            value={gridUrls}
                            onChange={e => setGridUrls(e.target.value)}
                            placeholder="https://imgur.com/...\nhttps://imgur.com/..."
                            className="w-full h-32 bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-mono focus:border-anilist-blue outline-none"
                        />
                        <p className="text-[9px] text-gray-400 mt-1">Leave empty to generate placeholder templates.</p>
                    </div>
                    <div className="pt-2 flex gap-3">
                        <button onClick={() => setModalType(null)} className="flex-1 py-3 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                        <button onClick={handleGridGenerate} className="flex-1 py-3 rounded-xl font-bold text-sm bg-anilist-blue text-white shadow-lg hover:bg-blue-500">Insert Grid</button>
                    </div>
                </div>
            </Modal>

            {/* Image Modal */}
            <Modal isOpen={modalType === 'image'} onClose={() => setModalType(null)} title="Insert Image">
                <div className="space-y-4">
                    <div>
                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">Image URL</label>
                        <input 
                            value={imgUrl}
                            onChange={e => setImgUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs outline-none focus:border-anilist-blue"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">Width (Optional)</label>
                        <input 
                            value={imgWidth}
                            onChange={e => setImgWidth(e.target.value)}
                            placeholder="e.g. 150 or 33%"
                            className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs outline-none focus:border-anilist-blue"
                        />
                        <p className="text-[9px] text-gray-400 mt-1">Integers only (no decimals). Use % for responsive layouts.</p>
                    </div>
                    <div className="pt-2 flex gap-3">
                        <button onClick={() => setModalType(null)} className="flex-1 py-3 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                        <button onClick={handleImageInsert} disabled={!imgUrl} className="flex-1 py-3 rounded-xl font-bold text-sm bg-anilist-blue text-white shadow-lg hover:bg-blue-500 disabled:opacity-50">Insert</button>
                    </div>
                </div>
            </Modal>

            {/* Video Modals */}
            <Modal isOpen={modalType === 'youtube' || modalType === 'webm'} onClose={() => setModalType(null)} title={`Insert ${modalType === 'youtube' ? 'YouTube' : 'WebM'} Video`}>
                <div className="space-y-4">
                    <div>
                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">{modalType === 'youtube' ? 'YouTube URL or ID' : 'WebM URL'}</label>
                        <input 
                            value={mediaUrl}
                            onChange={e => setMediaUrl(e.target.value)}
                            placeholder={modalType === 'youtube' ? "https://www.youtube.com/watch?v=..." : "https://.../video.webm"}
                            className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs outline-none focus:border-anilist-blue"
                        />
                    </div>
                    <div className="pt-2 flex gap-3">
                        <button onClick={() => setModalType(null)} className="flex-1 py-3 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                        <button onClick={modalType === 'youtube' ? handleYoutubeInsert : handleWebmInsert} disabled={!mediaUrl} className="flex-1 py-3 rounded-xl font-bold text-sm bg-anilist-blue text-white shadow-lg hover:bg-blue-500 disabled:opacity-50">Insert</button>
                    </div>
                </div>
            </Modal>

            <style>{`
                .anilist-markdown-render u { text-decoration: underline; }
                .anilist-markdown-render .anilist-spoiler {
                    background: #1f212d; /* Anilist spoiler color */
                    color: transparent !important;
                    cursor: pointer;
                    transition: all 0.2s;
                    border-radius: 2px;
                    padding: 0 4px;
                    user-select: none;
                }
                .anilist-markdown-render .anilist-spoiler:hover {
                    background: #353742;
                }
                .anilist-markdown-render .anilist-spoiler.revealed {
                    color: inherit !important;
                    background: transparent;
                }
                .anilist-markdown-render img {
                    vertical-align: middle;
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
