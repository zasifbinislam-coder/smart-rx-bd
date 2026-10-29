import { useRef, useState } from 'react';
import { banglish } from '../lib/banglish';

/**
 * A text box where English keys type Bangla ("harun" → হারুন). Backspace removes one typed letter; a Bangla
 * keyboard or pasted Bangla text passes through untouched.
 */
export default function BanglishInput({ id, value, onChange, className = '', placeholder }: {
  id?: string; value: string; onChange: (v: string) => void; className?: string; placeholder?: string;
}) {
  const [roman, setRoman] = useState(value);
  const last = useRef(value);
  // the form was changed from outside (e.g. reset): start over from that text
  if (value !== last.current) { last.current = value; setRoman(value); }

  const push = (r: string) => {
    const out = banglish(r);
    setRoman(r);
    last.current = out;
    onChange(out);
  };

  return (
    <input id={id} className={`field font-bn ${className}`} value={value} placeholder={placeholder} autoComplete="off" spellCheck={false}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Backspace' && e.currentTarget.selectionStart === e.currentTarget.selectionEnd && e.currentTarget.selectionStart === value.length) {
          e.preventDefault();
          push(roman.slice(0, -1));
        } else if (e.key.length === 1 && /[\x20-\x7e]/.test(e.key) && e.currentTarget.selectionStart === value.length && e.currentTarget.selectionEnd === value.length) {
          e.preventDefault();
          push(roman + e.key);
        }
      }}
      onChange={(e) => push(e.target.value)} />
  );
}
