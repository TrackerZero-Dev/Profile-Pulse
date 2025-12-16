import React, { useState, useRef, useEffect } from 'react';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  label?: string;
  align?: 'left' | 'right';
}

const PRESET_COLORS = [
  '#3db4f2', // Anilist Blue
  '#2b2d42', // Dark Highlight
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#84cc16', // Lime
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#d946ef', // Fuchsia
  '#f43f5e', // Rose
  '#ffffff', // White
  '#9ca3af', // Gray
  '#374151', // Dark Gray
  '#2c3e50', // Midnight Blue (Dracula User)
  '#e74c3c', // Alizarin (Dracula User)
  '#000000', // Black
];

const ColorPicker: React.FC<ColorPickerProps> = ({ color, onChange, label, align = 'left' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(color);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputValue(color);
  }, [color]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    if (/^#[0-9A-F]{6}$/i.test(val)) {
      onChange(val);
    }
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      {label && <span className="text-xs w-8 text-gray-500">{label}</span>}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 transition-all hover:border-anilist-blue"
      >
        <div 
          className="w-8 h-8 rounded shadow-sm border border-black/10 flex-shrink-0" 
          style={{ backgroundColor: color }}
        />
        <span className="text-xs font-mono text-gray-600 dark:text-gray-300 uppercase">{color}</span>
      </button>

      {isOpen && (
        <div className={`absolute top-full ${align === 'right' ? 'right-0' : 'left-0'} mt-2 z-50 p-3 bg-white dark:bg-anilist-gray rounded-xl shadow-2xl border border-gray-200 dark:border-anilist-highlight w-64 animate-fade-in`}>
          <div className="grid grid-cols-8 gap-2 mb-3">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onChange(preset);
                  setIsOpen(false);
                }}
                className={`w-6 h-6 rounded-full border border-black/10 hover:scale-110 transition-transform ${color.toLowerCase() === preset.toLowerCase() ? 'ring-2 ring-offset-1 ring-anilist-blue' : ''}`}
                style={{ backgroundColor: preset }}
                title={preset}
              />
            ))}
          </div>
          
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">#</span>
            <input
              type="text"
              value={inputValue.replace('#', '')}
              onChange={(e) => {
                  const val = '#' + e.target.value.replace('#', '');
                  handleHexChange({ target: { value: val } } as any);
              }}
              className="w-full bg-gray-100 dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-lg py-2 pl-6 pr-3 text-xs font-mono text-gray-800 dark:text-gray-200 focus:outline-none focus:border-anilist-blue"
              placeholder="RRGGBB"
              maxLength={7}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ColorPicker;