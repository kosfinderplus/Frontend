import { useCallback, useEffect, useState } from 'react';
import RequiredMark from '../../components/RequiredMark';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatRupiah } from '../../lib/cartApi';
import { formatDateTime, isVerifying, manageApi, ORDER_STATUS, paymentLabel } from '../../lib/orderApi';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
const INPUT = 'h-12 rounded-full border border-blue-100 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:bg-blue-50';
const CARD = 'rounded-[28px] border border-blue-100 bg-white p-5';
const BTN = `h-11 rounded-full px-5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default ${ring}`;
const PRIMARY = `${BTN} bg-blue-600 text-white enabled:hover:bg-blue-700`;
const SECONDARY = `${BTN} border border-blue-100 bg-white text-gray-800 enabled:hover:bg-blue-50`;
const EMPTY = 'rounded-[28px] border border-dashed border-blue-200 bg-white px-6 py-12 text-center text-sm text-gray-600';

/** Aksi yang berlaku untuk status pesanan saat ini. Backend tetap memeriksa ulang semuanya. */
function actionsFor(order, isAdmin) {
  const onsite = order.payment_method === 'onsite';
  const list = [];
  if (order.can_confirm_payment && isAdmin) {
    list.push({ key: 'confirm_payment', label: 'Pembayaran berhasil' });
    if (isVerifying(order)) list.push({ key: 'reject_payment', label: 'Pembayaran gagal', danger: true, required: true, note: 'Alasan untuk pembeli' });
  }
  if (order.status === (onsite ? 'pending' : 'paid')) list.push({ key: 'confirm', label: 'Konfirmasi' });
  if (order.status === 'confirmed' && order.has_started) {
    list.push({ key: 'check_in', label: onsite ? 'Check-in & terima pembayaran' : 'Check-in' });
  }
  if (order.can_complete) list.push({ key: 'complete', label: 'Selesai' });
  if (['pending', 'paid', 'confirmed'].includes(order.status)) {
    list.push({ key: 'cancel', label: order.paid_at ? 'Batalkan & refund' : 'Batalkan', danger: true, note: 'Alasan pembatalan' });
  }
  if (order.status === 'refund_requested' && isAdmin) {
    list.push({
      key: 'approve_refund',
      label: 'Setujui refund',
      required: order.refund_manual,
      note: order.refund_manual ? 'Nomor bukti transfer ke pembeli' : 'Catatan (opsional), tidak ada dana yang perlu dikembalikan',
    });
    if (order.holds_room) list.push({ key: 'reject_refund', label: 'Tolak', danger: true, note: 'Alasan penolakan' });
  }
  return list;
}

/** Status penerusan dana QRIS ke pemilik. Bayar di tempat tidak lewat admin, jadi tidak ditampilkan. */
function PayoutNote({ order }) {
  const text = {
    waiting:  ['Dana dicairkan ke pemilik setelah penyewa check-in.', 'text-gray-600'],
    ready:    [`Dana ${formatRupiah(order.subtotal)} siap dicairkan admin ke rekening pemilik.`, 'text-blue-700'],
    paid_out: [`Dana ${formatRupiah(order.subtotal)} dicairkan ${formatDateTime(order.payout_at)} · ${order.payout_ref}`, 'text-green-700'],
  }[order.payout_status];
  if (!text) return null;
  return (
    <p className={`mt-3 text-sm font-semibold ${text[1]}`}>
      {text[0]}
      {order.payout_status === 'paid_out' && order.payout_proof && (
        <> · <a href={order.payout_proof} target="_blank" rel="noreferrer" className="underline underline-offset-2">Lihat bukti transfer</a></>
      )}
    </p>
  );
}

