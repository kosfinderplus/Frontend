import { useState, useEffect, useRef } from 'react';
import LogoKosfinder from '../assets/Logo-Kosfinder.svg';
import CartButton from '../components/CartButton';
import { CART_MIN_MONTHS, CART_MAX_MONTHS } from '../lib/cartApi';
import BgHero from '../assets/landing kosfinder 1.svg'; 

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// Foto hero bergantian. Foto Unsplash memakai Unsplash License (gratis, atribusi tidak wajib tapi tetap ditampilkan).
const unsplash = (id) => `https://images.unsplash.com/photo-${id}?w=1920&q=75&auto=format&fit=crop`;
const HERO_SLIDES = [
  { src: BgHero, credit: null },
  { src: unsplash('1781249144056-ec397e444dfa'), credit: 'Irena Oze' },
  { src: unsplash('1765464184843-105e144bd54b'), credit: 'SR LEE' },
  { src: unsplash('1784853879843-f3c5aacf2569'), credit: 'SM Rodriguez' },
];
const HERO_INTERVAL_MS = 6000;

const LANGKAH_SEWA = [
  { title: 'Cari kos', icon: 'search', desc: 'Ketik nama kampus atau daerah, lalu saring berdasarkan tipe kos, harga, dan fasilitas.' },
  { title: 'Cek detailnya', icon: 'eye', desc: 'Lihat foto, tipe kamar, dan ulasan. Ada yang mau ditanyakan? Hubungi pemilik lewat WhatsApp dari halaman kos.' },
  { title: 'Pesan kamar', icon: 'bed', desc: `Pilih tipe kamar dan lama sewa ${CART_MIN_MONTHS}–${CART_MAX_MONTHS} bulan, simpan di keranjang, lalu checkout.` },
  { title: 'Bayar dengan QRIS', icon: 'qr', desc: 'Scan kode QRIS, bayar, lalu laporkan pembayaranmu sebelum batas waktu. Status sewa bisa dipantau di Pesanan Saya.' },
];

const FAQ = [
  { q: 'Berapa lama saya bisa menyewa?', a: `Mulai ${CART_MIN_MONTHS} sampai ${CART_MAX_MONTHS} bulan. Lama sewa dipilih saat kamu memasukkan kamar ke keranjang.` },
  { q: 'Bagaimana cara membayar?', a: 'Pembayaran memakai QRIS, jadi bisa lewat e-wallet atau mobile banking apa pun. Setelah membayar, laporkan pembayaran di halaman pesanan sebelum batas waktunya habis.' },
  { q: 'Bisa tanya pemilik kos dulu sebelum pesan?', a: 'Bisa. Buka halaman kos yang kamu minati, lalu tekan tombol WhatsApp untuk menghubungi pemiliknya langsung.' },
  { q: 'Kenapa harus daftar akun?', a: 'Akun dibutuhkan untuk menyimpan kos ke wishlist, melihat riwayat pencarian, dan memesan kamar.' },
];

// Ikon garis gaya Lucide; dekoratif, label tombol tetap berupa teks / aria-label
function Icon({ name, className = 'w-4 h-4' }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
    bed: <><path d="M2 4v16" /><path d="M2 8h18a2 2 0 0 1 2 2v10" /><path d="M2 17h20" /><path d="M6 8v9" /></>,
    qr: <><rect x="3" y="3" width="5" height="5" rx="1" /><rect x="16" y="3" width="5" height="5" rx="1" /><rect x="3" y="16" width="5" height="5" rx="1" /><path d="M21 16h-3a2 2 0 0 0-2 2v3" /><path d="M12 7v3a2 2 0 0 1-2 2H7" /><path d="M12 16v1" /><path d="M16 12h1" /><path d="M12 21v-1" /></>,
    pin: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>,
    chevron: <path d="M6 9l6 6 6-6" />,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  };
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

// Preview tampilan aplikasi untuk tiap langkah sewa (ilustrasi, bukan data asli)
const thumb = (id) => `https://images.unsplash.com/photo-${id}?w=480&q=70&auto=format&fit=crop`;

function QrMock() {
  const n = 21, cells = [];
  const finder = (x, y) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!finder(x, y) && (x * 7 + y * 13 + x * y) % 5 < 2) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
  }
  const box = (x, y) => (
    <g key={`f${x}${y}`}>
      <rect x={x} y={y} width="7" height="7" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="white" />
      <rect x={x + 2} y={y + 2} width="3" height="3" />
    </g>
  );
  return <svg viewBox="0 0 21 21" className="w-36 h-36" shapeRendering="crispEdges" fill="#101828">{cells}{box(0, 0)}{box(14, 0)}{box(0, 14)}</svg>;
}

