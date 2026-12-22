import { useEffect, useRef, useState } from 'react';
import { POPUP_EVENT } from '../lib/popup';

const ICON = {
  success: ['bg-green-100 text-green-600', 'M20 6L9 17l-5-5'],
  info:    ['bg-blue-100 text-blue-600', 'M12 16v-4M12 8h.01M22 12a10 10 0 11-20 0 10 10 0 0120 0z'],
};

/** Dipasang sekali di main.jsx, di luar App, supaya popup tetap tampil walau halaman berganti. */
export default function PopupHost() {
  const [popup, setPopup] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const onPopup = (e) => setPopup(e.detail);
    window.addEventListener(POPUP_EVENT, onPopup);
    return () => window.removeEventListener(POPUP_EVENT, onPopup);
  }, []);

  // <dialog> bawaan sudah mengurus fokus, tombol Escape, dan latar gelap
  useEffect(() => {
    if (popup && !ref.current.open) ref.current.showModal();
  }, [popup]);

  if (!popup) return null;
  const [iconCls, iconPath] = ICON[popup.type] ?? ICON.info;

  return (
    <dialog
      ref={ref}
      onClose={() => setPopup(null)}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="popup-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[28px] bg-white p-0 font-jakarta shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col items-center px-6 pt-8 pb-6 text-center">
        <span className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full ${iconCls}`}>
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={iconPath} />
          </svg>
        </span>
        <h2 id="popup-title" className="font-poppins text-xl font-semibold text-gray-900">{popup.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">{popup.message}</p>
        <button
          type="button"
          autoFocus
          onClick={() => ref.current.close()}
          className="mt-6 h-12 w-full cursor-pointer rounded-full bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-700 outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Oke
        </button>
      </div>
    </dialog>
  );
}
