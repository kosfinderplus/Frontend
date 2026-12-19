import { useState } from 'react';
import LogoKosfinder from '../assets/Logo-Kosfinder.svg';
import IconCari from '../assets/material-symbols-light_search.svg';
import IconWishlist from '../assets/tdesign_heart.svg';
import IconSetting from '../assets/mdi-light_settings.svg';
import CartButton from './CartButton';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

function readUser() {
  try {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    if (!token || !user) return null;
    return {
      name: (user.user_name || '').split(' ')[0],
      role: user.role,
      avatar: user.avatar_url || null,
    };
  } catch {
    return null;
  }
}

const SETTING_SECTIONS = [
  { section: 'Profil',   items: [{ label: 'Ubah Profil', sub: 'Nama, foto, dan info pribadi', key: 'profil' }] },
  { section: 'Belanja',  items: [{ label: 'Keranjang', sub: 'Kos yang ingin disewa', key: 'keranjang' }, { label: 'Pesanan Saya', sub: 'Status pembayaran dan sewa', key: 'pesanan' }] },
  { section: 'Riwayat',  items: [{ label: 'Riwayat Pencarian', key: 'riwayat' }] },
  { section: 'Keamanan', items: [{ label: 'Ubah Password', key: 'profil' }] },
  { section: 'Bantuan',  items: [{ label: 'Tanya KosFinder+', key: 'bantuan' }] },
  { section: 'Lainnya',  items: [
    { label: 'Tentang Kami',      key: 'tentang' },
    { label: 'Kebijakan Privasi', key: 'kebijakan' },
    { label: 'Kredit & Atribut',  key: 'kredit' },
  ]},
];

/**
 * Header situs (logo, navigasi, avatar, keranjang) + sidebar Setting.
 * Tampilan sama dengan header di Home/Wishlist/Riwayat, tapi dalam satu komponen
 * agar halaman baru tidak perlu menyalin ±200 baris markup.
 *
 * @param {string} active  menu yang sedang aktif: 'search' | 'wishlist' | 'riwayat' | 'keranjang' | 'pesanan'
 */
