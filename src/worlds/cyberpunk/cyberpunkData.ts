export type CyberCameraMode = 'cinematic' | 'orbit' | 'fly' | 'street';

export type CyberWeatherPreset =
  | 'light-rain'
  | 'heavy-rain'
  | 'neon-storm'
  | 'dense-fog'
  | 'clear-night';

export type CyberThemeId =
  | 'neon-tokyo'
  | 'electric-blue'
  | 'purple-midnight'
  | 'rainbow'
  | 'toxic-green'
  | 'red-alert'
  | 'dreamy'
  | 'dark-noir';

export interface CyberDistrict {
  id: string;
  name: string;
  description: string;
  position: [number, number, number];
  lookAt: [number, number, number];
}

export const CYBER_DISTRICTS: CyberDistrict[] = [
  {
    id: 'downtown',
    name: 'Neon Downtown',
    description: 'High-density skyscrapers, giant holograms & avenue traffic',
    position: [0, 26, 62],
    lookAt: [0, 14, 0],
  },
  {
    id: 'market',
    name: 'Cyberpunk Market',
    description: 'Street-level neon storefronts & glowing alleyways',
    position: [-26, 5, 22],
    lookAt: [-12, 6, -4],
  },
  {
    id: 'financial',
    name: 'Financial District',
    description: 'Soaring corporate glass towers & light grids',
    position: [44, 48, 44],
    lookAt: [18, 28, 12],
  },
  {
    id: 'nightlife',
    name: 'Nightlife District',
    description: 'Audio-reactive neon clubs & pulsing LED billboards',
    position: [-42, 16, -34],
    lookAt: [-14, 12, -14],
  },
  {
    id: 'skybridge',
    name: 'Skybridge District',
    description: 'Elevated monorail transit & aerial hover-traffic',
    position: [12, 34, -56],
    lookAt: [0, 20, 0],
  },
  {
    id: 'industrial',
    name: 'Industrial Zone',
    description: 'Heavy machinery, power conduits & atmospheric steam',
    position: [58, 18, -32],
    lookAt: [32, 10, -18],
  },
  {
    id: 'residential',
    name: 'Residential District',
    description: 'High-rise apartment blocks with animated window lights',
    position: [-56, 22, 36],
    lookAt: [-24, 14, 18],
  },
  {
    id: 'underground',
    name: 'Underground Metro',
    description: 'Low-level street canyon & subterranean transit glow',
    position: [0, 3.2, 34],
    lookAt: [0, 3.5, -20],
  },
];

export const CYBER_THEMES: Array<{
  id: CyberThemeId;
  name: string;
  primary: string;
  secondary: string;
  fog: string;
}> = [
  { id: 'neon-tokyo', name: 'Neon Tokyo', primary: '#ec4899', secondary: '#06b6d4', fog: '#070414' },
  { id: 'electric-blue', name: 'Electric Blue', primary: '#38bdf8', secondary: '#2563eb', fog: '#020917' },
  { id: 'purple-midnight', name: 'Purple Midnight', primary: '#a855f7', secondary: '#f43f5e', fog: '#090314' },
  { id: 'rainbow', name: 'Rainbow Megacity', primary: '#22d3ee', secondary: '#facc15', fog: '#060510' },
  { id: 'toxic-green', name: 'Toxic Green', primary: '#22c55e', secondary: '#14b8a6', fog: '#02120a' },
  { id: 'red-alert', name: 'Red Alert', primary: '#ef4444', secondary: '#f97316', fog: '#140303' },
  { id: 'dreamy', name: 'Dreamy Cyber', primary: '#c084fc', secondary: '#67e8f9', fog: '#0a0718' },
  { id: 'dark-noir', name: 'Dark Noir', primary: '#94a3b8', secondary: '#38bdf8', fog: '#030407' },
];

export const CYBER_WEATHERS: Array<{ id: CyberWeatherPreset; name: string }> = [
  { id: 'light-rain', name: 'Light Rain' },
  { id: 'heavy-rain', name: 'Heavy Rain' },
  { id: 'neon-storm', name: 'Neon Storm' },
  { id: 'dense-fog', name: 'Dense Fog' },
  { id: 'clear-night', name: 'Clear Night' },
];
