import { describe, expect, it } from 'vitest';
import { fitWithin } from './logo';

describe('fitWithin', () => {
  it('scales the longer side down to the limit and keeps the ratio', () => {
    expect(fitWithin(800, 400, 400)).toEqual([400, 200]);
    expect(fitWithin(300, 1200, 400)).toEqual([100, 400]);
  });
  it('never enlarges', () => {
    expect(fitWithin(100, 50, 400)).toEqual([100, 50]);
  });
});
