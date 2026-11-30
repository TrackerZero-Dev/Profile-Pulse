
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Modal from './Modal';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  label: string;
  align?: 'left' | 'right';
}

// --- Color Utility Helpers ---

const hexToRgb = (hex: string) => {
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map(s => s + s).join('');
  const i = parseInt(hex, 16);
  return { r: (i >> 16) & 255, g: (i >> 8) & 255, b: i & 255, a: hex.length === 8 ? Math.round(((i >> 0) & 255) / 255 * 100) / 100 : 1 };
};

const rgbToHsv = (r: number, g: number, b: number) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (max !== min) {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, v: v * 100 };
};

const hsvToRgb = (h: number, s: number, v: number) => {
  h /= 360; s /= 100; v /= 100;
  let r = 0, g = 0, b = 0;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
};

const rgbToHex = (r: number, g: number, b: number, a: number = 1) => {
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  const alphaHex = a < 1 ? toHex(Math.round(a * 255)) : '';
  return `#${toHex(r)}${toHex(g)}${toHex(b)}${alphaHex}`.toUpperCase();
};

const parseAnyColor = (str: string) => {
  const s = document.createElement('span');
  s.style.color = str;
  if (!s.style.color) return { r: 61, g: 180, b: 242, a: 1 }; // Default blue
  const match = s.style.color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return { r: 61, g: 180, b: 242, a: 1 };
  return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]), a: match[4] ? parseFloat(match[4]) : 1 };
};

const PRESET_COLORS = [
  'SkyBlue', 'HotPink', 'IndianRed', 'MediumSeaGreen', 'Gold', 'OrangeRed',
  'SteelBlue', 'RebeccaPurple', 'Crimson', 'Teal', 'LimeGreen', 'Tomato',
  'White', 'SlateGray', 'DarkSlateGray', 'Black', 'DimGray', 
  'DeepPink', 'SpringGreen', 'RoyalBlue'
];

