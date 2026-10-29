import type { CSSProperties } from 'react';
import type { DoctorProfile } from '../types';

export type PadStyle = DoctorProfile['padStyle'];

export const PAD_STYLES: { id: PadStyle; label: string; labelBn: string; hint: string }[] = [
  { id: 'classic', label: 'Classic', labelBn: 'ক্লাসিক', hint: 'Name left, chamber right, coloured rule below' },
  { id: 'filled', label: 'Bold header', labelBn: 'রঙিন হেডার', hint: 'Coloured header band, light text' },
  { id: 'centered', label: 'Centered', labelBn: 'মাঝখানে', hint: 'Name centred, light footer line' },
  { id: 'boxed', label: 'Boxed', labelBn: 'বক্স', hint: 'Header inside a rounded coloured frame' },
  { id: 'stripe', label: 'Side stripe', labelBn: 'পাশে দাগ', hint: 'Thick coloured stripe beside the name' },
  { id: 'minimal', label: 'Minimal', labelBn: 'সাদামাটা', hint: 'Plain grey rules, colour only on headings' },
  { id: 'elegant', label: 'Elegant', labelBn: 'এলিগেন্ট', hint: 'Serif names, double rules' },
];

/** Tailwind classes per style — the pad reads these so adding a style is one entry here */
export const PAD_LAYOUT: Record<PadStyle, { header: string; left: string; right: string; names: string; footer: string; filled?: boolean }> = {
  classic: { header: 'items-start justify-between border-b-[3px] border-(--rx-accent) px-(--rx-mx) pt-[10mm] pb-[4mm]', left: '', right: 'text-right', names: '', footer: 'rx-footer-bar bg-(--rx-accent)' },
  filled: { header: 'items-start justify-between border-b-[3px] border-(--rx-accent) bg-(--rx-accent) px-(--rx-mx) pt-[10mm] pb-[4mm]', left: '', right: 'text-right', names: '', footer: 'rx-footer-bar bg-(--rx-accent)', filled: true },
  centered: { header: 'flex-col items-center border-b-[3px] border-(--rx-accent) px-(--rx-mx) pt-[10mm] pb-[4mm] text-center', left: '', right: '', names: '', footer: 'border-t-2 border-(--rx-accent) text-slate-700' },
  boxed: { header: 'items-start justify-between mx-[10mm] mt-[8mm] rounded-lg border-2 border-(--rx-accent) px-[5mm] py-[3.5mm]', left: '', right: 'text-right', names: '', footer: 'border-t-2 border-(--rx-accent) text-slate-700' },
  stripe: { header: 'items-start justify-between border-b border-slate-300 px-(--rx-mx) pt-[10mm] pb-[4mm]', left: 'border-l-[5px] border-(--rx-accent) pl-3', right: 'text-right', names: '', footer: 'rx-footer-bar bg-(--rx-accent)' },
  minimal: { header: 'items-start justify-between border-b border-slate-300 px-(--rx-mx) pt-[10mm] pb-[4mm]', left: '', right: 'text-right', names: '', footer: 'border-t border-slate-300 text-slate-600' },
  elegant: { header: 'items-start justify-between border-b-4 border-double border-(--rx-accent) px-(--rx-mx) pt-[10mm] pb-[4mm]', left: '', right: 'text-right', names: 'font-serif', footer: 'border-t-4 border-double border-(--rx-accent) text-slate-700' },
};

export const PAD_COLORS = [
  { name: 'Teal', hex: '#0f766e' },
  { name: 'Emerald', hex: '#047857' },
  { name: 'Green', hex: '#15803d' },
  { name: 'Olive', hex: '#4d7c0f' },
  { name: 'Cyan', hex: '#0e7490' },
  { name: 'Sky', hex: '#0369a1' },
  { name: 'Blue', hex: '#1d4ed8' },
  { name: 'Navy', hex: '#1e3a8a' },
  { name: 'Indigo', hex: '#4338ca' },
  { name: 'Violet', hex: '#6d28d9' },
  { name: 'Purple', hex: '#7e22ce' },
  { name: 'Magenta', hex: '#a21caf' },
  { name: 'Pink', hex: '#be185d' },
  { name: 'Rose', hex: '#be123c' },
  { name: 'Red', hex: '#b91c1c' },
  { name: 'Maroon', hex: '#7f1d1d' },
  { name: 'Orange', hex: '#c2410c' },
  { name: 'Gold', hex: '#a16207' },
  { name: 'Brown', hex: '#92400e' },
  { name: 'Slate', hex: '#334155' },
  { name: 'Black', hex: '#171717' },
];

export type PadSize = DoctorProfile['padSize'];

/** Paper sizes in mm: page width/height, the printable height of one sheet (the @page margin is 10mm top+bottom), the side margin and the left column of the pad body */
export const PAD_SIZES: Record<PadSize, { label: string; labelBn: string; w: number; h: number; hp: number; mx: number; side: number }> = {
  a4: { label: 'A4 (full page)', labelBn: 'পুরো পাতা', w: 210, h: 297, hp: 287, mx: 14, side: 52 },
  a5: { label: 'A5 (half page)', labelBn: 'আধা পাতা', w: 148, h: 210, hp: 200, mx: 9, side: 38 },
};

export const sizeFor = (s: string | undefined) => PAD_SIZES[(s as PadSize) in PAD_SIZES ? (s as PadSize) : 'a4'];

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
export function padVars(d: Pick<DoctorProfile, 'padColor' | 'padSize'>): CSSProperties {
  const accent = safeColor(d.padColor);
  const z = sizeFor(d.padSize);
  return { '--rx-w': `${z.w}mm`, '--rx-h': `${z.h}mm`, '--rx-hp': `${z.hp}mm`, '--rx-mx': `${z.mx}mm`, '--rx-side': `${z.side}mm`, '--rx-accent': accent, '--rx-ink': `color-mix(in srgb, ${accent} 80%, black)`, '--rx-on': onColor(accent) } as CSSProperties;
}

/** A stored style this version does not know (older or newer backup) falls back to classic */
export const layoutFor = (style: string | undefined) => PAD_LAYOUT[(style as PadStyle) in PAD_LAYOUT ? (style as PadStyle) : 'classic'];
