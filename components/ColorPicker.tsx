import React, { useState, useEffect } from 'react';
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
  'White', 'SlateGray', 'DarkSlateGray', 'Black', 'Transparent', 'DimGray'
];

const ColorPicker: React.FC<ColorPickerProps> = ({ color, onChange, label }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tempValue, setTempValue] = useState(color);

  useEffect(() => {
    setTempValue(color);
  }, [color]);

  const handleApply = () => {
    onChange(tempValue);
    setIsModalOpen(false);
  };

  return (
    <div className="w-full">
      <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className="flex items-center gap-3 w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-xl p-2.5 transition-all hover:border-anilist-blue group"
      >
        <div 
          className="w-6 h-6 rounded-lg shadow-sm border border-black/10 flex-shrink-0 transition-transform group-hover:scale-110" 
          style={{ backgroundColor: color }}
        />
        <span className="text-xs font-mono text-gray-600 dark:text-gray-300 truncate uppercase">
            {color}
        </span>
      </button>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={`Select ${label} Color`}
      >
        <div className="space-y-6">
          <div className="flex flex-col items-center justify-center p-8 bg-grid-pattern rounded-2xl border border-gray-100 dark:border-gray-800 shadow-inner">
             <div 
                className="w-20 h-20 rounded-full border-4 border-white dark:border-gray-700 shadow-2xl mb-4"
                style={{ backgroundColor: tempValue }}
             />
             <div className="text-center">
                 <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Current Value</p>
                 <span className="text-sm font-mono font-bold dark:text-white uppercase">{tempValue || 'None'}</span>
             </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-gray-400 mb-2">CSS Named Presets</label>
            <div className="grid grid-cols-6 gap-2">
              {PRESET_COLORS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTempValue(preset)}
                  className={`aspect-square rounded-lg border border-black/10 hover:scale-110 transition-transform ${tempValue.toLowerCase() === preset.toLowerCase() ? 'ring-2 ring-anilist-blue ring-offset-2' : ''}`}
                  style={{ backgroundColor: preset }}
                  title={preset}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-gray-400 mb-2">Advanced Input</label>
            <div className="relative group">
                <input
                    type="text"
                    value={tempValue}
                    onChange={(e) => setTempValue(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-anilist-dark border-2 border-gray-200 dark:border-gray-700 rounded-xl py-3 px-4 text-sm font-mono text-gray-800 dark:text-gray-200 focus:outline-none focus:border-anilist-blue transition-all"
                    placeholder="hex, rgb, rgba, hsl, named..."
                />
                <div className="mt-2 text-[10px] text-gray-500 italic">
                    Supports #FFF, rgba(0,0,0,0.5), hsl(200, 50%, 50%), "red", etc.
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
                onClick={handleApply}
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