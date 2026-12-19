import { useEffect, useState } from 'react';
import RequiredMark from './RequiredMark';
import {
  cartApi,
  formatRupiah,
  formatDate,
  todayISO,
  addMonthsISO,
  CART_MIN_MONTHS,
  CART_MAX_MONTHS,
  MAX_START_DAYS,
} from '../lib/cartApi';

const DURATION_OPTIONS = Array.from(
  { length: CART_MAX_MONTHS - CART_MIN_MONTHS + 1 },
  (_, i) => CART_MIN_MONTHS + i,
);

/**
 * Modal "Tambah ke Keranjang" di halaman detail kos.
 * Pengguna memilih tanggal mulai dan durasi, melihat estimasi biaya,
 * lalu item dikirim ke POST /api/cart.
 */
export default function AddToCartModal({ kos, roomType, onClose, onGoToCart, onSessionExpired }) {
  const [startDate, setStartDate] = useState(todayISO());
  const [duration, setDuration] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Tutup dengan tombol Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !submitting) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const price = Number(roomType.price) || 0;
  const endDate = startDate ? addMonthsISO(startDate, duration) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { message } = await cartApi.add({ kosId: kos.kos_id, roomTypeId: roomType.room_type_id, durationMonths: duration, startDate, price });
      setSuccess(message);
    } catch (err) {
      if (err.status === 401) { onSessionExpired(); return; }
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="add-to-cart-title">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !submitting && onClose()} />

      <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="min-w-0">
            <h2 id="add-to-cart-title" className="text-lg font-extrabold text-gray-900">Tambah ke Keranjang</h2>
            <p className="text-sm text-gray-500 truncate">{kos.kos_name} · {roomType.name}</p>
          </div>
          <button onClick={onClose} disabled={submitting} aria-label="Tutup" className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {success ? (
          <div className="text-center py-2">
            <div className="w-14 h-14 mx-auto bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-3">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="font-bold text-gray-900 mb-1">{success}</p>
            <p className="text-xs text-gray-500 mb-6">
              {duration} bulan · {formatDate(startDate)} – {formatDate(endDate)}
            </p>
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-2.5 rounded-xl hover:bg-gray-50">
                Lanjut Lihat
              </button>
              <button onClick={onGoToCart} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl">
                Lihat Keranjang
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">Mulai sewa<RequiredMark /></span>
                <input
                  type="date"
                  required
                  value={startDate}
                  min={todayISO()}
                  max={todayISO(MAX_START_DAYS)}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">Durasi<RequiredMark /></span>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {DURATION_OPTIONS.map((m) => <option key={m} value={m}>{m} bulan</option>)}
                </select>
              </label>
            </div>

            <div className="bg-blue-50 rounded-2xl p-4 text-sm space-y-1.5">
              <div className="flex justify-between text-gray-600">
                <span>{formatRupiah(price)} × {duration} bulan</span>
                <span className="font-semibold text-gray-800">{formatRupiah(price * duration)}</span>
              </div>
              {endDate && (
                <div className="flex justify-between text-gray-500 text-xs">
                  <span>Periode</span>
                  <span>{formatDate(startDate)} – {formatDate(endDate)}</span>
                </div>
              )}
            </div>

            {error && <p className="text-xs text-red-500 font-medium" role="alert">{error}</p>}

            <button
              type="submit"
              disabled={submitting || !startDate}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition disabled:opacity-60"
            >
              {submitting ? 'Menambahkan…' : 'Tambah ke Keranjang'}
            </button>
            <p className="text-[11px] text-gray-400 text-center -mt-1">Mulai sewa paling lambat {MAX_START_DAYS} hari dari sekarang. Kalau harga naik sebelum checkout, kami minta persetujuanmu dulu.</p>
          </form>
        )}
      </div>
    </div>
  );
}
