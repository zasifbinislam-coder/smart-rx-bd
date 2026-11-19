import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}

/** Native <dialog>: gives us focus trapping, Esc-to-close and a top layer for free. */
export default function Modal({ open, title, onClose, children, width = 'max-w-2xl' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  // A text selection dragged from a field out onto the backdrop also ends in a click on the dialog — only a press
  // that starts on the backdrop closes it, so a half-filled form is not lost.
  const downOnBackdrop = useRef(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal() focuses the first focusable (the close button); jump to the first field instead
      d.querySelector<HTMLElement>('[data-autofocus], input, select, textarea')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onMouseDown={(e) => { downOnBackdrop.current = e.target === ref.current; }}
      onClick={(e) => e.target === ref.current && downOnBackdrop.current && onClose()}
      className={`no-print m-auto w-[calc(100%-2rem)] ${width} rounded-xl p-0 shadow-xl backdrop:bg-slate-900/40`}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-base font-semibold text-slate-800">{title}</h2>
            <button className="btn-ghost px-1.5" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-5 [transform:translateZ(0)]">{children}</div>
        </div>
      )}
    </dialog>
  );
}
