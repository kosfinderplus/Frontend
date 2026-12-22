import { useEffect, useId, useRef, useState } from 'react';

/**
 * Dropdown urutan (pengganti <select>): pola listbox, bisa dipakai pakai keyboard.
 * options: [{ value, label }]
 */
export default function SortMenu({ label = 'Urutkan', value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const listRef = useRef(null);
  const id = useId();
  const current = options.find((o) => o.value === value) || options[0];

  // Tutup kalau klik di luar
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const openMenu = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
    requestAnimationFrame(() => listRef.current?.focus());
  };
  const close = () => { setOpen(false); btnRef.current?.focus(); };
  const choose = (i) => { onChange(options[i].value); close(); };

  const onListKey = (e) => {
    const last = options.length - 1;
    const keys = {
      ArrowDown: () => setActive((a) => (a >= last ? 0 : a + 1)),
      ArrowUp: () => setActive((a) => (a <= 0 ? last : a - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: close,
      Tab: () => setOpen(false),
    };
    if (!keys[e.key]) return;
    if (e.key !== 'Tab') e.preventDefault();
    keys[e.key]();
  };

  return (
    <div ref={wrapRef} className="relative flex items-center gap-2">
      <span id={`${id}-label`} className="hidden sm:inline text-sm text-gray-500">{label}</span>
      <button
        ref={btnRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openMenu(); } }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-btn`}
        id={`${id}-btn`}
        className={`min-h-11 pl-4 pr-3 rounded-full bg-white border text-sm font-medium text-gray-900 flex items-center gap-2 cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-600 ${open ? 'border-blue-300' : 'border-blue-100 hover:border-blue-200'}`}
      >
        {current.label}
        <svg className={`w-4 h-4 text-gray-500 motion-safe:transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
          className="absolute right-0 top-full mt-2 z-30 w-56 bg-white rounded-2xl border border-gray-100 shadow-[0_20px_50px_-20px_rgba(16,24,40,0.35)] p-1.5 outline-none motion-safe:animate-[sortIn_140ms_ease-out]"
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={selected}
                onClick={() => choose(i)}
                onMouseEnter={() => setActive(i)}
                className={`flex items-center justify-between gap-3 min-h-11 px-3 rounded-xl text-sm cursor-pointer ${i === active ? 'bg-blue-50' : ''} ${selected ? 'font-semibold text-blue-700' : 'text-gray-700'}`}
              >
                {o.label}
                {selected && <svg className="w-4 h-4 text-blue-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
              </li>
            );
          })}
          <style>{'@keyframes sortIn{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}'}</style>
        </ul>
      )}
    </div>
  );
}
