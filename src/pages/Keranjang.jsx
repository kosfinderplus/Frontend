import { useCallback, useEffect, useRef, useState } from 'react';
import RentPicker from '../components/RentPicker';
import ConfirmDialog from '../components/ConfirmDialog';
import SiteHeader from '../components/SiteHeader';
import Checkout from './Checkout';
import LogoLoader from '../components/LogoLoader';
import OrderList from '../components/OrderList';
import { orderApi } from '../lib/orderApi';
import {
  cartApi,
  formatRupiah,
  formatDate,
  isStartDateOk,
} from '../lib/cartApi';

const PLACEHOLDER_IMG = 'https://placehold.co/600x400?text=KosFinder';
const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

// ─── Dialog ubah sewa (native <dialog>: fokus terkurung, Escape menutup, fokus kembali ke tombol Ubah) ──
function EditRentDialog({ item, onSave, onApply, onClose }) {
  const ref = useRef(null);
  const [startDate, setStartDate] = useState(isStartDateOk(item.start_date) ? item.start_date : '');
  const [duration, setDuration] = useState(item.duration_months);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { ref.current?.showModal(); }, []);

  const unchanged = startDate === item.start_date && duration === item.duration_months;
  const price = Number(item.price_per_month) || 0;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onApply(await onSave(item.id, { startDate, durationMonths: duration }));
      ref.current?.close();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current && !saving) ref.current.close(); }}
      aria-labelledby={`ubah-${item.id}`}
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-[28px] p-0 shadow-2xl backdrop:bg-gray-900/40 backdrop:backdrop-blur-sm font-jakarta text-gray-900"
    >
      <form onSubmit={submit} className="p-5 sm:p-6 flex flex-col gap-6">
        <div className="flex items-start gap-4">
          <img src={item.image_url || PLACEHOLDER_IMG} alt="" className="w-14 h-14 rounded-2xl object-cover bg-blue-100 shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 id={`ubah-${item.id}`} className="font-poppins text-lg font-bold truncate">Ubah sewa</h2>
            <p className="text-sm text-gray-500 truncate">{item.kos_name}, {item.room_type_name}</p>
          </div>
          <button type="button" onClick={() => ref.current.close()} disabled={saving} aria-label="Tutup" className={`w-10 h-10 -mr-1 -mt-1 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors shrink-0 cursor-pointer ${ring}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <RentPicker startDate={startDate} onStartDate={setStartDate} duration={duration} onDuration={setDuration} idPrefix={`ubah-${item.id}`} />

        <div className="flex justify-between items-baseline gap-3 rounded-2xl bg-blue-50 p-4 text-sm">
          <span className="font-semibold">Total <span className="font-normal text-gray-500">({formatRupiah(price)} × {duration})</span></span>
          <span className="text-xl font-bold text-blue-600">{formatRupiah(price * duration)}</span>
        </div>

        {!startDate && <p className="text-sm text-amber-800 -mt-3">Tanggal mulai sebelumnya sudah lewat. Pilih tanggal baru.</p>}
        {error && <p className="text-sm text-red-600 font-medium -mt-3" role="alert">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3">
          <button type="button" onClick={() => ref.current.close()} disabled={saving} className={`sm:flex-1 min-h-12 rounded-full text-gray-700 font-semibold hover:bg-gray-100 transition-colors cursor-pointer ${ring}`}>
            Batal
          </button>
          <button type="submit" disabled={saving || !startDate || unchanged} className={`sm:flex-1 min-h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${ring}`}>
            {saving ? 'Menyimpan…' : 'Simpan perubahan'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

// ─── Satu item keranjang (hanya tampilan; ubah lewat dialog) ─────────────────
function CartItemCard({ item, selected, onSelect, onSave, onApply, onRemove, onOpenDetail }) {
  const [editing, setEditing] = useState(false);
  const [acking, setAcking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState(null);

  const priceDiff = item.price_per_month - item.agreed_price;
  const dateOk = isStartDateOk(item.start_date);

  const acceptPrice = async () => {
    setAcking(true);
    setError(null);
    try {
      onApply(await onSave(item.id, { agreedPrice: item.price_per_month }));
    } catch (e) {
      setError(e.message);
    } finally {
      setAcking(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    setError(null);
    try {
      await onRemove(item.id);
    } catch (e) {
      setError(e.message);
      setRemoving(false);
      setConfirmRemove(false);
    }
  };

  const textBtn = `min-h-10 px-3 rounded-full text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 ${ring}`;

  return (
    <article className={`bg-white border rounded-3xl p-3 sm:p-4 transition-[border-color,opacity] ${removing ? 'opacity-50' : ''} ${
      !item.is_available ? 'border-red-200' : selected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-gray-200'}`}>
      <div className="flex gap-3 sm:gap-4">
        {/* Pilih untuk checkout */}
        <label className={`flex items-center shrink-0 pl-1 ${item.is_available ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
          <input
            type="radio"
            name="checkout-item"
            checked={selected}
            disabled={!item.is_available}
            onChange={() => onSelect(item.id)}
            aria-label={`Pilih ${item.kos_name} untuk checkout`}
            className="w-5 h-5 accent-blue-600 cursor-pointer disabled:cursor-not-allowed"
          />
        </label>

        <button type="button" onClick={() => onOpenDetail(item.kos_id)} className={`relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl overflow-hidden bg-blue-100 cursor-pointer ${ring}`} aria-label={`Buka ${item.kos_name}`}>
          <img src={item.image_url || PLACEHOLDER_IMG} alt="" className={`w-full h-full object-cover ${item.is_available ? '' : 'grayscale opacity-70'}`} />
        </button>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-gray-900 truncate">{item.kos_name}</h3>
              <p className="text-sm text-gray-500 truncate">{item.room_type_name}, {item.city}</p>
            </div>
            <p className="shrink-0 font-bold text-blue-600">{formatRupiah(item.subtotal)}</p>
          </div>

          <p className="mt-2 text-sm text-gray-700">
            {formatDate(item.start_date)} – {formatDate(item.end_date)}
            <span className="text-gray-500"> ({item.duration_months} bulan)</span>
          </p>

          <div className="mt-auto pt-2 flex items-center justify-end gap-1 -mr-1">
            {confirmRemove ? (
              <>
                <span className="text-sm text-gray-600 mr-1">Hapus dari keranjang?</span>
                <button onClick={() => setConfirmRemove(false)} disabled={removing} className={`${textBtn} text-gray-600 hover:bg-gray-100`}>Simpan</button>
                <button onClick={remove} disabled={removing} className={`${textBtn} text-white bg-red-600 hover:bg-red-700`}>
                  {removing ? 'Menghapus…' : 'Hapus'}
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setConfirmRemove(true)} className={`${textBtn} text-gray-500 hover:text-red-600 hover:bg-red-50`}>Hapus</button>
                <button onClick={() => setEditing(true)} disabled={!item.is_available} className={`${textBtn} text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1.5`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></svg>
                  Ubah
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Pemberitahuan yang butuh tindakan; hanya muncul kalau perlu */}
      {item.is_available && priceDiff !== 0 && (
        <div role="alert" className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-sm ${priceDiff > 0 ? 'bg-amber-50 text-amber-900' : 'bg-green-50 text-green-900'}`}>
          <p>Harga {priceDiff > 0 ? 'naik' : 'turun'} jadi <b>{formatRupiah(item.price_per_month)}</b>/bulan (sebelumnya {formatRupiah(item.agreed_price)}).</p>
          <button type="button" onClick={acceptPrice} disabled={acking || removing} className={`${textBtn} font-semibold underline underline-offset-4 -mr-2`}>
            {acking ? 'Menyimpan…' : priceDiff > 0 ? 'Setuju harga baru' : 'Oke'}
          </button>
        </div>
      )}
      {item.is_available && !dateOk && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-red-50 px-4 py-2.5 text-sm text-red-800">
          <p>Tanggal mulai sudah lewat atau terlalu jauh.</p>
          <button type="button" onClick={() => setEditing(true)} className={`${textBtn} underline underline-offset-4 -mr-2`}>Pilih tanggal</button>
        </div>
      )}
      {!item.is_available && (
        <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2.5 text-sm text-red-800">Kamar sedang penuh atau kos tidak aktif. Hapus, atau tunggu sampai tersedia lagi.</p>
      )}
      {error && <p className="mt-3 text-sm text-red-600 font-medium" role="alert">{error}</p>}

      {editing && <EditRentDialog item={item} onSave={onSave} onApply={onApply} onClose={() => setEditing(false)} />}
    </article>
  );
}

