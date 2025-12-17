import React, { useState } from 'react';

interface IconInputProps {
    label: string;
    value: string;
    onChange: (val: string) => void;
}

const IconInput: React.FC<IconInputProps> = ({ label, value, onChange }) => {
    return (
        <div className="w-full">
            <label className="block text-xs font-bold text-gray-400 mb-1 uppercase">{label}</label>
            <div className="flex gap-2 relative">
                <input 
                    type="text" 
                    value={value} 
                    onChange={e => onChange(e.target.value)} 
                    placeholder="e.g. anilist"
                    className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-anilist-blue transition-colors placeholder-gray-400"
                />
                 {value && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4">
                       <img src={`https://cdn.simpleicons.org/${value}`} alt="" className="w-full h-full opacity-50" onError={(e) => e.currentTarget.style.display = 'none'} />
                    </div>
                )}
            </div>
            <a href="https://simpleicons.org/" target="_blank" rel="noreferrer" className="text-[10px] text-anilist-blue hover:underline mt-1 block">Find slugs on simpleicons.org</a>
        </div>
    );
};

export default IconInput;