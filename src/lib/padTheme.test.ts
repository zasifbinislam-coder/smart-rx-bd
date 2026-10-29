import { describe, expect, it } from 'vitest';
import { DEFAULT_PAD_COLOR, PAD_LAYOUT, PAD_STYLES, layoutFor, onColor, safeColor } from './padTheme';

describe('pad theme', () => {
  it('keeps text readable on any chosen colour', () => {
    expect(onColor('#0f766e')).toBe('#ffffff');
    expect(onColor('#fde047')).toBe('#111111');
    expect(onColor('#ffffff')).toBe('#111111');
    expect(onColor('#000000')).toBe('#ffffff');
  });
  it('falls back to the default for a bad stored colour', () => {
    expect(safeColor(undefined)).toBe(DEFAULT_PAD_COLOR);
    expect(safeColor('red')).toBe(DEFAULT_PAD_COLOR);
    expect(safeColor('#ABCDEF')).toBe('#abcdef');
  });
  it('has a layout for every listed style and falls back to classic for an unknown one', () => {
    for (const s of PAD_STYLES) expect(PAD_LAYOUT[s.id]).toBeDefined();
    expect(layoutFor('from-the-future')).toBe(PAD_LAYOUT.classic);
    expect(layoutFor(undefined)).toBe(PAD_LAYOUT.classic);
  });
});
