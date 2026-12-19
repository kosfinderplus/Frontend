import { useEffect, useState } from 'react';
import RequiredMark from '../components/RequiredMark';
import { formatDate, formatRupiah } from '../lib/cartApi';
import { orderApi } from '../lib/orderApi';

const REFRESH_MS = 30_000; // kuota dan masa berlaku voucher dicek ulang sesering ini

const voucherLabel = (v) => (v.type === 'percent'
  ? `Diskon ${v.value}%${v.max_discount ? `, maks ${formatRupiah(v.max_discount)}` : ''}`
  : `Potongan ${formatRupiah(v.value)}`);

const METHODS = [
  { key: 'online', title: 'QRIS', text: 'Pindai dengan aplikasi bank atau e-wallet, paling banyak Rp 10 juta. Batas bayar 24 jam, lalu diperiksa admin.' },
  { key: 'onsite', title: 'Bayar di tempat', text: 'Bayar ke pemilik saat check-in. Kamar ditahan sampai tanggal mulai sewa.' },
];

/** Langkah checkout untuk satu kos dari keranjang. */
export default function Checkout({ item, onBack, onNavigate }) {
  const [method, setMethod] = useState('online');
  const [code, setCode] = useState('');
  const [voucher, setVoucher] = useState(null); // { code, discount, total }
  const [voucherError, setVoucherError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [available, setAvailable] = useState(null); // voucher yang sedang berlaku, null = belum dimuat

  useEffect(() => {
    let alive = true;
    const load = () => orderApi.vouchers(item.id).then((list) => { if (alive) setAvailable(list); }).catch(() => {});
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener('focus', load);
    return () => { alive = false; clearInterval(timer); window.removeEventListener('focus', load); };
  }, [item.id]);

  // Voucher yang dipilih ikut daftar terbaru: kalau kuotanya habis atau dimatikan admin, otomatis lepas
  const applied = voucher && available ? available.find((v) => v.code === voucher.code && !v.reason) ?? null : voucher;

  const applyVoucher = async (e) => {
    e.preventDefault();
    setChecking(true);
    setVoucherError(null);
    try {
      setVoucher(await orderApi.checkVoucher(item.id, code.trim()));
    } catch (err) {
      if (err.status === 401) { onNavigate('login'); return; }
      setVoucher(null);
      setVoucherError(err.message);
    } finally {
      setChecking(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await orderApi.checkout({ cartItemId: item.id, paymentMethod: method, voucherCode: applied?.code });
      onNavigate('pesanan');
    } catch (err) {
      if (err.status === 401) { onNavigate('login'); return; }
      // Harga atau tanggal hanya bisa dibereskan di keranjang
      if (err.errors?.price || err.errors?.start_date) { onBack(err.message); return; }
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
      <div className="flex flex-col gap-4">
        <section className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <h2 className="font-extrabold text-gray-900 mb-3">Kos yang disewa</h2>
          <p className="font-bold text-gray-900">{item.kos_name}</p>
          <p className="text-sm font-semibold text-gray-700">{item.room_type_name}</p>
          <p className="text-sm text-gray-500">{item.address}, {item.city}</p>
          <p className="text-sm text-gray-600 mt-2">{formatDate(item.start_date)} – {formatDate(item.end_date)} · {item.duration_months} bulan</p>
        </section>

        <fieldset className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <legend className="sr-only">Metode pembayaran</legend>
          <h2 className="font-extrabold text-gray-900 mb-3">Metode pembayaran<RequiredMark /></h2>
          <div className="flex flex-col gap-3">
            {METHODS.map((m) => (
              <label key={m.key} className={`flex gap-3 border rounded-xl p-4 cursor-pointer ${method === m.key ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>
                <input type="radio" name="payment" checked={method === m.key} onChange={() => setMethod(m.key)} className="mt-1 accent-blue-600" />
                <span>
                  <span className="block font-bold text-sm text-gray-900">{m.title}</span>
                  <span className="block text-xs text-gray-500 mt-0.5">{m.text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <form onSubmit={applyVoucher} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <label htmlFor="voucher" className="block font-extrabold text-gray-900 mb-3">Kode voucher</label>
          <div className="flex gap-2">
            <input
              id="voucher"
              value={code}
              maxLength={20}
              onChange={(e) => { setCode(e.target.value.toUpperCase()); setVoucher(null); setVoucherError(null); }}
              placeholder="Opsional"
              className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button disabled={checking || !code.trim()} className="border-2 border-blue-600 text-blue-600 font-bold text-sm px-4 rounded-xl disabled:opacity-40">
              {checking ? 'Mengecek…' : 'Pakai'}
            </button>
          </div>
          {voucherError && <p className="text-xs text-red-600 mt-2" role="alert">{voucherError}</p>}
          {applied && <p className="text-xs text-green-700 mt-2" role="status">Voucher {applied.code} dipakai, hemat {formatRupiah(applied.discount)}.</p>}
          {voucher && !applied && <p className="text-xs text-red-600 mt-2" role="alert">Voucher {voucher.code} sudah tidak berlaku. Pilih voucher lain.</p>}

          {available?.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold text-gray-500 mb-2">Voucher tersedia</p>
              <div className="flex flex-col gap-2">
                {available.map((v) => (
                  <button
                    key={v.code} type="button" disabled={!!v.reason} aria-pressed={applied?.code === v.code}
                    onClick={() => { setCode(v.code); setVoucher(v); setVoucherError(null); }}
                    className={`text-left border rounded-xl px-3 py-2 text-sm disabled:opacity-50 ${applied?.code === v.code ? 'border-blue-600 bg-blue-50' : 'border-dashed border-gray-300 hover:border-blue-400'}`}
                  >
                    <span className="font-mono font-bold text-gray-900">{v.code}</span>
                    <span className="text-gray-700"> · {voucherLabel(v)}</span>
                    <span className="block text-xs text-gray-500">
                      {v.reason ?? `Hemat ${formatRupiah(v.discount)}`}
                      {v.remaining !== null && ` · sisa ${v.remaining}`}
                      {v.ends_at && ` · berlaku s.d. ${formatDate(v.ends_at)}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>

      <aside className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm lg:sticky lg:top-28">
        <h2 className="font-extrabold text-gray-900 text-lg mb-4">Rincian biaya</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600">{formatRupiah(item.price_per_month)} × {item.duration_months} bln</dt>
            <dd className="font-semibold">{formatRupiah(item.subtotal)}</dd>
          </div>
          {applied && (
            <div className="flex justify-between gap-3 text-green-700">
              <dt>Voucher</dt><dd className="font-semibold">−{formatRupiah(applied.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between items-baseline border-t border-gray-100 pt-3">
            <dt className="text-gray-500">Total</dt>
            <dd className="text-xl font-black text-blue-600">{formatRupiah(applied?.total ?? item.subtotal)}</dd>
          </div>
        </dl>
        {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mt-3" role="alert">{error}</p>}
        <button onClick={submit} disabled={submitting || checking} className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl disabled:opacity-60">
          {submitting ? 'Memproses…' : method === 'online' ? 'Bayar Sekarang' : 'Buat Pesanan'}
        </button>
        <button onClick={() => onBack()} disabled={submitting} className="w-full mt-2 text-sm font-semibold text-gray-500 py-2">Kembali ke keranjang</button>
        <p className="text-[11px] text-gray-500 mt-2">Pembatalan sebelum tanggal mulai sewa dikembalikan 100% setelah disetujui admin. Setelah itu tidak ada refund.</p>
      </aside>
    </div>
  );
}
