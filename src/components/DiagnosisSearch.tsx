import { useDeferredValue, useMemo, useState } from 'react';
import { BookOpen, Hash, Pill, Search, Stethoscope, X } from 'lucide-react';
import { useRx } from '../store/useRx';
import type { Condition, Indication, Medicine } from '../types';
import { shortStrength } from '../lib/format';
import type { Icd11Entry } from '../lib/icd11';

type Option =
  | { kind: 'condition'; item: Condition; via?: string }
  | { kind: 'indication'; item: Indication }
  | { kind: 'medicine'; item: Medicine }
  | { kind: 'icd'; item: Icd11Entry }
  | { kind: 'free'; text: string };

const QUICK = ['gerd', 'fever-viral', 'common-cold', 'htn', 'dm2', 'bronchitis', 'gastroenteritis', 'tension-headache'];

export default function DiagnosisSearch() {
  const { medex, medexStatus, icd11, conditionIndex, medicineIndex, indicationIndex, conditionById, diagnoses, items, addDiagnosis, removeDiagnosis, addMedicine } = useRx();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  const { dxOptions, dxBest } = useMemo<{ dxOptions: Option[]; dxBest: number }>(() => {
    const query = q.trim();
    if (!query) return { dxOptions: [], dxBest: 1 };
    // Curated conditions and drug-database indications compete on match score. An indication linked to a curated
    // condition surfaces that condition (so "heartburn" opens the GERD card); the rest are their own results.
    const ranked: { score: number; opt: Option }[] = [];
    const seen = new Set<string>();
    const add = (key: string, score: number, opt: Option) => {
      const prev = ranked.find((r) => (r.opt.kind === 'condition' || r.opt.kind === 'indication') && `${r.opt.kind}-${r.opt.item.id}` === key);
      if (prev) { if (score < prev.score) Object.assign(prev, { score, opt }); return; }
      if (!seen.has(key)) { seen.add(key); ranked.push({ score, opt }); }
    };
    for (const r of conditionIndex?.search(query, { limit: 7 }) ?? []) add(`condition-${r.item.id}`, r.score ?? 1, { kind: 'condition', item: r.item });
    for (const r of indicationIndex?.search(query, { limit: 10 }) ?? []) {
      const c = r.item.condition_id ? conditionById.get(r.item.condition_id) : undefined;
      // tiny bias so a curated card wins a tie against the raw indication
      if (c) add(`condition-${c.id}`, (r.score ?? 1) + 0.001, { kind: 'condition', item: c, via: r.item.term });
      else add(`indication-${r.item.id}`, (r.score ?? 1) + 0.002, { kind: 'indication', item: r.item });
    }
    ranked.sort((a, b) => a.score - b.score);
    // Typing a brand ("remac", "napa"): drop loose fuzzy diagnosis hits so the brand comes first
    const brandLike = medicineIndex?.hasBrandPrefix(query) && !(ranked[0]?.score < 0.05);
    const kept = ranked.filter((r) => !brandLike || r.score < 0.15).slice(0, 8);
    return { dxOptions: kept.map((r) => r.opt), dxBest: kept[0]?.score ?? 1 };
  }, [q, conditionIndex, indicationIndex, conditionById, medicineIndex]);

  // Brand search covers the whole drug database; fuzzy (typo) matching only when no diagnosis matched
  const medsFor = (query: string, dxCount: number): Option[] =>
    query.length >= 2 ? (medicineIndex?.search(query, { limit: 6, fuzzy: dxCount === 0 }) ?? []).map((item) => ({ kind: 'medicine' as const, item })) : [];
  // Every WHO ICD-11 diagnosis is searchable too (English titles or codes such as "BA00")
  const icdFor = (query: string, dxCount: number): Option[] => (icd11 ? icd11.search(query, dxCount ? 4 : 7).map((item) => ({ kind: 'icd' as const, item })) : []);
  // Order: strong curated / indication matches first (measured: real matches score < 0.4, "pressure" → Hypertension 0.36;
  // junk guesses ≥ 0.58, "typh fev" 0.70), then ICD-11, then brands. Without a strong match, text that starts a brand name
  // ("flexi") lists brands before ICD-11 titles that merely share the prefix ("Flexion deformity").
  const assemble = (query: string, dx: Option[], best: number, icd: Option[], meds: Option[]): Option[] => {
    const ordered = best <= 0.5 ? [...dx, ...icd, ...meds] : medicineIndex?.hasBrandPrefix(query) ? [...meds, ...icd, ...dx] : [...icd, ...dx, ...meds];
    return [...ordered, { kind: 'free', text: query }];
  };

  const deferredQ = useDeferredValue(q.trim());
  const medOptions = useMemo(() => medsFor(deferredQ, dxOptions.length), [deferredQ, medicineIndex, dxOptions.length]);
  const icdOptions = useMemo(() => icdFor(deferredQ, dxOptions.length), [deferredQ, icd11, dxOptions.length]);
  const options = useMemo<Option[]>(() => {
    const query = q.trim();
    if (!query) return [];
    return deferredQ === query ? assemble(query, dxOptions, dxBest, icdOptions, medOptions) : [...dxOptions, { kind: 'free', text: query }];
  }, [q, dxOptions, dxBest, icdOptions, medOptions, deferredQ]);

  const choose = (o: Option) => {
    if (o.kind === 'condition') addDiagnosis({ id: o.item.id, name: o.item.name });
    else if (o.kind === 'indication') addDiagnosis({ indicationId: o.item.id, name: o.item.term });
    else if (o.kind === 'icd') {
      // an ICD-11 diagnosis linked to medicine knowledge opens that card (curated condition or indication)
      const link = o.item.link;
      addDiagnosis({ name: o.item.title, icd: o.item.code, ...(link?.kind === 'c' ? { id: link.id } : link?.kind === 't' ? { indicationId: link.id } : {}) });
    }
    else if (o.kind === 'medicine') {
      if (!items.some((i) => i.medicineId === o.item.id)) addMedicine(o.item);
    } else addDiagnosis({ name: o.text });
    setQ('');
    setActive(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && q.trim()) {
      e.preventDefault();
      const query = q.trim();
      // Enter can arrive before the deferred brand / ICD-11 results render ("flexi⏎" typed fast): the top pick is then
      // computed right here, so a brand never turns into a free-text diagnosis. An item the user arrowed to is kept.
      const pick = deferredQ === query || active > 0
        ? options[active]
        : assemble(query, dxOptions, dxBest, icdFor(query, dxOptions.length), medsFor(query, dxOptions.length))[0];
      if (pick) choose(pick);
    }
    else if (e.key === 'Escape') { setQ(''); setOpen(false); }
    else if (e.key === 'Backspace' && !q && diagnoses.length) removeDiagnosis(diagnoses[diagnoses.length - 1].name);
  };

  const showList = open && options.length > 0;
  const optId = (i: number) => `dx-opt-${i}`;

  return (
    <section className="card p-4" aria-labelledby="dx-h">
      <h2 id="dx-h" className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Stethoscope size={16} className="text-teal-700" /> Diagnosis / Symptom
        <span className="ml-2 text-[11px] font-normal text-slate-400" title={medex?.version ? `Index version ${medex.version}` : undefined}>
          {medexStatus === 'loading' ? 'Loading drug database…' : medex ? `Drug DB: ${medex.size.toLocaleString()} brands · ${medex.indications.length} indications` : 'Drug database not installed'}
        </span>
        <span className="ml-auto flex items-center gap-1 text-[11px] font-normal text-slate-400">
          <span className="kbd">Ctrl K</span> or <span className="kbd">/</span>
        </span>
      </h2>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute top-2.5 left-2.5 text-slate-400" />
        <input
          id="dx-search"
          className="field py-2 pl-8 font-bn text-[15px]"
          placeholder="Type disease, symptom (বাংলা চলবে) or medicine…  e.g. gastric, জ্বর, Napa"
          value={q}
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls="dx-listbox"
          aria-activedescendant={showList ? optId(active) : undefined}
          onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={(e) => { const el = e.currentTarget; setTimeout(() => document.activeElement !== el && setOpen(false), 120); }}
          onKeyDown={onKeyDown}
        />
        {showList && (
          <ul id="dx-listbox" role="listbox" className="absolute z-20 mt-1 max-h-96 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
            {options.map((o, i) => (
              <li
                key={o.kind === 'free' ? 'free' : o.kind === 'icd' ? `icd-${o.item.code}` : `${o.kind}-${o.item.id}`}
                id={optId(i)}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => { e.preventDefault(); choose(o); }}
                // mousemove, not mouseenter: a list opening under a resting pointer must not steal the highlight from Enter
                onMouseMove={() => i !== active && setActive(i)}
                className={`flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm ${i === active ? 'bg-teal-50' : ''}`}
              >
                {o.kind === 'condition' && (
                  <>
                    <Stethoscope size={14} className="shrink-0 text-teal-700" />
                    <span className="font-medium">{o.item.name}</span>
                    <span className="truncate font-bn text-xs text-slate-500">
                      {o.via && !o.item.name.toLowerCase().includes(o.via.toLowerCase()) ? `matches “${o.via}”` : o.item.bangla_aliases.slice(0, 3).join(' · ')}
                    </span>
                    <span className="ml-auto shrink-0 text-[11px] text-slate-400">{o.item.category}</span>
                  </>
                )}
                {o.kind === 'indication' && (
                  <>
                    <BookOpen size={14} className="shrink-0 text-indigo-600" />
                    <span className="font-medium">{o.item.term}</span>
                    <span className="truncate font-bn text-xs text-slate-500">{o.item.bangla.slice(0, 2).join(' · ')}</span>
                    <span className="ml-auto shrink-0 text-[11px] text-indigo-500">{o.item.generics.length} generics</span>
                  </>
                )}
                {o.kind === 'icd' && (
                  <>
                    <Hash size={14} className="shrink-0 text-slate-500" />
                    <span className="truncate font-medium">{o.item.title}</span>
                    <span className="shrink-0 rounded bg-slate-100 px-1 font-mono text-[10px] text-slate-600">{o.item.code}</span>
                    <span className="ml-auto shrink-0 text-[11px] text-slate-400">{o.item.link ? 'ICD-11 · has medicines' : 'ICD-11'}</span>
                  </>
                )}
                {o.kind === 'medicine' && (
                  <>
                    <Pill size={14} className="shrink-0 text-indigo-600" />
                    <span className="font-medium">{o.item.brand_name}</span>
                    <span className="text-xs text-slate-500" title={o.item.strength}>{shortStrength(o.item.strength)}</span>
                    {o.item.source === 'registry' && <span className="rounded bg-amber-50 px-1 text-[10px] text-amber-700" title="Registered with DGDA but not on the 2024 market list — check availability">registered</span>}
                    <span className="truncate text-xs text-slate-500">{o.item.generic_name} · {o.item.dosage_form} · {o.item.company}</span>
                    <span className="ml-auto shrink-0 text-[11px] text-indigo-500">
                      {items.some((x) => x.medicineId === o.item.id) ? 'in Rx' : 'add to Rx'}
                    </span>
                  </>
                )}
                {o.kind === 'free' && (
                  <span className="text-slate-500">
                    Add “<span className="font-bn font-medium text-slate-700">{o.text}</span>” as free-text diagnosis
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {diagnoses.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Selected diagnoses">
          {diagnoses.map((d) => (
            <span key={d.name} className={`inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs font-medium ${d.id ? 'bg-teal-100 text-teal-900' : d.indicationId ? 'bg-indigo-100 text-indigo-900' : 'bg-slate-200 text-slate-700'}`}>
              {d.name}
              {d.icd && <span className="rounded bg-white/60 px-1 font-mono text-[10px]">{d.icd}</span>}
              <button className="rounded-full p-0.5 hover:bg-black/10" onClick={() => removeDiagnosis(d.name)} aria-label={`Remove ${d.name}`}>
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400">Quick:</span>
          {QUICK.map((id) => conditionById.get(id)).filter(Boolean).map((c) => (
            <button key={c!.id} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600 hover:border-teal-300 hover:bg-teal-50"
              onClick={() => addDiagnosis({ id: c!.id, name: c!.name })}>
              {c!.name.split(' / ')[0]}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