// ─── Halaman Keranjang ───────────────────────────────────────────────────────
export default function Keranjang({ onNavigate, onNavigateDetail, initialTab = 'keranjang' }) {
  const [tab, setTab] = useState(initialTab); // 'keranjang' | 'pesanan'
  const [orderCount, setOrderCount] = useState(null);
  const [cart, setCart] = useState(null);       // { items, summary }
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [notice, setNotice] = useState(null); // alasan checkout dikembalikan ke keranjang

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      setCart(await cartApi.get());
    } catch (e) {
      setLoadError(e.status === 401 ? 'SESSION_EXPIRED' : e.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  // Jumlah pesanan untuk label tab; dimuat sekali di latar
  useEffect(() => {
    let alive = true;
    orderApi.list().then((list) => { if (alive) setOrderCount(list.length); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const handleSave = (id, changes) => cartApi.update(id, changes);

  // Ganti item dengan versi dari server (subtotal & end_date dihitung backend),
  // lalu hitung ulang total dari subtotal tersebut.
  const handleApply = (updated) => {
    setCart((prev) => {
      const items = prev.items.map((it) => (it.id === updated.id ? updated : it));
      return {
        items,
        summary: {
          ...prev.summary,
          // Sama dengan backend: kos yang tidak tersedia tidak ikut dijumlahkan
          total_price: items.filter((it) => it.is_available).reduce((sum, it) => sum + it.subtotal, 0),
          all_available: items.every((it) => it.is_available),
        },
      };
    });
  };

  const handleRemove = async (id) => setCart(await cartApi.remove(id));

  const handleClear = async () => {
    setClearing(true);
    try {
      setCart(await cartApi.clear());
    } catch (e) {
      setLoadError(e.message);
    } finally {
      setClearing(false);
      setConfirmClear(false);
    }
  };

  const items = cart?.items ?? [];
  // Satu pesanan = satu kos; bawaannya kos pertama yang masih tersedia
  const available = items.filter((it) => it.is_available);
  const selected = available.find((it) => it.id === selectedId) ?? available[0];
  // Harga yang naik harus disetujui dulu; backend memeriksa hal yang sama
  const blocker = !selected ? null
    : selected.price_per_month > selected.agreed_price ? 'Harga kos ini naik. Setujui harga barunya dulu.'
    : !isStartDateOk(selected.start_date) ? 'Tanggal mulai sudah lewat. Tekan Ubah untuk memilih tanggal baru.' : null;

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta flex flex-col">
      <SiteHeader active="keranjang" onNavigate={onNavigate} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 mt-8 mb-20">
        <h1 className="font-poppins text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">{checkingOut ? 'Checkout' : 'Sewa saya'}</h1>

        {/* Tab: keranjang (belum dibayar) dan pesanan (sudah checkout) */}
        {!checkingOut && (
          <div role="tablist" aria-label="Keranjang dan pesanan" className="mt-5 mb-6 inline-flex w-full sm:w-auto gap-1 p-1 rounded-full bg-white border border-gray-200"
            onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const next = tab === 'keranjang' ? 'pesanan' : 'keranjang'; setTab(next); document.getElementById(`tab-${next}`)?.focus(); } }}>
            {[
              { key: 'keranjang', label: 'Keranjang', count: cart ? items.length : null,
                icon: <><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.7 12.4a2 2 0 002 1.6h8.6a2 2 0 002-1.6L22 7H6" /></> },
              { key: 'pesanan', label: 'Pesanan saya', count: orderCount,
                icon: <><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="M9 12h6M9 16h4" /></> },
            ].map((t) => {
              const on = tab === t.key;
              return (
                <button
                  key={t.key}
                  id={`tab-${t.key}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={`panel-${t.key}`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setTab(t.key)}
                  className={`flex-1 sm:flex-none min-h-11 pl-4 ${t.count > 0 ? 'pr-2.5' : 'pr-4'} rounded-full flex items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${on ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900 hover:bg-blue-50'}`}
                >
                  <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">{t.icon}</svg>
                  {t.label}
                  {t.count > 0 && (
                    <span className={`min-w-6 h-6 px-1.5 rounded-full text-xs font-bold flex items-center justify-center ${on ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>{t.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {checkingOut && <div className="mb-6" />}

        {tab === 'pesanan' && !checkingOut && (
          <div id="panel-pesanan" role="tabpanel" aria-labelledby="tab-pesanan">
            <OrderList onNavigate={onNavigate} onNavigateDetail={onNavigateDetail} onLoaded={(list) => setOrderCount(list.length)} />
          </div>
        )}

        {(tab === 'keranjang' || checkingOut) && (
        <div id="panel-keranjang" role="tabpanel" aria-labelledby="tab-keranjang">

        {isLoading && (
          <LogoLoader label="Memuat keranjang..." />
        )}

        {!isLoading && loadError === 'SESSION_EXPIRED' && (
          <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
            <p className="text-gray-700 font-bold text-sm mb-2">Sesi login sudah habis</p>
            <p className="text-gray-400 text-xs mb-5">Silakan masuk kembali untuk melihat keranjang.</p>
            <button onClick={() => onNavigate('login')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors">
              Masuk Sekarang
            </button>
          </div>
        )}

        {!isLoading && loadError && loadError !== 'SESSION_EXPIRED' && (
          <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
            <p className="text-gray-700 font-bold text-sm mb-2">Gagal memuat keranjang</p>
            <p className="text-gray-400 text-xs mb-5 leading-relaxed">{loadError}</p>
            <button onClick={load} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors">
              Coba Lagi
            </button>
          </div>
        )}

        {!isLoading && !loadError && items.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-3xl flex flex-col items-center text-center py-16 px-6">
            <span className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.7 12.4a2 2 0 002 1.6h8.6a2 2 0 002-1.6L22 7H6" /></svg>
            </span>
            <p className="mt-4 font-poppins text-lg font-semibold text-gray-900">Keranjang masih kosong</p>
            <p className="text-sm text-gray-500 mt-1 mb-6 max-w-sm">Buka halaman kos, pilih tipe kamar, lalu tekan “Tambah ke keranjang”.</p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button onClick={() => onNavigate('search')} className={`min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-7 rounded-full font-semibold text-sm transition-colors cursor-pointer ${ring}`}>
                Cari kos
              </button>
              {orderCount > 0 && (
                <button onClick={() => setTab('pesanan')} className={`min-h-11 border border-gray-300 hover:border-blue-600 hover:text-blue-700 text-gray-800 px-6 rounded-full font-semibold text-sm transition-colors cursor-pointer ${ring}`}>
                  Lihat {orderCount} pesanan
                </button>
              )}
            </div>
          </div>
        )}

        {checkingOut && selected && (
          <Checkout item={selected} onNavigate={onNavigate} onBack={(message) => { setCheckingOut(false); setNotice(message ?? null); load(); }} />
        )}

        {!isLoading && !loadError && items.length > 0 && !checkingOut && (
          <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
            {/* Daftar item */}
            <div className="flex flex-col gap-3">
              {items.length > 1 && <p className="text-sm text-gray-600 px-1">Satu pesanan untuk satu kos. Pilih kos yang mau di-checkout.</p>}
              {items.map((item) => (
                <CartItemCard
                  key={item.id}
                  item={item}
                  selected={item.id === selected?.id}
                  onSelect={setSelectedId}
                  onSave={handleSave}
                  onApply={handleApply}
                  onRemove={handleRemove}
                  onOpenDetail={onNavigateDetail}
                />
              ))}
            </div>

            {/* Ringkasan */}
            <aside className="bg-white border border-gray-200 rounded-3xl p-5 md:p-6 lg:sticky lg:top-28">
              <h2 className="font-poppins text-lg font-bold mb-4">Ringkasan</h2>
              {selected ? (
                <dl className="text-sm divide-y divide-gray-100 border-y border-gray-100">
                  <div className="py-3">
                    <dt className="sr-only">Kos</dt>
                    <dd className="font-medium text-gray-900">{selected.kos_name}</dd>
                    <dd className="text-gray-500">{selected.room_type_name}</dd>
                  </div>
                  <div className="flex justify-between gap-3 py-3">
                    <dt className="text-gray-500">Harga</dt>
                    <dd className="text-right">{formatRupiah(selected.price_per_month)} × {selected.duration_months} bulan</dd>
                  </div>
                  <div className="flex justify-between items-baseline gap-3 py-3">
                    <dt className="font-semibold text-gray-900">Harga sewa</dt>
                    <dd className="text-xl font-bold text-blue-600">{formatRupiah(selected.subtotal)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-red-800 bg-red-50 rounded-2xl px-4 py-3">Semua kos di keranjang sedang tidak tersedia.</p>
              )}
              {(blocker || notice) && <p role="alert" className="mt-4 text-sm text-amber-900 bg-amber-50 rounded-2xl px-4 py-3">{blocker || notice}</p>}
              <button
                type="button"
                disabled={!selected || !!blocker}
                onClick={() => { setNotice(null); setCheckingOut(true); }}
                className={`mt-5 w-full min-h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${ring}`}
              >
                Lanjut ke checkout
              </button>

              <div className="mt-3 text-center">
                <button onClick={() => setConfirmClear(true)} className={`min-h-10 px-3 rounded-full text-sm font-medium text-gray-500 hover:text-red-600 cursor-pointer ${ring}`}>
                  Kosongkan keranjang
                </button>
              </div>
              {confirmClear && (
                <ConfirmDialog
                  title="Kosongkan keranjang?"
                  message={`${items.length} kos akan dihapus dari keranjang. Kamu perlu menambahkannya lagi dari halaman kos.`}
                  confirmLabel="Kosongkan"
                  busy={clearing}
                  onConfirm={handleClear}
                  onClose={() => setConfirmClear(false)}
                />
              )}
            </aside>
          </div>
        )}
        </div>
        )}
      </main>
    </div>
  );
}
