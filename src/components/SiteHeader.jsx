import { useEffect, useState } from 'react';
import LogoKosfinder from '../assets/Logo-Kosfinder.svg';
import CartButton from './CartButton';
import ChatButton from './ChatButton';
import { readUser } from '../lib/user';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2';

/**
 * Header situs bergaya Home (navbar pil melayang). Dipakai semua halaman selain Home.
 * Avatar membuka halaman Pengaturan.
 *
 * @param {string} active  menu yang sedang aktif: 'search' | 'wishlist' | 'riwayat' | 'keranjang' | 'chat' | 'pesanan' | 'pengaturan'
 */
export default function SiteHeader({ active, onNavigate }) {
  const [user] = useState(readUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const isLoggedIn = !!user;

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Belum login: Wishlist/Riwayat tetap bisa diklik, diarahkan ke halaman login
  const navItems = [
    { key: 'search', label: 'Cari Kos' },
    { key: 'wishlist', label: 'Wishlist', login: true },
    { key: 'riwayat', label: 'Riwayat', login: true },
  ];
  const go = (item) => { setMenuOpen(false); onNavigate(item.login && !isLoggedIn ? 'login' : item.key); };

  return (
    <div className="sticky top-0 z-40 px-3 md:px-5 pt-3 md:pt-5">
      <header className="flex flex-wrap items-center justify-between gap-y-3 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-x-6 px-4 md:px-10 py-3 md:py-3.5 rounded-[28px] md:rounded-full bg-white/95 backdrop-blur-md shadow-md">
        <a href="/" onClick={(e) => { e.preventDefault(); onNavigate('home'); }} className={`order-1 w-fit md:justify-self-start rounded-lg ${ring}`}>
          <img src={LogoKosfinder} alt="KosFinder+" className="h-8 md:h-10 w-auto" />
        </a>

        <div className="order-2 md:order-3 md:justify-self-end flex items-center gap-2 md:gap-3">
          {isLoggedIn ? (
            <>
              {user.role === 'pemilik' && (
                <button onClick={() => onNavigate('kelola-kos')} className={`hidden md:inline-flex items-center min-h-11 bg-amber-500 hover:bg-amber-600 text-white px-4 rounded-full font-semibold transition-colors text-sm cursor-pointer ${ring}`}>
                  Dashboard pengelola
                </button>
              )}
              <ChatButton active={active === 'chat'} onClick={() => onNavigate('chat')} />
              {user.role !== 'pemilik' && (
                <CartButton active={active === 'keranjang'} onClick={() => onNavigate('keranjang')} />
              )}
              <button
                onClick={() => onNavigate('pengaturan')}
                aria-label="Pengaturan akun"
                aria-current={active === 'pengaturan' ? 'page' : undefined}
                className={`w-11 h-11 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center hover:bg-blue-200 transition overflow-hidden border-2 cursor-pointer ${active === 'pengaturan' ? 'border-blue-600' : 'border-white'} ${ring}`}
              >
                {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : user.name.charAt(0).toUpperCase()}
              </button>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <button onClick={() => onNavigate('login')} className={`min-h-11 px-4 rounded-full text-sm font-medium text-gray-900 hover:bg-blue-50 transition-colors cursor-pointer ${ring}`}>
                Masuk
              </button>
              <button onClick={() => onNavigate('register')} className={`min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 rounded-full text-sm font-semibold transition-colors shadow-sm cursor-pointer ${ring}`}>
                Daftar
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="menu-hp"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            className={`md:hidden w-11 h-11 flex items-center justify-center rounded-full bg-blue-50 text-gray-900 hover:bg-blue-100 transition-colors cursor-pointer ${ring}`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>

        <nav className="hidden md:flex md:order-2 md:justify-self-center items-center gap-6 text-sm font-medium text-gray-700">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => go(item)}
              aria-current={active === item.key ? 'page' : undefined}
              className={`relative min-h-10 px-1.5 flex items-center cursor-pointer outline-none rounded-md focus-visible:ring-2 focus-visible:ring-blue-600 after:absolute after:left-1.5 after:right-1.5 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-current after:origin-left motion-safe:after:transition-transform after:duration-200 after:ease-out ${
                active === item.key ? 'text-blue-600 font-semibold after:scale-x-100' : 'hover:text-blue-600 after:scale-x-0 hover:after:scale-x-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {menuOpen && (
          <nav id="menu-hp" aria-label="Menu" className="md:hidden order-4 w-full border-t border-blue-100 pt-2 pb-1 flex flex-col text-[15px] font-medium text-gray-800">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => go(item)}
                aria-current={active === item.key ? 'page' : undefined}
                className={`min-h-12 px-3 text-left rounded-2xl transition-colors cursor-pointer ${active === item.key ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-blue-50 hover:text-blue-600'} ${ring}`}
              >
                {item.label}
              </button>
            ))}
            {isLoggedIn ? (
              user.role === 'pemilik' && (
                <button type="button" onClick={() => { setMenuOpen(false); onNavigate('kelola-kos'); }} className={`mt-2 min-h-12 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-semibold transition-colors cursor-pointer ${ring}`}>
                  Dashboard pengelola
                </button>
              )
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => { setMenuOpen(false); onNavigate('login'); }} className={`min-h-12 rounded-full bg-blue-50 border border-blue-100 text-gray-900 hover:bg-blue-100 transition-colors cursor-pointer ${ring}`}>
                  Masuk
                </button>
                <button type="button" onClick={() => { setMenuOpen(false); onNavigate('register'); }} className={`min-h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors cursor-pointer ${ring}`}>
                  Daftar
                </button>
              </div>
            )}
          </nav>
        )}
      </header>
    </div>
  );
}
