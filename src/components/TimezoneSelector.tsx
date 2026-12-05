import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDownIcon, CheckIcon } from './Icons';

interface TimezoneSelectorProps {
  value: string;
  onChange: (tz: string) => void;
  label?: string;
  onDetect?: (detectedTz: string) => void;
}

const FALLBACK_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Moscow',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Australia/Sydney',
  'Pacific/Auckland',
];

const getTimezoneOffsetLabel = (tz: string): string => {
  if (tz === 'UTC') return 'GMT+0';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date());
    return parts.find(p => p.type === 'timeZoneName')?.value || '';
  } catch {
    return '';
  }
};

const TimezoneSelector: React.FC<TimezoneSelectorProps> = ({ value, onChange, label, onDetect }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const timezones = useMemo(() => {
    let zones: string[] = [];
    try {
      const supported = (Intl as any).supportedValuesOf?.('timeZone');
      if (Array.isArray(supported) && supported.length > 0) {
        zones = supported;
      }
    } catch {}
    if (zones.length === 0) zones = FALLBACK_TIMEZONES;
    const unique = Array.from(new Set(['UTC', ...zones]));
    return unique.map(tz => ({
      value: tz,
      offset: getTimezoneOffsetLabel(tz),
      display: tz.replace(/_/g, ' '),
    }));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return timezones;
    return timezones.filter(
      item =>
        item.value.toLowerCase().includes(q) ||
        item.display.toLowerCase().includes(q) ||
        item.offset.toLowerCase().includes(q)
    );
  }, [query, timezones]);

  const currentItem = timezones.find(t => t.value === value) || {
    value: value || 'UTC',
    offset: getTimezoneOffsetLabel(value || 'UTC'),
    display: (value || 'UTC').replace(/_/g, ' '),
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchRef.current?.focus(), 0);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const handleAutoDetect = () => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) {
        onChange(detected);
        onDetect?.(detected);
      }
    } catch {}
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      {label && <label className="block text-xs font-bold text-gray-500 uppercase mb-2">{label}</label>}
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={() => setIsOpen(prev => !prev)}
          className="flex-1 min-w-0 bg-gray-50 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg p-2.5 text-sm flex items-center justify-between transition-colors hover:border-anilist-blue text-left focus:outline-none focus:ring-2 focus:ring-anilist-blue/50"
        >
          <span className="truncate text-gray-800 dark:text-gray-200 font-medium">
            {currentItem.display}
            {currentItem.offset ? ` (${currentItem.offset})` : ''}
          </span>
          <ChevronDownIcon size={16} className={`text-gray-400 ml-2 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        <button
          type="button"
          onClick={handleAutoDetect}
          title="Auto-detect browser timezone"
          className="px-3 py-2 bg-gray-100 dark:bg-anilist-dark border border-gray-300 dark:border-gray-700 rounded-lg text-xs font-bold text-anilist-blue hover:border-anilist-blue hover:bg-anilist-blue/10 transition-colors whitespace-nowrap shrink-0"
        >
          Detect
        </button>
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 w-full mt-1 bg-white dark:bg-anilist-gray border border-gray-200 dark:border-anilist-highlight rounded-lg shadow-xl z-50 overflow-hidden animate-fade-in">
          <div className="p-2 border-b border-gray-100 dark:border-gray-800">
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search IANA timezone..."
              className="w-full bg-gray-50 dark:bg-anilist-dark border border-gray-200 dark:border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-800 dark:text-gray-200 outline-none focus:border-anilist-blue"
            />
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.length > 0 ? (
              filtered.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs hover:bg-gray-100 dark:hover:bg-anilist-highlight transition-colors flex items-center justify-between gap-2
                    ${option.value === value ? 'bg-blue-50 dark:bg-blue-900/20 text-anilist-blue font-bold' : 'text-gray-700 dark:text-gray-200'}
                  `}
                >
                  <span className="truncate">{option.display}</span>
                  <span className="flex items-center gap-2 shrink-0 text-[11px] font-mono opacity-70">
                    {option.offset}
                    {option.value === value && <CheckIcon size={14} />}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-4 py-3 text-xs text-gray-400">No matching timezone found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TimezoneSelector;
