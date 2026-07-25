/**
 * MindScape 3D design tokens.
 *
 * Palette: "floating islands at dawn" — a cool lavender base (not the usual
 * cream), a periwinkle primary, and a warm coral accent for energy/reward
 * moments (stars, coins). Deliberately avoids pure black/white — Ink Dusk
 * is a soft indigo-black that matches the ambient, twilight lighting of the
 * 3D scenes so the 2D UI never feels like a layer pasted on top of them.
 *
 * These tokens are consumed two ways:
 *  1. As CSS custom properties (injected in index.css) for 2D UI.
 *  2. As plain hex/THREE.Color-friendly strings for the 3D scene, so a
 *     puzzle's materials and the HUD chrome around it are always in sync.
 */

export const palette = {
  cloudlight: '#F3EFFB', // app background
  cloudlightDeep: '#E7E1F7', // secondary panels
  surface: '#FFFFFF',
  periwinkle: '#7C9CE0', // primary brand / CTA
  periwinkleDark: '#5A7BC4', // pressed / shadows
  coral: '#FF8F70', // accent, stars, energy
  coralDark: '#E06F52',
  mint: '#8FE3C8', // success, circuits/pipes flow
  mintDark: '#5FBE9E',
  gold: '#FFCB66', // coins / XP
  goldDark: '#E0A93F',
  ink: '#2A2A45', // primary text
  inkSoft: '#5B5A78', // secondary text
  inkFaint: '#9A98B8', // disabled / hints
  danger: '#E06B7A',
  white: '#FFFFFF'
} as const;

/** Six named puzzle-content colors (grid tiles, cube faces, gear marks). */
export const contentColors: Record<string, string> = {
  coral: '#FF8F70',
  mint: '#8FE3C8',
  sun: '#FFCB66',
  periwinkle: '#7C9CE0',
  lavender: '#B79FE8',
  blush: '#F6A8C4'
};

export const typography = {
  display: "'Fredoka', 'Nunito', system-ui, sans-serif",
  body: "'Nunito', system-ui, sans-serif"
};

export const radius = {
  sm: '12px',
  md: '20px',
  lg: '32px',
  pill: '999px'
};

export const shadow = {
  soft: '0 8px 24px rgba(42, 42, 69, 0.12)',
  lifted: '0 16px 40px rgba(42, 42, 69, 0.18)',
  inset: 'inset 0 2px 6px rgba(42, 42, 69, 0.08)'
};

export const spacing = (n: number) => `${n * 4}px`;

/** THREE.js-side scene palette — kept separate from the CSS palette so 3D
 * materials can be tuned (e.g. slightly desaturated for better bloom) without
 * touching UI colors. */
export const sceneColors = {
  fog: '#E4DEF6',
  ambientSky: '#DCE6FA',
  islandTop: '#F6F3FC',
  islandSide: '#C9BEE8',
  islandUnderglow: '#FFD9A8',
  water: '#9FC3E8'
};