function OrderRow({ order, isAdmin, onChanged }) {
  const [pending, setPending] = useState(null); // aksi yang menunggu konfirmasi
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const close = () => { setPending(null); setNote(''); setError(null); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await manageApi.update(order.id, pending.key, note.trim() || null);
      close();
      onChanged(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={CARD}>
      <div className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0 text-sm leading-relaxed text-gray-600">
          <p className="text-xs font-semibold tracking-wide text-gray-500">{order.id}</p>
          <p className="mt-0.5 font-poppins text-base font-semibold text-gray-900">{order.kos_name}{order.room_type_name && <span className="font-jakarta text-sm font-normal text-gray-600"> · {order.room_type_name}</span>}</p>
          <p className="mt-1">{order.buyer_name}{order.buyer_phone && ` · ${order.buyer_phone}`}</p>
          <p>{formatDate(order.start_date)} – {formatDate(order.end_date)} · {order.duration_months} bulan</p>
        </div>
        <div className="text-sm sm:text-right flex flex-col items-start sm:items-end gap-1">
          <StatusBadge order={order} />
          <p className="font-poppins text-lg font-bold tabular-nums text-gray-900">{formatRupiah(order.total)}</p>
          <p className="text-xs text-gray-500">{paymentLabel(order)}{order.voucher_code && ` · ${order.voucher_code}`}</p>
        </div>
      </div>
      {isVerifying(order) && (
        <p className="mt-4 rounded-2xl bg-yellow-100 px-4 py-3 text-sm text-yellow-800">
          Pembeli mengirim bukti bayar {formatDateTime(order.payment_claimed_at)}.
          {isAdmin ? ` Cocokkan nominal ${formatRupiah(order.total)} di mutasi QRIS sebelum menyetujui.` : ' Menunggu diperiksa admin.'}
        </p>
      )}
      {order.payment_proof && (
        <a href={order.payment_proof} target="_blank" rel="noreferrer" className={`mt-3 block w-fit rounded-xl text-sm font-semibold text-blue-700 hover:underline ${ring}`}>
          {/* Foto aslinya bisa beberapa MB, jadi gambar kecil hanya untuk yang sedang diperiksa */}
          {isVerifying(order) && <img src={order.payment_proof} alt="" loading="lazy" className="mb-1.5 h-28 w-20 rounded-2xl border border-blue-100 object-cover" />}
          Lihat bukti bayar
        </a>
      )}
      {order.cancel_reason && <p className="mt-3 text-sm text-gray-600">Alasan: {order.cancel_reason}</p>}
      {order.refund_note && <p className="mt-1 text-sm text-gray-600">Catatan refund: {order.refund_note}</p>}
      <PayoutNote order={order} />
      {order.status === 'confirmed' && !order.has_started && (
        <p className="mt-3 text-sm text-gray-600">Check-in bisa dilakukan mulai {formatDate(order.start_date)}.</p>
      )}

      {pending ? (
        <form onSubmit={submit} className="mt-4 rounded-2xl bg-blue-50 p-4">
          <p className="mb-3 text-sm font-semibold text-gray-900">{pending.label}: {order.id}?</p>
          {pending.note && (
            <input
              aria-label={pending.note}
              placeholder={pending.note}
              value={note}
              maxLength={255}
              required={pending.required}
              onChange={(e) => setNote(e.target.value)}
              className={`${INPUT} mb-3 w-full`}
            />
          )}
          {error && <p className="mb-3 text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={close} className={SECONDARY}>Kembali</button>
            <button disabled={busy} className={`${BTN} text-white ${pending.danger ? 'bg-red-600 enabled:hover:bg-red-700' : 'bg-blue-600 enabled:hover:bg-blue-700'}`}>
              {busy ? 'Memproses…' : 'Ya, lanjutkan'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap justify-end gap-2 empty:hidden">
          {actionsFor(order, isAdmin).map((a) => (
            <button
              key={a.key}
              type="button"
              onClick={() => setPending(a)}
              className={a.danger ? `${BTN} text-red-600 hover:bg-red-50` : PRIMARY}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

function OrdersTab({ isAdmin }) {
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    let cancelled = false;
    manageApi.orders({ status, q: search, page })
      .then((r) => { if (!cancelled) { setResult(r); setError(null); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [status, search, page]);

  useEffect(() => load(), [load]);

  const replace = (updated) =>
    setResult((prev) => ({ ...prev, data: prev.data.map((o) => (o.id === updated.id ? updated : o)) }));

  // Ringkasan semua status (dari server, tidak ikut filter).
  // shortcut: server lama belum mengirim meta.counts → hitung dari meta.total per status (1 request per status); hapus setelah backend baru di-deploy
  const [fallbackCounts, setFallbackCounts] = useState(null);
  const needsFallback = !!result && !result.meta.counts;
  useEffect(() => {
    if (!needsFallback || fallbackCounts) return;
    const keys = Object.keys(ORDER_STATUS);
    Promise.all(keys.map((key) => manageApi.orders({ status: key, page: 1 }).then((r) => r.meta.total, () => 0)))
      .then((totals) => setFallbackCounts(Object.fromEntries(keys.map((k, i) => [k, totals[i]]))));
  }, [needsFallback, fallbackCounts]);
  const counts = result?.meta.counts ?? fallbackCounts;
  const countOf = (key) => (counts ? (key ? counts[key] ?? 0 : Object.values(counts).reduce((a, b) => a + b, 0)) : '–');
  const pick = (key) => { setStatus(key); setPage(1); };

  return (
    <>
      <div role="group" aria-label="Filter status pesanan" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {[['', { label: 'Semua pesanan', style: 'bg-blue-600 text-white' }], ...Object.entries(ORDER_STATUS)].map(([key, s]) => {
          const on = status === key;
          return (
            <button
              key={key || 'all'}
              type="button"
              onClick={() => pick(key)}
              aria-pressed={on}
              className={`flex min-h-[84px] flex-col justify-between rounded-3xl border p-4 text-left transition-colors cursor-pointer ${ring} ${on ? 'border-blue-600 bg-blue-50' : 'border-blue-100 bg-white hover:border-blue-300'}`}
            >
              <span className={`w-fit max-w-full truncate rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.style}`}>{s.label}</span>
              <span className="mt-2 font-poppins text-2xl font-bold tabular-nums text-gray-900">{countOf(key)}</span>
              {key === 'pending' && result?.meta.verifying > 0 && (
                <span className="mt-1 text-xs font-semibold text-amber-800">{result.meta.verifying} menunggu verifikasi</span>
              )}
            </button>
          );
        })}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(query.trim()); }} className="mb-6 flex flex-wrap gap-2">
        <input aria-label="Cari pesanan" value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="Kode, kos, pembeli, atau nominal" className={`${INPUT} min-w-40 flex-1`} />
        <button className={`${PRIMARY} h-12`}>Cari</button>
        <button type="button" onClick={load} aria-label="Muat ulang" title="Muat ulang" className={`${SECONDARY} flex h-12 w-12 shrink-0 items-center justify-center px-0`}>
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
        </button>
      </form>
      {error && <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      {!result && !error && <p className={EMPTY}>Memuat pesanan…</p>}
      {result?.data.length === 0 && <p className={EMPTY}>Tidak ada pesanan yang cocok.</p>}
      <div className="flex flex-col gap-4">
        {result?.data.map((o) => <OrderRow key={o.id} order={o} isAdmin={isAdmin} onChanged={replace} />)}
      </div>
      {result?.meta.last_page > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={SECONDARY}>Sebelumnya</button>
          <span className="tabular-nums text-gray-600">{result.meta.page} / {result.meta.last_page}</span>
          <button type="button" disabled={page >= result.meta.last_page} onClick={() => setPage(page + 1)} className={SECONDARY}>Berikutnya</button>
        </div>
      )}
    </>
  );
}

// Rupiah ringkas untuk sumbu grafik: Rp1,2 jt / Rp850 rb
const compactRupiah = (v) => (v >= 1e6
  ? `Rp${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  : v >= 1e3 ? `Rp${Math.round(v / 1e3)} rb` : `Rp${v}`);

// Batas atas sumbu yang "bulat" (1, 2, 2.5, 5, 10 × 10^n) supaya garis bantu mudah dibaca
function niceMax(v) {
  if (v <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((m) => m >= v);
}
console.assert(niceMax(4_500) === 5_000 && niceMax(1_200_000) === 2_000_000 && niceMax(100) === 100, 'niceMax');

const seriesLabel = (date, long = false) => {
  const monthly = date.length === 7; // 'YYYY-MM' = per bulan
  const d = new Date(`${monthly ? `${date}-01` : date}T00:00:00`);
  return d.toLocaleDateString('id-ID', monthly ? { month: long ? 'long' : 'short', year: 'numeric' } : { day: 'numeric', month: long ? 'long' : 'short' });
};

/** Grafik batang pendapatan per hari/bulan. Satu seri → tanpa legenda; tabel tersedia untuk pembaca layar & detail. */
function RevenueChart({ series }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...series.map((p) => p.revenue)));
  const total = series.reduce((s, p) => s + p.revenue, 0);
  const monthly = series[0]?.date.length === 7;
  const tickEvery = Math.max(1, Math.ceil(series.length / 6));

  return (
    <section className={`${CARD} mb-4 md:p-7`} aria-labelledby="judul-grafik">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 id="judul-grafik" className="font-poppins text-base font-semibold text-gray-900">Pendapatan {monthly ? 'per bulan' : 'per hari'}</h3>
          <p className="mt-0.5 text-sm text-gray-600">{seriesLabel(series[0].date, true)} – {seriesLabel(series[series.length - 1].date, true)}</p>
        </div>
        <p className="font-poppins text-2xl font-bold tabular-nums text-gray-900">{formatRupiah(total)}</p>
      </div>

      {total === 0 ? (
        <p className="mt-5 rounded-2xl bg-blue-50 px-4 py-10 text-center text-sm text-gray-600">Belum ada pendapatan di rentang tanggal ini.</p>
      ) : (
        <div className="mt-6 flex gap-3" aria-hidden="true">
          {/* Sumbu Y: 0, setengah, maksimum */}
          <div className="flex h-56 shrink-0 flex-col justify-between pb-6 text-right text-xs tabular-nums text-gray-500">
            <span className="-translate-y-1/2">{compactRupiah(max)}</span>
            <span>{compactRupiah(max / 2)}</span>
            <span className="translate-y-1/2">Rp0</span>
          </div>
          <div className="relative min-w-0 flex-1">
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
              <span className="border-t border-dashed border-blue-100" />
              <span className="border-t border-dashed border-blue-100" />
              <span className="border-t border-gray-300" />
            </div>
            <div className="relative flex h-56 items-stretch pb-6" onMouseLeave={() => setHover(null)}>
              {series.map((p, i) => (
                <div key={p.date} className="relative flex min-w-0 flex-1 flex-col justify-end px-[1px]" onMouseEnter={() => setHover(i)}>
                  <div
                    className={`w-full rounded-t-[4px] transition-colors ${hover === i ? 'bg-blue-700' : 'bg-blue-600'}`}
                    style={{ height: `${(p.revenue / max) * 100}%`, minHeight: p.revenue ? 2 : 0 }}
                  />
                  {i % tickEvery === 0 && (
                    <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] text-gray-500">{seriesLabel(p.date)}</span>
                  )}
                  {hover === i && (
                    <div className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-2xl bg-gray-900 px-3 py-2 text-xs text-white ${i > series.length / 2 ? 'right-0' : 'left-0'}`} style={{ bottom: `calc(${(p.revenue / max) * 100}% + 8px)` }}>
                      <p className="text-white/70">{seriesLabel(p.date, true)}</p>
                      <p className="font-semibold tabular-nums">{formatRupiah(p.revenue)}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <details className="mt-4 text-sm">
        <summary className={`w-fit cursor-pointer rounded-full font-semibold text-blue-700 hover:underline ${ring}`}>Lihat tabel</summary>
        <div className="mt-3 max-h-64 overflow-y-auto rounded-2xl border border-blue-100">
          <table className="w-full text-left">
            <caption className="sr-only">Pendapatan {monthly ? 'per bulan' : 'per hari'}</caption>
            <thead className="sticky top-0 bg-blue-50 text-gray-700"><tr><th scope="col" className="px-4 py-2 font-semibold">{monthly ? 'Bulan' : 'Tanggal'}</th><th scope="col" className="px-4 py-2 text-right font-semibold">Pendapatan</th></tr></thead>
            <tbody>
              {series.map((p) => (
                <tr key={p.date} className="border-t border-blue-50"><td className="px-4 py-2">{seriesLabel(p.date, true)}</td><td className="px-4 py-2 text-right tabular-nums">{formatRupiah(p.revenue)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function ReportTab() {
  const [range, setRange] = useState({});
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    manageApi.report(range)
      .then((r) => { if (!cancelled) { setReport(r); setError(null); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [range]);

  const dateField = (key, label) => (
    <label className="flex flex-col gap-1.5">
      {label}
      <input
        type="date"
        value={range[key] ?? report?.[key] ?? ''}
        onChange={(e) => e.target.value && setRange({ from: report?.from, to: report?.to, ...range, [key]: e.target.value })}
        className={INPUT}
      />
    </label>
  );

  const cards = report && [
    ['Pendapatan', formatRupiah(report.revenue), 'Pesanan dibayar, tanpa yang sudah di-refund'],
    ['Pesanan dibayar', report.paid_orders, `${report.views} kunjungan halaman kos`],
    ['Konversi', `${report.conversion_rate.toLocaleString('id-ID')}%`, 'Pesanan dibayar ÷ kunjungan'],
    ['AOV', formatRupiah(report.aov), 'Rata-rata nilai per pesanan'],
    ['Dana siap dicairkan', formatRupiah(report.payout_ready), 'QRIS, penyewa sudah check-in (semua waktu)'],
    ['Dana sudah dicairkan', formatRupiah(report.payout_done), 'Sudah ditransfer admin (semua waktu)'],
  ];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end gap-3 text-sm font-semibold text-gray-800">
        {dateField('from', 'Dari')}
        {dateField('to', 'Sampai')}
      </div>
      {error && <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      {!report && !error && <p className={EMPTY}>Memuat laporan…</p>}
      {report && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {cards.map(([label, value, hint]) => (
              <div key={label} className={`${CARD} min-w-0`}>
                <p className="text-sm font-semibold text-gray-700">{label}</p>
                <p className="my-1.5 break-words font-poppins text-xl font-bold tabular-nums text-gray-900 md:text-2xl">{value}</p>
                <p className="text-xs text-gray-500">{hint}</p>
              </div>
            ))}
          </div>
          {report.series?.length > 0 && <RevenueChart series={report.series} />}
          <div className="grid gap-4 md:grid-cols-2">
            <section className={`${CARD} text-sm`}>
              <h3 className="mb-3 font-poppins text-base font-semibold text-gray-900">Pesanan masuk per status</h3>
              {Object.keys(report.by_status).length === 0 && <p className="text-gray-500">Belum ada pesanan.</p>}
              <ul className="space-y-3">
                {Object.entries(report.by_status).sort((a, b) => b[1] - a[1]).map(([key, total], _, rows) => (
                  <li key={key}>
                    <p className="flex justify-between"><span>{ORDER_STATUS[key]?.label ?? key}</span><b className="tabular-nums">{total}</b></p>
                    <div className="mt-1.5 h-2 rounded-full bg-blue-50" aria-hidden="true">
                      <div className="h-2 rounded-full bg-blue-600" style={{ width: `${(total / rows[0][1]) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className={`${CARD} text-sm`}>
              <h3 className="mb-3 font-poppins text-base font-semibold text-gray-900">Kos dengan pendapatan tertinggi</h3>
              {report.top_kos.length === 0 && <p className="text-gray-500">Belum ada penjualan.</p>}
              {report.top_kos.map((k) => (
                <p key={k.kos_id} className="flex justify-between gap-3 border-b border-blue-50 py-2 last:border-0">
                  <span className="truncate">{k.kos_name} <span className="text-gray-500">× {k.orders}</span></span>
                  <b className="shrink-0 tabular-nums">{formatRupiah(k.revenue)}</b>
                </p>
              ))}
            </section>
          </div>
        </>
      )}
    </>
  );
}

/** Satu pemilik: rekening, pesanan siap cair, dan form penanda transfer. */
function PayoutCard({ group, onPaid }) {
  const [ref, setRef] = useState('');
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const hasBank = !!group.bank_account_number;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Hanya pesanan yang tampil di kartu ini, supaya yang baru siap tidak ikut tertandai tanpa dicek
      await manageApi.payout(group.owner_id, group.orders.map((o) => o.id), ref.trim(), proof);
      onPaid();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <article className={`${CARD} text-sm`}>
      <div className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0">
          <p className="font-poppins text-base font-semibold text-gray-900">{group.owner_name}</p>
          {hasBank ? (
            <p className="mt-0.5 text-gray-700">
              {group.bank_name} <span className="tabular-nums">{group.bank_account_number}</span> · a.n. {group.bank_account_name}
            </p>
          ) : (
            <p className="mt-0.5 font-semibold text-red-600">Belum ada rekening. Minta pemilik mengisinya di Profil.</p>
          )}
          {group.bank_recently_changed && (
            <p className="mt-2 w-fit rounded-2xl bg-yellow-100 px-3 py-1.5 text-xs font-semibold text-yellow-800">
              Rekening diubah {formatDateTime(group.bank_updated_at)}. Pastikan ke pemiliknya sebelum transfer.
            </p>
          )}
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-gray-500">{group.orders.length} pesanan</p>
          <p className="font-poppins text-xl font-bold tabular-nums text-gray-900">{formatRupiah(group.total)}</p>
        </div>
      </div>

      <ul className="mt-4 divide-y divide-blue-100 rounded-2xl bg-blue-50 px-4">
        {group.orders.map((o) => (
          <li key={o.id} className="flex justify-between gap-3 py-2">
            <span className="min-w-0 truncate">
              <span className="font-semibold text-gray-900">{o.id}</span> · {o.kos_name}{o.room_type_name && ` · ${o.room_type_name}`} · {o.buyer_name}
            </span>
            <b className="shrink-0 tabular-nums">{formatRupiah(o.subtotal)}</b>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="mt-4 flex flex-wrap gap-2">
        <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm font-semibold text-gray-800">
          <span>Nomor / catatan transfer<RequiredMark /></span>
          <input value={ref} onChange={(e) => setRef(e.target.value)} required maxLength={100} disabled={!hasBank}
            placeholder="Contoh: TRF 20261219 BCA" className={INPUT} />
        </label>
        <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm font-semibold text-gray-800">
          <span>Screenshot bukti transfer<RequiredMark /></span>
          <input type="file" accept="image/jpeg,image/png,image/webp" required disabled={!hasBank}
            onChange={(e) => setProof(e.target.files[0] ?? null)}
            className="text-sm font-normal text-gray-700 file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-blue-50 file:px-4 file:font-semibold file:text-blue-700 hover:file:bg-blue-100" />
        </label>
        <button disabled={!hasBank || busy || !ref.trim() || !proof}
          className={`${PRIMARY} h-12 self-end`}>
          {busy ? 'Menyimpan…' : 'Tandai sudah dicairkan'}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600" role="alert">{error}</p>}
    </article>
  );
}

function PayoutTab() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    manageApi.payouts().then((d) => { setData(d); setError(null); }).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error) return <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>;
  if (!data) return <p className={EMPTY}>Memuat pencairan…</p>;

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h2 className="font-poppins text-xl font-semibold text-gray-900">Siap dicairkan</h2>
        <p className="mt-1 mb-4 text-sm text-gray-600">
          Pesanan QRIS yang penyewanya sudah check-in. Transfer harga sewa (sebelum voucher) ke rekening pemilik, lalu tandai di sini.
        </p>
        {data.ready.length === 0 && <p className={EMPTY}>Tidak ada dana yang perlu dicairkan.</p>}
        <div className="flex flex-col gap-4">
          {data.ready.map((g) => <PayoutCard key={g.owner_id} group={g} onPaid={load} />)}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-poppins text-xl font-semibold text-gray-900">Riwayat pencairan</h2>
        {data.history.length === 0 && <p className={EMPTY}>Belum ada pencairan.</p>}
        {data.history.length > 0 && <div className={`${CARD} py-2`}>
        {data.history.map((h) => (
          <p key={`${h.payout_at}-${h.payout_ref}-${h.owner_name}`} className="flex flex-wrap justify-between gap-2 border-b border-blue-50 py-3 text-sm last:border-0">
            <span>{formatDateTime(h.payout_at)} · <b>{h.owner_name}</b> · {h.orders_count} pesanan · <span className="text-gray-500">{h.payout_ref}</span>
              {h.payout_proof && <> · <a href={h.payout_proof} target="_blank" rel="noreferrer" className="underline underline-offset-2">Bukti</a></>}</span>
            <b className="tabular-nums">{formatRupiah(h.total)}</b>
          </p>
        ))}
        </div>}
      </section>
    </div>
  );
}

const EMPTY_VOUCHER = { code: '', type: 'percent', value: '', max_discount: '', min_subtotal: '', quota: '', starts_at: '', ends_at: '' };

function VoucherTab() {
  const [vouchers, setVouchers] = useState([]);
  const [form, setForm] = useState(EMPTY_VOUCHER);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    manageApi.vouchers().then(setVouchers).catch((e) => setError(e.message));
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Kolom kosong tidak dikirim; batas potongan hanya berlaku untuk tipe persen
      const body = Object.fromEntries(
        Object.entries(form).filter(([key, v]) => v !== '' && !(key === 'max_discount' && form.type === 'fixed')),
      );
      const created = await manageApi.createVoucher(body);
      setVouchers((prev) => [created, ...prev]);
      setForm(EMPTY_VOUCHER);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (v) => {
    setError(null);
    try {
      const updated = await manageApi.toggleVoucher(v.code, !v.is_active);
      setVouchers((prev) => prev.map((x) => (x.code === v.code ? updated : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const field = (key, label, props = {}) => (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-gray-800">
      {label}
      <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${INPUT} w-full`} {...props} />
    </label>
  );
  const number = { type: 'number', min: 1 };
  const isPercent = form.type === 'percent';

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
      <form onSubmit={create} className={`${CARD} grid grid-cols-2 gap-3`}>
        <h3 className="col-span-2 font-poppins text-lg font-semibold text-gray-900">Buat voucher</h3>
        {field('code', <span>Kode<RequiredMark /></span>, { required: true, maxLength: 20 })}
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-800">
          <span>Tipe<RequiredMark /></span>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={`${INPUT} select-pill cursor-pointer`}>
            <option value="percent">Persen</option>
            <option value="fixed">Nominal</option>
          </select>
        </label>
        {field('value', <span>{isPercent ? 'Potongan (%)' : 'Potongan (Rp)'}<RequiredMark /></span>, { ...number, required: true, max: isPercent ? 100 : undefined })}
        {isPercent && field('max_discount', 'Maks. potongan (Rp)', number)}
        {field('min_subtotal', 'Min. belanja (Rp)', { type: 'number', min: 0 })}
        {field('quota', 'Kuota', number)}
        {field('starts_at', 'Berlaku dari', { type: 'date' })}
        {field('ends_at', 'Sampai', { type: 'date' })}
        {error && <p className="col-span-2 text-sm text-red-600" role="alert">{error}</p>}
        <button disabled={busy} className={`${PRIMARY} col-span-2 mt-1 h-12`}>
          {busy ? 'Menyimpan…' : 'Simpan voucher'}
        </button>
      </form>
      <div className="flex flex-col gap-4">
        {vouchers.length === 0 && <p className={EMPTY}>Belum ada voucher.</p>}
        {vouchers.map((v) => (
          <div key={v.code} className={`${CARD} flex items-center justify-between gap-3 text-sm`}>
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-poppins text-base font-semibold text-gray-900">
                {v.code}
                {!v.is_active && <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-jakarta text-xs font-semibold text-gray-600">Nonaktif</span>}
              </p>
              <p className="mt-0.5 text-gray-700">
                {v.type === 'percent' ? `${v.value}%` : formatRupiah(v.value)}
                {v.max_discount && ` (maks. ${formatRupiah(v.max_discount)})`}
                {v.min_subtotal > 0 && ` · min. ${formatRupiah(v.min_subtotal)}`}
              </p>
              <p className="text-xs text-gray-500">
                Terpakai {v.used_count}{v.quota ? ` dari ${v.quota}` : ''}
                {v.starts_at && ` · mulai ${formatDate(v.starts_at)}`}
                {v.ends_at && ` · sampai ${formatDate(v.ends_at)}`}
              </p>
            </div>
            <button type="button" onClick={() => toggle(v)} className={`${SECONDARY} shrink-0`}>{v.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Pesanan + laporan. Dipakai admin (semua kos + voucher) dan pemilik (kos sendiri). */
export default function ManageOrders({ isAdmin = false }) {
  const [tab, setTab] = useState('orders');
  const tabs = [['orders', 'Pesanan'], ['report', 'Laporan'], ...(isAdmin ? [['payouts', 'Pencairan'], ['vouchers', 'Voucher']] : [])];

  return (
    <div className="font-jakarta text-gray-900">
      <h1 className="font-poppins text-3xl font-bold tracking-tight md:text-4xl">Kelola pesanan</h1>
      <p className="mt-2 text-gray-700">Pantau pesanan dan laporan penjualan{isAdmin ? ', pencairan dana, serta voucher' : ''}.</p>
      <div role="tablist" aria-label="Bagian kelola pesanan" className="mt-8 mb-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-blue-100 bg-white p-1">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            onClick={() => setTab(key)}
            aria-selected={tab === key}
            className={`min-h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors cursor-pointer ${ring} ${tab === key ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-blue-50'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'orders' && <OrdersTab isAdmin={isAdmin} />}
      {tab === 'report' && <ReportTab />}
      {tab === 'payouts' && <PayoutTab />}
      {tab === 'vouchers' && <VoucherTab />}
    </div>
  );
}
