import { useState, useEffect } from 'react';
import SiteHeader from '../components/SiteHeader';
import LogoLoader from '../components/LogoLoader';
import KosCard from '../components/KosCard';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export default function Riwayat({ onNavigateDetail, onNavigate }) {

  const [isLoggedIn, setIsLoggedIn]   = useState(false);

  const [historyItems, setHistoryItems] = useState([]);
  const [isLoading,    setIsLoading]    = useState(true);
  const [error,        setError]        = useState(null);

  useEffect(() => {
    const token   = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      try {
        setIsLoggedIn(true);
        JSON.parse(userStr);
      } catch {
        // Data user di localStorage rusak: tampil sebagai tamu
      }
    }

    if (!token) { setIsLoading(false); return; }

    fetch(`${API_BASE}/kos/history`, {
      headers: {
        'Accept':        'application/json',
        'Authorization': `Bearer ${token}`,
      },
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP_${res.status}`);
        return res.json();
      })
      .then(data => {
        if (data.success) setHistoryItems(data.data || []);
        else setError(data.message || 'Gagal memuat riwayat.');
        setIsLoading(false);
      })
      .catch(err => {
        const msg = err.message || '';
        if (msg.includes('HTTP_401')) setError('Sesi login sudah habis. Silakan masuk kembali.');
        else setError('Tidak dapat terhubung ke server.');
        setIsLoading(false);
      });
  }, []);


  return (
    <div className="min-h-screen bg-blue-50 font-jakarta flex flex-col">

      <SiteHeader active="riwayat" onNavigate={onNavigate} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 mt-8 mb-20">
        <h1 className="font-poppins text-3xl md:text-4xl font-bold text-gray-900 mb-8 tracking-tight">Riwayat Pencarian</h1>

        {/* Belum login */}
        {!isLoggedIn && !isLoading && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-gray-700 font-bold text-base mb-1">Kamu belum masuk</p>
            <p className="text-gray-400 text-xs mb-6">Masuk untuk melihat riwayat kos yang pernah kamu lihat</p>
            <button onClick={() => onNavigate('login')} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Masuk Sekarang
            </button>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <LogoLoader label="Memuat riwayat..." />
        )}

        {/* Error */}
        {error && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-red-500 font-bold mb-4">{error}</p>
            <button onClick={() => window.location.reload()} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Coba Lagi
            </button>
          </div>
        )}

        {/* Riwayat kosong */}
        {isLoggedIn && !isLoading && !error && historyItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-gray-700 font-bold text-base mb-1">Belum ada riwayat</p>
            <p className="text-gray-400 text-xs mb-6">Kos yang kamu lihat akan muncul di sini</p>
            <button onClick={() => onNavigate('search')} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm">
              Mulai Cari Kos
            </button>
          </div>
        )}

        {/* Grid kartu */}
        {isLoggedIn && !isLoading && !error && historyItems.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {historyItems.map((kos) => (
              <KosCard
                key={kos.kos_id}
                kos={kos}
                onOpen={() => onNavigateDetail(kos.kos_id)}
                photoNote={`Dilihat ${new Date(kos.viewed_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`}
              />
            ))}
          </div>
        )}
      </main>


    </div>
  );
}