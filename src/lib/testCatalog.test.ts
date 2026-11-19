import { describe, expect, it } from 'vitest';
import { searchTests } from './testCatalog';

const pool = ['CBC', 'CBC (Eosinophil count)', 'S. Creatinine', 'Urine R/M/E', 'Dengue IgM/IgG', 'NS1 Ag', 'HbA1c', 'Hb%'];

describe('searchTests', () => {
  it('finds by the start of the name, case-insensitively', () => {
    expect(searchTests('cb', pool)).toEqual(['CBC', 'CBC (Eosinophil count)']);
    expect(searchTests('HB', pool)).toEqual(['HbA1c', 'Hb%']);
  });
  it('finds a word inside a longer name, after the names that start with it', () => {
    expect(searchTests('creat', pool)).toEqual(['S. Creatinine']);
    expect(searchTests('eosin', pool)).toEqual(['CBC (Eosinophil count)']);
  });
  it('needs every typed word to match', () => {
    expect(searchTests('dengue igm', pool)).toEqual(['Dengue IgM/IgG']);
    expect(searchTests('dengue xyz', pool)).toEqual([]);
  });
  it('returns nothing for an empty query and respects the limit', () => {
    expect(searchTests('  ', pool)).toEqual([]);
    expect(searchTests('c', pool, 2)).toHaveLength(2);
  });
});
