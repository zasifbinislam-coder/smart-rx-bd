import type { CSSProperties } from 'react';
import type { DoctorProfile } from '../types';

export type PadStyle = DoctorProfile['padStyle'];

export const PAD_STYLES: { id: PadStyle; label: string; labelBn: string; hint: string }[] = [
  { id: 'classic', label: 'Classic', labelBn: 'ক্লাসিক', hint: 'Name left, chamber right, rule below' },
  { id: 'filled', label: 'Bold header', labelBn: 'রঙিন হেডার', hint: 'Coloured header band, white text' },
  { id: 'centered', label: 'Centered', labelBn: 'মাঝখানে', hint: 'Name centred, light footer line' },
];

export const PAD_COLORS = [
  { name: 'Teal', hex: '#0f766e' },
  { name: 'Blue', hex: '#1d4ed8' },
  { name: 'Indigo', hex: '#4338ca' },
  { name: 'Purple', hex: '#7e22ce' },
  { name: 'Rose', hex: '#be123c' },
  { name: 'Green', hex: '#15803d' },
  { name: 'Brown', hex: '#92400e' },
  { name: 'Slate', hex: '#334155' },
];

export const DEFAULT_PAD_COLOR = PAD_COLORS[0].hex;

/** A stored colour that is not a #rrggbb value (hand-edited backup, older version) falls back to the default */
export const safeColor = (c: string | undefined) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : DEFAULT_PAD_COLOR);

/** Black or white, whichever reads better on the colour (WCAG relative luminance) */
export function onColor(hex: string): '#ffffff' | '#111111' {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#111111' : '#ffffff';
}

/** CSS variables the pad reads: accent for rules and bands, ink for headings, on for text over the accent */
export function padVars(d: Pick<DoctorProfile, 'padColor'>): CSSProperties {
  const accent = safeColor(d.padColor);
  return { '--rx-accent': accent, '--rx-ink': `color-mix(in srgb, ${accent} 80%, black)`, '--rx-on': onColor(accent) } as CSSProperties;
}
