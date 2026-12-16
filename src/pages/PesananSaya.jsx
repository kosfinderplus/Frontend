import { useCallback, useEffect, useState } from 'react';
import SiteHeader from '../components/SiteHeader';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatRupiah } from '../lib/cartApi';
import { formatDateTime, orderApi, paymentLabel } from '../lib/orderApi';

const PLACEHOLDER_IMG = 'https://placehold.co/600x400?text=KosFinder';

function OrderCard({ order, onChanged, onNavigateDetail }) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const isPaid = !!order.paid_at;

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

  return (
    <article className="bg-white border border-gray-200 rounded-2xl p-4 md:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-100">
        <p className="text-xs text-gray-500">Kode booking <span className="font-mono font-bold text-gray-900 text-sm ml-1">{order.id}</span></p>
        <StatusBadge order={order} />
      </div>
      <div className="flex flex-col sm:flex-row gap-4">
        <img src={order.image_url || PLACEHOLDER_IMG} alt="" className="w-full sm:w-36 h-32 sm:h-24 rounded-xl object-cover bg-gray-100" />
        <div className="flex-1 min-w-0 text-sm text-gray-600">
          <button onClick={() => onNavigateDetail(order.kos_id)} className="font-bold text-base text-gray-900 hover:text-blue-600 text-left">{order.kos_name}</button>
          <p>{order.address}, {order.city}</p>
          <p className="mt-1">{formatDate(order.start_date)} – {formatDate(order.end_date)} · {order.duration_months} bulan</p>
          <p>{paymentLabel(order)}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-lg font-black text-blue-600">{formatRupiah(order.total)}</p>
          {order.discount > 0 && <p className="text-xs text-green-700">Hemat {formatRupiah(order.discount)} ({order.voucher_code})</p>}
        </div>
      </div>

      {order.payment_url && <p className="text-xs text-amber-800 mt-3">Bayar sebelum {formatDateTime(order.expires_at)}.</p>}
      {order.cancel_reason && <p className="text-xs text-gray-500 mt-3">Alasan pembatalan: {order.cancel_reason}</p>}
      {order.refund_note && <p className="text-xs text-gray-500 mt-1">Catatan refund: {order.refund_note}</p>}
      {error && <p className="text-xs text-red-600 mt-3" role="alert">{error}</p>}

      {cancelling ? (
        <form
          onSubmit={(e) => { e.preventDefault(); run(() => orderApi.cancel(order.id, reason.trim() || null)); }}
          className="mt-4 bg-gray-50 rounded-xl p-4"
        >
          <label htmlFor={`reason-${order.id}`} className="block text-sm font-bold text-gray-800 mb-2">
            {isPaid ? 'Ajukan refund 100%?' : 'Batalkan pesanan ini?'}
          </label>
          <input
            id={`reason-${order.id}`} value={reason} maxLength={255} onChange={(e) => setReason(e.target.value)} placeholder="Alasan (opsional)"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white mb-3"
          />
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setCancelling(false)} disabled={busy} className="text-sm font-semibold text-gray-600 px-4 py-2">Tidak jadi</button>
            <button disabled={busy} className="text-sm font-bold text-white bg-red-600 rounded-xl px-4 py-2 disabled:opacity-60">
              {busy ? 'Memproses…' : isPaid ? 'Ajukan refund' : 'Ya, batalkan'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2 justify-end mt-4">
          {order.can_cancel && (
            <button onClick={() => setCancelling(true)} disabled={busy} className="text-sm font-semibold text-red-600 px-4 py-2">
              {isPaid ? 'Ajukan refund' : 'Batalkan'}
            </button>
          )}
          {order.payment_url && (
            <>
              <button onClick={() => run(() => orderApi.sync(order.id))} disabled={busy} className="text-sm font-bold border-2 border-gray-200 text-gray-700 rounded-xl px-4 py-2 disabled:opacity-60">
                {busy ? 'Mengecek…' : 'Cek pembayaran'}
              </button>
              <a href={order.payment_url} className="text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl px-5 py-2.5">Bayar</a>
            </>
          )}
          {order.can_review && (
            <button onClick={() => onNavigateDetail(order.kos_id)} className="text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl px-5 py-2.5">Tulis ulasan</button>
          )}
        </div>
      )}
    </article>
  );
}

export default function PesananSaya({ onNavigate, onNavigateDetail }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await orderApi.list();
      setOrders(data);
      setError(null);
      return data;
    } catch (e) {
      if (e.status === 401) onNavigate('login');
      else setError(e.message);
      return [];
    }
  // onNavigate dibuat ulang tiap render App; memasukkannya akan memicu muat ulang terus-menerus
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Baru kembali dari Midtrans: cek pesanan yang belum lunas, karena webhook bisa belum sampai
    load().then(async (data) => {
      const unpaid = data.filter((o) => o.payment_url);
      if (!unpaid.length) return;
      await Promise.allSettled(unpaid.map((o) => orderApi.sync(o.id)));
      load();
    });
  }, [load]);

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col font-sans">
      <SiteHeader active="pesanan" onNavigate={onNavigate} />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-8 mt-8 mb-20">
        <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-6 tracking-tight">Pesanan Saya</h1>

        {error && (
          <div className="bg-white rounded-2xl p-6 text-center mb-4" role="alert">
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button onClick={load} className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold text-sm">Coba Lagi</button>
          </div>
        )}
        {!orders && !error && <p className="text-center text-sm text-gray-500 py-24">Memuat pesanan…</p>}
        {orders?.length === 0 && (
          <div className="text-center py-24">
            <p className="text-gray-700 font-bold mb-1">Belum ada pesanan</p>
            <p className="text-gray-500 text-xs mb-6">Pesanan muncul di sini setelah kamu checkout dari keranjang.</p>
            <button onClick={() => onNavigate('search')} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-full font-bold text-sm">Cari Kos</button>
          </div>
        )}
        <div className="flex flex-col gap-4">
          {orders?.map((o) => <OrderCard key={o.id} order={o} onChanged={load} onNavigateDetail={onNavigateDetail} />)}
        </div>
      </main>
    </div>
  );
}
