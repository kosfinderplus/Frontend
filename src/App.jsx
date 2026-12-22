import { useState, useEffect } from 'react';
import Home from './pages/Home';
import SearchPage from './pages/SearchPage';
import UserWishlist from './pages/UserWishlist';
import DetailKos from './pages/DetailKos'; 
import LoginPencari from './pages/LoginPencari'; 
import RegisterPencari from './pages/Register'; 
import Profil from './pages/Profil';
import Pengaturan from './pages/Pengaturan';
import KebijakanPrivasi from './pages/KebijakanPrivasi';
import Tentang from './pages/Tentang';
import Kredit from './pages/Kredit';
import KelolaKos from './pages/KelolaKos';
import Riwayat from './pages/Riwayat';
import Keranjang from './pages/Keranjang';
import PesananSaya from './pages/PesananSaya';
import Chat from './pages/Chat';
import JadiPemilik from './pages/JadiPemilik';
import ManageOrders from './pages/Admin/ManageOrders';
import DashboardAdminVerifikasi, { AdminNavbar } from './pages/Admin/DashboardAdmin';

// ─── Helper: ambil role user dari localStorage ────────────────────────────────
const getUserRole = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user'));
    return user?.role || null;
  } catch {
    return null;
  }
};

// ─── Helper: cek apakah user sedang login ─────────────────────────────────────
const isLoggedIn = () => {
  return !!localStorage.getItem('token') && !!localStorage.getItem('user');
};

// ─── Guard: halaman yang hanya boleh diakses role tertentu ───────────────────
const PAGE_GUARDS = {
  'verifikasi-admin': ['admin'],
  'pesanan-admin':    ['admin'],
  'kelola-kos':       ['pemilik', 'admin'],
  'wishlist':         ['pencari', 'pemilik', 'admin'],
  'riwayat':          ['pencari', 'pemilik', 'admin'],
  'keranjang':        ['pencari', 'admin'], // pemilik tidak bisa memesan kos
  'pesanan':          ['pencari', 'admin'], // pemilik melihat pesanan masuk di Dashboard pengelola
  'profil':           ['pencari', 'pemilik', 'admin'],
  'chat':             ['pencari', 'pemilik', 'admin'],
  'pengaturan':       ['pencari', 'pemilik', 'admin'],
};

// ─── Halaman yang redirect ke login (bukan 403) saat belum login ─────────────
const LOGIN_REQUIRED_PAGES = ['wishlist', 'riwayat', 'profil', 'pengaturan', 'keranjang', 'pesanan', 'chat'];

// Halaman yang dibuka dengan namanya sendiri; id lain dianggap id kos (→ detail-<id>)
const STATIC_PAGES = new Set([
  'home', 'search', 'register', 'login', 'wishlist', 'riwayat', 'profil', 'pengaturan', 'kelola-kos',
  'keranjang', 'pesanan', 'chat', 'jadi-pemilik', 'ubah-password', 'bantuan', 'tentang', 'kebijakan', 'kredit',
]);

