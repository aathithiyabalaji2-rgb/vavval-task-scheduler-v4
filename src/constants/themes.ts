/** Theme presets. Each one only re-points CSS custom properties in index.css. */
export const THEMES = [
  { value: 'midnight', label: 'Midnight', hint: 'Violet aurora on near-black', swatch: ['#8B5CF6', '#60A5FA', '#0A1024'] },
  { value: 'black',    label: 'Black',    hint: 'True black — saves power on OLED', swatch: ['#A78BFA', '#E5E7EB', '#000000'] },
  { value: 'nebula',   label: 'Nebula',   hint: 'Magenta and indigo deep space', swatch: ['#E879F9', '#818CF8', '#1A0B30'] },
  { value: 'ocean',    label: 'Ocean',    hint: 'Cyan tide over midnight blue',  swatch: ['#22D3EE', '#38BDF8', '#04202F'] },
  { value: 'forest',   label: 'Forest',   hint: 'Emerald and lime, easy on eyes', swatch: ['#34D399', '#84CC16', '#06231D'] },
  { value: 'ember',    label: 'Ember',    hint: 'Warm amber and rose embers',    swatch: ['#FB923C', '#F43F5E', '#2A1109'] },
  { value: 'frost',    label: 'Frost',    hint: 'Light mode for bright rooms',   swatch: ['#7C3AED', '#2563EB', '#EEF1F8'] },
] as const;

export type ThemeName = (typeof THEMES)[number]['value'];

export const themeMeta = (t: ThemeName) => THEMES.find((x) => x.value === t) ?? THEMES[0];

export const FX_TIERS = [
  { value: 'high',     label: 'Full',     hint: 'Blur, glow and animated aurora. Best on a desktop GPU.' },
  { value: 'balanced', label: 'Balanced', hint: 'Blur on floating panels only. Recommended.' },
  { value: 'lite',     label: 'Lite',     hint: 'No blur, no motion. Fastest on laptops and phones.' },
] as const;