function StepPreview({ step }) {
  const card = 'w-full max-w-sm bg-white rounded-2xl shadow-[0_20px_40px_-20px_rgba(16,24,40,0.35)] p-4';
  if (step === 0) return (
    <div className={card}>
      <div className="flex items-center gap-2 h-11 rounded-full bg-gray-100 px-4 text-sm text-gray-900">
        <Icon name="pin" className="w-4 h-4 text-blue-600" /> Dekat UGM
      </div>
      <div className="mt-3 flex gap-2 text-xs font-medium">
        <span className="rounded-full bg-blue-600 text-white px-3 py-1">Putri</span>
        <span className="rounded-full bg-blue-50 text-blue-700 px-3 py-1">Maks. Rp 1 jt</span>
        <span className="rounded-full bg-gray-100 text-gray-700 px-3 py-1">WiFi</span>
      </div>
      {[
        { name: 'Kos Melati Putri', area: 'Sleman', price: '850.000', img: thumb('1781249144056-ec397e444dfa') },
        { name: 'Wisma Kenanga', area: 'Depok, Sleman', price: '950.000', img: thumb('1765464184843-105e144bd54b') },
      ].map((k) => (
        <div key={k.name} className="mt-3 flex gap-3 items-center">
          <img src={k.img} alt="" loading="lazy" className="w-20 h-16 rounded-xl object-cover" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{k.name}</p>
            <p className="text-xs text-gray-500">{k.area}</p>
            <p className="text-sm font-semibold text-blue-700 mt-0.5">Rp {k.price}<span className="text-xs font-normal text-gray-500"> /bulan</span></p>
          </div>
        </div>
      ))}
    </div>
  );
  if (step === 1) return (
    <div className={`${card} p-0 overflow-hidden`}>
      <div className="relative">
        <img src={thumb('1781249144056-ec397e444dfa')} alt="" loading="lazy" className="w-full h-36 object-cover" />
        <span className="absolute top-3 left-3 bg-white rounded-full px-2.5 py-1 text-xs font-semibold text-gray-900">★ 4,8 · 32 ulasan</span>
      </div>
      <div className="p-4">
        <p className="font-semibold text-gray-900">Kos Melati Putri</p>
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {['WiFi', 'AC', 'Kamar mandi dalam'].map((f) => <span key={f} className="rounded-full bg-gray-100 text-gray-700 px-2.5 py-1">{f}</span>)}
        </div>
        <p className="mt-3 text-xs text-gray-600 leading-relaxed">"Kamarnya sama persis kayak di foto, ibu kosnya juga ramah."</p>
        <div className="mt-3 h-10 rounded-full bg-green-500 text-white text-sm font-medium flex items-center justify-center">Tanya pemilik lewat WhatsApp</div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className={card}>
      <p className="text-sm font-semibold text-gray-900">Pilih tipe kamar</p>
      {[
        { t: 'Kamar standar', p: '850.000', on: true },
        { t: 'Kamar AC', p: '1.100.000', on: false },
      ].map((r) => (
        <div key={r.t} className={`mt-2 flex items-center justify-between rounded-xl border px-3 py-2.5 ${r.on ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>
          <span className="flex items-center gap-2 text-sm text-gray-900">
            <span className={`w-4 h-4 rounded-full border-2 ${r.on ? 'border-blue-600 bg-[radial-gradient(circle,#155DFC_40%,transparent_45%)]' : 'border-gray-300'}`} />
            {r.t}
          </span>
          <span className="text-sm font-medium text-gray-900">Rp {r.p}</span>
        </div>
      ))}
      <p className="mt-4 text-sm font-semibold text-gray-900">Lama sewa</p>
      <div className="mt-2 flex items-center justify-between rounded-xl bg-gray-100 px-2 py-1.5">
        <span className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-gray-700">−</span>
        <span className="text-sm font-medium text-gray-900">6 bulan</span>
        <span className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-gray-700">+</span>
      </div>
      <div className="mt-4 h-10 rounded-full bg-blue-600 text-white text-sm font-medium flex items-center justify-center">Masukkan ke keranjang</div>
    </div>
  );
  return (
    <div className={`${card} flex flex-col items-center text-center`}>
      <span className="rounded-full bg-amber-100 text-amber-700 px-3 py-1 text-xs font-medium">Menunggu pembayaran</span>
      <div className="mt-3 p-2 rounded-xl border border-gray-200"><QrMock /></div>
      <p className="mt-3 text-xs text-gray-500">Total bayar</p>
      <p className="text-xl font-semibold text-gray-900">Rp 5.100.000</p>
      <p className="mt-1 text-xs text-gray-600">Bayar dan laporkan sebelum pukul 21.00</p>
    </div>
  );
}

export default function Home({ onNavigate }) {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [settingOpen, setSettingOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Menu HP: tutup dengan Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);
  const [activeStep, setActiveStep] = useState(0);
  const [kosTab, setKosTab] = useState('Semua');
  const [scrolled, setScrolled] = useState(false);
  const [slide, setSlide] = useState(0);
  const stepsRef = useRef(null);
  const stepsStickyRef = useRef(null);
  
  // STATE FILTER
  const [keyword, setKeyword] = useState(''); 
  const [isAvailable, setIsAvailable] = useState(false);
  const [genders, setGenders] = useState([]); 
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [facilities, setFacilities] = useState([]);

  // STATE AUTENTIKASI
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userAvatar, setUserAvatar] = useState(null);

  const [listFasilitas, setListFasilitas] = useState([]);

  const [kosList, setKosList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const toggleDropdown = (name) => setOpenDropdown(openDropdown === name ? null : name);
  const toggleGender = (item) => setGenders(prev => prev.includes(item) ? prev.filter(g => g !== item) : [...prev, item]);
  const toggleFacility = (item) => setFacilities(prev => prev.includes(item) ? prev.filter(f => f !== item) : [...prev, item]);

  // FUNGSI MEMICU PENCARIAN
  const handleSearch = () => {
    onNavigate('search', { keyword, genders, minPrice, maxPrice, facilities, isAvailable });
  };

  // FUNGSI LOGOUT
  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    
    try {
      if (token) {
        await fetch(`${API_BASE}/logout`, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}` 
          }
        });
      }
    } catch (error) {
      console.error("Gagal logout dari server:", error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setIsLoggedIn(false);
      setUserName('');
      window.location.reload();
    }
  };

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      // Desktop: bagian "Cara sewa" ditahan (sticky) dan langkahnya terbuka satu per satu sesuai posisi scroll
      const section = stepsRef.current, sticky = stepsStickyRef.current;
      if (!desktop.matches || !section || !sticky) return;
      const top = parseFloat(getComputedStyle(sticky).top) || 0;
      const span = section.offsetHeight - sticky.offsetHeight;
      if (span <= 0) return;
      const progress = (top - section.getBoundingClientRect().top) / span;
      const step = Math.min(Math.max(Math.floor(progress * LANGKAH_SEWA.length), 0), LANGKAH_SEWA.length - 1);
      setActiveStep(step);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Ganti foto hero otomatis; berhenti kalau pengguna memilih kurangi gerakan
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setSlide((i) => (i + 1) % HERO_SLIDES.length), HERO_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  // Klik langkah: di desktop scroll ke posisi langkah itu supaya tetap sinkron dengan scroll
  const goToStep = (i) => {
    const section = stepsRef.current, sticky = stepsStickyRef.current;
    if (!window.matchMedia('(min-width: 768px)').matches || !section || !sticky) { setActiveStep(i); return; }
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const span = section.offsetHeight - sticky.offsetHeight;
    const target = window.scrollY + section.getBoundingClientRect().top - top + ((i + 0.5) / LANGKAH_SEWA.length) * span;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
  };

  // EFFECT FETCH KOS & CEK LOGIN
  useEffect(() => {
    // 1. Cek Token Login
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      setIsLoggedIn(true);
      const user = JSON.parse(userStr);
      setUserName(user.user_name.split(' ')[0]);
      setUserRole(user.role);
      setUserAvatar(user.avatar_url || null);
    }

    // 2. Fetch Data Kos dan Fasilitas sekaligus
    const headers = { 'Accept': 'application/json' };
    Promise.all([
      fetch(`${API_BASE}/kos`, { headers }).then(r => r.json()),
      fetch(`${API_BASE}/facilities`, { headers }).then(r => r.json()),
    ])
      .then(([kosData, facData]) => {
        if (kosData.success)  setKosList(kosData.data);
        if (facData.success)  setListFasilitas(facData.data);
      })
      .catch((error) => console.error('Gagal mengambil data:', error))
      .finally(() => setIsLoading(false));
  }, []);


  const kosTabs = ['Semua', ...new Set(kosList.map((k) => k.gender_type).filter(Boolean))];
  const shownKos = (kosTab === 'Semua' ? kosList : kosList.filter((k) => k.gender_type === kosTab)).slice(0, 6);
  const rupiah = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;
  const priceSummary = minPrice && maxPrice ? `${rupiah(minPrice)} – ${rupiah(maxPrice)}`
    : minPrice ? `Mulai ${rupiah(minPrice)}`
    : maxPrice ? `Maks. ${rupiah(maxPrice)}`
    : 'Semua harga';
  const otherFilterSummary = [isAvailable && 'Ada kamar', facilities.length && `${facilities.length} fasilitas`].filter(Boolean).join(', ') || 'Semua';
  const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2';
  const navItems = [
    { label: 'Wishlist', onClick: () => onNavigate(isLoggedIn ? 'wishlist' : 'login') },
    { label: 'Riwayat', onClick: () => onNavigate(isLoggedIn ? 'riwayat' : 'login') },
    { label: 'Setting', onClick: () => setSettingOpen(true) },
  ];

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900 flex flex-col">
      {/* Navbar menempel saat scroll; wrapper h-0 supaya navbar menumpuk di atas foto hero */}
      <div className="sticky top-0 z-40 h-0">
          <header className={`mx-3 md:mx-5 mt-3 md:mt-5 flex flex-wrap items-center justify-between gap-y-3 px-4 md:px-8 rounded-[28px] md:rounded-full transition-[background-color,box-shadow,padding] duration-300 motion-reduce:transition-none ${scrolled || menuOpen ? 'bg-white/95 backdrop-blur-md shadow-md py-2.5 md:py-2' : 'py-4 md:py-6'}`}>
            <a href="/" onClick={(e) => e.preventDefault()} className={`order-1 rounded-lg ${ring}`}>
              <img src={LogoKosfinder} alt="KosFinder+" className="h-8 md:h-10 w-auto" />
            </a>

            <div className="order-2 md:order-3 flex items-center gap-2 md:gap-3">
              {isLoggedIn ? (
                <>
                  {userRole === 'pemilik' && (
                    <button onClick={() => onNavigate('kelola-kos')} className={`hidden md:inline-flex items-center min-h-11 bg-amber-500 hover:bg-amber-600 text-white px-4 rounded-full font-semibold transition-colors text-sm cursor-pointer ${ring}`}>
                      Kelola Kos
                    </button>
                  )}
                  <CartButton onClick={() => onNavigate('keranjang')} />
                  <button onClick={() => onNavigate('profil')} aria-label="Profil" className={`w-11 h-11 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center hover:bg-blue-200 transition overflow-hidden border-2 border-white cursor-pointer ${ring}`}>
                    {userAvatar ? <img src={userAvatar} alt="" className="w-full h-full object-cover" /> : userName.charAt(0).toUpperCase()}
                  </button>
                </>
              ) : (
                <div className="hidden md:flex items-center gap-3">
                  <button onClick={() => onNavigate('login')} className={`min-h-11 px-4 rounded-full text-sm font-medium text-gray-900 bg-white/50 hover:bg-white/80 transition-colors cursor-pointer ${ring}`}>
                    Masuk
                  </button>
                  <button onClick={() => onNavigate('register')} className={`min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 rounded-full text-sm font-semibold transition-colors shadow-sm cursor-pointer ${ring}`}>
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

            {/* Belum login: Wishlist/Riwayat tetap bisa diklik, diarahkan ke halaman login */}
            <nav className={`hidden md:flex order-2 items-center gap-1 rounded-full p-1 text-sm font-medium text-gray-700 border transition-colors ${scrolled ? 'bg-blue-50 border-blue-100' : 'bg-white/55 backdrop-blur-md border-white/70'}`}>
              {navItems.map(({ label, onClick }) => (
                <button key={label} type="button" onClick={onClick} className="min-h-10 px-4 rounded-full hover:bg-blue-100 hover:text-blue-800 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gray-900">
                  {label}
                </button>
              ))}
            </nav>

            {menuOpen && (
              <nav id="menu-hp" aria-label="Menu" className="md:hidden order-4 w-full border-t border-blue-100 pt-2 pb-1 flex flex-col text-[15px] font-medium text-gray-800">
                {navItems.map(({ label, onClick }) => (
                  <button key={label} type="button" onClick={() => { setMenuOpen(false); onClick(); }} className={`min-h-12 px-3 text-left rounded-2xl hover:bg-blue-50 transition-colors cursor-pointer ${ring}`}>
                    {label}
                  </button>
                ))}
                {isLoggedIn ? (
                  userRole === 'pemilik' && (
                    <button type="button" onClick={() => { setMenuOpen(false); onNavigate('kelola-kos'); }} className={`mt-2 min-h-12 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-semibold transition-colors cursor-pointer ${ring}`}>
                      Kelola Kos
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
      <main className="flex-1 w-full flex flex-col pt-3 md:pt-5">
        {/* HERO — ruang atas untuk navbar. Tanpa overflow-hidden agar dropdown filter tidak terpotong */}
        <section className="relative mx-3 md:mx-5 rounded-[28px] md:rounded-[36px] min-h-[600px] md:min-h-[640px] pt-32 md:pt-28 pb-4 md:pb-8 flex flex-col">
          <div className="absolute inset-0 rounded-[inherit] overflow-hidden bg-blue-100" aria-hidden="true">
            {HERO_SLIDES.map((s, i) => (
              <img
                key={s.src}
                src={s.src}
                alt=""
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1500ms] ease-in-out motion-reduce:transition-none ${i === slide ? 'opacity-100' : 'opacity-0'}`}
              />
            ))}
          </div>
          <div className="absolute inset-0 rounded-[inherit] bg-blue-50/80 md:bg-transparent md:bg-gradient-to-r md:from-blue-50/95 md:via-blue-50/70 md:to-transparent"></div>


          <div className="relative z-10 flex-1 flex flex-col justify-center pb-10 md:pb-14">
            <div className="w-full max-w-6xl mx-auto px-6 md:px-14 pt-6">
              <div className="max-w-xl">
                <h1 className="font-poppins text-4xl md:text-6xl font-bold leading-[1.1] tracking-tight text-balance">
                  Capek <span className="text-blue-600">survei kos</span> satu-satu?
                </h1>
                <p className="mt-5 text-gray-800 text-base md:text-xl leading-relaxed">Cek kamarnya dari sini dulu. Kalau cocok, tinggal pesan.</p>
              </div>
            </div>

            {/* Search bar satu pil di bawah foto; label kecil tetap terlihat di tiap bagian */}
            <div className="w-full max-w-6xl mx-auto px-3 md:px-14 mt-8 md:mt-10">
              <form
                id="area-pencarian"
                role="search"
                onSubmit={(e) => { e.preventDefault(); handleSearch(); }}
                className="bg-white rounded-3xl md:rounded-full shadow-[0_20px_50px_-20px_rgba(16,24,40,0.4)] p-2 md:pl-3 grid grid-cols-3 md:flex md:items-center gap-1 md:gap-0 max-w-4xl"
              >
                <label htmlFor="cari-lokasi" className="col-span-3 md:flex-[1.6] min-w-0 flex items-center gap-3 rounded-2xl md:rounded-full px-4 py-2.5 hover:bg-gray-100 focus-within:bg-gray-100 cursor-text transition-colors">
                  <Icon name="pin" className="w-5 h-5 text-blue-600 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-gray-500">Lokasi atau kampus</span>
                    <input
                      id="cari-lokasi"
                      type="text"
                      placeholder="Contoh: UGM, Depok"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      className="w-full bg-transparent outline-none text-sm font-medium text-gray-900 placeholder:text-gray-400 placeholder:font-normal"
                    />
                  </span>
                </label>

                {[
                  { key: 'gender', label: 'Tipe kos', value: genders.length ? genders.join(', ') : 'Semua tipe', active: genders.length > 0 },
                  { key: 'price', label: 'Harga / bulan', value: priceSummary, active: !!(minPrice || maxPrice) },
                  { key: 'facilities', label: 'Filter lain', value: otherFilterSummary, active: isAvailable || facilities.length > 0 },
                ].map((f) => (
                  <div key={f.key} className="relative min-w-0 md:flex-1 md:border-l md:border-gray-200">
                    <button
                      type="button"
                      aria-expanded={openDropdown === f.key}
                      aria-haspopup="true"
                      onClick={() => toggleDropdown(f.key)}
                      className={`w-full text-left rounded-2xl md:rounded-full px-3 md:px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${openDropdown === f.key ? 'bg-gray-100' : 'hover:bg-gray-100'}`}
                    >
                      <span className="min-w-0">
                        <span className="block text-xs text-gray-500">{f.label}</span>
                        <span className={`block truncate text-sm font-medium ${f.active ? 'text-blue-700' : 'text-gray-900'}`}>{f.value}</span>
                      </span>
                      <Icon name="chevron" className={`w-4 h-4 shrink-0 text-gray-500 transition-transform ${openDropdown === f.key ? 'rotate-180' : ''}`} />
                    </button>
                    {f.key === 'gender' && openDropdown === 'gender' && (
                    <div className="absolute top-full left-0 mt-3 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl p-2 z-50">
                      {['Pria', 'Wanita', 'Campur'].map((g) => (
                        <label key={g} className="flex items-center gap-3 min-h-11 px-3 hover:bg-blue-50 rounded-xl cursor-pointer"><input type="checkbox" checked={genders.includes(g)} onChange={() => toggleGender(g)} className="w-4 h-4 accent-blue-600" /><span className="text-sm text-gray-800">{g}</span></label>
                      ))}
                    </div>
                  )}
                    {f.key === 'price' && openDropdown === 'price' && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 md:left-0 md:translate-x-0 mt-3 w-64 bg-white border border-gray-100 rounded-2xl shadow-xl p-4 z-50 flex flex-col gap-3">
                      <div><label htmlFor="harga-min" className="block text-xs font-medium text-gray-700 mb-1">Minimal (Rp)</label><input id="harga-min" type="number" min={0} placeholder="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="w-full h-11 border border-gray-300 rounded-xl px-3 text-sm outline-none focus:border-blue-600" /></div>
                      <div><label htmlFor="harga-max" className="block text-xs font-medium text-gray-700 mb-1">Maksimal (Rp)</label><input id="harga-max" type="number" min={0} placeholder="2000000" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="w-full h-11 border border-gray-300 rounded-xl px-3 text-sm outline-none focus:border-blue-600" /></div>
                    </div>
                  )}
                    {f.key === 'facilities' && openDropdown === 'facilities' && (
                    <div className="absolute top-full right-0 mt-3 w-64 bg-white border border-gray-100 rounded-2xl shadow-xl p-2 z-50 max-h-64 overflow-y-auto">
                      <label className="flex items-center gap-3 min-h-11 px-3 hover:bg-blue-50 rounded-xl cursor-pointer border-b border-gray-100 mb-1"><input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} className="w-4 h-4 accent-blue-600" /><span className="text-sm font-medium text-gray-900">Masih ada kamar kosong</span></label>
                      <p className="px-3 pt-2 pb-1 text-xs font-medium text-gray-500">Fasilitas</p>
                      {listFasilitas.length === 0 && <p className="px-3 py-2 text-sm text-gray-600">Daftar fasilitas belum tersedia.</p>}
                      {listFasilitas.map((fac) => (
                        <label key={fac.facility_id} className="flex items-center gap-3 min-h-11 px-3 hover:bg-blue-50 rounded-xl cursor-pointer"><input type="checkbox" checked={facilities.includes(fac.facility_id)} onChange={() => toggleFacility(fac.facility_id)} className="w-4 h-4 accent-blue-600" /><span className="text-sm text-gray-800">{fac.facility_name}</span></label>
                      ))}
                    </div>
                  )}
                  </div>
                ))}

                <button type="submit" className="col-span-3 md:ml-2 h-12 md:h-14 px-7 rounded-2xl md:rounded-full bg-blue-600 hover:bg-blue-700 text-white font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
                  <Icon name="search" />
                  Cari
                </button>
              </form>
            </div>
          </div>

          {HERO_SLIDES[slide].credit && (
            <p className="hidden md:block absolute bottom-10 right-8 z-10 text-xs text-white bg-black/40 backdrop-blur px-3 py-1 rounded-full">
              Foto: {HERO_SLIDES[slide].credit} / Unsplash
            </p>
          )}
        </section>


        {/* PROMO — foto kamar mahasiswa + stiker diskon */}
        <section className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-12 md:mt-16">
          <div className="relative overflow-hidden rounded-[28px] md:rounded-[36px] min-h-[420px] md:min-h-[380px] flex items-end md:items-center bg-yellow-100">
            {/* Dicerminkan supaya orangnya di kanan dan teks muat di kiri */}
            <img
              src={unsplash('1758521540517-18c081ca355b')}
              alt=""
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-[30%_center] -scale-x-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-yellow-100 via-yellow-100/90 to-yellow-100/10 md:bg-gradient-to-r md:from-yellow-100 md:via-yellow-100/85 md:to-transparent"></div>

            <div className="relative z-10 px-6 pb-8 pt-40 md:px-14 md:py-12 max-w-lg">
              <span className="inline-block bg-blue-600 text-white rounded-full px-4 py-1.5 text-sm font-medium">Khusus mahasiswa baru</span>
              <h2 className="mt-5 font-poppins text-3xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.1]">
                Hemat 20%{' '}
                <span className="font-normal text-gray-700">untuk sewa bulan pertama.</span>
              </h2>
              <p className="mt-4 text-gray-800 leading-relaxed">Berlaku di kos yang ikut promo. Cari kos dekat kampusmu dan pesan langsung di KosFinder+.</p>
              <button
                type="button"
                onClick={() => {
                  const box = document.getElementById('area-pencarian');
                  box?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
                  box?.querySelector('input')?.focus({ preventScroll: true });
                }}
                className={`mt-7 min-h-11 bg-gray-900 hover:bg-black text-white px-5 rounded-full text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${ring}`}
              >
                <Icon name="search" />
                Cari kos sekarang
              </button>
            </div>

            {/* Stiker harga: elemen yang paling menonjol */}
            <div aria-hidden="true" className="absolute top-5 right-5 md:top-auto md:bottom-10 md:right-12 w-28 h-28 md:w-40 md:h-40 rounded-full bg-blue-600 text-white flex flex-col items-center justify-center rotate-[-10deg] shadow-[0_16px_40px_-12px_rgba(21,93,252,0.6)] ring-4 ring-yellow-400">
              <span className="text-4xl md:text-6xl font-semibold tracking-tighter leading-none">20%</span>
              <span className="mt-1 text-[11px] md:text-sm font-medium text-yellow-100">bulan pertama</span>
            </div>
            <p className="absolute bottom-3 right-5 z-10 hidden md:block text-[11px] text-white/90">Foto: Vitaly Gariev / Unsplash</p>
          </div>
        </section>

        {/* CARA SEWA — kiri daftar langkah, kanan preview tampilan aplikasi */}
        <section ref={stepsRef} className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:h-[260vh]">
          <div ref={stepsStickyRef} className="md:sticky md:top-24 md:pt-6">
            <h2 className="font-poppins text-3xl md:text-[2.5rem] font-semibold tracking-tight leading-[1.15]">Cara sewa kos di KosFinder+</h2>

            <div className="mt-8 md:mt-10 grid md:grid-cols-[1fr_1.05fr] gap-6 md:gap-12 items-start">
              <div className="flex gap-3 md:gap-4">
              <div className="w-1.5 shrink-0 rounded-full bg-blue-100 relative overflow-hidden" aria-hidden="true">
                <div className="absolute inset-x-0 top-0 rounded-full bg-yellow-400 transition-[height] duration-300 motion-reduce:transition-none" style={{ height: `${((activeStep + 1) / LANGKAH_SEWA.length) * 100}%` }} />
              </div>
              <ol className="flex-1 border-t border-blue-200">
                {LANGKAH_SEWA.map((step, i) => {
                  const open = activeStep === i;
                  return (
                    <li key={step.title} className="border-b border-blue-200">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => goToStep(i)}
                        className={`w-full flex items-start gap-4 px-4 py-4 my-1 rounded-2xl text-left transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gray-900 ${open ? 'bg-blue-100' : 'hover:bg-white/70'}`}
                      >
                        <span className={`w-11 h-11 shrink-0 flex items-center justify-center transition-colors ${open ? 'text-blue-700' : 'text-blue-500'}`}>
                          <Icon name={step.icon} className="w-5 h-5" />
                        </span>
                        <span className="flex-1 pt-2.5">
                          <span className="block text-lg font-medium leading-tight">{step.title}</span>
                          {open && <span className="block mt-2 text-gray-700 leading-relaxed motion-safe:animate-[stepIn_0.35s_ease-out]">{step.desc}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              </div>

              <div className="bg-yellow-100 rounded-3xl p-5 md:p-8 md:h-[440px] flex flex-col">
                <div key={activeStep} className="flex-1 flex items-center justify-center motion-safe:animate-[stepIn_0.35s_ease-out]" aria-hidden="true">
                  <StepPreview step={activeStep} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* KOS PILIHAN — panel gelap */}
        <section className="mx-3 md:mx-5 mt-20 md:mt-28 rounded-[28px] md:rounded-[36px] bg-blue-800 text-white px-5 py-12 md:px-12 md:py-16">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-[1fr_2fr] gap-6 md:gap-10 items-start">
              <span className="w-fit border border-white/40 rounded-full px-4 py-1.5 text-sm text-white/80">Kos di KosFinder+</span>
              <h2 className="font-poppins text-3xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.1]">
                Kos dekat kampus,{' '}
                <span className="font-normal text-white/55">siap kamu tempati.</span>
              </h2>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tipe kos">
                {kosTabs.map((tab) => (
                  <button
                    key={tab}
                    role="tab"
                    aria-selected={kosTab === tab}
                    onClick={() => setKosTab(tab)}
                    className={`min-h-11 px-5 rounded-full text-sm font-medium transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white ${kosTab === tab ? 'bg-yellow-400 text-gray-900' : 'border border-white/25 text-white/80 hover:bg-white/10'}`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <button onClick={handleSearch} className="min-h-11 flex items-center gap-2 px-5 text-sm font-medium text-white border border-white/40 hover:bg-white/10 transition-colors cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white">
                <Icon name="grid" />
                Lihat semua kos
              </button>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center h-60" role="status">
                <div className="animate-spin motion-reduce:animate-none rounded-full h-10 w-10 border-b-2 border-white"></div>
                <span className="ml-3 text-white/70">Memuat data kos...</span>
              </div>
            ) : shownKos.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-white/15 px-6 py-14 text-center">
                <p className="font-semibold">Belum ada kos yang tampil di sini</p>
                <p className="mt-1 text-sm text-white/70">Coba cari berdasarkan nama kampus atau daerah lewat kolom pencarian di atas.</p>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                {shownKos.map((kos) => (
                  <button
                    key={kos.kos_id}
                    type="button"
                    onClick={() => onNavigate(`detail-${kos.kos_id}`)}
                    className="group relative h-[380px] rounded-3xl overflow-hidden text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <img src={kos.image_url} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"></div>
                    {kos.gender_type && (
                      <span className="absolute top-4 right-4 bg-black/40 backdrop-blur border border-white/30 rounded-full px-3 py-1 text-xs font-medium">{kos.gender_type}</span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="text-xl font-semibold leading-tight">{kos.kos_name}</p>
                      <p className="mt-1 text-sm text-white/75">
                        {kos.city}{kos.city ? ', ' : ''}{kos.average_rating ? `rating ${Number(kos.average_rating).toFixed(1)}` : 'belum ada ulasan'}
                      </p>
                      <div className="mt-4 flex items-center justify-between gap-3 border border-white/35 rounded-full px-4 py-2.5 group-hover:bg-yellow-400 group-hover:border-yellow-400 group-hover:text-gray-900 transition-colors">
                        <span className="text-sm">
                          <span className="font-semibold">Rp {Number(kos.price).toLocaleString('id-ID')}</span>
                          <span className="opacity-70"> /bulan</span>
                        </span>
                        <span className="text-sm font-medium">Lihat</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* FAQ */}
        <section className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:mt-28 mb-20 md:mb-28 grid md:grid-cols-[1fr_2fr] gap-8 md:gap-10">
          <div>
            <span className="inline-block bg-blue-100 text-blue-800 rounded-full px-4 py-1.5 text-sm font-medium">Pertanyaan</span>
            <p className="mt-6 text-gray-700 leading-relaxed max-w-xs">Belum ketemu jawabannya?</p>
            <button
              type="button"
              onClick={() => onNavigate('bantuan')}
              className={`mt-4 min-h-11 bg-blue-600 text-white hover:bg-blue-700 transition-colors rounded-full px-5 text-sm font-medium cursor-pointer ${ring}`}
            >
              Tanya KosFinder+
            </button>
          </div>
          <div>
            <h2 className="font-poppins text-3xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.1] mb-8">
              Yang sering ditanyakan{' '}
              <span className="font-normal text-gray-500">sebelum menyewa.</span>
            </h2>
            <div className="border-t border-blue-200">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group border-b border-blue-200">
                  <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-gray-900 rounded-lg [&::-webkit-details-marker]:hidden">
                    {q}
                    <span className="shrink-0 w-11 h-11 rounded-full bg-white flex items-center justify-center text-xl text-blue-700 transition-[transform,background-color] group-open:rotate-45 group-open:bg-yellow-400 group-open:text-gray-900 motion-reduce:transition-none" aria-hidden="true">+</span>
                  </summary>
                  <p className="pb-6 pr-14 text-gray-700 leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-3 md:mx-5 mb-3 md:mb-5 rounded-[28px] md:rounded-[36px] bg-gray-900 text-white px-6 py-10 md:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-lg font-semibold">KosFinder<span className="text-yellow-400">+</span></p>
            <p className="mt-1 text-sm text-white/70">Platform pencarian kos untuk mahasiswa.</p>
          </div>
          <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-2 gap-y-1 text-sm text-white/80">
            {[
              { label: 'Tentang Kami', key: 'tentang' },
              { label: 'Kebijakan Privasi', key: 'kebijakan' },
              { label: 'Kredit & Atribut', key: 'kredit' },
              { label: 'Bantuan', key: 'bantuan' },
            ].map((l) => (
              <button key={l.key} onClick={() => onNavigate(l.key)} className="min-h-11 px-3 rounded-full hover:bg-white/10 hover:text-white transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white">
                {l.label}
              </button>
            ))}
          </nav>
        </div>
        <p className="max-w-6xl mx-auto mt-8 pt-6 border-t border-white/10 text-xs text-white/60">© {new Date().getFullYear()} KosFinder+</p>
      </footer>

      {/* SETTING SIDEBAR OVERLAY */}
      {settingOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSettingOpen(false)}
          />
          
          <div className="relative w-full max-w-sm bg-gray-100 h-full overflow-y-auto shadow-2xl flex flex-col animate-slideInRight">
            
            <div className="bg-white px-5 pt-12 pb-4 flex items-center justify-between border-b border-gray-200">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden border-2 border-blue-200">
                  {isLoggedIn ? (
                    userAvatar ? (
                      <img src={userAvatar} alt={userName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-blue-600 font-bold text-xl">{userName.charAt(0).toUpperCase()}</span>
                    )
                  ) : (
                    <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                    </svg>
                  )}
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-base">{isLoggedIn ? userName : 'Tamu'}</p>
                  <p className="text-gray-400 text-xs">{isLoggedIn ? 'Pengguna KosFinder' : 'Belum masuk'}</p>
                </div>
              </div>
              <button onClick={() => setSettingOpen(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>

            <div className="flex-1 px-4 py-5 space-y-6">

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 mb-2">Profil</p>
                <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-100 shadow-sm">
                  <button
                    onClick={() => { setSettingOpen(false); onNavigate('profil'); }}
                    className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition text-left"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Ubah Profil</p>
                      <p className="text-[11px] text-gray-400">Nama, foto, dan info pribadi</p>
                    </div>
                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 mb-2">Riwayat</p>
                <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-100 shadow-sm">
                  <button
                    onClick={() => { setSettingOpen(false); onNavigate('pesanan'); }}
                    className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition text-left"
                  >
                    <p className="text-sm font-semibold text-gray-800">Pesanan Saya</p>
                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                    </svg>
                  </button>
                  <button
                    onClick={() => { setSettingOpen(false); onNavigate('riwayat'); }}
                    className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition text-left"
                  >
                    <p className="text-sm font-semibold text-gray-800">Riwayat Pencarian</p>
                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 mb-2">Keamanan</p>
                <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-100 shadow-sm">
                  <button
                    onClick={() => { setSettingOpen(false); onNavigate('profil'); }}
                    className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition text-left"
                  >
                    <p className="text-sm font-semibold text-gray-800">Ubah Password</p>
                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 mb-2">Bantuan</p>
                <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-100 shadow-sm">
                  <button
                    onClick={() => { setSettingOpen(false); onNavigate('bantuan'); }}
                    className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition text-left"
                  >
                    <p className="text-sm font-semibold text-gray-800">Tanya KosFinder+</p>
                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 mb-2">Lainnya</p>
                <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-100 shadow-sm">
                  {[
                    { label: 'Tentang Kami', key: 'tentang' },
                    { label: 'Kebijakan Privasi', key: 'kebijakan' },
                    { label: 'Kredit & Atribut', key: 'kredit' },
                  ].map(item => (
                    <button
                      key={item.key}
                      onClick={() => { setSettingOpen(false); onNavigate(item.key); }}
                      className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition text-left"
                    >
                      <p className="text-sm font-semibold text-gray-800">{item.label}</p>
                      <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-4 pb-8 pt-2">
              <button
                onClick={() => { setSettingOpen(false); handleLogout(); }}
                className="w-full flex items-center justify-center gap-2 border border-red-200 text-red-500 hover:bg-red-50 transition py-3 rounded-2xl font-semibold text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                </svg>
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes stepIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slideInRight {
          animation: slideInRight 0.25s cubic-bezier(0.32, 0.72, 0, 1) forwards;
        }
      `}</style>
    </div>
  );
}