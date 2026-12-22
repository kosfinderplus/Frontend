import { useState, useEffect } from 'react';
import SiteHeader from '../components/SiteHeader';
import LogoLoader from '../components/LogoLoader';
import KosCard from '../components/KosCard';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export default function UserWishlist({ onNavigateDetail, onNavigate }) {

  // ── Auth state (identik dengan Home) ──────────────────────────────────
  const [isLoggedIn, setIsLoggedIn] = useState(false);


  // ── Wishlist data ──────────────────────────────────────────────────────
  const [wishlistItems, setWishlistItems] = useState([]);
  const [isLoading,     setIsLoading]     = useState(true);
  const [error,         setError]         = useState(null);
  const [removingId,    setRemovingId]    = useState(null);

  // ── Mount: cek login + fetch wishlist ─────────────────────────────────
  useEffect(() => {
    const token   = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      try {
        setIsLoggedIn(true);
        JSON.parse(userStr);
      } catch { /* JSON malformed */ }
    }

    if (!token) {
      setIsLoading(false);
      return;
    }

    fetch(`${API_BASE}/kos/wishlist`, {
      headers: {
        'Accept':        'application/json',
        'Authorization': `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP_${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setWishlistItems(data.data || []);
        } else {
          setError(data.message || 'Gagal memuat data wishlist.');
        }
        setIsLoading(false);
      })
      .catch((err) => {
        const msg = err.message || '';
        if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
          setError('Tidak dapat terhubung ke server. Pastikan backend Laravel sudah berjalan (php artisan serve).');
        } else if (msg.includes('HTTP_401')) {
          setError('Sesi login sudah habis. Silakan masuk kembali.');
        } else if (msg.includes('HTTP_404')) {
          setError('Endpoint GET /api/kos/wishlist belum ada di Laravel. Tambahkan route-nya terlebih dahulu.');
        } else {
          setError(`Gagal: ${msg}`);
        }
        setIsLoading(false);
      });
  }, []);


  // ── Hapus dari wishlist (toggle, optimistic) ──────────────────────────
  const handleRemove = async (kosId) => {
    if (removingId) return;
    const token = localStorage.getItem('token');
    setRemovingId(kosId);
    const prev = [...wishlistItems];
    setWishlistItems(items => items.filter(k => k.kos_id !== kosId));
    try {
      const res  = await fetch(`${API_BASE}/kos/wishlist`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body:    JSON.stringify({ kos_id: kosId }),
      });
      const data = await res.json();
      if (!data.success) setWishlistItems(prev);
    } catch {
      setWishlistItems(prev);
    } finally {
      setRemovingId(null);
    }
  };

  // ─────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-blue-50 font-jakarta flex flex-col">

      <SiteHeader active="wishlist" onNavigate={onNavigate} />

      {/* ════════════════════════════════════════════════════════
          KONTEN UTAMA
      ════════════════════════════════════════════════════════ */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 mt-8 mb-20">

        <h1 className="font-poppins text-3xl md:text-4xl font-bold text-gray-900 mb-8 tracking-tight">
          Wishlist Kos
        </h1>

        {/* Belum login */}
        {!isLoggedIn && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <p className="text-gray-700 font-bold text-base mb-1">Masuk untuk melihat wishlist</p>
            <p className="text-gray-400 text-xs mb-6">Simpan kos favoritmu agar mudah ditemukan kembali</p>
            <button onClick={() => onNavigate('login')} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Masuk Sekarang
            </button>
          </div>
        )}

        {/* Loading */}
        {isLoggedIn && isLoading && (
          <LogoLoader label="Memuat wishlist..." />
        )}

        {/* Error */}
        {isLoggedIn && !isLoading && error && (
          <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <svg className="w-7 h-7 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </div>
            <p className="text-gray-700 font-bold text-sm mb-2">Gagal memuat wishlist</p>
            <p className="text-gray-400 text-xs mb-5 leading-relaxed">{error}</p>
            <button onClick={() => window.location.reload()} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Coba Lagi
            </button>
          </div>
        )}

        {/* Wishlist kosong */}
        {isLoggedIn && !isLoading && !error && wishlistItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <p className="text-gray-700 font-bold text-base mb-1">Wishlist masih kosong</p>
            <p className="text-gray-400 text-xs mb-6">Tap ikon hati di halaman detail kos untuk menyimpannya</p>
            <button onClick={() => onNavigate('search')} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Mulai Cari Kos
            </button>
          </div>
        )}

        {/* Grid kartu */}
        {isLoggedIn && !isLoading && !error && wishlistItems.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {wishlistItems.map((kos) => (
              <KosCard
                key={kos.kos_id}
                kos={kos}
                onOpen={() => onNavigateDetail(kos.kos_id)}
                action={
                  <button
                    type="button"
                    onClick={() => handleRemove(kos.kos_id)}
                    disabled={removingId === kos.kos_id}
                    aria-label={`Hapus ${kos.kos_name} dari wishlist`}
                    title="Hapus dari wishlist"
                    className="w-10 h-10 rounded-full bg-white/95 shadow-sm flex items-center justify-center text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                  </button>
                }
              />
            ))}
          </div>
        )}
      </main>


    </div>
  );
}