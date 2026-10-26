/** WHO ICD-11 MMS diagnoses (public/icd11-index.json, built by scripts/build_icd11_index.js). ICD-11 © WHO, CC BY-ND 3.0 IGO. */
export interface Icd11Entry {
  code: string;
  title: string;
  /** Linked medicine knowledge: a curated condition card ('c') or an indication term ('t') */
  link?: { kind: 'c' | 't'; id: string };
  residual: boolean;
}

interface Icd11File {
  meta: { version: string; counts: { diagnoses: number; linked: number } };
  entries: [string, string, '' | 'c' | 't', string, number][];
}

/**
 * Word-prefix search over ~18k English titles (each query word must start some title word: "typ fev" → "Typhoid fever")
 * plus code lookup ("BA00"). A linear pass is a few ms — no index needed.
 */
export class Icd11Search {
  private readonly words: string[][];
  private readonly lower: string[];

  constructor(readonly entries: Icd11Entry[]) {
    this.lower = entries.map((e) => e.title.toLowerCase());
    this.words = this.lower.map((t) => t.split(/[^a-z0-9]+/).filter(Boolean));
  }

  get size() {
    return this.entries.length;
  }

  search(query: string, limit = 6): Icd11Entry[] {
    const q = query.trim().toLowerCase();
    if (q.length < 3) return [];
    const qWords = q.split(/[^a-z0-9]+/).filter(Boolean);
    if (!qWords.length) return [];
    const isCode = /^[0-9a-z]{2}[0-9a-z]{0,2}(\.[0-9a-z]{0,4})?$/i.test(q) && /\d/.test(q);
    const hits: { i: number; rank: number }[] = [];
    for (let i = 0; i < this.entries.length; i++) {
      if (isCode && this.entries[i].code.toLowerCase().startsWith(q)) { hits.push({ i, rank: -1 }); continue; }
      const w = this.words[i];
      if (!qWords.every((qw) => w.some((tw) => tw.startsWith(qw)))) continue;
      hits.push({ i, rank: this.lower[i] === q ? 0 : this.lower[i].startsWith(q) ? 1 : w[0].startsWith(qWords[0]) ? 2 : 3 });
    }
    // exact / leading matches first, then real diagnoses before "other / unspecified" buckets, then shorter titles
    hits.sort((a, b) => a.rank - b.rank || +this.entries[a.i].residual - +this.entries[b.i].residual || this.lower[a.i].length - this.lower[b.i].length);
    return hits.slice(0, limit).map((h) => this.entries[h.i]);
  }
}

export async function loadIcd11(): Promise<Icd11Search | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}icd11-index.json`);
    if (!res.ok) return null;
    const file: Icd11File = await res.json();
    return new Icd11Search(file.entries.map(([code, title, kind, id, residual]) => ({ code, title, residual: !!residual, ...(kind ? { link: { kind, id } } : {}) })));
  } catch {
    return null; // offline before the service worker cached it — diagnosis search still has curated + indication terms
  }
}