export default function App() {
  // Persist halaman terakhir: ambil dari localStorage saat pertama load
  const [currentPage, setCurrentPage] = useState(() => {
    return localStorage.getItem('currentPage') || 'home';
  });
  const [searchParams, setSearchParams] = useState(null);
  const [wishlistItems, setWishlistItems] = useState([]);

  useEffect(() => {
    const handlePopState = (e) => {
      const page = e.state?.page || 'home';
      setCurrentPage(page);
      localStorage.setItem('currentPage', page);
    };
    window.addEventListener('popstate', handlePopState);
    // Jangan replace state ke 'home' — biarkan halaman terakhir tetap
    const saved = localStorage.getItem('currentPage') || 'home';
    window.history.replaceState({ page: saved }, '', `/${saved === 'home' ? '' : saved}`);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (page, params = null) => {
    // 1. Cek apabila page butuh login, tapi user belum login
    if (LOGIN_REQUIRED_PAGES.includes(page) && !isLoggedIn()) {
       window.history.pushState({ page: 'login' }, '', '/login');
       setCurrentPage('login');
       localStorage.setItem('currentPage', 'login');
       return;
    }

    // 2. Cek guard role sebelum navigasi
    const allowed = PAGE_GUARDS[page];
    if (allowed) {
      const role = getUserRole();
      if (!role || !allowed.includes(role)) {
        // Tidak punya akses role → arahkan ke login
        window.history.pushState({ page: 'login' }, '', '/login');
        setCurrentPage('login');
        localStorage.setItem('currentPage', 'login');
        return;
      }
    }
    window.history.pushState({ page }, '', `/${page === 'home' ? '' : page}`);
    setCurrentPage(page);
    localStorage.setItem('currentPage', page); // ← persist
    if (params) setSearchParams(params); 
    window.scrollTo(0, 0);
  };

  const handleHomeNavigate = (id, params) => {
    if (STATIC_PAGES.has(id)) navigateTo(id, params);
    else navigateTo(id.startsWith('detail-') ? id : `detail-${id}`);
  };

  const renderPage = () => {
    // Guard: cek izin akses halaman saat render (termasuk saat refresh/URL langsung)
    const allowed = PAGE_GUARDS[currentPage];
    if (allowed) {
      const role = getUserRole();
      // Bila belum login atau tidak punya role yang sesuai
      if (!isLoggedIn() || !role || !allowed.includes(role)) {
        // Halaman yang butuh login → redirect ke login dengan pesan (tanpa 403)
        if (LOGIN_REQUIRED_PAGES.includes(currentPage)) {
          localStorage.removeItem('currentPage');
          // Redirect ke login
          setTimeout(() => {
            window.history.replaceState({ page: 'login' }, '', '/login');
            setCurrentPage('login');
          }, 0);
          return (
            <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center justify-center gap-4">
              <p className="text-2xl font-extrabold text-blue-500">Masuk Diperlukan</p>
              <p className="text-gray-500 text-sm">Silakan masuk terlebih dahulu untuk mengakses halaman ini.</p>
              <button
                onClick={() => { setCurrentPage('login'); localStorage.setItem('currentPage', 'login'); window.history.replaceState({ page: 'login' }, '', '/login'); }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm"
              >
                Masuk Sekarang
              </button>
            </div>
          );
        }

        // Halaman role tertentu (admin/pemilik) tapi yang akses bukan pemilik/admin → tetap 403
        localStorage.removeItem('currentPage');
        return (
          <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center justify-center gap-4">
            <p className="text-2xl font-extrabold text-red-500">403 — Akses Ditolak</p>
            <p className="text-gray-500 text-sm">Anda tidak memiliki izin untuk mengakses halaman ini.</p>
            <button
              onClick={() => { setCurrentPage('login'); localStorage.setItem('currentPage', 'login'); }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm"
            >
              Ke Halaman Login
            </button>
          </div>
        );
      }
    }

    if (currentPage.startsWith('detail-')) {
      let kosId = currentPage.replace('detail-', '');
      if (kosId.startsWith('detail-')) {
        kosId = kosId.replace('detail-', '');
      }
      return (
        <DetailKos 
          key={kosId}
          kosId={kosId} 
          onBack={() => navigateTo('home')} 
          onNavigate={handleHomeNavigate}
          wishlistItems={wishlistItems}
          setWishlistItems={setWishlistItems}
        />
      );
    }

    switch (currentPage) {
      case 'home': 
        return <Home onNavigate={handleHomeNavigate} />;
      
      case 'search':
        return (
          <SearchPage 
            initialParams={searchParams} 
            onNavigate={handleHomeNavigate}
            onNavigateBack={() => navigateTo('home')} 
          />
        );
        
      case 'login': 
        return (
          <LoginPencari 
            onNavigateBack={() => navigateTo('home')} 
            onNavigateToRegister={() => navigateTo('register')} 
            onLoginSuccess={() => { localStorage.setItem('currentPage', 'home'); navigateTo('home'); }}
            onLoginAsAdmin={() => navigateTo('verifikasi-admin')}
          />
        );

      case 'register':
        return (
          <RegisterPencari 
            onNavigateBack={() => navigateTo('login')} 
            onNavigateToLogin={() => navigateTo('login')} 
            onNavigate={handleHomeNavigate}
          />
        );

      case 'profil':
        return (
          <Profil 
            onNavigateBack={() => navigateTo('pengaturan')} 
            onNavigate={handleHomeNavigate}
          />
        );

      case 'pengaturan':
        return <Pengaturan onNavigate={handleHomeNavigate} />;

      case 'jadi-pemilik':
        return <JadiPemilik onNavigate={handleHomeNavigate} />;

      case 'verifikasi-admin':
        return (
          <DashboardAdminVerifikasi onNavigate={(id) => navigateTo(id)} />
        );
      case 'kelola-kos': 
        return (
          <KelolaKos 
            onNavigateBack={() => navigateTo('home')} 
            onNavigateProfil={() => navigateTo('profil')}
            onNavigateChat={() => navigateTo('chat')}
          />
        );

      case 'wishlist':
        return (
          <UserWishlist 
            wishlistItems={wishlistItems} 
            onNavigateDetail={(id) => navigateTo(`detail-${id}`)} 
            onNavigate={(id, params) => navigateTo(id, params)}
          />
        );

      case 'riwayat':
        return (
          <Riwayat 
            onNavigateDetail={(id) => navigateTo(`detail-${id}`)}
            onNavigate={(id, params) => navigateTo(id, params)}
            onSearch={(keyword) => navigateTo('search', { keyword })}
          />
        );

      case 'keranjang':
        return <Keranjang key="keranjang" onNavigate={handleHomeNavigate} onNavigateDetail={(id) => navigateTo(`detail-${id}`)} />;

      case 'pesanan':
        // Pencari/admin melihat pesanan sebagai tab di Keranjang; pemilik tidak punya keranjang
        return getUserRole() === 'pemilik'
          ? <PesananSaya onNavigate={handleHomeNavigate} onNavigateDetail={(id) => navigateTo(`detail-${id}`)} />
          : <Keranjang key="pesanan" initialTab="pesanan" onNavigate={handleHomeNavigate} onNavigateDetail={(id) => navigateTo(`detail-${id}`)} />;

      case 'chat':
        return <Chat key={searchParams?.chatId || 'chat'} initialChatId={searchParams?.chatId} onNavigate={handleHomeNavigate} />;

      case 'pesanan-admin':
        return (
          <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900">
            <AdminNavbar current="pesanan-admin" onNavigate={(id) => navigateTo(id)} />
            <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-6 md:pt-12">
              <ManageOrders isAdmin />
            </main>
          </div>
        );

      case 'kebijakan':
        return <KebijakanPrivasi onNavigate={handleHomeNavigate} />;

      case 'tentang':
        return <Tentang onNavigate={handleHomeNavigate} />;

      case 'kredit':
        return <Kredit onNavigate={handleHomeNavigate} />;

      case 'ubah-password':
      case 'bantuan':
        return (
          <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center justify-center gap-4">
            <p className="text-gray-400 font-semibold text-sm capitalize">
              Halaman <span className="text-blue-600">{currentPage.replace(/-/g, ' ')}</span> belum tersedia
            </p>
            <button
              onClick={() => navigateTo('home')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors shadow-sm"
            >
              Kembali ke Beranda
            </button>
          </div>
        );

      default: 
        return <Home onNavigate={(id) => navigateTo(`detail-${id}`)} />;
    } 
  };

  return <>{renderPage()}</>;
}