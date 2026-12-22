import { useCallback, useEffect, useState } from 'react';
import QrisPayment from './QrisPayment';
import StatusBadge from './StatusBadge';
import LogoLoader from './LogoLoader';
import ConfirmDialog from './ConfirmDialog';
import OrderReceipt from './OrderReceipt';
import { formatDate, formatRupiah } from '../lib/cartApi';
import { isVerifying, orderApi, paymentLabel } from '../lib/orderApi';

const PLACEHOLDER_IMG = 'https://placehold.co/600x400?text=KosFinder';

const Ico = ({ children, className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
);

function OrderCard({ order, onChanged, onNavigateDetail }) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const isPaid = !!order.paid_at;
  const [copied, setCopied] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  const run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await onChanged();
      setCancelling(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard tidak tersedia */ }
  };

  return (
    <article className="bg-white border border-gray-200 rounded-3xl p-4 md:p-6">
      {/* Kepala: kode booking + status */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs text-gray-500">Kode booking</span>
          <span className="font-mono font-bold text-gray-900 text-sm">{order.id}</span>
          <button type="button" onClick={copyCode} aria-label="Salin kode booking" title="Salin kode booking" className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
            {copied
              ? <Ico className="w-4 h-4 text-green-600"><path d="M5 12l5 5 9-10" /></Ico>
              : <Ico className="w-4 h-4"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1" /></Ico>}
          </button>
          <span className="sr-only" aria-live="polite">{copied ? 'Kode booking tersalin' : ''}</span>
        </div>
        <StatusBadge order={order} />
      </div>

      {/* Ringkasan kos */}
      <div className="pt-4 flex flex-col sm:flex-row gap-4">
        <img src={order.image_url || PLACEHOLDER_IMG} alt="" className="w-full sm:w-32 h-36 sm:h-28 rounded-2xl object-cover bg-gray-100" />
        <div className="flex-1 min-w-0">
          <button onClick={() => onNavigateDetail(order.kos_id)} className="font-poppins font-semibold text-lg text-gray-900 hover:text-blue-600 text-left leading-snug cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600">{order.kos_name}</button>
          {order.room_type_name && <p className="text-sm font-medium text-blue-700">{order.room_type_name}</p>}
          <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500 min-w-0">
            <Ico className="w-4 h-4 shrink-0 text-gray-400"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" /><circle cx="12" cy="10" r="3" /></Ico>
            <span className="truncate">{[order.address, order.city].filter(Boolean).join(', ')}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium text-gray-700">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1">
              <Ico className="w-3.5 h-3.5"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></Ico>
              {formatDate(order.start_date)} – {formatDate(order.end_date)}
            </span>
            <span className="rounded-full bg-gray-100 px-2.5 py-1">{order.duration_months} bulan</span>
            <span className="rounded-full bg-gray-100 px-2.5 py-1">{paymentLabel(order)}</span>
          </div>
        </div>
        <div className="sm:text-right shrink-0">
          <p className="text-xs text-gray-500">Total</p>
          <p className="font-poppins text-xl font-bold text-gray-900">{formatRupiah(order.total)}</p>
          {order.discount > 0 && <p className="text-xs text-green-700">Hemat {formatRupiah(order.discount)} ({order.voucher_code})</p>}
        </div>
      </div>

      {isVerifying(order) && (
        <p className="mt-4 flex items-start gap-2.5 text-sm text-amber-900 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3">
          <Ico className="w-4 h-4 shrink-0 mt-0.5"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ico>
          <span><a href={order.payment_proof} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">Bukti bayarmu</a> sedang diperiksa admin.</span>
        </p>
      )}
      {order.payment_note && (
        <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-100 rounded-2xl px-4 py-3" role="alert">Pembayaran belum diterima: {order.payment_note}</p>
      )}
      {order.can_claim && (
        <QrisPayment order={order} busy={busy} onClaim={(proof) => run(() => orderApi.claimPayment(order.id, proof))} />
      )}
      {(order.cancel_reason || order.refund_note) && (
        <div className="mt-4 text-sm text-gray-600 bg-gray-50 rounded-2xl px-4 py-3 space-y-1">
          {order.cancel_reason && <p><span className="text-gray-400">Alasan pembatalan:</span> {order.cancel_reason}</p>}
          {order.refund_note && <p><span className="text-gray-400">Catatan refund:</span> {order.refund_note}</p>}
        </div>
      )}
      {error && <p className="text-sm text-red-600 mt-3" role="alert">{error}</p>}

      {cancelling && (
        <ConfirmDialog
          title={isPaid ? 'Ajukan refund 100%?' : 'Batalkan pesanan ini?'}
          message={isPaid
            ? 'Admin akan memeriksa pengajuanmu sebelum dana dikembalikan.'
            : `Kamar di ${order.kos_name} akan dilepas dan pesanan ini tidak bisa dipulihkan.`}
          confirmLabel={isPaid ? 'Ajukan refund' : 'Ya, batalkan'}
          cancelLabel="Tidak jadi"
          busy={busy}
          busyLabel="Memproses…"
          onConfirm={() => run(() => orderApi.cancel(order.id, reason.trim() || null))}
          onClose={() => setCancelling(false)}
        >
          <label htmlFor={`reason-${order.id}`} className="block text-sm font-semibold text-gray-900">
            Alasan <span className="font-normal text-gray-400">(opsional)</span>
          </label>
          <textarea
            id={`reason-${order.id}`} value={reason} maxLength={255} rows={3} onChange={(e) => setReason(e.target.value)}
            placeholder="Misalnya: jadwal kuliah berubah"
            className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none resize-none transition-colors focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1 text-right text-xs text-gray-400">{reason.length}/255</p>
          {error && <p className="mt-1 text-sm text-red-600" role="alert">{error}</p>}
        </ConfirmDialog>
      )}

      {showReceipt && <OrderReceipt order={order} onClose={() => setShowReceipt(false)} />}

      {(order.can_cancel || order.can_review || order.can_print_receipt) && (
        <div className="flex flex-wrap items-center justify-end gap-2 mt-5 pt-4 border-t border-gray-100">
          {order.can_print_receipt && (
            <button onClick={() => setShowReceipt(true)} className="min-h-11 px-5 rounded-full text-sm font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50 transition-colors cursor-pointer">Cetak resi</button>
          )}
          {order.can_cancel && (
            <button onClick={() => setCancelling(true)} disabled={busy} className="min-h-11 px-5 rounded-full text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
              {isPaid ? 'Ajukan refund' : 'Batalkan pesanan'}
            </button>
          )}
          {order.can_review && (
            <button onClick={() => onNavigateDetail(order.kos_id)} className="min-h-11 px-6 rounded-full text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer">Tulis ulasan</button>
          )}
        </div>
      )}
    </article>
  );
}

/**
 * Daftar pesanan milik pengguna (dipakai di tab "Pesanan saya" pada Keranjang dan halaman Pesanan).
 * @param {(orders) => void} [onLoaded]  dipanggil setiap daftar selesai dimuat
 */
export default function OrderList({ onNavigate, onNavigateDetail, onLoaded }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const list = await orderApi.list();
      setOrders(list);
      setError(null);
      onLoaded?.(list);
    } catch (e) {
      if (e.status === 401) onNavigate('login');
      else setError(e.message);
    }
  // onNavigate/onLoaded dibuat ulang tiap render; memasukkannya akan memicu muat ulang terus-menerus
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) return (
    <div className="bg-white border border-gray-200 rounded-3xl p-8 text-center" role="alert">
      <p className="text-sm text-red-600 mb-4">{error}</p>
      <button onClick={load} className="min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-full font-semibold text-sm cursor-pointer">Coba lagi</button>
    </div>
  );
  if (!orders) return <LogoLoader label="Memuat pesanan..." />;
  if (orders.length === 0) return (
    <div className="bg-white border border-gray-200 rounded-3xl text-center py-16 px-6">
      <span className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
        <Ico className="w-7 h-7"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="M9 12h6M9 16h4" /></Ico>
      </span>
      <p className="mt-4 font-poppins text-lg font-semibold text-gray-900">Belum ada pesanan</p>
      <p className="text-gray-500 text-sm mt-1 mb-6">Pesanan muncul di sini setelah kamu checkout dari keranjang.</p>
      <button onClick={() => onNavigate('search')} className="min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-7 rounded-full font-semibold text-sm cursor-pointer">Cari kos</button>
    </div>
  );
  return (
    <div className="flex flex-col gap-5">
      {orders.map((o) => <OrderCard key={o.id} order={o} onChanged={load} onNavigateDetail={onNavigateDetail} />)}
    </div>
  );
}
