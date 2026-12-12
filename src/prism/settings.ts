// Look-and-feel settings for Prism World. These are the defaults every visitor sees.
// Open the site with ?tune to get a panel that changes them live; "Copy settings" there
// gives JSON you can paste over DEFAULT_SETTINGS to make a new look the default.

export interface PrismSettings {
  prismSize: number;
  entry: number;
  dispersion: number;
  fanSpread: number;
  fanLength: number;
  beamWidth: number;
  bloom: number;
  bloomRadius: number;
  bloomThreshold: number;
  glassOpacity: number;
  rainbowSheen: number;
  gloss: number;
  prismGlow: number;
  prismSway: number;
  dust: number;
  scrollFront: number;
  travelSpeed: number;
}

export const DEFAULT_SETTINGS: PrismSettings = {
  prismSize: 1,
  entry: 0.3,
  dispersion: 0.045,
  fanSpread: 12,
  fanLength: 0.8,
  beamWidth: 1,
  bloom: 0.85,
  bloomRadius: 0.5,
  bloomThreshold: 0.42,
  glassOpacity: 0.08,
  rainbowSheen: 0.35,
  gloss: 0.7,
  prismGlow: 0.4,
  prismSway: 1,
  dust: 0.35,
  scrollFront: 0.78,
  travelSpeed: 1400,
};

const KEY = 'prismTune3';

/** Saved tuning only applies when the tune panel is in use, so normal visitors always get the defaults. */
export function loadSettings(useSaved: boolean): PrismSettings {
  const s = { ...DEFAULT_SETTINGS };
  if (!useSaved) return s;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<PrismSettings>;
    for (const k of Object.keys(s) as (keyof PrismSettings)[]) {
      if (typeof saved[k] === 'number' && Number.isFinite(saved[k])) s[k] = saved[k] as number;
    }
  } catch {
    /* ignore */
  }
  return s;
}

export function saveSettings(s: PrismSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export interface TuneControl {
  key: keyof PrismSettings;
  label: string;
  min: number;
  max: number;
  step: number;
  /** relayout: the geometry has to be rebuilt; live: applied every frame */
  apply: 'relayout' | 'live';
}

export const TUNE_GROUPS: { title: string; controls: TuneControl[] }[] = [
  {
    title: 'Prism',
    controls: [
      { key: 'prismSize', label: 'Size', min: 0.5, max: 1.8, step: 0.01, apply: 'relayout' },
      { key: 'entry', label: 'Where the beam enters', min: 0.1, max: 0.55, step: 0.01, apply: 'relayout' },
      { key: 'glassOpacity', label: 'Glass tint', min: 0, max: 0.8, step: 0.01, apply: 'live' },
      { key: 'rainbowSheen', label: 'Rainbow sheen', min: 0, max: 1, step: 0.01, apply: 'live' },
      { key: 'gloss', label: 'Gloss', min: 0, max: 3, step: 0.01, apply: 'live' },
      { key: 'prismGlow', label: 'Inner glow', min: 0, max: 1.5, step: 0.01, apply: 'live' },
      { key: 'prismSway', label: 'Gentle sway', min: 0, max: 3, step: 0.01, apply: 'live' },
    ],
  },
  {
    title: 'Light rays',
    controls: [
      { key: 'fanSpread', label: 'Spread per colour (°)', min: 3, max: 20, step: 0.1, apply: 'relayout' },
      { key: 'fanLength', label: 'Ray length (× screen)', min: 0.2, max: 1.4, step: 0.01, apply: 'relayout' },
      { key: 'dispersion', label: 'Split inside the glass', min: 0, max: 0.12, step: 0.001, apply: 'relayout' },
      { key: 'beamWidth', label: 'Beam thickness', min: 0.4, max: 2.5, step: 0.01, apply: 'relayout' },
    ],
  },
  {
    title: 'Glow',
    controls: [
      { key: 'bloom', label: 'Glow strength', min: 0, max: 3, step: 0.01, apply: 'live' },
      { key: 'bloomRadius', label: 'Glow size', min: 0, max: 1.2, step: 0.01, apply: 'live' },
      { key: 'bloomThreshold', label: 'Glow threshold', min: 0, max: 0.8, step: 0.01, apply: 'live' },
      { key: 'dust', label: 'Dust in the air', min: 0, max: 1, step: 0.01, apply: 'live' },
    ],
  },
  {
    title: 'Scrolling',
    controls: [
      { key: 'scrollFront', label: 'Light front (× screen)', min: 0.3, max: 1, step: 0.01, apply: 'live' },
      { key: 'travelSpeed', label: 'Re-travel speed', min: 300, max: 4000, step: 10, apply: 'live' },
    ],
  },
];
