import { describe, expect, it } from 'vitest';
import { doseLine, doseWords } from './format';
import type { RxItem } from '../types';

const item = (p: Partial<RxItem>): RxItem => ({ uid: 'x', frequency: '1+0+1', duration: '7 days', instruction: 'খাবারের পর', ...p }) as RxItem;

describe('doseWords', () => {
  it('spells equal doses once', () => {
    expect(doseWords('1+0+1', undefined, 'bn')).toBe('সকাল-রাতে ১টি করে');
    expect(doseWords('1+1+1', undefined, 'bn')).toBe('সকাল-দুপুর-রাতে ১টি করে');
    expect(doseWords('0+0+1', undefined, 'bn')).toBe('রাতে ১টি করে');
  });
  it('spells different doses per slot', () => {
    expect(doseWords('2+0+1', undefined, 'bn')).toBe('সকালে ২টি, রাতে ১টি');
    expect(doseWords('1+0+1', undefined, 'en')).toBe('Morning, Night — 1 each');
  });
  it('uses the unit and handles four slots', () => {
    expect(doseWords('1+1+1', 'চামচ', 'bn')).toBe('সকাল-দুপুর-রাতে ১ চামচ করে');
    expect(doseWords('1+1+1+1', undefined, 'bn')).toBe('সকাল-দুপুর-বিকাল-রাতে ১টি করে');
  });
  it('returns null for anything that is not a plain pattern', () => {
    expect(doseWords('2 puffs SOS', undefined, 'bn')).toBeNull();
    expect(doseWords('0+0+0', undefined, 'bn')).toBeNull();
  });
});

describe('doseLine', () => {
  it('keeps the compact pattern by default', () => {
    expect(doseLine(item({}), 'bn')).toBe('১+০+১  —  খাবারের পর  —  ৭ দিন');
  });
  it('translates the stock instruction in English mode and leaves typed text alone', () => {
    expect(doseLine(item({}), 'en')).toBe('1+0+1  —  After meals  —  7 days');
    expect(doseLine(item({ instruction: 'my own note' }), 'en')).toBe('1+0+1  —  my own note  —  7 days');
  });
  it('can spell the pattern out', () => {
    expect(doseLine(item({}), 'bn', 'words')).toBe('সকাল-রাতে ১টি করে  —  খাবারের পর  —  ৭ দিন');
  });
});
