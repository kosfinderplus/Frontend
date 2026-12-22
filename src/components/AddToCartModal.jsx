import { useEffect, useState } from 'react';
import RentPicker from './RentPicker';
import {
  cartApi,
  formatRupiah,
  formatDate,
  todayISO,
  addMonthsISO,
} from '../lib/cartApi';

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

  const photo = roomType.images?.[0]?.image_url;
  const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center font-jakarta" role="dialog" aria-modal="true" aria-labelledby="add-to-cart-title">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => !submitting && onClose()} />

      <div className="relative w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="sm:hidden mx-auto -mt-1 mb-4 h-1.5 w-10 rounded-full bg-gray-200" aria-hidden="true" />

        {/* Kepala: foto kamar + nama + harga per bulan */}
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-blue-100 shrink-0">
            {photo && <img src={photo} alt="" className="w-full h-full object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="add-to-cart-title" className="font-poppins text-lg font-bold text-gray-900 truncate">{roomType.name}</h2>
            <p className="text-sm text-gray-500 truncate">{kos.kos_name}</p>
            <p className="text-sm mt-0.5"><span className="font-semibold text-blue-600">{formatRupiah(price)}</span><span className="text-gray-500"> / bulan</span></p>
          </div>
          <button onClick={onClose} disabled={submitting} aria-label="Tutup" className={`w-10 h-10 -mr-1 -mt-1 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors shrink-0 cursor-pointer ${ring}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {success ? (
          <div className="mt-6">
            {/* Konfirmasi: rata kiri seperti struk, bukan ikon besar di tengah */}
            <p className="flex items-center gap-2 text-sm font-semibold text-green-700" role="status">
              <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
              {success}
            </p>

            <dl className="mt-4 border-y border-gray-100 divide-y divide-gray-100 text-sm">
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-gray-500">Mulai</dt>
                <dd className="font-medium text-gray-900">{formatDate(startDate)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-gray-500">Selesai</dt>
                <dd className="font-medium text-gray-900">{formatDate(endDate)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-gray-500">Lama sewa</dt>
                <dd className="font-medium text-gray-900">{duration} bulan</dd>
              </div>
              <div className="flex justify-between items-baseline gap-3 py-3">
                <dt className="font-semibold text-gray-900">Total</dt>
                <dd className="text-lg font-bold text-blue-600">{formatRupiah(price * duration)}</dd>
              </div>
            </dl>

            <p className="mt-4 text-sm text-gray-600 leading-relaxed">Kamar ini baru dipesan setelah kamu checkout dan bayar dari keranjang.</p>

            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3">
              <button onClick={onClose} className={`sm:flex-1 min-h-12 rounded-full text-gray-700 font-semibold hover:bg-gray-100 transition-colors cursor-pointer ${ring}`}>
                Lanjut lihat kos
              </button>
              <button onClick={onGoToCart} className={`sm:flex-1 min-h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors cursor-pointer ${ring}`}>
                Buka keranjang
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
            <RentPicker startDate={startDate} onStartDate={setStartDate} duration={duration} onDuration={setDuration} idPrefix="tambah" />

            {/* Ringkasan */}
            <dl className="rounded-2xl bg-blue-50 p-4 text-sm space-y-2">
              {endDate && (
                <div className="flex justify-between gap-3 text-gray-600">
                  <dt>Periode</dt>
                  <dd className="text-right">{formatDate(startDate)} – {formatDate(endDate)}</dd>
                </div>
              )}
              <div className="flex justify-between items-baseline gap-3 pt-2 border-t border-blue-100">
                <dt className="font-semibold text-gray-900">Total <span className="font-normal text-gray-500">({formatRupiah(price)} × {duration})</span></dt>
                <dd className="text-xl font-bold text-blue-600">{formatRupiah(price * duration)}</dd>
              </div>
            </dl>

            {error && <p className="text-sm text-red-600 font-medium -mt-2" role="alert">{error}</p>}

            <div>
              <button
                type="submit"
                disabled={submitting || !startDate}
                className={`w-full min-h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${ring}`}
              >
                {submitting ? 'Menambahkan…' : 'Tambah ke keranjang'}
              </button>
              <p className="text-xs text-gray-500 text-center mt-3 leading-relaxed">Kalau harga naik sebelum checkout, kami minta persetujuanmu dulu.</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
