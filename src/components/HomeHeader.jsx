import { useEffect, useState } from 'react';
import LogoKosfinder from '../assets/Logo-Kosfinder.svg';
import CartButton from './CartButton';
import ChatButton from './ChatButton';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2';

// Menu Beranda. Di halaman lain, menu ini kembali ke Beranda lalu menggulir ke bagiannya.
const HOME_SECTIONS = [
  { label: 'Sewa kos', id: 'cara-sewa' },
  { label: 'Lihat kos', id: 'daftar-kos' },
  { label: 'Promo', id: 'promo' },
  { label: 'FAQ', id: 'faq' },
];

const scrollToSection = (id) => document.getElementById(id)?.scrollIntoView({
  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
});

const readUser = () => {
  try {
    const token = localStorage.getItem('token');
    const u = JSON.parse(localStorage.getItem('user'));
    return token && u ? { name: (u.user_name || '').split(' ')[0], role: u.role, avatar: u.avatar_url || null } : null;
  } catch { return null; }
};

/**
 * Navbar mengambang ala Beranda: transparan di atas hero (menu dalam kapsul kaca),
 * jadi putih setelah halaman digulir.
 * @param {boolean} onHome   true di Beranda (menu langsung menggulir), false di halaman lain
 * @param {string}  [active] 'kelola' bila sedang di halaman Kelola kos
 */
export default function HomeHeader({ onNavigate, onHome = false, active }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [user] = useState(readUser);
  const isOwner = user?.role === 'pemilik';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Menu HP: tutup dengan Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const goSection = (id) => {
    if (onHome) { scrollToSection(id); return; }
    sessionStorage.setItem('home-scroll', id); // dibaca Beranda setelah terbuka
    onNavigate('home');
  };
  const kelolaOn = active === 'kelola';

  return (
    <div className="sticky top-0 z-40 h-0">
      <header className={`mx-3 md:mx-5 mt-3 md:mt-5 flex flex-wrap items-center justify-between gap-y-3 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-x-6 px-4 md:px-10 rounded-[28px] md:rounded-full transition-[background-color,box-shadow,padding] duration-300 motion-reduce:transition-none ${scrolled || menuOpen ? 'bg-white/95 backdrop-blur-md shadow-md py-3 md:py-3.5' : 'py-4 md:py-6'}`}>
        <button type="button" onClick={() => (onHome ? window.scrollTo({ top: 0, behavior: 'smooth' }) : onNavigate('home'))} aria-label="KosFinder+ — Beranda" className={`order-1 w-fit md:justify-self-start rounded-lg cursor-pointer ${ring}`}>
          <img src={LogoKosfinder} alt="KosFinder+" className="h-8 md:h-10 w-auto" />
        </button>

        <div className="order-2 md:order-3 md:justify-self-end flex items-center gap-2 md:gap-3">
          {user ? (
            <>
              {user.role === 'pemilik' && (
                <button onClick={() => onNavigate('kelola-kos')} className={`hidden md:inline-flex items-center min-h-11 bg-amber-500 hover:bg-amber-600 text-white px-4 rounded-full font-semibold transition-colors text-sm cursor-pointer ${ring}`}>
                  Dashboard pengelola
                </button>
              )}
              <ChatButton onClick={() => onNavigate('chat')} />
              {user.role !== 'pemilik' && <CartButton onClick={() => onNavigate('keranjang')} />}
              <button onClick={() => onNavigate('pengaturan')} aria-label="Pengaturan akun" className={`w-11 h-11 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center hover:bg-blue-200 transition overflow-hidden border-2 border-white cursor-pointer ${ring}`}>
                {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : user.name.charAt(0).toUpperCase()}
              </button>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <button onClick={() => onNavigate('login')} className={`min-h-11 px-4 rounded-full text-sm font-medium text-gray-900 bg-white/50 hover:bg-white/80 transition-colors cursor-pointer ${ring}`}>
                Masuk
              </button>
              <button onClick={() => onNavigate('register')} className={`min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${ring}`}>
                Daftar
              </button>
            </div>
          )}

          {/* HP: menu disembunyikan di balik tombol hamburger */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="menu-hp"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            className={`md:hidden w-11 h-11 flex items-center justify-center rounded-full bg-white/70 text-gray-900 hover:bg-white transition-colors cursor-pointer ${ring}`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>

        {/* Di atas hero: kapsul kaca; setelah di-scroll: teks biasa dengan garis bawah saat hover */}
        <nav aria-label="Menu utama" className={`hidden md:flex md:order-2 md:justify-self-center items-center text-sm font-medium text-gray-700 transition-colors ${scrolled ? 'gap-6' : 'gap-1 rounded-full p-1 border bg-white/55 backdrop-blur-md border-white/70'}`}>
          {HOME_SECTIONS.map(({ label, id }) => (
            <button key={id} type="button" onClick={() => goSection(id)} className={scrolled
              ? 'relative min-h-10 px-1.5 flex items-center cursor-pointer outline-none rounded-md focus-visible:ring-2 focus-visible:ring-blue-600 after:absolute after:left-1.5 after:right-1.5 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-current after:origin-left motion-safe:after:transition-transform after:duration-200 after:ease-out hover:text-blue-600 after:scale-x-0 hover:after:scale-x-100'
              : 'min-h-10 px-4 rounded-full hover:bg-white/80 hover:text-blue-600 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gray-900'}>
              {label}
            </button>
          ))}
          {/* Halaman khusus calon pemilik kos; pemilik sudah punya tombol "Dashboard pengelola" */}
          {!isOwner && (
          <button
            type="button"
            onClick={() => onNavigate('jadi-pemilik')}
            aria-current={kelolaOn ? 'page' : undefined}
            className={`ml-1 min-h-10 px-4 rounded-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-semibold transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gray-900 ${kelolaOn ? 'ring-2 ring-yellow-600/40' : ''}`}
          >
            Kelola kos
          </button>
          )}
        </nav>

        {menuOpen && (
          <nav id="menu-hp" aria-label="Menu" className="md:hidden order-4 w-full border-t border-blue-100 pt-2 pb-1 flex flex-col text-[15px] font-medium text-gray-800">
            {HOME_SECTIONS.map(({ label, id }) => (
              <button key={id} type="button" onClick={() => { setMenuOpen(false); goSection(id); }} className={`min-h-12 px-3 text-left rounded-2xl hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer ${ring}`}>
                {label}
              </button>
            ))}
            {!isOwner && (
            <button type="button" onClick={() => { setMenuOpen(false); onNavigate('jadi-pemilik'); }} className={`min-h-12 px-3 text-left rounded-2xl bg-yellow-100 text-gray-900 font-semibold hover:bg-yellow-200 transition-colors cursor-pointer ${ring}`}>
              Kelola kos
            </button>
            )}
            {user ? (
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
