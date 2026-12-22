import { useState, useEffect, useRef } from 'react';
import HomeHeader from '../components/HomeHeader';
import HomeFooter from '../components/HomeFooter';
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
    wifi: <><path d="M5 12.55a11 11 0 0 1 14 0" /><path d="M1.42 9a16 16 0 0 1 21.16 0" /><path d="M8.53 16.11a6 6 0 0 1 6.95 0" /><path d="M12 20h.01" /></>,
    snow: <><path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07L19.07 4.93" /></>,
    bath: <><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.68 3 4 3.68 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" /><path d="M2 12h20" /><path d="M7 19v2M17 19v2" /></>,
    users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    x: <path d="M6 6l12 12M18 6L6 18" />,
    star: <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />,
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
  return <svg viewBox="0 0 21 21" className="w-20 h-20" shapeRendering="crispEdges" fill="#101828">{cells}{box(0, 0)}{box(14, 0)}{box(0, 14)}</svg>;
}

// Meniru UI asli (Cari Kos, Detail Kos, modal keranjang, pembayaran QRIS) dalam versi mini.
// Perbarui bagian ini setiap kali UI aslinya berubah.
function StepPreview({ step }) {
  const card = 'w-full max-w-sm bg-white rounded-3xl border border-gray-200';
  const star = <svg className="w-3 h-3 text-yellow-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" /></svg>;

  // 1. Cari kos — pencarian, filter aktif, kartu daftar (KosListItem)
  if (step === 0) return (
    <div className="w-full max-w-sm">
      <div className="flex items-center gap-2 h-11 rounded-full bg-white border border-gray-200 px-4 text-sm text-gray-900">
        <Icon name="search" className="w-4 h-4 text-gray-400" /> ITS
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-medium">
        {['Kos putri', '< Rp1 jt'].map((c) => (
          <span key={c} className="inline-flex items-center gap-1 rounded-full bg-blue-600 text-white pl-2.5 pr-2 py-1">{c}<Icon name="x" className="w-3 h-3" /></span>
        ))}
        <span className="text-red-600 underline underline-offset-2 ml-1">Hapus semua</span>
      </div>
      <div className="mt-3 space-y-2.5">
        {[
          { name: 'Kos Melati Putri', area: 'Keputih, Surabaya', price: '850.000', img: thumb('1781249144056-ec397e444dfa'), rate: '4,8', sisa: '3 kamar kosong', tone: 'bg-green-50 text-green-700', fac: 'AC · WiFi · KM dalam' },
          { name: 'Wisma Kenanga', area: 'Mulyosari, Surabaya', price: '950.000', img: thumb('1765464184843-105e144bd54b'), rate: '4,6', sisa: 'Tinggal 1 kamar', tone: 'bg-red-50 text-red-700', fac: 'Kipas · WiFi · Parkir' },
        ].map((k) => (
          <div key={k.name} className="flex gap-2.5 bg-white rounded-2xl border border-gray-200 p-1.5">
            <div className="relative w-24 shrink-0 self-stretch rounded-xl overflow-hidden">
              <img src={k.img} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
              <span className="absolute top-1 left-1 flex items-center gap-0.5 rounded-full bg-white/95 px-1.5 py-px text-[9px] font-semibold text-gray-900">{star}{k.rate}</span>
            </div>
            <div className="flex-1 min-w-0 py-1 pr-1.5">
              <div className="flex items-start justify-between gap-1.5">
                <p className="font-poppins text-xs font-semibold text-gray-900 truncate">{k.name}</p>
                <span className={`shrink-0 rounded-full px-1.5 py-px text-[9px] font-medium ${k.tone}`}>{k.sisa}</span>
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-gray-500"><Icon name="pin" className="w-3 h-3 text-blue-600" />{k.area}</p>
              <p className="mt-0.5 text-[10px] text-gray-500 truncate">✓ {k.fac}</p>
              <div className="mt-1.5 pt-1.5 border-t border-gray-100 flex items-center justify-between">
                <p className="text-xs font-bold text-blue-600">Rp{k.price}<span className="font-normal text-gray-500"> /bulan</span></p>
                <span className="rounded-full bg-blue-600 text-white text-[9px] font-semibold px-2 py-1">Lihat kamar ›</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // 2. Cek detail — kartu "Pesan kamar": harga, pilihan tipe kamar, dua tombol
  if (step === 1) return (
    <div className={`${card} p-4`}>
      <p className="flex items-baseline gap-1">
        <span className="text-xs text-gray-500">Mulai</span>
        <span className="font-poppins text-xl font-bold text-blue-600">Rp850.000</span>
        <span className="text-xs text-gray-500">/bulan</span>
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-green-700"><span className="w-1.5 h-1.5 rounded-full bg-green-600" />4 kamar tersedia</p>
      <div className="mt-3 pt-3 border-t border-gray-100">
        <p className="text-xs font-semibold text-gray-900">Pilih tipe kamar <span className="font-normal text-gray-400">· 2 pilihan</span></p>
        {[
          { t: 'Kamar standar', p: 'Rp 850.000', f: 'Kipas · KM luar', s: 'Sisa 3 kamar', on: true },
          { t: 'Kamar AC', p: 'Rp 1.100.000', f: 'AC · KM dalam', s: 'Sisa 1 kamar', on: false },
        ].map((r) => (
          <div key={r.t} className={`mt-2 flex items-start gap-2.5 rounded-xl border p-2.5 ${r.on ? 'border-blue-600 bg-blue-50/60' : 'border-gray-200'}`}>
            <span className={`mt-0.5 w-4 h-4 shrink-0 rounded-full border-2 flex items-center justify-center ${r.on ? 'border-blue-600' : 'border-gray-300'}`}>{r.on && <span className="w-2 h-2 rounded-full bg-blue-600" />}</span>
            <span className="flex-1 min-w-0">
              <span className="flex justify-between gap-2 text-xs"><span className="font-semibold text-gray-900">{r.t}</span><span className="font-semibold text-gray-900">{r.p}</span></span>
              <span className="block text-[10px] text-gray-500 mt-0.5">{r.f}</span>
              <span className={`block text-[10px] font-medium mt-0.5 ${r.on ? 'text-green-700' : 'text-red-600'}`}>{r.s}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <span className="h-9 rounded-full border border-gray-300 text-[11px] font-semibold text-gray-900 flex items-center justify-center">Tanya pemilik</span>
        <span className="h-9 rounded-full bg-blue-600 text-[11px] font-semibold text-white flex items-center justify-center">Pilih kamar</span>
      </div>
    </div>
  );

  // 3. Pesan kamar — modal "Tambah ke keranjang"
  if (step === 2) return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-3">
        <img src={thumb('1765464184843-105e144bd54b')} alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover" />
        <div className="min-w-0">
          <p className="font-poppins text-sm font-semibold text-gray-900">Kamar standar</p>
          <p className="text-xs text-gray-500">Kos Melati Putri</p>
          <p className="text-xs font-bold text-blue-600">Rp850.000 /bulan</p>
        </div>
      </div>
      <p className="mt-4 text-xs font-semibold text-gray-900">Mulai sewa</p>
      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {[['Hari ini', '23 Des'], ['Besok', '24 Des'], ['Jum', '25 Des'], ['Sab', '26 Des']].map(([top, bottom], i) => (
          <span key={top} className={`flex flex-col items-center rounded-xl border py-1.5 ${i === 0 ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-700'}`}>
            <span className="text-[10px]">{top}</span>
            <span className="text-xs font-semibold">{bottom}</span>
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs font-semibold text-gray-900">Lama sewa</p>
      <div className="mt-1.5 flex items-center justify-between rounded-xl border border-gray-200 p-1 pl-3">
        <span className="text-[11px] text-gray-500">{CART_MIN_MONTHS}–{CART_MAX_MONTHS} bulan</span>
        <span className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-700">−</span>
          <span className="w-12 text-center text-xs font-semibold text-gray-900">6 bulan</span>
          <span className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-700">+</span>
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-gray-500">Total</span>
        <span className="font-bold text-gray-900">Rp5.100.000 <span className="font-normal text-blue-600">(850rb × 6)</span></span>
      </div>
      <div className="mt-3 h-10 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center">Tambah ke keranjang</div>
    </div>
  );

  // 4. Bayar — panel QRIS di tab Pesanan saya
  return (
    <div className={`${card} p-3.5`}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] font-bold text-gray-900">KF-261223-JTMKYD</p>
        <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-semibold">Menunggu pembayaran</span>
      </div>
      <div className="mt-2.5 rounded-2xl bg-blue-50 p-2.5">
        <p className="flex items-center gap-1.5 rounded-xl bg-amber-100 text-amber-900 text-[10px] px-2.5 py-1.5">🕐 Bayar sebelum <strong className="font-semibold">24 Des, 21.00</strong></p>
        <div className="mt-2 flex gap-2.5">
          <div className="shrink-0 bg-white rounded-xl p-1.5"><QrMock /></div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="bg-white rounded-xl px-2.5 py-1.5">
              <p className="text-[9px] text-gray-500">Bayar tepat</p>
              <div className="flex items-center justify-between gap-1">
                <p className="font-poppins text-sm font-bold text-blue-600">Rp5.100.123</p>
                <span className="rounded-full border border-gray-200 px-1.5 text-[9px] text-gray-600">Salin</span>
              </div>
            </div>
            {['Scan QR', 'Bayar tepat', 'Unggah bukti'].map((t, i) => (
              <p key={t} className="flex items-center gap-1.5 text-[10px] text-gray-700"><span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">{i + 1}</span>{t}</p>
            ))}
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-white p-1.5">
          <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs">↑</span>
          <span className="text-[10px] font-semibold text-gray-900">Pilih screenshot</span>
        </div>
        <div className="mt-2 h-8 rounded-full bg-blue-600 text-white text-[11px] font-semibold flex items-center justify-center">Kirim bukti bayar</div>
      </div>
    </div>
  );
}

export default function Home({ onNavigate }) {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [activeStep, setActiveStep] = useState(0);
  const [kosTab, setKosTab] = useState('Semua');
  const [slide, setSlide] = useState(0);
  const stepsRef = useRef(null);
  const kosTrackRef = useRef(null);
  const [kosPaused, setKosPaused] = useState(false); // dijeda pengguna lewat tombol
  const [kosHover, setKosHover] = useState(false);   // dijeda sementara saat kursor/fokus di slider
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


  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const onScroll = () => {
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

  // Datang dari menu navbar di halaman lain: gulir ke bagian yang diminta
  useEffect(() => {
    const id = sessionStorage.getItem('home-scroll');
    if (!id) return;
    sessionStorage.removeItem('home-scroll');
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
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
  const shownKos = (kosTab === 'Semua' ? kosList : kosList.filter((k) => k.gender_type === kosTab)).slice(0, 12);
  const rupiah = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;
  const priceSummary = minPrice && maxPrice ? `${rupiah(minPrice)} – ${rupiah(maxPrice)}`
    : minPrice ? `Mulai ${rupiah(minPrice)}`
    : maxPrice ? `Maks. ${rupiah(maxPrice)}`
    : 'Semua harga';
  const otherFilterSummary = [isAvailable && 'Ada kamar', facilities.length && `${facilities.length} fasilitas`].filter(Boolean).join(', ') || 'Semua';
  const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2';
  // Slider kos: geser satu kartu; di ujung kembali ke awal (dan sebaliknya)
  const slideKos = (dir) => {
    const el = kosTrackRef.current;
    if (!el || !el.firstElementChild) return;
    const step = el.firstElementChild.offsetWidth + parseFloat(getComputedStyle(el).columnGap || 0);
    const max = el.scrollWidth - el.clientWidth;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let left = el.scrollLeft + dir * step;
    if (dir > 0 && el.scrollLeft >= max - 4) left = 0;
    if (dir < 0 && el.scrollLeft <= 4) left = max;
    el.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
  };
  // Ganti tab / data baru: kembali ke kartu pertama
  useEffect(() => {
    if (kosTrackRef.current) kosTrackRef.current.scrollLeft = 0;
  }, [kosTab, kosList]);
  // Geser otomatis tiap 4,5 detik; berhenti kalau dijeda, sedang di-hover/fokus, tab browser tersembunyi, atau pengguna memilih kurangi gerakan
  const kosAutoplay = !kosPaused && !kosHover && !isLoading && shownKos.length > 1;
  useEffect(() => {
    if (!kosAutoplay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => { if (!document.hidden) slideKos(1); }, 4500);
    return () => clearInterval(id);
  }, [kosAutoplay]);

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900 flex flex-col">
      {/* Navbar menempel saat scroll; menumpuk di atas foto hero */}
      <HomeHeader onNavigate={onNavigate} onHome />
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


        {/* CARA SEWA — kiri daftar langkah, kanan preview tampilan aplikasi */}
        <section id="cara-sewa" ref={stepsRef} className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:h-[260vh] scroll-mt-28">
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
        <section id="daftar-kos" className="mx-3 md:mx-5 mt-20 md:mt-28 rounded-[28px] md:rounded-[36px] bg-blue-800 text-white px-5 py-12 md:px-12 md:py-16 scroll-mt-28">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-poppins text-3xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.1] max-w-2xl">
              Kos dekat kampus,{' '}
              <span className="font-normal text-white/55">siap kamu tempati.</span>
            </h2>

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
                <button onClick={handleSearch} className="group min-h-12 flex items-center gap-2 pl-6 pr-5 text-sm md:text-base font-semibold text-gray-900 bg-yellow-400 hover:bg-yellow-300 shadow-[0_12px_30px_-10px_rgba(250,204,21,0.6)] transition-colors cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-800">
                  Lihat semua kos
                  <svg className="w-4 h-4 motion-safe:transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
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
              <div
                id="slider-kos"
                ref={kosTrackRef}
                onMouseEnter={() => setKosHover(true)}
                onMouseLeave={() => setKosHover(false)}
                onFocus={() => setKosHover(true)}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setKosHover(false); }}
                role="region"
                aria-roledescription="carousel"
                aria-label="Daftar kos"
                className="mt-8 -mx-5 md:-mx-12 px-5 md:px-12 flex gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory scroll-px-5 md:scroll-px-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {shownKos.map((kos) => {
                  const sisa = parseInt(kos.available_unit ?? 0);
                  // Fakta 2x2: tipe, kamar kosong, lalu dua fasilitas pertama
                  const facts = [
                    { icon: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75', label: `Kos ${String(kos.gender_type || '').toLowerCase()}` },
                    { icon: 'M2 4v16M2 8h18a2 2 0 012 2v10M2 17h20M6 8v9', label: sisa > 0 ? `${sisa} kamar kosong` : 'Kamar penuh' },
                    ...(kos.facilities || []).slice(0, 2).map((f) => ({ icon: 'M22 11.08V12a10 10 0 11-5.93-9.14M22 4L12 14.01l-3-3', label: f.facility_name })),
                  ];
                  return (
                    <button
                      key={kos.kos_id}
                      type="button"
                      onClick={() => onNavigate(`detail-${kos.kos_id}`)}
                      className="group relative shrink-0 snap-start w-[85%] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2.5rem)/3)] h-[440px] rounded-[28px] overflow-hidden text-left text-white cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-800"
                    >
                      <img src={kos.image_url} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out group-hover:scale-105" />
                      {/* Gelap di atas & bawah supaya teks terbaca di foto apa pun */}
                      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/0 via-45% to-black/60" aria-hidden="true" />

                      {/* Atas: nama, harga, rating */}
                      <div className="absolute inset-x-0 top-0 p-5">
                        <p className="text-xl font-semibold leading-tight line-clamp-2">{kos.kos_name}</p>
                        <p className="mt-2">
                          <span className="font-poppins text-3xl font-bold">Rp{Number(kos.price).toLocaleString('id-ID')}</span>
                          <span className="text-sm text-white/80"> /bulan</span>
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm">
                          <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                          <span>
                            {kos.average_rating ? <span className="font-semibold">{Number(kos.average_rating).toFixed(1)}</span> : <span className="text-white/80">Belum ada ulasan</span>}
                            {kos.city && <span className="text-white/75">, {kos.city}</span>}
                          </span>
                        </p>
                      </div>

                      {/* Bawah: panel kaca berisi fakta + tombol */}
                      <div className="absolute inset-x-3 bottom-3 rounded-[22px] bg-white/15 backdrop-blur-md border border-white/20 p-3">
                        <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 px-2 pt-1 pb-3">
                          {facts.map((f) => (
                            <li key={f.label} className="flex items-center gap-2 text-sm min-w-0">
                              <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d={f.icon} /></svg>
                              <span className="truncate">{f.label}</span>
                            </li>
                          ))}
                        </ul>
                        <span className="flex items-center justify-center gap-2 min-h-12 rounded-2xl bg-white text-gray-900 text-sm font-semibold transition-colors group-hover:bg-yellow-400">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10l9-7 9 7v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10" /></svg>
                          Lihat kos
                        </span>
                      </div>

                    </button>
                  );
                })}
              </div>
            )}

            {!isLoading && shownKos.length > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button type="button" onClick={() => slideKos(-1)} aria-label="Kos sebelumnya" aria-controls="slider-kos" className="w-12 h-12 rounded-full border border-white/40 text-white flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 19l-7-7 7-7" /></svg>
                </button>
                {/* Jeda/putar: wajib ada untuk konten yang bergerak sendiri */}
                <button type="button" onClick={() => setKosPaused((p) => !p)} aria-label={kosPaused ? 'Putar slider otomatis' : 'Jeda slider otomatis'} aria-pressed={kosPaused} className="w-10 h-10 rounded-full text-white/80 flex items-center justify-center hover:bg-white/10 hover:text-white transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d={kosPaused ? 'M8 5v14l11-7z' : 'M7 5h3v14H7zM14 5h3v14h-3z'} /></svg>
                </button>
                <button type="button" onClick={() => slideKos(1)} aria-label="Kos berikutnya" aria-controls="slider-kos" className="w-12 h-12 rounded-full border border-white/40 text-white flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* PROMO — foto kamar mahasiswa + stiker diskon */}
        <section id="promo" className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:mt-28 scroll-mt-28">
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

        {/* FAQ — satu kolom */}
        <section id="faq" className="w-full max-w-3xl mx-auto px-4 md:px-8 mt-20 md:mt-28 scroll-mt-28" aria-labelledby="judul-faq">
          <h2 id="judul-faq" className="font-poppins text-3xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.1] text-center">
            Frequently Asked Questions
          </h2>
          <div className="mt-10 border-t border-blue-200">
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
          <p className="mt-8 text-center text-gray-700">
            Belum ketemu jawabannya?{' '}
            <button
              type="button"
              onClick={() => onNavigate('bantuan')}
              className={`font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-800 cursor-pointer rounded ${ring}`}
            >
              Tanya KosFinder+
            </button>
          </p>
        </section>

        {/* Ajakan daftar — hanya untuk tamu. Biru polos supaya tidak bersaing dengan kartu promo kuning di atas */}
        {!isLoggedIn && (
          <section className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:mt-28 mb-20 md:mb-28" aria-labelledby="judul-daftar">
            <div className="relative overflow-hidden rounded-[28px] md:rounded-[36px] bg-blue-600 text-white px-6 py-12 md:px-14 md:py-16">
              {/* Satu elemen dekoratif: siluet rumah besar terpotong di pojok */}
              <svg className="absolute -right-16 -bottom-20 w-80 h-80 md:w-[28rem] md:h-[28rem] text-white/10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5V21H3z" /><path d="M9.5 21v-6h5v6" />
              </svg>

              <div className="relative max-w-xl">
                <h2 id="judul-daftar" className="font-poppins text-3xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.1]">
                  Punya akun, urusan kos jadi lebih cepat.
                </h2>
                <ul className="mt-6 space-y-3 text-white/90">
                  {[
                    'Simpan kos incaran ke wishlist untuk dibandingkan nanti',
                    'Lihat lokasi lengkap dan hubungi pemilik lewat WhatsApp',
                    'Pesan kamar dan bayar dengan QRIS',
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-3">
                      <svg className="w-5 h-5 mt-0.5 shrink-0 text-yellow-300" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
                      {t}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="min-h-12 px-7 rounded-full bg-white text-blue-700 font-semibold hover:bg-yellow-300 hover:text-gray-900 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-600"
                  >
                    Daftar gratis
                  </button>
                  <p className="text-white/85 text-sm">
                    Sudah punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="font-semibold text-white underline underline-offset-4 cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      Masuk
                    </button>
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
        {isLoggedIn && <div className="mb-20 md:mb-28" />}
      </main>

      <HomeFooter onNavigate={onNavigate} />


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