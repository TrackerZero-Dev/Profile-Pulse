
import bangers from '../Maps/Bangers-Regular.json';
import chewy from '../Maps/Chewy-Regular.json';
import cinzel from '../Maps/Cinzel-Regular.json';
import courierPrime from '../Maps/CourierPrime-Regular.json';
import creepster from '../Maps/Creepster-Regular.json';
import dancingScript from '../Maps/DancingScript-Regular.json';
import lobster from '../Maps/Lobster-Regular.json';
import openSans from '../Maps/OpenSans-Regular.json';
import orbitron from '../Maps/Orbitron-Regular.json';
import overpass from '../Maps/Overpass-Regular.json';
import pressStart from '../Maps/PressStart2P-Regular.json';
import roboto from '../Maps/Roboto-Regular.json';
import rye from '../Maps/Rye-Regular.json';
import vt323 from '../Maps/VT323-Regular.json';

export interface FontMetric {
  upm: number;
  defaultWidth: number;
  widths: Record<string, number>;
  kerning: Record<string, number>; 
}

// Maps font names (lowercase keys) to their Metric JSON data
export const FONT_DATA: Record<string, FontMetric> = {
  // Direct Matches
  'bangers': bangers as unknown as FontMetric,
  'chewy': chewy as unknown as FontMetric,
  'cinzel': cinzel as unknown as FontMetric,
  'creepster': creepster as unknown as FontMetric,
  'dancing script': dancingScript as unknown as FontMetric,
  'lobster': lobster as unknown as FontMetric,
  'orbitron': orbitron as unknown as FontMetric,
  'overpass': overpass as unknown as FontMetric,
  'press start 2p': pressStart as unknown as FontMetric,
  'rye': rye as unknown as FontMetric,
  'vt323': vt323 as unknown as FontMetric,
  
  // Aliases & Fallbacks
  'courier new': courierPrime as unknown as FontMetric,
  'courier': courierPrime as unknown as FontMetric,
  'verdana': openSans as unknown as FontMetric, // Metric fallback
  'sans-serif': openSans as unknown as FontMetric,
  'open sans': openSans as unknown as FontMetric,
  'roboto': roboto as unknown as FontMetric,
  'trebuchet ms': roboto as unknown as FontMetric // Metric fallback
};
