import { useCallback, useEffect, useRef, useState } from 'react';
import RequiredMark from '../components/RequiredMark';
import SiteHeader from '../components/SiteHeader';
import Checkout from './Checkout';
import {
  cartApi,
  formatRupiah,
  formatDate,
  todayISO,
  CART_MIN_MONTHS,
  CART_MAX_MONTHS,
  MAX_START_DAYS,
  isStartDateOk,
} from '../lib/cartApi';

const DURATION_OPTIONS = Array.from(
  { length: CART_MAX_MONTHS - CART_MIN_MONTHS + 1 },
  (_, i) => CART_MIN_MONTHS + i,
);

const PLACEHOLDER_IMG = 'https://placehold.co/600x400?text=KosFinder';

// ─── Satu baris item keranjang ───────────────────────────────────────────────
function CartItemCard({ item, selected, onSelect, onSave, onApply, onRemove, onOpenDetail }) {
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState(null);
  // Tanggal yang sedang diketik; dikirim ke server setelah 600 ms tanpa perubahan
  const [draftDate, setDraftDate] = useState(item.start_date);
  const dateTimer = useRef(null);
  // Nomor permintaan terakhir: respons dari permintaan lama diabaikan
  const seqRef = useRef(0);

  useEffect(() => () => clearTimeout(dateTimer.current), []);

  const save = async (changes) => {
    const seq = ++seqRef.current;
    setSaving(true);
    setError(null);
    try {
      const updated = await onSave(item.id, changes);
      if (seq === seqRef.current) onApply(updated);
    } catch (e) {
      if (seq === seqRef.current) {
        setError(e.message);
        setDraftDate(item.start_date); // kembalikan ke nilai yang tersimpan
      }
    } finally {
      if (seq === seqRef.current) setSaving(false);
    }
  };

  const handleDateChange = (value) => {
    setDraftDate(value);
    clearTimeout(dateTimer.current);
    if (value) dateTimer.current = setTimeout(() => save({ startDate: value }), 600);
  };

  const priceDiff = item.price_per_month - item.agreed_price;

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

  return (
    <div className={`bg-white border rounded-2xl p-4 md:p-5 shadow-sm flex flex-col sm:flex-row gap-4 transition-opacity ${
      removing ? 'opacity-50' : ''} ${!item.is_available ? 'border-red-200' : selected ? 'border-blue-600' : 'border-gray-200'}`}>

      <input
        type="radio"
        name="checkout-item"
        checked={selected}
        disabled={!item.is_available}
        onChange={() => onSelect(item.id)}
        aria-label={`Pilih ${item.kos_name} untuk checkout`}
        className="w-5 h-5 shrink-0 sm:self-center accent-blue-600"
      />

      {/* Foto */}
      <button
        type="button"
        onClick={() => onOpenDetail(item.kos_id)}
        className="relative w-full sm:w-40 h-36 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-gray-100"
      >
        <img src={item.image_url || PLACEHOLDER_IMG} alt={item.kos_name} className="w-full h-full object-cover" />
        {!item.is_available && (
          <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
            <span className="bg-red-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">Tidak tersedia</span>
          </span>
        )}
      </button>

      {/* Info + kontrol */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenDetail(item.kos_id)}
              className="font-bold text-gray-900 text-base leading-tight hover:text-blue-600 text-left truncate block max-w-full"
            >
              {item.kos_name}
            </button>
            <p className="text-sm font-semibold text-gray-700 mt-0.5 truncate">{item.room_type_name}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500">
              <span className="border border-blue-400 text-blue-600 px-2 py-0.5 rounded-full text-[10px] font-semibold">{item.gender_type}</span>
              <span className="truncate">{item.city}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1.5">
              <span className="text-blue-600 font-extrabold text-sm">{formatRupiah(item.price_per_month)}</span> / bulan
            </p>
          </div>

          {/* Hapus (dengan konfirmasi) */}
          {confirmRemove ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={() => setConfirmRemove(false)} disabled={removing} className="text-xs font-semibold text-gray-500 px-2.5 py-1 rounded-full hover:bg-gray-100">
                Batal
              </button>
              <button onClick={remove} disabled={removing} className="text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-3 py-1 rounded-full disabled:opacity-60">
                {removing ? 'Menghapus…' : 'Hapus'}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmRemove(true)}
              title="Hapus dari keranjang"
              aria-label={`Hapus ${item.kos_name} dari keranjang`}
              className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-gray-500">Mulai sewa<RequiredMark /></span>
            <input
              type="date"
              value={draftDate}
              min={todayISO()}
              max={todayISO(MAX_START_DAYS)}
              disabled={removing}
              onChange={(e) => handleDateChange(e.target.value)}
              className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-gray-500">Durasi<RequiredMark /></span>
            <select
              value={item.duration_months}
              disabled={removing}
              onChange={(e) => save({ durationMonths: Number(e.target.value) })}
              className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
            >
              {DURATION_OPTIONS.map((m) => <option key={m} value={m}>{m} bulan</option>)}
            </select>
          </label>
        </div>

        {priceDiff !== 0 && (
          <div
            role="alert"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
              priceDiff > 0 ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-green-50 border-green-300 text-green-900'}`}
          >
            <p>
              <b>Harga {priceDiff > 0 ? 'naik' : 'turun'} {formatRupiah(Math.abs(priceDiff))}.</b>{' '}
              Dari {formatRupiah(item.agreed_price)} menjadi {formatRupiah(item.price_per_month)} per bulan.
            </p>
            <button
              type="button"
              disabled={saving || removing}
              onClick={() => save({ agreedPrice: item.price_per_month })}
              className="font-bold underline disabled:opacity-50"
            >
              {priceDiff > 0 ? 'Setuju harga baru' : 'Mengerti'}
            </button>
          </div>
        )}

        {!isStartDateOk(item.start_date) && (
          <p className="text-xs text-red-600 font-medium">Pilih tanggal mulai dari hari ini sampai {MAX_START_DAYS} hari ke depan.</p>
        )}

        <div className="flex flex-wrap items-end justify-between gap-2 pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            {formatDate(item.start_date)} – {formatDate(item.end_date)}
            {saving && <span className="ml-2 text-blue-500 font-semibold">Menyimpan…</span>}
          </p>
          <p className="text-sm text-gray-500">
            Subtotal <span className="font-extrabold text-gray-900 text-base ml-1">{formatRupiah(item.subtotal)}</span>
          </p>
        </div>

        {error && <p className="text-xs text-red-500 font-medium" role="alert">{error}</p>}
        {!item.is_available && !error && (
          <p className="text-xs text-red-500 font-medium">Kamar di kos ini sedang penuh atau kos tidak aktif. Hapus atau tunggu kamar tersedia.</p>
        )}
      </div>
    </div>
  );
}

