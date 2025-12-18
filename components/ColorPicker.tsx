import React, { useState, useEffect, useRef } from 'react';
import Modal from './Modal';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  label: string;
  align?: 'left' | 'right';
}

const PRESET_COLORS = [
  'DodgerBlue', 'HotPink', 'IndianRed', 'MediumSeaGreen', 'Gold', 'OrangeRed',
  'SkyBlue', 'RebeccaPurple', 'Crimson', 'Teal', 'LimeGreen', 'Tomato',
  'White', 'SlateGray', 'DarkSlateGray', 'Black', 'DimGray'
];

const ColorPicker: React.FC<ColorPickerProps> = ({ color, onChange, label, align = 'left' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tempValue, setTempValue] = useState(color);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTempValue(color);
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

  const handleApplyAdvanced = () => {
    onChange(tempValue);
    setIsModalOpen(false);
    setIsOpen(false);
  };

  const handlePresetSelect = (c: string) => {
    onChange(c);
    setIsOpen(false);
  };

  const openAdvanced = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsModalOpen(true);
  };

  return (
    <div className="w-full relative" ref={containerRef}>
      <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-xl p-2.5 transition-all hover:border-anilist-blue group"
      >
        <div 
          className="w-6 h-6 rounded-lg shadow-sm border border-black/10 flex-shrink-0 transition-transform group-hover:scale-110" 
          style={{ backgroundColor: color === 'transparent' ? 'rgba(0,0,0,0)' : color, backgroundImage: color === 'transparent' ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)' : 'none', backgroundSize: '10px 10px', backgroundPosition: '0 0, 0 5px, 5px 5px, 5px 0' }}
        />
        <span className="text-xs font-mono text-gray-600 dark:text-gray-300 truncate uppercase">
            {color}
        </span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={`absolute top-full mt-2 w-56 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-2xl shadow-2xl z-[60] overflow-hidden animate-fade-in ${align === 'right' ? 'right-0' : 'left-0'}`}>
          <div className="p-3 max-h-64 overflow-y-auto custom-scrollbar">
            {/* Transparent Option */}
            <button
                onClick={() => handlePresetSelect('transparent')}
                className="w-full flex items-center gap-3 p-2 hover:bg-gray-100 dark:hover:bg-anilist-highlight rounded-xl transition-colors text-left"
            >
                <div className="w-5 h-5 rounded border border-gray-200" style={{ backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)', backgroundSize: '6px 6px' }} />
                <span className="text-xs font-bold text-gray-700 dark:text-gray-200">Transparent</span>
            </button>
            
            <div className="h-px bg-gray-100 dark:bg-gray-800 my-2" />

            {/* Named Presets Grid */}
            <div className="grid grid-cols-5 gap-2 px-1 pb-1">
              {PRESET_COLORS.map(c => (
                  <button
                      key={c}
                      onClick={() => handlePresetSelect(c)}
                      title={c}
                      className="aspect-square w-full rounded-lg shadow-sm border border-black/5 hover:scale-110 transition-transform active:scale-95"
                      style={{ backgroundColor: c }}
                  />
              ))}
            </div>
          </div>

          {/* Advanced Trigger */}
          <button 
            onClick={openAdvanced}
            className="w-full p-3 bg-gray-50 dark:bg-anilist-dark border-t border-gray-200 dark:border-anilist-highlight flex items-center justify-center gap-2 hover:bg-anilist-blue hover:text-white transition-all text-anilist-blue font-bold text-xs uppercase"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.4-.5 1.4-1.2 0-.3-.1-.6-.3-.9-.2-.3-.3-.7-.3-1 0-1 1-2 2-2h2.6c2.8 0 5.4-2.2 5.4-5 0-3.9-3.6-7-9-7z"/></svg>
            Advanced Picker
          </button>
        </div>
      )}

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={`Custom ${label} Color`}
      >
        <div className="space-y-6">
          <div className="flex flex-col items-center justify-center p-8 bg-grid-pattern rounded-2xl border border-gray-100 dark:border-gray-800 shadow-inner relative overflow-hidden">
             <div 
                className="w-20 h-20 rounded-full border-4 border-white dark:border-gray-700 shadow-2xl mb-4 z-10"
                style={{ backgroundColor: tempValue === 'transparent' ? 'rgba(0,0,0,0)' : tempValue }}
             />
             <div className="text-center z-10">
                 <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Current Value</p>
                 <span className="text-sm font-mono font-bold dark:text-white uppercase">{tempValue || 'None'}</span>
             </div>
             {tempValue === 'transparent' && (
                 <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)', backgroundSize: '20px 20px' }} />
             )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
                <label className="block text-[10px] font-black uppercase text-gray-400 mb-2">Visual Spectrum</label>
                <div className="flex items-center gap-3">
                    <input 
                        type="color" 
                        value={tempValue.startsWith('#') ? tempValue : '#3db4f2'} 
                        onChange={(e) => setTempValue(e.target.value)}
                        className="w-12 h-12 rounded-lg cursor-pointer bg-transparent"
                    />
                    <div className="flex-1 text-[10px] text-gray-500 leading-tight">
                        Use the system color picker to find the exact shade you want visually.
                    </div>
                </div>
            </div>

            <div>
                <label className="block text-[10px] font-black uppercase text-gray-400 mb-2">Manual Input</label>
                <div className="relative group">
                    <input
                        type="text"
                        value={tempValue}
                        onChange={(e) => setTempValue(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-anilist-dark border-2 border-gray-200 dark:border-gray-700 rounded-xl py-3 px-4 text-sm font-mono text-gray-800 dark:text-gray-200 focus:outline-none focus:border-anilist-blue transition-all"
                        placeholder="hex, rgb, rgba, hsl, named..."
                    />
                    <div className="mt-2 text-[10px] text-gray-500 italic">
                        Supports Hex (#FFF), RGBA, HSL, or CSS names.
                    </div>
                </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button 
                onClick={() => setIsModalOpen(false)}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={handleApplyAdvanced}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-sm bg-anilist-blue text-white shadow-lg shadow-blue-500/20 hover:bg-blue-500 transition-colors"
            >
                Apply Color
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ColorPicker;