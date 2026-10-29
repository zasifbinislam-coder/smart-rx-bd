import { useState } from 'react';
import { currentToken, pickDegree, suggestDegrees } from '../lib/degrees';

/** Degrees box: type a letter, pick from the list; picked degrees are joined with commas. */
export default function DegreesInput({ id, value, onChange, placeholder }: { id?: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const options = suggestDegrees(value);
  const show = open && options.length > 0;

  const pick = (d: string) => { onChange(pickDegree(value, d)); setActive(0); setOpen(true); };

  return (
    <div className="relative">
      <input id={id} className="field" value={value} placeholder={placeholder} autoComplete="off" role="combobox" aria-expanded={show} aria-controls={`${id}-list`}
        onChange={(e) => { onChange(e.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); onChange(value.replace(/[,\s]+$/, '')); }}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active + 1) % options.length); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((active - 1 + options.length) % options.length); }
          else if (e.key === 'Enter' || e.key === 'Tab') { if (currentToken(value)) { e.preventDefault(); pick(options[active]); } }
          else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
        }} />
      {show && (
        <ul id={`${id}-list`} role="listbox" className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg">
          {options.map((d, i) => (
            <li key={d} role="option" aria-selected={i === active} className={`cursor-pointer px-3 py-1.5 ${i === active ? 'bg-teal-50 text-teal-800' : 'text-slate-700'}`}
              onMouseDown={(e) => { e.preventDefault(); pick(d); }} onMouseEnter={() => setActive(i)}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
