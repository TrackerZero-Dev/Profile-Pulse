import React, { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon, CheckIcon } from './Icons';

interface Option {
  label: string;
  value: string;
}

interface DropdownProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

const Dropdown: React.FC<DropdownProps> = ({ options, value, onChange, label }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const selectedOption = options.find(o => o.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      {label && <label className="block text-xs font-bold text-gray-500 uppercase mb-2">{label}</label>}
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2.5 text-sm flex items-center justify-between transition-colors hover:border-anilist-blue text-left focus:outline-none focus:ring-2 focus:ring-anilist-blue/50"
      >
        <span className="truncate text-gray-800 dark:text-gray-200 font-medium">{selectedOption.label}</span>
        <ChevronDownIcon size={16} className={`text-gray-400 ml-2 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 w-full mt-1 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-lg shadow-xl z-50 max-h-60 overflow-y-auto animate-fade-in">
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`w-full text-left px-4 py-3 text-sm hover:bg-gray-100 dark:hover:bg-anilist-highlight transition-colors flex items-center justify-between
                ${option.value === value ? 'bg-blue-50 dark:bg-blue-900/20 text-anilist-blue font-bold' : 'text-gray-700 dark:text-gray-200'}
              `}
            >
              <span>{option.label}</span>
              {option.value === value && (
                <CheckIcon size={14} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dropdown;