export default function SiteHeader({ active, onNavigate }) {
  const [user] = useState(readUser);
  const [settingOpen, setSettingOpen] = useState(false);
  const isLoggedIn = !!user;

  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    try {
      if (token) {
        await fetch(`${API_BASE}/logout`, {
          method: 'POST',
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        });
      }
    } catch { /* tetap logout di sisi klien */ }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    onNavigate('home');
  };

  const navItem = (key, label, icon, requiresLogin = false) => {
    const isActive = active === key;
    const go = () => onNavigate(requiresLogin && !isLoggedIn ? 'login' : key);
    return (
      <button
        type="button"
        onClick={isActive ? undefined : go}
        className={`flex flex-col items-center group bg-transparent border-none outline-none ${
          isActive ? 'text-blue-600 cursor-default' : 'hover:text-blue-600 cursor-pointer'
        } ${requiresLogin && !isLoggedIn ? 'opacity-40 hover:opacity-70' : ''}`}
      >
        {icon(isActive)}
        <span className={`mt-1 text-xs md:text-sm ${isActive ? 'font-bold' : ''}`}>{label}</span>
      </button>
    );
  };

  const imgIcon = (src, alt) => (isActive) => (
    <img src={src} alt={alt} className={`w-5 h-5 md:w-6 md:h-6 transition-opacity ${isActive ? '' : 'opacity-70 group-hover:opacity-100'}`} />
  );

  return (
    <>
      <header className="bg-white px-4 pt-3 pb-1 md:px-8 md:py-4 flex flex-wrap content-start items-center justify-between sticky top-0 z-30 shadow-sm">
        {/* Logo */}
        <div className="order-1 flex justify-start md:flex-1">
          <a href="/" onClick={(e) => { e.preventDefault(); onNavigate('home'); }} className="hover:opacity-80 transition-opacity">
            <img src={LogoKosfinder} alt="KosFinder" className="h-8 md:h-10 w-auto" />
          </a>
        </div>

        {/* Kanan: keranjang + avatar, atau Masuk/Daftar */}
        <div className="order-2 md:order-3 flex justify-end md:flex-1">
          {isLoggedIn ? (
            <div className="flex items-center gap-3 md:gap-4">
              {user.role === 'pemilik' && (
                <button
                  onClick={() => onNavigate('kelola-kos')}
                  className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 md:px-4 md:py-2 rounded-full font-bold transition-colors text-xs md:text-sm shadow-sm"
                >
                  Kelola Kos
                </button>
              )}
              {user.role !== 'pemilik' && (
                <CartButton active={active === 'keranjang'} onClick={() => onNavigate('keranjang')} />
              )}
              <button
                onClick={() => onNavigate('profil')}
                className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-blue-100 text-blue-600 font-bold flex items-center justify-center hover:bg-blue-200 transition overflow-hidden border-2 border-blue-200"
              >
                {user.avatar
                  ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  : user.name.charAt(0).toUpperCase()}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 md:gap-3">
              <button onClick={() => onNavigate('login')} className="text-gray-700 font-medium hover:text-blue-600 transition px-2 py-1 md:px-4 md:py-2 text-xs md:text-sm">
                Masuk
              </button>
              <button onClick={() => onNavigate('register')} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 md:px-6 md:py-2.5 rounded-full font-bold transition-colors text-xs md:text-sm shadow-sm">
                Daftar
              </button>
            </div>
          )}
        </div>

        {/* Navigasi */}
        <nav className="order-3 md:order-2 w-full md:w-auto mt-2 md:mt-0 flex justify-evenly md:justify-center gap-2 md:gap-16 lg:gap-24 font-medium text-gray-500">
          {navItem('search', 'Cari Kos', imgIcon(IconCari, 'Cari'))}
          {navItem('wishlist', 'Wishlist', imgIcon(IconWishlist, 'Wishlist'), true)}
          {navItem('riwayat', 'Riwayat', (isActive) => (
            <svg className={`w-5 h-5 md:w-6 md:h-6 ${isActive ? '' : 'opacity-70 group-hover:opacity-100'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ), true)}
          <button type="button" onClick={() => setSettingOpen(true)} className="flex flex-col items-center hover:text-blue-600 group cursor-pointer bg-transparent border-none outline-none">
            <img src={IconSetting} className="w-5 h-5 md:w-6 md:h-6 opacity-70 group-hover:opacity-100 transition-opacity" alt="Setting" />
            <span className="mt-1 text-xs md:text-sm">Setting</span>
          </button>
        </nav>
      </header>

      {/* Sidebar Setting */}
      {settingOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSettingOpen(false)} />
          <div className="relative w-full max-w-sm bg-[#F2F2F7] h-full overflow-y-auto shadow-2xl flex flex-col">
            <div className="bg-white px-5 pt-12 pb-4 flex items-center justify-between border-b border-gray-200">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden border-2 border-blue-200">
                  {user?.avatar
                    ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    : <span className="text-blue-600 font-bold text-xl">{isLoggedIn ? user.name.charAt(0).toUpperCase() : '?'}</span>}
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-base">{isLoggedIn ? user.name : 'Tamu'}</p>
                  <p className="text-gray-400 text-xs">{isLoggedIn ? 'Pengguna KosFinder' : 'Belum masuk'}</p>
                </div>
              </div>
              <button onClick={() => setSettingOpen(false)} aria-label="Tutup" className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="flex-1 px-4 py-5 space-y-6">
              {SETTING_SECTIONS.map(({ section, items }) => (
                <div key={section}>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 mb-2">{section}</p>
                  <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-100 shadow-sm">
                    {items.filter((item) => !(item.key === 'keranjang' && user?.role === 'pemilik')).map((item) => (
                      <button key={item.label} onClick={() => { setSettingOpen(false); onNavigate(item.key); }} className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition text-left">
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{item.label}</p>
                          {item.sub && <p className="text-[11px] text-gray-400">{item.sub}</p>}
                        </div>
                        <svg className="w-4 h-4 text-gray-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {isLoggedIn && (
              <div className="px-4 pb-8 pt-2">
                <button onClick={() => { setSettingOpen(false); handleLogout(); }} className="w-full flex items-center justify-center gap-2 border border-red-200 text-red-500 hover:bg-red-50 transition py-3 rounded-2xl font-semibold text-sm">
                  Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
