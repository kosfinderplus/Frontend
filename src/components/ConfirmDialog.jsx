import { useEffect, useRef } from 'react';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-offset-2';

/**
 * Popup konfirmasi untuk aksi yang menghapus/membatalkan. `children` = isian tambahan (mis. alasan).
 * Pasang saat dibutuhkan, lepas lewat onClose.
 * <dialog> bawaan mengurus fokus, Escape, latar gelap, dan mengembalikan fokus ke tombol pembuka.
 */
export default function ConfirmDialog({ title, message, confirmLabel, cancelLabel = 'Batal', busy = false, busyLabel = 'Menghapus…', children, onConfirm, onClose }) {
  const ref = useRef(null);

  useEffect(() => { ref.current?.showModal(); }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => { if (busy) e.preventDefault(); }}
      onClick={(e) => { if (e.target === ref.current && !busy) ref.current.close(); }}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[28px] bg-white p-0 font-jakarta text-gray-900 shadow-2xl backdrop:bg-gray-900/40 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <h2 id="confirm-title" className="font-poppins text-xl font-semibold">{title}</h2>
        <p id="confirm-message" className="mt-2 text-sm leading-relaxed text-gray-600">{message}</p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3">
          {/* Fokus awal di Batal supaya Enter tidak langsung menghapus */}
          <button type="button" autoFocus onClick={() => ref.current.close()} disabled={busy} className={`sm:flex-1 min-h-12 rounded-full text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer focus-visible:ring-blue-600 ${ring}`}>
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className={`sm:flex-1 min-h-12 rounded-full bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 focus-visible:ring-red-600 ${ring}`}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
