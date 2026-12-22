import { createPortal } from 'react-dom';
import { formatDate, formatRupiah } from '../lib/cartApi';
import { formatDateTime, paymentLabel, statusLabel } from '../lib/orderApi';

const REFUND_STAMP = { refund_requested: 'REFUND DIPROSES', refunded: 'DANA DIKEMBALIKAN' };

const Row = ({ label, children, bold }) => (
  <div className={`flex justify-between gap-4 py-1.5 ${bold ? 'font-bold text-gray-900' : ''}`}>
    <span className={bold ? '' : 'text-gray-600'}>{label}</span>
    <span className="text-right">{children}</span>
  </div>
);

/**
 * Pratinjau resi + tombol cetak (browser → "Simpan sebagai PDF").
 * Hanya dibuka bila backend mengizinkan (order.can_print_receipt).
 */
export default function OrderReceipt({ order, onClose }) {
  let buyer = '';
  try { buyer = JSON.parse(localStorage.getItem('user'))?.user_name ?? ''; } catch { /* data rusak */ }
  const stamp = REFUND_STAMP[order.status];

  return createPortal(
    <div className="receipt-overlay fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Resi ${order.id}`} className="w-full max-w-lg rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="receipt-sheet relative overflow-hidden p-6 md:p-8 text-sm text-gray-800">
          {stamp && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="-rotate-[20deg] rounded-xl border-4 border-red-600 px-4 py-2 text-3xl font-black tracking-wider text-red-600 opacity-30">{stamp}</span>
            </div>
          )}
          <div className="flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
            <div>
              <p className="font-poppins text-xl font-bold text-blue-700">KosFinder+</p>
              <p className="text-xs text-gray-500">Resi Pembayaran Sewa Kos</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Kode booking</p>
              <p className="font-mono font-bold">{order.id}</p>
            </div>
          </div>

          {stamp && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              Pesanan ini {order.status === 'refunded' ? 'sudah direfund' : 'sedang dalam proses refund'}. Resi ini bukan bukti sewa yang berlaku.
            </p>
          )}

          <div className="mt-4">
            <Row label="Penyewa">{buyer || '-'}</Row>
            <Row label="Kos">{order.kos_name}</Row>
            {order.room_type_name && <Row label="Tipe kamar">{order.room_type_name}</Row>}
            <Row label="Alamat">{[order.address, order.city].filter(Boolean).join(', ')}</Row>
            <Row label="Masa sewa">{formatDate(order.start_date)} – {formatDate(order.end_date)} ({order.duration_months} bulan)</Row>
          </div>

          <div className="mt-4 border-t border-gray-200 pt-3">
            <Row label={`Sewa ${order.duration_months} × ${formatRupiah(order.price_per_month)}`}>{formatRupiah(order.subtotal)}</Row>
            {order.discount > 0 && <Row label={`Diskon${order.voucher_code ? ` (${order.voucher_code})` : ''}`}>−{formatRupiah(order.discount)}</Row>}
            {order.service_fee > 0 && <Row label="Biaya layanan">{formatRupiah(order.service_fee)}</Row>}
            {order.unique_code > 0 && <Row label="Kode unik pembayaran">{formatRupiah(order.unique_code)}</Row>}
            <div className="mt-1 border-t border-dashed border-gray-300 pt-1">
              <Row label="Total dibayar" bold>{formatRupiah(order.total)}</Row>
            </div>
          </div>

          <div className="mt-4 border-t border-gray-200 pt-3">
            <Row label="Metode">{paymentLabel(order)}</Row>
            <Row label="Dibayar">{formatDateTime(order.paid_at)}</Row>
            <Row label="Status saat dicetak">{statusLabel(order)}</Row>
            {order.refunded_at && <Row label="Dana dikembalikan">{formatDateTime(order.refunded_at)}</Row>}
          </div>

          <p className="mt-6 text-center text-xs text-gray-500">Dicetak {formatDateTime(new Date().toISOString())} · Status terbaru dapat dicek di menu Pesanan KosFinder+.</p>
        </div>

        <div className="receipt-actions flex justify-end gap-3 border-t px-6 py-4">
          <button type="button" onClick={onClose} className="min-h-11 rounded-full px-5 text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer">Tutup</button>
          <button type="button" autoFocus onClick={() => window.print()} className="min-h-11 rounded-full bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer">Cetak / Simpan PDF</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
