
import bangers from '../Maps/Bangers-Regular.json';
import chewy from '../Maps/Chewy-Regular.json';
import cinzel from '../Maps/Cinzel-Regular.json';
import cinzelBold from '../Maps/Cinzel-Bold.json';
import courierPrime from '../Maps/CourierPrime-Regular.json';
import courierPrimeBold from '../Maps/CourierPrime-Bold.json';
import creepster from '../Maps/Creepster-Regular.json';
import dancingScript from '../Maps/DancingScript-Regular.json';
import dancingScriptBold from '../Maps/DancingScript-Bold.json';
import lobster from '../Maps/Lobster-Regular.json';
import openSans from '../Maps/OpenSans-Regular.json';
import openSansBold from '../Maps/OpenSans-Bold.json';
import orbitron from '../Maps/Orbitron-Regular.json';
import orbitronBold from '../Maps/Orbitron-Bold.json';
import overpass from '../Maps/Overpass-Regular.json';
import overpassBold from '../Maps/Overpass-Bold.json';
import pressStart from '../Maps/PressStart2P-Regular.json';
import roboto from '../Maps/Roboto-Regular.json';
import robotoBold from '../Maps/Roboto-Bold.json';
import rye from '../Maps/Rye-Regular.json';
import vt323 from '../Maps/VT323-Regular.json';

export interface FontMetric {
  upm: number;
  defaultWidth: number;
  widths: Record<string, number>;
  kerning: Record<string, number>; 
}

const m = (data: any) => data as unknown as FontMetric;

// Maps font names (lowercase keys) to their Metric JSON data
export const FONT_DATA: Record<string, FontMetric> = {
  // Direct Matches
  'bangers': m(bangers),
  'chewy': m(chewy),
  'cinzel': m(cinzel),
  'creepster': m(creepster),
  'dancing script': m(dancingScript),
  'lobster': m(lobster),
  'orbitron': m(orbitron),
  'overpass': m(overpass),
  'press start 2p': m(pressStart),
  'rye': m(rye),
  'vt323': m(vt323),
  
  // Aliases & Fallbacks
  'courier new': m(courierPrime),
  'courier': m(courierPrime),
  'verdana': m(openSans), // Metric fallback
  'sans-serif': m(openSans),
  'open sans': m(openSans),
  'roboto': m(roboto),
  'trebuchet ms': m(roboto) // Metric fallback
};

export const FONT_DATA_BOLD: Record<string, FontMetric> = {
  'cinzel': m(cinzelBold),
  'courier new': m(courierPrimeBold),
  'courier': m(courierPrimeBold),
  'dancing script': m(dancingScriptBold),
  'open sans': m(openSansBold),
  'verdana': m(openSansBold),
  'sans-serif': m(openSansBold),
  'orbitron': m(orbitronBold),
  'overpass': m(overpassBold),
  'roboto': m(robotoBold),
  'trebuchet ms': m(robotoBold)
};
