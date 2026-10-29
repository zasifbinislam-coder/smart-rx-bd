import { describe, expect, it } from 'vitest';
import { pageOffsets, rxFileName } from './sharePdf';

describe('pageOffsets', () => {
  it('uses one sheet when the pad fits and more when it runs over', () => {
    expect(pageOffsets(297, 297)).toEqual([0]);
    expect(pageOffsets(200, 297)).toEqual([0]);
    expect(pageOffsets(298, 297)).toEqual([0]);
    expect(pageOffsets(400, 297)).toEqual([0, 297]);
    expect(pageOffsets(700, 297)).toEqual([0, 297, 594]);
  });
});

describe('rxFileName', () => {
  it('makes a safe file name and keeps Bangla letters', () => {
    expect(rxFileName('Md. Rahim / Uddin', '2026-03-01')).toBe('Rx_Md_Rahim_Uddin_2026-03-01.pdf');
    expect(rxFileName('', '2026-03-01')).toBe('Rx_patient_2026-03-01.pdf');
    expect(rxFileName('রহিম', '2026-03-01')).toBe('Rx_রহিম_2026-03-01.pdf');
  });
});
