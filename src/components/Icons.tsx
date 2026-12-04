import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const SunIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.18" />
    <path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

export const MoonIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M20.35 14.35A8.5 8.5 0 0 1 9.65 3.65a8.5 8.5 0 1 0 10.7 10.7Z" fill="currentColor" fillOpacity="0.16" />
    <path d="M17.5 4.5v2M16.5 5.5h2" strokeWidth="1.6" />
  </svg>
);

export const MenuIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4 7h16M4 12h12M4 17h16" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M17 7 7 17M7 7l10 10" />
  </svg>
);

export const WorldIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.12" />
    <path d="M2.75 12h18.5" />
    <path d="M12 2.5c2.8 2.9 4.2 6.05 4.2 9.5S14.8 18.6 12 21.5C9.2 18.6 7.8 15.45 7.8 12S9.2 5.4 12 2.5Z" />
  </svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z" fill="currentColor" fillOpacity="0.12" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 7h14l-1.1 12.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 7Z" fill="currentColor" fillOpacity="0.14" />
    <path d="M3 7h18M9.5 7V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7M10 11.5v5M14 11.5v5" />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="2.5" fill="currentColor" fillOpacity="0.14" />
    <path d="M5 15H4.5A2.5 2.5 0 0 1 2 12.5v-8A2.5 2.5 0 0 1 4.5 2h8A2.5 2.5 0 0 1 15 4.5V5" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const BoldIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
    <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
  </svg>
);

export const ItalicIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="19" y1="4" x2="10" y2="4" />
    <line x1="14" y1="20" x2="5" y2="20" />
    <line x1="15" y1="4" x2="9" y2="20" />
  </svg>
);

export const UnderlineIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3" />
    <line x1="4" y1="21" x2="20" y2="21" />
  </svg>
);

export const StrikethroughIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M16 4H9a3 3 0 0 0-2.83 4" />
    <path d="M14 12a4 4 0 0 1 0 8H6" />
    <line x1="4" y1="12" x2="20" y2="12" />
  </svg>
);

export const ActivityIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2.5" y="4.5" width="19" height="15" rx="4" fill="currentColor" fillOpacity="0.1" strokeOpacity="0.35" />
    <polyline points="4.5 12 8.5 12 10.5 7.5 13.5 16.5 15.5 12 19.5 12" />
  </svg>
);

export const ToolIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" fill="currentColor" fillOpacity="0.16" />
  </svg>
);

export const MinusIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const GridIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" fill="currentColor" fillOpacity="0.16" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" fill="currentColor" fillOpacity="0.16" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
  </svg>
);

export const AlignLeftIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="17" y1="10" x2="3" y2="10" />
    <line x1="21" y1="6" x2="3" y2="6" />
    <line x1="21" y1="14" x2="3" y2="14" />
    <line x1="17" y1="18" x2="3" y2="18" />
  </svg>
);

export const AlignCenterIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="18" y1="10" x2="6" y2="10" />
    <line x1="21" y1="6" x2="3" y2="6" />
    <line x1="21" y1="14" x2="3" y2="14" />
    <line x1="18" y1="18" x2="6" y2="18" />
  </svg>
);

export const AlignRightIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="21" y1="10" x2="7" y2="10" />
    <line x1="21" y1="6" x2="3" y2="6" />
    <line x1="21" y1="14" x2="3" y2="14" />
    <line x1="21" y1="18" x2="7" y2="18" />
  </svg>
);

// --- Premium Duotone Feature & UI Icons ---