const ColorPicker: React.FC<ColorPickerProps> = ({ color, onChange, label, align = 'left' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tempValue, setTempValue] = useState(color);
  
  // Internal HSV + Alpha state for the advanced picker
  const [hsv, setHsv] = useState({ h: 200, s: 75, v: 95 });
  const [alpha, setAlpha] = useState(1);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLDivElement>(null);

  // Synchronize internal state when modal opens or color prop changes
  useEffect(() => {
    if (isModalOpen) {
      const { r, g, b, a } = parseAnyColor(color === 'transparent' ? 'rgba(0,0,0,0)' : color);
      setHsv(rgbToHsv(r, g, b));
      setAlpha(a);
      setTempValue(color);
    }
  }, [color, isModalOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const updateFromHsv = (h: number, s: number, v: number, a: number) => {
    const { r, g, b } = hsvToRgb(h, s, v);
    const hex = rgbToHex(r, g, b, a);
    setTempValue(a === 0 ? 'transparent' : hex);
  };

  const handleSquareMove = useCallback((e: React.MouseEvent | MouseEvent | React.TouchEvent | TouchEvent) => {
    if (!squareRef.current) return;
    const rect = squareRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
    
    let s = ((clientX - rect.left) / rect.width) * 100;
    let v = 100 - ((clientY - rect.top) / rect.height) * 100;
    
    s = Math.max(0, Math.min(100, s));
    v = Math.max(0, Math.min(100, v));
    
    setHsv(prev => {
      const next = { ...prev, s, v };
      updateFromHsv(next.h, next.s, next.v, alpha);
      return next;
    });

    if ('touches' in e && e.cancelable) {
        e.preventDefault();
    }
  }, [alpha]);

  const handleMouseDownSquare = (e: React.MouseEvent) => {
    handleSquareMove(e);
    const onMouseMove = (me: MouseEvent) => handleSquareMove(me);
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleTouchStartSquare = (e: React.TouchEvent) => {
    handleSquareMove(e);
    const onTouchMove = (te: TouchEvent) => handleSquareMove(te);
    const onTouchEnd = () => {
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', onTouchEnd);
    };
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
  };

  const handleApply = () => {
    onChange(tempValue);
    setIsModalOpen(false);
    setIsOpen(false);
  };

  const currentRgb = hsvToRgb(hsv.h, hsv.s, hsv.v);
  const hueBackground = `hsl(${hsv.h}, 100%, 50%)`;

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
          style={{ 
            backgroundColor: color === 'transparent' ? 'rgba(0,0,0,0)' : color, 
            backgroundImage: color === 'transparent' ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)' : 'none', 
            backgroundSize: '10px 10px' 
          }}
        />
        <span className="text-xs font-mono text-gray-600 dark:text-gray-300 truncate uppercase">
            {color}
        </span>
      </button>

      {isOpen && (
        <div className={`absolute top-full mt-2 w-56 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-2xl shadow-2xl z-[9999] overflow-hidden animate-fade-in ${align === 'right' ? 'right-0' : 'left-0'}`}>
          <div className="p-3 max-h-64 overflow-y-auto custom-scrollbar">
            <button
                onClick={() => { onChange('transparent'); setIsOpen(false); }}
                className="w-full flex items-center gap-3 p-2 hover:bg-gray-100 dark:hover:bg-anilist-highlight rounded-xl transition-colors text-left"
            >
                <div className="w-5 h-5 rounded border border-gray-200" style={{ backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)', backgroundSize: '6px 6px' }} />
                <span className="text-xs font-bold text-gray-700 dark:text-gray-200">Transparent</span>
            </button>
            <div className="h-px bg-gray-100 dark:bg-gray-800 my-2" />
            <div className="grid grid-cols-5 gap-2 px-1 pb-1">
              {PRESET_COLORS.map(c => (
                  <button key={c} onClick={() => { onChange(c); setIsOpen(false); }} className="aspect-square w-full rounded-lg shadow-sm border border-black/5 hover:scale-110 transition-transform" style={{ backgroundColor: c }} title={c} />
              ))}
            </div>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); setIsModalOpen(true); }}
            className="w-full p-3 bg-gray-50 dark:bg-anilist-dark border-t border-gray-200 dark:border-anilist-highlight flex items-center justify-center gap-2 hover:bg-anilist-blue hover:text-white transition-all text-anilist-blue font-bold text-xs uppercase"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.4-.5 1.4-1.2 0-.3-.1-.6-.3-.9-.2-.3-.3-.7-.3-1 0-1 1-2 2-2h2.6c2.8 0 5.4-2.2 5.4-5 0-3.9-3.6-7-9-7z"/></svg>
            Advanced Picker
          </button>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Advanced ${label} Color`}>
        <div className="space-y-6">
          {/* THE SQUARE (Saturation/Value) */}
          <div 
            ref={squareRef}
            onMouseDown={handleMouseDownSquare}
            onTouchStart={handleTouchStartSquare}
            className="relative w-full aspect-square rounded-xl cursor-crosshair overflow-hidden shadow-inner border border-black/10 touch-none"
            style={{ backgroundColor: hueBackground }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <div 
              className="absolute w-4 h-4 -ml-2 -mb-2 border-2 border-white rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.5)] pointer-events-none"
              style={{ left: `${hsv.s}%`, bottom: `${hsv.v}%` }}
            />
          </div>

          <div className="space-y-4">
            {/* HUE SLIDER */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center px-1">
                <span className="text-[10px] font-black uppercase text-gray-400">Hue</span>
                <span className="text-[10px] font-mono text-gray-500">{Math.round(hsv.h)}°</span>
              </div>
              <input 
                type="range" min="0" max="360" value={hsv.h}
                onChange={(e) => {
                  const h = parseInt(e.target.value);
                  setHsv(prev => {
                    const next = { ...prev, h };
                    updateFromHsv(next.h, next.s, next.v, alpha);
                    return next;
                  });
                }}
                className="w-full h-3 rounded-lg appearance-none cursor-pointer border border-black/5"
                style={{ background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }}
              />
            </div>

            {/* ALPHA SLIDER */}
            <div className="space-y-1.5">
               <div className="flex justify-between items-center px-1">
                <span className="text-[10px] font-black uppercase text-gray-400">Opacity</span>
                <span className="text-[10px] font-mono text-gray-500">{Math.round(alpha * 100)}%</span>
              </div>
              <div className="relative h-3 rounded-lg overflow-hidden border border-black/5">
                <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)', backgroundSize: '8px 8px', zIndex: -1 }} />
                <input 
                  type="range" min="0" max="100" value={alpha * 100}
                  onChange={(e) => {
                    const a = parseInt(e.target.value) / 100;
                    setAlpha(a);
                    updateFromHsv(hsv.h, hsv.s, hsv.v, a);
                  }}
                  className="w-full h-full appearance-none bg-transparent cursor-pointer relative"
                  style={{ background: `linear-gradient(to right, transparent, rgb(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}))` }}
                />
              </div>
            </div>
          </div>

          {/* PREVIEW + INPUT */}
          <div className="bg-gray-50 dark:bg-black/20 p-4 rounded-2xl border border-gray-100 dark:border-white/5 space-y-3">
            <div className="flex items-center gap-4">
              <div 
                className="w-12 h-12 rounded-xl shadow-lg border-2 border-white dark:border-gray-800 flex-shrink-0"
                style={{ 
                  backgroundColor: tempValue === 'transparent' ? 'rgba(0,0,0,0)' : tempValue,
                  backgroundImage: tempValue === 'transparent' ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)' : 'none', 
                  backgroundSize: '10px 10px'
                }}
              />
              <div className="flex-1">
                <label className="block text-[9px] font-black uppercase text-gray-400 mb-1">Manual Input</label>
                <input
                  type="text" 
                  value={tempValue}
                  placeholder="#FFFFFF"
                  onChange={(e) => {
                    const val = e.target.value;
                    setTempValue(val);
                    const { r, g, b, a } = parseAnyColor(val);
                    setHsv(rgbToHsv(r, g, b));
                    setAlpha(a);
                  }}
                  className="w-full bg-white dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-lg py-2 px-3 text-sm font-mono uppercase outline-none focus:border-anilist-blue shadow-sm"
                />
              </div>
            </div>
            <p className="text-[10px] text-gray-400 leading-tight">
              Supports <span className="text-gray-500 font-bold">Hex</span>, <span className="text-gray-500 font-bold">RGB/A</span>, <span className="text-gray-500 font-bold">HSL/A</span>, and <span className="text-gray-500 font-bold">CSS Named Colors</span> (e.g. 'Tomato').
            </p>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button onClick={handleApply} className="flex-1 py-3 rounded-xl font-bold text-sm bg-anilist-blue text-white shadow-lg hover:bg-blue-500 transition-all">Apply Color</button>
          </div>
        </div>
      </Modal>
      <style>{`
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: white;
          border: 1px solid #ccc;
          box-shadow: 0 1px 3px rgba(0,0,0,0.2);
          cursor: pointer;
        }
        input[type=range]::-moz-range-thumb {
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: white;
          border: 1px solid #ccc;
          box-shadow: 0 1px 3px rgba(0,0,0,0.2);
          cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default ColorPicker;
