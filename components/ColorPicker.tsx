
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Modal from './Modal';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  label: string;
  align?: 'left' | 'right';
}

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
  if (!s.style.color) return { r: 61, g: 180, b: 242, a: 1 };
  const match = s.style.color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return { r: 61, g: 180, b: 242, a: 1 };
  return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]), a: match[4] ? parseFloat(match[4]) : 1 };
};

const PRESET_COLORS = [
  '#3DB4F2', '#FF69B4', '#CD5C5C', '#3CB371', '#FFD700', '#FF4500',
  '#87CEEB', '#663399', '#DC143C', '#008080', '#32CD32', '#FF6347',
  '#FFFFFF', '#708090', '#2F4F4F', '#000000'
];

const ColorPicker: React.FC<ColorPickerProps> = ({ color, onChange, label, align = 'left' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tempValue, setTempValue] = useState(color);
  const [hsv, setHsv] = useState({ h: 200, s: 75, v: 95 });
  const [alpha, setAlpha] = useState(1);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLDivElement>(null);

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

    if ('touches' in e && e.cancelable) e.preventDefault();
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
      <label className="block text-[9px] font-black uppercase text-gray-400 mb-1 tracking-wider">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 w-full bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2 transition-all hover:border-anilist-blue group"
      >
        <div className="w-5 h-5 rounded shadow-sm border border-black/10 flex-shrink-0" style={{ backgroundColor: color === 'transparent' ? 'rgba(0,0,0,0)' : color }} />
        <span className="text-[10px] font-mono text-gray-600 dark:text-gray-300 truncate uppercase">
            {color}
        </span>
      </button>

      {isOpen && (
        <div className={`absolute top-full mt-1.5 w-48 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-xl shadow-2xl z-[60] overflow-hidden animate-fade-in ${align === 'right' ? 'right-0' : 'left-0'}`}>
          <div className="p-2.5 max-h-56 overflow-y-auto">
            <button onClick={() => { onChange('transparent'); setIsOpen(false); }} className="w-full flex items-center gap-2.5 p-1.5 hover:bg-gray-100 dark:hover:bg-anilist-highlight rounded-lg transition-colors text-left">
                <div className="w-4 h-4 rounded border border-gray-200" style={{ backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)', backgroundSize: '4px 4px' }} />
                <span className="text-[10px] font-bold text-gray-700 dark:text-gray-200">Transparent</span>
            </button>
            <div className="h-px bg-gray-100 dark:bg-gray-800 my-1.5" />
            <div className="grid grid-cols-4 gap-2 pb-1 px-0.5">
              {PRESET_COLORS.map(c => (
                  <button key={c} onClick={() => { onChange(c); setIsOpen(false); }} className="aspect-square w-full rounded shadow-sm border border-black/5" style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <button onClick={(e) => { e.stopPropagation(); setIsModalOpen(true); }} className="w-full py-2.5 bg-gray-50 dark:bg-anilist-dark border-t border-gray-200 dark:border-anilist-highlight flex items-center justify-center gap-2 hover:bg-anilist-blue hover:text-white transition-all text-anilist-blue font-black text-[9px] uppercase tracking-widest">
            Advanced
          </button>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`${label}`}>
        <div className="space-y-5">
          <div ref={squareRef} onMouseDown={handleMouseDownSquare} onTouchStart={handleTouchStartSquare} className="relative w-full aspect-square rounded-lg cursor-crosshair overflow-hidden shadow-inner border border-black/10 touch-none" style={{ backgroundColor: hueBackground }}>
            <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <div className="absolute w-4 h-4 -ml-2 -mb-2 border-2 border-white rounded-full shadow-lg pointer-events-none" style={{ left: `${hsv.s}%`, bottom: `${hsv.v}%` }} />
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <input type="range" min="0" max="360" value={hsv.h} onChange={(e) => { const h = parseInt(e.target.value); setHsv(prev => { const n = { ...prev, h }; updateFromHsv(n.h, n.s, n.v, alpha); return n; }); }} className="w-full h-2 rounded-lg appearance-none cursor-pointer" style={{ background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }} />
            </div>
            <div className="relative h-2 rounded-lg overflow-hidden border border-black/5">
                <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)', backgroundSize: '6px 6px', zIndex: -1 }} />
                <input type="range" min="0" max="100" value={alpha * 100} onChange={(e) => { const a = parseInt(e.target.value) / 100; setAlpha(a); updateFromHsv(hsv.h, hsv.s, hsv.v, a); }} className="w-full h-full appearance-none bg-transparent cursor-pointer relative" style={{ background: `linear-gradient(to right, transparent, rgb(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}))` }} />
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-black/20 p-3 rounded-xl border border-gray-100 dark:border-white/5 flex items-center gap-3">
              <div className="w-10 h-10 rounded shadow-md border-2 border-white dark:border-gray-800 flex-shrink-0" style={{ backgroundColor: tempValue === 'transparent' ? 'rgba(0,0,0,0)' : tempValue }} />
              <input type="text" value={tempValue} onChange={(e) => { const v = e.target.value; setTempValue(v); const { r, g, b, a } = parseAnyColor(v); setHsv(rgbToHsv(r, g, b)); setAlpha(a); }} className="flex-1 bg-white dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-lg py-1.5 px-3 text-xs font-mono uppercase outline-none focus:border-anilist-blue" />
          </div>

          <div className="flex gap-2.5">
            <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button onClick={handleApply} className="flex-1 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest bg-anilist-blue text-white shadow-md active:scale-95 transition-all">Apply</button>
          </div>
        </div>
      </Modal>
      <style>{`
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 12px; width: 12px; border-radius: 50%; background: white; border: 1px solid #ccc; cursor: pointer; }
      `}</style>
    </div>
  );
};

export default ColorPicker;