/** Step 1 ("Connect / Lookup AniList Profile"): Profile node with precision lookup radar */
export const UserRadarIcon: React.FC<IconProps> = ({ size = 28, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="7.5" fill="currentColor" fillOpacity="0.12" />
    <circle cx="10.5" cy="8.5" r="2.3" fill="currentColor" fillOpacity="0.22" />
    <path d="M6.4 14.6a4.5 4.5 0 0 1 8.2 0" />
    <path d="m16.2 16.2 4.3 4.3" strokeWidth="2.1" />
    <path d="M18.5 5.5a7.5 7.5 0 0 1 1.8 4.2" strokeOpacity="0.55" />
  </svg>
);

/** Step 2 ("Customize Your Style"): Layered design studio swatches & precision sliders */
export const PaletteSwatchIcon: React.FC<IconProps> = ({ size = 28, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M14.5 4.2 19.8 9.5a2 2 0 0 1 0 2.83l-7.97 7.97a4.5 4.5 0 0 1-6.36-6.36L11.67 4.2a2 2 0 0 1 2.83 0Z" fill="currentColor" fillOpacity="0.12" />
    <path d="M4 16.5V7a2.5 2.5 0 0 1 2.5-2.5h3A2.5 2.5 0 0 1 12 7v9.5a4 4 0 0 1-8 0Z" fill="currentColor" fillOpacity="0.18" />
    <path d="M8 20.5h9.5A2.5 2.5 0 0 0 20 18v-3a2.5 2.5 0 0 0-2.5-2.5h-5.3" />
    <circle cx="8" cy="16.5" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

/** Step 3 ("Embed & Share"): Crisp markdown embed brackets & live launch arrow */
export const ShareLaunchIcon: React.FC<IconProps> = ({ size = 28, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" fillOpacity="0.12" />
    <path d="m8 10-2.5 2.5L8 15" />
    <path d="m11.5 14 5-5" />
    <path d="M12.5 9h4v4" />
    <path d="M6.5 20h11" strokeOpacity="0.45" />
  </svg>
);

/** Hit Counter / Dynamic Pulse icon */
export const PulseWaveformIcon: React.FC<IconProps> = ({ size = 26, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2.5" y="5" width="19" height="14" rx="4" fill="currentColor" fillOpacity="0.13" />
    <path d="M5.5 12h3l2-4.5 3 9 2-4.5h3" strokeWidth="2" />
  </svg>
);

/** AniWrapped / Analytics Showcase icon */
export const AnalyticsChartIcon: React.FC<IconProps> = ({ size = 26, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" fillOpacity="0.1" />
    <rect x="7" y="12.5" width="2.5" height="4.5" rx="0.8" fill="currentColor" fillOpacity="0.35" />
    <rect x="11" y="7.5" width="2.5" height="9.5" rx="0.8" fill="currentColor" fillOpacity="0.55" />
    <rect x="15" y="10" width="2.5" height="7" rx="0.8" fill="currentColor" fillOpacity="0.35" />
  </svg>
);

/** Showcase Templates Bento Layout icon */
export const TemplateLayoutIcon: React.FC<IconProps> = ({ size = 26, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="3.5" width="18" height="17" rx="3.5" fill="currentColor" fillOpacity="0.1" />
    <path d="M3 9.5h18M10.5 9.5v11" />
    <rect x="13" y="12" width="5.5" height="6" rx="1" fill="currentColor" fillOpacity="0.22" stroke="none" />
  </svg>
);

/** Shareable Infographics / High-Res Export Frame icon */
export const ImageFrameIcon: React.FC<IconProps> = ({ size = 26, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="3.5" fill="currentColor" fillOpacity="0.12" />
    <circle cx="8.5" cy="9.2" r="1.4" fill="currentColor" fillOpacity="0.45" />
    <path d="m5.5 17 4.2-4.2a1.2 1.2 0 0 1 1.7 0l2.1 2.1 2-2a1.2 1.2 0 0 1 1.7 0L19 14.8" />
  </svg>
);

/** Anime Count Stat icon */
export const TvMediaIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2.5" y="6.5" width="19" height="13.5" rx="3" fill="currentColor" fillOpacity="0.16" />
    <path d="m8 3 4 3.5L16 3" />
    <polygon points="10.5 11 15 13.25 10.5 15.5 10.5 11" fill="currentColor" stroke="none" />
  </svg>
);

/** Time Spent Stat icon */
export const HourglassTimeIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M6 3h12M6 21h12" />
    <path d="M7.5 3v4.2a4.5 4.5 0 0 0 1.8 3.6L12 12l2.7-1.2a4.5 4.5 0 0 0 1.8-3.6V3" fill="currentColor" fillOpacity="0.16" />
    <path d="M7.5 21v-4.2a4.5 4.5 0 0 1 1.8-3.6L12 12l2.7 1.2a4.5 4.5 0 0 1 1.8 3.6V21" fill="currentColor" fillOpacity="0.16" />
  </svg>
);

/** Manga Entries Stat icon */
export const BookOpenIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M2.5 5.5A2.5 2.5 0 0 1 5 3h5.5A1.5 1.5 0 0 1 12 4.5V20a1.5 1.5 0 0 0-1.5-1.5H5A2.5 2.5 0 0 1 2.5 16V5.5Z" fill="currentColor" fillOpacity="0.16" />
    <path d="M21.5 5.5A2.5 2.5 0 0 0 19 3h-5.5A1.5 1.5 0 0 0 12 4.5V20a1.5 1.5 0 0 1 1.5-1.5H19a2.5 2.5 0 0 0 2.5-2.5V5.5Z" fill="currentColor" fillOpacity="0.1" />
  </svg>
);

/** Chapters Stat icon */
export const BookmarkIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v16l-7-4-7 4V5a1.5 1.5 0 0 1 1.5-1.5Z" fill="currentColor" fillOpacity="0.18" />
  </svg>
);

/** Private Stats Lock icon */
export const LockShieldIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="4.5" y="10.5" width="15" height="10" rx="3" fill="currentColor" fillOpacity="0.16" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);

/** Sliders / Custom Palette Tune icon */
export const SlidersTuneIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="4" y1="7" x2="20" y2="7" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="17" x2="20" y2="17" />
    <circle cx="9" cy="7" r="2" fill="currentColor" fillOpacity="0.25" />
    <circle cx="15" cy="12" r="2" fill="currentColor" fillOpacity="0.25" />
    <circle cx="10" cy="17" r="2" fill="currentColor" fillOpacity="0.25" />
  </svg>
);

/** Community Contribution Heart icon */
export const HeartContributionIcon: React.FC<IconProps> = ({ size = 28, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 20.5s-7.5-4.7-9.2-9.1C1.4 7.8 4 4 7.7 4c2 0 3.5 1.1 4.3 2.5C12.8 5.1 14.3 4 16.3 4 20 4 22.6 7.8 21.2 11.4 19.5 15.8 12 20.5 12 20.5Z" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

/** Info Circle icon */
export const InfoCircleIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.14" />
    <path d="M12 11.5v4.5" strokeWidth="2" />
    <circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

/** Alert Circle icon */
export const AlertCircleIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.16" />
    <path d="M12 7.5v5.5" strokeWidth="2" />
    <circle cx="12" cy="16.2" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

/** Warning Triangle icon */
export const WarningTriangleIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" fill="currentColor" fillOpacity="0.16" />
    <path d="M12 9v4.5" strokeWidth="2" />
    <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

/** Download Tray icon */
export const DownloadTrayIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4 15.5v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5" />
    <path d="M12 4v11m0 0-4-4m4 4 4-4" />
  </svg>
);

/** Upload Tray icon */
export const UploadTrayIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4 15.5v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5" />
    <path d="M12 15V4m0 0-4 4m4-4 4 4" />
  </svg>
);

/** Code Bracket icon */
export const CodeBracketIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="m8 8-4.5 4L8 16M16 8l4.5 4-4.5 4M13.5 6l-3 12" />
  </svg>
);

/** Access Key icon */
export const KeyAccessIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="8" cy="15" r="4.5" fill="currentColor" fillOpacity="0.16" />
    <path d="m11.5 11.8 8-8m-3 3 2.5 2.5m-4.8-.2 2.2 2.2" />
  </svg>
);

/** Palette Brush icon */
export const PaletteBrushIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12s4.25 9.5 9.5 9.5c.9 0 1.4-.5 1.4-1.2 0-.3-.1-.6-.3-.9-.2-.3-.3-.7-.3-1 0-1 1-2 2-2h2.4c2.6 0 4.8-2 4.8-4.6 0-5.1-4.5-9.3-10-9.3Z" fill="currentColor" fillOpacity="0.14" />
    <circle cx="7.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="8.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

/** Directional Arrows & Chevrons */
export const ArrowLeftIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M19 12H5m0 0 5.5-5.5M5 12l5.5 5.5" />
  </svg>
);

export const ArrowUpRightIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

/** Fit-to-Screen Maximize Frame icon */
export const FitScreenIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
  </svg>
);

export const GitHubIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
  </svg>
);

