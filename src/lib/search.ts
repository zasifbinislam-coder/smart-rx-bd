import Fuse from 'fuse.js';
import type { Condition, Indication, Medicine } from '../types';

export function buildConditionIndex(conditions: Condition[]) {
  return new Fuse(conditions, {
    keys: [
      { name: 'name', weight: 3 },
      { name: 'bangla_aliases', weight: 2.5 },
      { name: 'keywords', weight: 2 },
      { name: 'category', weight: 0.3 },
    ],
    threshold: 0.38,
    ignoreLocation: true,
    includeScore: true,
  });
}

/**
 * Brand search over the full catalogue (~20k). A linear prefix/substring pass answers typical queries in ~1 ms;
 * Fuse's fuzzy matching (typos) only runs when that pass finds too little.
 */
export class MedicineSearch {
  private readonly brand: string[];
  private readonly generic: string[];
  private readonly company: string[];
  private fuse?: Fuse<Medicine>;

  constructor(private readonly items: Medicine[]) {
    this.brand = items.map((m) => m.brand_name.toLowerCase());
    this.generic = items.map((m) => m.generic_name.toLowerCase());
    this.company = items.map((m) => m.company.toLowerCase());
  }

  /** True when some brand name starts with the query — the doctor is most likely typing a brand */
  hasBrandPrefix(query: string) {
    const q = query.trim().toLowerCase();
    return q.length >= 2 && this.brand.some((b) => b.startsWith(q));
  }

  search(query: string, { limit = 10, fuzzy = true } = {}): Medicine[] {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: { i: number; rank: number }[] = [];
    for (let i = 0; i < this.items.length; i++) {
      const b = this.brand[i];
      const rank = b.startsWith(q) ? 0 : b.includes(` ${q}`) ? 1 : this.generic[i].startsWith(q) ? 2
        : this.generic[i].includes(q) ? 3 : this.company[i].startsWith(q) ? 4 : -1;
      if (rank >= 0) hits.push({ i, rank });
    }
    // curated/custom records first, then shorter (more exact) names
    // curated / custom first, then marketed brands, then registry-only ones
    const curated = (m: Medicine) => (m.source === 'registry' ? 2 : m.source === 'medex' ? 1 : 0);
    hits.sort((a, b) => a.rank - b.rank || curated(this.items[a.i]) - curated(this.items[b.i]) || this.brand[a.i].length - this.brand[b.i].length);
    const out = hits.slice(0, limit).map((h) => this.items[h.i]);
    if (out.length >= limit || !fuzzy || q.length < 3) return out;

    this.fuse ??= new Fuse(this.items, {
      keys: [{ name: 'brand_name', weight: 3 }, { name: 'generic_name', weight: 2 }],
      threshold: 0.3,
      ignoreLocation: true,
    });
    const seen = new Set(out.map((m) => m.id));
    for (const r of this.fuse.search(q, { limit })) {
      if (out.length >= limit) break;
      if (!seen.has(r.item.id)) out.push(r.item);
    }
    return out;
  }
}

export const buildMedicineIndex = (medicines: Medicine[]) => new MedicineSearch(medicines);

export function buildIndicationIndex(indications: Indication[]) {
  return new Fuse(indications, {
    keys: [
      { name: 'term', weight: 3 },
      { name: 'synonyms', weight: 2 },
      { name: 'bangla', weight: 2.5 },
    ],
    threshold: 0.3,
    ignoreLocation: true,
    includeScore: true,
  });
}
