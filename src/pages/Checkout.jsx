import { useEffect, useState } from 'react';
import RequiredMark from '../components/RequiredMark';
import { formatDate, formatRupiah } from '../lib/cartApi';
import { orderApi } from '../lib/orderApi';

const REFRESH_MS = 30_000; // kuota dan masa berlaku voucher dicek ulang sesering ini

const voucherLabel = (v) => (v.type === 'percent'
  ? `Diskon ${v.value}%${v.max_discount ? `, maks ${formatRupiah(v.max_discount)}` : ''}`
  : `Potongan ${formatRupiah(v.value)}`);

const METHODS = [
  {
    key: 'online', title: 'QRIS', badge: 'Paling cepat',
    text: 'Pindai dengan aplikasi bank atau e-wallet, paling banyak Rp 10 juta. Batas bayar 24 jam, lalu diperiksa admin.',
    icon: <><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="15" y="3" width="6" height="6" rx="1" /><rect x="3" y="15" width="6" height="6" rx="1" /><path d="M15 15h2v2h-2zM19 19h2v2h-2zM15 19h2M21 15v2" /></>,
  },
  {
    key: 'onsite', title: 'Bayar di tempat',
    text: 'Bayar ke pemilik saat check-in. Kamar ditahan sampai tanggal mulai sewa.',
    icon: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>,
  },
];

