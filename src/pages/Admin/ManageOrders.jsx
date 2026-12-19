import { useCallback, useEffect, useState } from 'react';
import RequiredMark from '../../components/RequiredMark';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatRupiah } from '../../lib/cartApi';
import { formatDateTime, isVerifying, manageApi, ORDER_STATUS, paymentLabel } from '../../lib/orderApi';

const INPUT = 'border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white';

/** Aksi yang berlaku untuk status pesanan saat ini. Backend tetap memeriksa ulang semuanya. */
function actionsFor(order, isAdmin) {
  const onsite = order.payment_method === 'onsite';
  const list = [];
  if (order.can_confirm_payment && isAdmin) {
    list.push({ key: 'confirm_payment', label: 'Uang sudah masuk' });
    if (isVerifying(order)) list.push({ key: 'reject_payment', label: 'Uang tidak ada', danger: true, required: true, note: 'Alasan untuk pembeli' });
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
    waiting:  ['Dana dicairkan ke pemilik setelah penyewa check-in.', 'text-gray-500'],
    ready:    [`Dana ${formatRupiah(order.subtotal)} siap dicairkan admin ke rekening pemilik.`, 'text-blue-700'],
    paid_out: [`Dana ${formatRupiah(order.subtotal)} dicairkan ${formatDateTime(order.payout_at)} · ${order.payout_ref}`, 'text-green-700'],
  }[order.payout_status];
  return text ? <p className={`text-xs font-semibold mt-2 ${text[1]}`}>{text[0]}</p> : null;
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
    <article className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="text-sm text-gray-600 min-w-0">
          <p className="font-mono font-bold text-gray-900">{order.id}</p>
          <p className="font-semibold text-gray-800">{order.kos_name}{order.room_type_name && <span className="font-normal text-gray-500"> · {order.room_type_name}</span>}</p>
          <p>{order.buyer_name}{order.buyer_phone && ` · ${order.buyer_phone}`}</p>
          <p>{formatDate(order.start_date)} – {formatDate(order.end_date)} · {order.duration_months} bulan</p>
        </div>
        <div className="text-sm sm:text-right flex flex-col items-start sm:items-end gap-1">
          <StatusBadge order={order} />
          <p className="font-black text-gray-900 text-base">{formatRupiah(order.total)}</p>
          <p className="text-xs text-gray-500">{paymentLabel(order)}{order.voucher_code && ` · ${order.voucher_code}`}</p>
        </div>
      </div>
      {isVerifying(order) && (
        <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2 mt-2">
          Pembeli mengirim bukti bayar {formatDateTime(order.payment_claimed_at)}.
          {isAdmin ? ` Cocokkan nominal ${formatRupiah(order.total)} di mutasi QRIS sebelum menyetujui.` : ' Menunggu diperiksa admin.'}
        </p>
      )}
      {order.payment_proof && (
        <a href={order.payment_proof} target="_blank" rel="noreferrer" className="block w-fit mt-2 text-xs font-semibold text-blue-600">
          {/* Foto aslinya bisa beberapa MB, jadi gambar kecil hanya untuk yang sedang diperiksa */}
          {isVerifying(order) && <img src={order.payment_proof} alt="" loading="lazy" className="w-20 h-28 object-cover rounded-lg border border-gray-200 mb-1" />}
          Lihat bukti bayar
        </a>
      )}
      {order.cancel_reason && <p className="text-xs text-gray-500 mt-2">Alasan: {order.cancel_reason}</p>}
      {order.refund_note && <p className="text-xs text-gray-500 mt-1">Catatan refund: {order.refund_note}</p>}
      <PayoutNote order={order} />
      {order.status === 'confirmed' && !order.has_started && (
        <p className="text-xs text-gray-500 mt-2">Check-in bisa dilakukan mulai {formatDate(order.start_date)}.</p>
      )}

      {pending ? (
        <form onSubmit={submit} className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-sm font-bold mb-2">{pending.label}: {order.id}?</p>
          {pending.note && (
            <input
              aria-label={pending.note}
              placeholder={pending.note}
              value={note}
              maxLength={255}
              required={pending.required}
              onChange={(e) => setNote(e.target.value)}
              className={`${INPUT} w-full mb-2`}
            />
          )}
          {error && <p className="text-xs text-red-600 mb-2" role="alert">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" disabled={busy} onClick={close} className="text-sm font-semibold text-gray-600 px-4 py-2">Kembali</button>
            <button disabled={busy} className={`text-sm font-bold text-white rounded-xl px-4 py-2 disabled:opacity-60 ${pending.danger ? 'bg-red-600' : 'bg-blue-600'}`}>
              {busy ? 'Memproses…' : 'Ya, lanjutkan'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2 justify-end mt-3">
          {actionsFor(order, isAdmin).map((a) => (
            <button
              key={a.key}
              onClick={() => setPending(a)}
              className={`text-sm font-bold rounded-xl px-4 py-2 ${a.danger ? 'text-red-600' : 'text-white bg-blue-600 hover:bg-blue-700'}`}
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

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(query.trim()); }} className="flex flex-wrap gap-2 mb-4">
        <select aria-label="Filter status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={INPUT}>
          <option value="">Semua status</option>
          {Object.entries(ORDER_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
        </select>
        <input aria-label="Cari pesanan" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Kode, kos, pembeli, atau nominal" className={`${INPUT} flex-1 min-w-40`} />
        <button className="bg-blue-600 text-white font-bold text-sm rounded-lg px-4 py-2">Cari</button>
        <button type="button" onClick={load} className="border border-gray-200 bg-white font-semibold text-sm rounded-lg px-4 py-2">Muat ulang</button>
      </form>
      {error && <p className="text-sm text-red-600 mb-3" role="alert">{error}</p>}
      {!result && !error && <p className="text-sm text-gray-500 text-center py-12">Memuat pesanan…</p>}
      {result?.data.length === 0 && <p className="text-sm text-gray-500 text-center py-12">Tidak ada pesanan yang cocok.</p>}
      <div className="flex flex-col gap-3">
        {result?.data.map((o) => <OrderRow key={o.id} order={o} isAdmin={isAdmin} onChanged={replace} />)}
      </div>
      {result?.meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-4 mt-5 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="font-bold text-blue-600 disabled:opacity-30">Sebelumnya</button>
          <span>{result.meta.page} / {result.meta.last_page}</span>
          <button disabled={page >= result.meta.last_page} onClick={() => setPage(page + 1)} className="font-bold text-blue-600 disabled:opacity-30">Berikutnya</button>
        </div>
      )}
    </>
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
    <label className="flex flex-col gap-1">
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
      <div className="flex flex-wrap items-end gap-3 mb-4 text-xs font-semibold text-gray-600">
        {dateField('from', 'Dari')}
        {dateField('to', 'Sampai')}
      </div>
      {error && <p className="text-sm text-red-600 mb-3" role="alert">{error}</p>}
      {!report && !error && <p className="text-sm text-gray-500 text-center py-12">Memuat laporan…</p>}
      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
            {cards.map(([label, value, hint]) => (
              <div key={label} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm min-w-0">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-lg md:text-2xl font-black text-gray-900 my-1 break-words">{value}</p>
                <p className="text-[11px] text-gray-500">{hint}</p>
              </div>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <section className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm text-sm">
              <h3 className="font-extrabold mb-3">Pesanan masuk per status</h3>
              {Object.keys(report.by_status).length === 0 && <p className="text-gray-500">Belum ada pesanan.</p>}
              {Object.entries(report.by_status).map(([key, total]) => (
                <p key={key} className="flex justify-between py-1"><span>{ORDER_STATUS[key]?.label ?? key}</span><b>{total}</b></p>
              ))}
            </section>
            <section className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm text-sm">
              <h3 className="font-extrabold mb-3">Kos dengan pendapatan tertinggi</h3>
              {report.top_kos.length === 0 && <p className="text-gray-500">Belum ada penjualan.</p>}
              {report.top_kos.map((k) => (
                <p key={k.kos_id} className="flex justify-between gap-3 py-1">
                  <span className="truncate">{k.kos_name} <span className="text-gray-500">× {k.orders}</span></span>
                  <b className="shrink-0">{formatRupiah(k.revenue)}</b>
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const hasBank = !!group.bank_account_number;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Hanya pesanan yang tampil di kartu ini, supaya yang baru siap tidak ikut tertandai tanpa dicek
      await manageApi.payout(group.owner_id, group.orders.map((o) => o.id), ref.trim());
      onPaid();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <article className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm text-sm">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0">
          <p className="font-extrabold text-gray-900">{group.owner_name}</p>
          {hasBank ? (
            <p className="text-gray-700">
              <b>{group.bank_name}</b> · <span className="font-mono">{group.bank_account_number}</span> · a.n. {group.bank_account_name}
            </p>
          ) : (
            <p className="text-red-600 font-semibold">Belum ada rekening. Minta pemilik mengisinya di Profil.</p>
          )}
          {group.bank_recently_changed && (
            <p className="text-xs font-semibold text-amber-800 bg-amber-50 rounded-lg px-2 py-1 mt-1 w-fit">
              Rekening diubah {formatDateTime(group.bank_updated_at)}. Pastikan ke pemiliknya sebelum transfer.
            </p>
          )}
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-gray-500">{group.orders.length} pesanan</p>
          <p className="text-xl font-black text-gray-900">{formatRupiah(group.total)}</p>
        </div>
      </div>

      <ul className="mt-3 divide-y divide-gray-100 border-t border-gray-100">
        {group.orders.map((o) => (
          <li key={o.id} className="flex justify-between gap-3 py-1.5">
            <span className="min-w-0 truncate">
              <span className="font-mono font-bold">{o.id}</span> · {o.kos_name}{o.room_type_name && ` · ${o.room_type_name}`} · {o.buyer_name}
            </span>
            <b className="shrink-0">{formatRupiah(o.subtotal)}</b>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="flex flex-wrap gap-2 mt-3">
        <label className="flex-1 min-w-48 flex flex-col gap-1 text-xs font-semibold text-gray-600">
          <span>Nomor / catatan transfer<RequiredMark /></span>
          <input value={ref} onChange={(e) => setRef(e.target.value)} required maxLength={100} disabled={!hasBank}
            placeholder="Contoh: TRF 20261219 BCA" className={INPUT} />
        </label>
        <button disabled={!hasBank || busy || !ref.trim()}
          className="self-end text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl px-4 py-2 disabled:opacity-50">
          {busy ? 'Menyimpan…' : 'Tandai sudah dicairkan'}
        </button>
      </form>
      {error && <p className="text-xs text-red-600 mt-2" role="alert">{error}</p>}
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

  if (error) return <p className="text-sm text-red-600" role="alert">{error}</p>;
  if (!data) return <p className="text-sm text-gray-500 text-center py-12">Memuat pencairan…</p>;

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="font-extrabold text-gray-900 mb-1">Siap dicairkan</h2>
        <p className="text-xs text-gray-500 mb-3">
          Pesanan QRIS yang penyewanya sudah check-in. Transfer harga sewa (sebelum voucher) ke rekening pemilik, lalu tandai di sini.
        </p>
        {data.ready.length === 0 && <p className="text-sm text-gray-500 bg-white border border-gray-200 rounded-2xl p-6 text-center">Tidak ada dana yang perlu dicairkan.</p>}
        <div className="flex flex-col gap-3">
          {data.ready.map((g) => <PayoutCard key={g.owner_id} group={g} onPaid={load} />)}
        </div>
      </section>

      <section>
        <h2 className="font-extrabold text-gray-900 mb-3">Riwayat pencairan</h2>
        {data.history.length === 0 && <p className="text-sm text-gray-500">Belum ada pencairan.</p>}
        {data.history.map((h) => (
          <p key={`${h.payout_at}-${h.payout_ref}-${h.owner_name}`} className="flex flex-wrap justify-between gap-2 py-2 border-b border-gray-100 text-sm">
            <span>{formatDateTime(h.payout_at)} · <b>{h.owner_name}</b> · {h.orders_count} pesanan · <span className="text-gray-500">{h.payout_ref}</span></span>
            <b>{formatRupiah(h.total)}</b>
          </p>
        ))}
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
    <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600 min-w-0">
      {label}
      <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${INPUT} w-full`} {...props} />
    </label>
  );
  const number = { type: 'number', min: 1 };
  const isPercent = form.type === 'percent';

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-4 items-start">
      <form onSubmit={create} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm grid grid-cols-2 gap-3">
        <h3 className="col-span-2 font-extrabold">Buat voucher</h3>
        {field('code', <span>Kode<RequiredMark /></span>, { required: true, maxLength: 20 })}
        <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600">
          <span>Tipe<RequiredMark /></span>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={INPUT}>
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
        {error && <p className="col-span-2 text-xs text-red-600" role="alert">{error}</p>}
        <button disabled={busy} className="col-span-2 bg-blue-600 text-white font-bold text-sm rounded-xl py-2.5 disabled:opacity-60">
          {busy ? 'Menyimpan…' : 'Simpan voucher'}
        </button>
      </form>
      <div className="flex flex-col gap-3">
        {vouchers.length === 0 && <p className="text-sm text-gray-500 text-center py-12">Belum ada voucher.</p>}
        {vouchers.map((v) => (
          <div key={v.code} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm flex justify-between items-center gap-3 text-sm">
            <div className="min-w-0">
              <p className="font-mono font-bold">{v.code}{!v.is_active && <span className="font-sans font-semibold text-xs text-gray-500"> · nonaktif</span>}</p>
              <p className="text-gray-600">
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
            <button onClick={() => toggle(v)} className="shrink-0 text-sm font-bold text-blue-600">{v.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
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
    <div>
      <h1 className="text-2xl font-extrabold text-gray-900 mb-4">Kelola Pesanan</h1>
      <div className="flex flex-wrap gap-2 mb-5">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            aria-pressed={tab === key}
            className={`text-sm font-bold rounded-full px-4 py-2 border ${tab === key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200'}`}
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