// ─── Halaman Keranjang ───────────────────────────────────────────────────────
export default function Keranjang({ onNavigate, onNavigateDetail }) {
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
    : selected.price_per_month > selected.agreed_price ? 'Harga kos ini naik. Setujui harga barunya di daftar dulu.'
    : !isStartDateOk(selected.start_date) ? 'Perbaiki tanggal mulai sewanya dulu.' : null;

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col font-sans">
      <SiteHeader active="keranjang" onNavigate={onNavigate} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 mt-8 mb-20">
        <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-6 tracking-tight">{checkingOut ? 'Checkout' : 'Keranjang'}</h1>

        {isLoading && (
          <div className="flex items-center justify-center py-24 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            <span className="text-gray-500 font-medium text-sm">Memuat keranjang…</span>
          </div>
        )}

        {!isLoading && loadError === 'SESSION_EXPIRED' && (
          <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
            <p className="text-gray-700 font-bold text-sm mb-2">Sesi login sudah habis</p>
            <p className="text-gray-400 text-xs mb-5">Silakan masuk kembali untuk melihat keranjang.</p>
            <button onClick={() => onNavigate('login')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Masuk Sekarang
            </button>
          </div>
        )}

        {!isLoading && loadError && loadError !== 'SESSION_EXPIRED' && (
          <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
            <p className="text-gray-700 font-bold text-sm mb-2">Gagal memuat keranjang</p>
            <p className="text-gray-400 text-xs mb-5 leading-relaxed">{loadError}</p>
            <button onClick={load} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Coba Lagi
            </button>
          </div>
        )}

        {!isLoading && !loadError && items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-gray-700 font-bold text-base mb-1">Keranjang masih kosong</p>
            <p className="text-gray-400 text-xs mb-6">Buka detail kos lalu tekan “Keranjang” untuk menyimpannya di sini</p>
            <button onClick={() => onNavigate('search')} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Mulai Cari Kos
            </button>
          </div>
        )}

        {checkingOut && selected && (
          <Checkout item={selected} onNavigate={onNavigate} onBack={(message) => { setCheckingOut(false); setNotice(message ?? null); load(); }} />
        )}

        {!isLoading && !loadError && items.length > 0 && !checkingOut && (
          <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
            {/* Daftar item */}
            <div className="flex flex-col gap-4">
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
            <aside className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm lg:sticky lg:top-28">
              <h2 className="font-extrabold text-gray-900 text-lg mb-4">Ringkasan</h2>
              {selected ? (
                <>
                  <p className="text-sm text-gray-600 mb-3">{selected.kos_name} · {selected.room_type_name} <span className="text-gray-500">× {selected.duration_months} bln</span></p>
                  <div className="flex justify-between items-baseline border-t border-gray-100 pt-3 mb-4">
                    <span className="text-sm text-gray-500">Total</span>
                    <span className="text-xl font-black text-blue-600">{formatRupiah(selected.subtotal)}</span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">Semua kos di keranjang sedang tidak tersedia.</p>
              )}
              {(blocker || notice) && <p role="alert" className="text-xs text-amber-900 bg-amber-50 rounded-lg px-3 py-2 mb-3">{blocker || notice}</p>}
              <button
                type="button"
                disabled={!selected || !!blocker}
                onClick={() => { setNotice(null); setCheckingOut(true); }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Lanjut ke Checkout
              </button>
              {items.length > 1 && <p className="text-[11px] text-gray-500 text-center mt-2">Satu pesanan untuk satu kos. Pilih kosnya di daftar.</p>}

              <div className="mt-4 pt-4 border-t border-gray-100 text-center">
                {confirmClear ? (
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xs text-gray-500">Kosongkan semua?</span>
                    <button onClick={() => setConfirmClear(false)} disabled={clearing} className="text-xs font-semibold text-gray-500 px-2.5 py-1 rounded-full hover:bg-gray-100">Batal</button>
                    <button onClick={handleClear} disabled={clearing} className="text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-3 py-1 rounded-full disabled:opacity-60">
                      {clearing ? 'Menghapus…' : 'Ya, kosongkan'}
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmClear(true)} className="text-xs font-semibold text-red-500 hover:text-red-600">
                    Kosongkan keranjang
                  </button>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