// Ikon garis kecil; dekoratif
const Ico = ({ children, className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
);
const STEPS = ['Keranjang', 'Checkout', 'Bayar'];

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
    // Tombol tetap aktif; kalau kosong, beri tahu apa yang kurang
    if (!code.trim()) { setVoucherError('Masukkan kode voucher dulu.'); return; }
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

  const total = applied?.total ?? item.subtotal;
  const card = 'bg-white rounded-3xl p-5 md:p-6';
  const title = 'font-poppins text-lg font-semibold text-gray-900';

  return (
    <div>
      {/* Langkah: memberi tahu posisi pengguna dalam proses sewa */}
      <ol className="mb-6 flex items-center gap-2 text-sm" aria-label="Langkah sewa">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-2" aria-current={i === 1 ? 'step' : undefined}>
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i < 1 ? 'bg-blue-600 text-white' : i === 1 ? 'bg-blue-600 text-white ring-4 ring-blue-100' : 'bg-white text-gray-400 border border-gray-200'}`}>
              {i < 1 ? <Ico className="w-3.5 h-3.5"><path d="M5 12l5 5 9-10" strokeWidth="3" /></Ico> : i + 1}
            </span>
            <span className={i <= 1 ? 'font-semibold text-gray-900' : 'text-gray-400'}>{step}</span>
            {i < STEPS.length - 1 && <span className={`w-8 md:w-14 h-0.5 rounded-full ${i < 1 ? 'bg-blue-600' : 'bg-gray-200'}`} aria-hidden="true" />}
          </li>
        ))}
      </ol>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-6 items-start">
        <div className="flex flex-col gap-5">
          {/* KOS YANG DISEWA */}
          <section className={card} aria-labelledby="judul-kos">
            <h2 id="judul-kos" className={title}>Kos yang disewa</h2>
            <div className="mt-4 flex gap-4">
              <div className="w-24 h-24 md:w-28 md:h-28 shrink-0 rounded-2xl overflow-hidden bg-blue-100">
                {item.image_url && <img src={item.image_url} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="min-w-0 flex flex-col">
                <p className="font-poppins font-semibold text-gray-900 text-lg leading-snug">{item.kos_name}</p>
                <p className="mt-0.5 text-sm font-medium text-blue-700">{item.room_type_name}</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-500 min-w-0">
                  <Ico className="w-4 h-4 shrink-0 text-gray-400"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" /><circle cx="12" cy="10" r="3" /></Ico>
                  <span className="truncate">{[item.address, item.city].filter(Boolean).join(', ')}</span>
                </p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-3 rounded-2xl bg-blue-50 divide-x divide-blue-100 text-sm">
              {[['Mulai', formatDate(item.start_date)], ['Selesai', formatDate(item.end_date)], ['Lama sewa', `${item.duration_months} bulan`]].map(([k, v]) => (
                <div key={k} className="px-3 md:px-4 py-3">
                  <dt className="text-xs text-gray-500">{k}</dt>
                  <dd className="mt-0.5 font-semibold text-gray-900">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* METODE PEMBAYARAN */}
          <fieldset className={card}>
            <legend className="sr-only">Metode pembayaran</legend>
            <h2 className={title} aria-hidden="true">Metode pembayaran<RequiredMark /></h2>
            <div className="mt-4 flex flex-col gap-3">
              {METHODS.map((m) => {
                const on = method === m.key;
                return (
                  <label key={m.key} className={`flex items-start gap-4 rounded-2xl border p-4 cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 ${on ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600' : 'border-gray-200 hover:border-blue-300'}`}>
                    <input type="radio" name="payment" checked={on} onChange={() => setMethod(m.key)} className="sr-only" />
                    <span className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${on ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}><Ico>{m.icon}</Ico></span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900">{m.title}</span>
                        {m.badge && <span className="rounded-full bg-green-50 text-green-700 text-[11px] font-medium px-2 py-0.5">{m.badge}</span>}
                      </span>
                      <span className="block text-sm text-gray-500 mt-1 leading-relaxed">{m.text}</span>
                    </span>
                    <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? 'border-blue-600 bg-blue-600' : 'border-gray-300 bg-white'}`} aria-hidden="true">
                      {on && <span className="w-2 h-2 rounded-full bg-white" />}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* VOUCHER */}
          <form onSubmit={applyVoucher} className={card} noValidate>
            <label htmlFor="voucher" className={`block ${title}`}>Kode voucher <span className="text-sm font-normal text-gray-400">(opsional)</span></label>
            <div className="mt-4 flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Ico className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"><path d="M3 9a3 3 0 010 6v3a1 1 0 001 1h16a1 1 0 001-1v-3a3 3 0 010-6V6a1 1 0 00-1-1H4a1 1 0 00-1 1z" /><path d="M14 5v14" strokeDasharray="2 2" /></Ico>
                <input
                  id="voucher"
                  value={code}
                  maxLength={20}
                  onChange={(e) => { setCode(e.target.value.toUpperCase()); setVoucher(null); setVoucherError(null); }}
                  placeholder="Masukkan kode"
                  aria-invalid={!!voucherError}
                  aria-describedby="voucher-info"
                  className={`w-full min-h-12 rounded-full border bg-gray-50 pl-12 pr-4 text-sm font-medium tracking-wide text-gray-900 outline-none transition-colors focus:bg-white focus:ring-2 ${voucherError ? 'border-red-300 focus:ring-red-100' : 'border-gray-200 focus:border-blue-500 focus:ring-blue-100'}`}
                />
              </div>
              <button disabled={checking} className="shrink-0 min-h-12 px-6 rounded-full bg-gray-900 hover:bg-blue-600 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
                {checking ? 'Mengecek…' : 'Pakai'}
              </button>
            </div>
            <div id="voucher-info" className="px-4">
              {voucherError && <p className="text-sm text-red-600 mt-2" role="alert">{voucherError}</p>}
              {applied && <p className="text-sm text-green-700 mt-2" role="status">Voucher {applied.code} dipakai, hemat {formatRupiah(applied.discount)}.</p>}
              {voucher && !applied && <p className="text-sm text-red-600 mt-2" role="alert">Voucher {voucher.code} sudah tidak berlaku. Pilih voucher lain.</p>}
            </div>

            {available?.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold text-gray-900 mb-2.5">Voucher tersedia</p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {available.map((v) => {
                    const on = applied?.code === v.code;
                    return (
                      <button
                        key={v.code} type="button" disabled={!!v.reason} aria-pressed={on}
                        onClick={() => { setCode(v.code); setVoucher(v); setVoucherError(null); }}
                        className={`relative flex text-left rounded-2xl border overflow-hidden transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${on ? 'border-blue-600 ring-1 ring-blue-600' : 'border-gray-200 hover:border-blue-300'}`}
                      >
                        {/* Potongan tiket */}
                        <span className={`w-14 shrink-0 flex items-center justify-center border-r border-dashed ${on ? 'bg-blue-600 text-white border-blue-300' : 'bg-blue-50 text-blue-600 border-blue-200'}`}>
                          <Ico className="w-6 h-6"><path d="M19 5L5 19" /><circle cx="6.5" cy="6.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" /></Ico>
                        </span>
                        <span className="flex-1 min-w-0 p-3">
                          <span className="block font-mono text-sm font-bold text-gray-900">{v.code}</span>
                          <span className="block text-xs text-gray-700 mt-0.5">{voucherLabel(v)}</span>
                          <span className={`block text-xs mt-1 ${v.reason ? 'text-red-600' : 'text-green-700'}`}>
                            {v.reason ?? `Hemat ${formatRupiah(v.discount)}`}
                          </span>
                          {(v.remaining !== null || v.ends_at) && (
                            <span className="block text-[11px] text-gray-400 mt-0.5">
                              {v.remaining !== null && `Sisa ${v.remaining}`}
                              {v.remaining !== null && v.ends_at && ' · '}
                              {v.ends_at && `s.d. ${formatDate(v.ends_at)}`}
                            </span>
                          )}
                        </span>
                        {on && (
                          <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center" aria-hidden="true">
                            <Ico className="w-3 h-3"><path d="M5 12l5 5 9-10" strokeWidth="3.5" /></Ico>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        </div>

        {/* RINCIAN BIAYA */}
        <aside className="bg-white rounded-3xl overflow-hidden lg:sticky lg:top-28 shadow-[0_24px_60px_-28px_rgba(21,93,252,0.45)]" aria-labelledby="judul-biaya">
          <div className="p-5 md:p-6">
            <h2 id="judul-biaya" className={title}>Rincian biaya</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600">Sewa {item.duration_months} bulan <span className="block text-xs text-gray-400">{formatRupiah(item.price_per_month)} × {item.duration_months}</span></dt>
                <dd className="font-semibold text-gray-900">{formatRupiah(item.subtotal)}</dd>
              </div>
              {applied && (
                <div className="flex justify-between gap-3 text-green-700">
                  <dt>Voucher <span className="font-mono text-xs">{applied.code}</span></dt>
                  <dd className="font-semibold">−{formatRupiah(applied.discount)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="bg-blue-50 px-5 md:px-6 py-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium text-gray-700">Total bayar</span>
              <span className="font-poppins text-2xl font-bold text-blue-600">{formatRupiah(total)}</span>
            </div>
            {applied && <p className="mt-1 text-right text-xs text-green-700">Kamu hemat {formatRupiah(applied.discount)}</p>}

            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mt-4" role="alert">{error}</p>}
            <button onClick={submit} disabled={submitting || checking} aria-busy={submitting} className="w-full mt-4 min-h-12 inline-flex items-center justify-center gap-2 rounded-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
              {submitting
                ? <><span className="w-4 h-4 rounded-full border-2 border-gray-900/30 border-t-gray-900 animate-spin" aria-hidden="true" />Memproses…</>
                : <><Ico className="w-5 h-5"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></Ico>{method === 'online' ? 'Bayar sekarang' : 'Buat pesanan'}</>}
            </button>
            <button onClick={() => onBack()} disabled={submitting} className="w-full mt-2 min-h-11 text-sm font-medium text-gray-600 hover:text-blue-700 rounded-full cursor-pointer disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
              Kembali ke keranjang
            </button>
          </div>

          <p className="flex gap-2.5 px-5 md:px-6 py-4 text-xs text-gray-500 leading-relaxed border-t border-gray-100">
            <Ico className="w-4 h-4 shrink-0 text-gray-400 mt-px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></Ico>
            Pembatalan sebelum tanggal mulai sewa dikembalikan 100% setelah disetujui admin. Setelah itu tidak ada refund.
          </p>
        </aside>
      </div>
    </div>
  );
}
