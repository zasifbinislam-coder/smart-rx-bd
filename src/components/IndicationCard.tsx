import { Fragment, useState } from 'react';
import { BookOpen, ChevronDown, X } from 'lucide-react';
import { useRx } from '../store/useRx';
import type { FormGroup, Indication, MedexGeneric } from '../types';
import MedexGenericRow from './MedexGenericRow';

const PAGE = 10;

// Same tones as the curated card's Primary / Secondary / Supportive groups
const TIER: Record<number, { label: string; tone: string }> = {
  3: { label: 'First-line', tone: 'bg-teal-700 text-white' },
  2: { label: 'Alternative', tone: 'bg-sky-100 text-sky-800' },
  1: { label: 'Adjunct / occasional', tone: 'bg-amber-100 text-amber-800' },
};

export function GenericList({ generics, preferred, idPrefix }: { generics: { generic: MedexGeneric; tier: number }[]; preferred?: FormGroup[]; idPrefix: string }) {
  const [all, setAll] = useState(false);
  const shown = all ? generics : generics.slice(0, PAGE);
  return (
    <>
      <ul className="space-y-1">
        {shown.map(({ generic, tier }, idx) => (
          <Fragment key={generic.id}>
            {(idx === 0 || shown[idx - 1].tier !== tier) && TIER[tier] && (
              <li role="presentation" className={idx ? 'pt-2' : ''}>
                <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${TIER[tier].tone}`}>{TIER[tier].label}</span>
              </li>
            )}
            <MedexGenericRow generic={generic} preferred={preferred} idPrefix={idPrefix} />
          </Fragment>
        ))}
      </ul>
      {generics.length > PAGE && (
        <button className="mt-1 text-xs font-medium text-teal-700 hover:underline" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show all ${generics.length} generics`}
        </button>
      )}
    </>
  );
}

/** Diagnosis picked from the drug database (no curated card): indication → tiered generics → top brands */
export default function IndicationCard({ indication }: { indication: Indication }) {
  const medex = useRx((s) => s.medex);
  const removeDiagnosis = useRx((s) => s.removeDiagnosis);
  const diagnoses = useRx((s) => s.diagnoses);
  if (!medex) return null;
  const generics = medex.rankGenerics([indication]);
  return (
    <section className="card overflow-hidden" aria-label={`${indication.term} medicines`}>
      <header className="flex items-center gap-2 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-white px-4 py-2">
        <BookOpen size={14} className="text-indigo-600" />
        <h3 className="text-sm font-semibold text-indigo-950">{indication.term}</h3>
        <span className="text-[11px] text-slate-500">Drug database · {generics.length} generics</span>
        <button className="ml-auto rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => diagnoses.filter((d) => d.indicationId === indication.id).forEach((d) => removeDiagnosis(d.name))} aria-label={`Remove ${indication.term}`}>
          <X size={14} />
        </button>
      </header>
      <div className="px-4 py-2">
        <GenericList generics={generics} preferred={indication.forms} idPrefix={`ind-${indication.id}`} />
        <p className="mt-2 text-[10px] text-slate-400">Tiers come from a curated generic → indication map; brands are ranked by manufacturer. Not a treatment guideline — choose per patient.</p>
      </div>
    </section>
  );
}

/** Collapsible "more options" block appended to a curated condition card */
export function MedexAlternatives({ conditionId }: { conditionId: string }) {
  const { medex, mapByCondition, medicineById } = useRx();
  const [open, setOpen] = useState(false);
  if (!medex) return null;
  const { indications, generics } = medex.alternativesForCondition(conditionId, mapByCondition.get(conditionId) ?? [], medicineById);
  if (!generics.length) return null;
  const preferred = indications.find((i) => i.forms)?.forms;
  return (
    <div className="border-t border-slate-100">
      <button className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs font-medium text-indigo-700 hover:bg-indigo-50/50" onClick={() => setOpen(!open)} aria-expanded={open}>
        <BookOpen size={13} /> More from drug database · {generics.length} generic{generics.length > 1 ? 's' : ''}
        <span className="truncate font-normal text-slate-400">({indications.map((i) => i.term).join(', ')})</span>
        <ChevronDown size={14} className={`ml-auto shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-2">
          <GenericList generics={generics} preferred={preferred} idPrefix={`alt-${conditionId}`} />
        </div>
      )}
    </div>
  );
}
