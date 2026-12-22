import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import ImageLightbox from '../components/ImageLightbox';
import KosSerupa from '../components/KosSerupa';
import StarRating from '../components/StarRating';
import UlasanKos from '../components/UlasanKos';
import AddToCartModal from '../components/AddToCartModal';
import RoomTypeList from '../components/RoomTypeList';
import SiteHeader from '../components/SiteHeader';
import GallerySlider from '../components/GallerySlider';
import LogoLoader from '../components/LogoLoader';

// ── Fix default icon Leaflet ──────────────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// ── Custom marker merah ───────────────────────────────────────────────────────
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

// ── Fix: Leaflet tile layer kadang tidak render sempurna karena Tailwind reset ─
const leafletFixStyle = `
  .leaflet-container { z-index: 0; }
  .leaflet-tile-pane img { max-width: none !important; display: inline !important; }
  .leaflet-tile { width: 256px !important; height: 256px !important; }
`;



// Base URL icons dari Laravel public/icons/
const API_BASE = import.meta.env.VITE_API_BASE_URL;
const ICON_BASE_URL = `${import.meta.env.VITE_APP_BASE_URL}/icons/`;
const DEFAULT_ICONS = ['default-icon.svg', 'default-rule.svg', ''];

function ItemBubble({ iconUrl, label }) {
  const isCustomIcon = iconUrl && !DEFAULT_ICONS.includes(iconUrl);
  const fullUrl = isCustomIcon
    ? (iconUrl.startsWith('http') ? iconUrl : `${ICON_BASE_URL}${iconUrl}`)
    : null;

  return (
    <li className="flex items-center gap-3 min-w-0">
      <span className="w-10 h-10 shrink-0 rounded-xl border border-gray-200 flex items-center justify-center" aria-hidden="true">
        {fullUrl
          ? <img src={fullUrl} className="w-5 h-5 object-contain" alt="" />
          : <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg>}
      </span>
      <span className="text-sm font-medium text-gray-800 truncate">{label}</span>
    </li>
  );
}

export default function DetailKos({ kosId, onBack, onNavigate }) {
  const [kos, setKos] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isWishlisted, setIsWishlisted] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [userId, setUserId] = useState(null);
  const [cartRoom, setCartRoom] = useState(null); // tipe kamar yang sedang dimasukkan ke keranjang
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxStart, setLightboxStart] = useState(0);

  const [rating, setRating] = useState({ average: 0, total: 0 }); // ringkasan dari UlasanKos
  const [descOpen, setDescOpen] = useState(false);

  const mapSectionRef = useRef(null);


  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (token && userStr) {
      setIsLoggedIn(true);
      const user = JSON.parse(userStr);
      setUserRole(user.role);
      setUserId(user.user_id);
    }
  }, []);

  // ── Fetch detail kos + catat riwayat kunjungan ──────────────────────────
  useEffect(() => {
    setIsLoading(true);
    setError(null);
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    fetch(`${API_BASE}/kos/${kosId}`, { headers })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setKos(data.data);
          setIsWishlisted(data.data.is_wishlisted ?? false);

          // ── Catat riwayat kunjungan — fire and forget ──────────────────
          // Dipanggil setelah data berhasil dimuat agar kos_id sudah valid.
          // Tidak perlu await; error diabaikan agar tidak mengganggu UI.
          fetch(`${API_BASE}/kos/${kosId}/view`, {
            method: 'POST',
            headers: {
              'Accept': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }).catch(() => {});
          // ───────────────────────────────────────────────────────────────

        } else {
          setError('Data kos tidak ditemukan.');
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Gagal mengambil detail kos:', err);
        setError('Gagal memuat data. Periksa koneksi ke server.');
        setIsLoading(false);
      });
  }, [kosId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-blue-50 font-jakarta flex">
        <LogoLoader label="Memuat detail kos..." className="flex-1" />
      </div>
    );
  }

  if (error || !kos) {
    return (
      <div className="min-h-screen bg-blue-50 font-jakarta flex flex-col justify-center items-center gap-3">
        <p className="text-red-500 font-bold text-lg">{error || 'Data tidak ditemukan.'}</p>
        <button onClick={onBack} className="min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-full font-semibold cursor-pointer">Kembali</button>
      </div>
    );
  }

  const allImages = kos.images || [];
  const sortedImages = [
    ...allImages.filter(img => img.is_primary),
    ...allImages.filter(img => !img.is_primary),
  ];
  // Galeri atas: foto kos lalu foto semua tipe kamar
  const roomTypes = kos.room_types || [];
  const imageUrls = [...sortedImages, ...roomTypes.flatMap(room => room.images)].map(img => img.image_url).filter(Boolean);
  const fallbackUrl = 'https://images.unsplash.com/photo-1505693314120-0d443867891c?w=1000&q=80';
  const displayUrls = imageUrls.length > 0 ? imageUrls : [fallbackUrl];


  // Pesan kamar: bukan akun pemilik, bukan kos sendiri, dan kos aktif (aturan sama dengan backend).
  const isOwnKos = !!userId && userId === kos.owner_id;
  const isActive = kos.status === 'aktif';
  const canPick = !isOwnKos && userRole !== 'pemilik' && isActive;
  const canBook = isActive && Number(kos.available_unit) > 0;
  // Kamar terpilih; default = kamar pertama yang masih tersedia
  const bookableRooms = roomTypes.filter((r) => r.is_active && r.available_unit > 0);
  const selectedRoom = bookableRooms.find((r) => r.room_type_id === selectedRoomId) || bookableRooms[0] || null;
  const minPrice = roomTypes.length ? Math.min(...roomTypes.map((r) => Number(r.price) || 0)) : Number(kos.price) || 0;
  const pickRoom = (room) => (isLoggedIn ? setCartRoom(room) : onNavigate('login'));
  const scrollToRooms = () => document.getElementById('pilih-kamar')?.scrollIntoView({ behavior: 'smooth' });

  const openLightbox = (index) => {
    setLightboxStart(index);
    setLightboxOpen(true);
  };

  const toggleWishlist = async () => {
    if (wishlistLoading) return;
    const token = localStorage.getItem('token');
    if (!token) {
      onNavigate('login');
      return;
    }
    setWishlistLoading(true);
    const prev = isWishlisted;
    setIsWishlisted(v => !v);
    try {
      const res = await fetch(`${API_BASE}/kos/wishlist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ kos_id: kosId }),
      });
      const data = await res.json();
      setIsWishlisted(data.success ? data.is_wishlisted : prev);
    } catch {
      setIsWishlisted(prev);
    } finally {
      setWishlistLoading(false);
    }
  };

  const contactOwner = () => {
    if (!isLoggedIn) { onNavigate('login'); return; }
    const raw = kos.whatsapp_contact || '';
    if (!raw) {
      alert('Nomor WhatsApp pemilik belum tersedia.');
      return;
    }
    const digits = raw.replace(/\D/g, '');
    const normalized = digits.startsWith('0') ? '62' + digits.slice(1) : digits;
    // Catat lead untuk dashboard pemilik; tidak ditunggu supaya WhatsApp tetap langsung terbuka
    if (!isOwnKos) {
      fetch(`${API_BASE}/leads`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ kos_id: kosId }),
      }).catch(() => {});
    }
    window.open(`https://wa.me/${normalized}`, '_blank');
  };

  const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2';
  const lockIcon = (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
    </svg>
  );
  const sectionTitle = 'font-poppins text-xl font-bold mb-4';
  const description = kos.description || '';
  const longDesc = description.length > 280;
  const facts = [
    { icon: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z', label: `Kos ${String(kos.gender_type || '').toLowerCase()}` },
    { icon: 'M2 4v16M2 8h18a2 2 0 012 2v10M2 17h20M6 8v9', label: Number(kos.available_unit) > 0 ? `${kos.available_unit} kamar kosong` : 'Kamar penuh' },
    { icon: 'M3 21h18M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16M14 12h.01', label: `${roomTypes.length || 1} tipe kamar` },
  ];

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta pb-24 lg:pb-16 text-gray-900">

      {lightboxOpen && (
        <ImageLightbox
          images={displayUrls}
          startIndex={lightboxStart}
          onClose={() => setLightboxOpen(false)}
        />
      )}

      <SiteHeader onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto px-3 md:px-6 pt-4 md:pt-6">
        <div className="bg-white rounded-[32px] shadow-sm p-3 md:p-6 lg:p-8">
          <button type="button" onClick={onBack} className={`inline-flex items-center gap-1.5 min-h-10 px-3 rounded-full text-sm font-medium text-gray-600 hover:text-blue-700 cursor-pointer ${ring}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            Kembali
          </button>

          {/* === GALERI === */}
          <div className="mt-2">
            <GallerySlider images={displayUrls} alt={kos.kos_name} onOpen={openLightbox} />
          </div>

          <main className="mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10 lg:items-start">

            {/* ── KOLOM UTAMA ── */}
            <div className="min-w-0">
              {!isActive && (
                <p className="mb-4 bg-gray-100 text-gray-700 text-sm font-medium rounded-2xl px-4 py-3" role="status">
                  Kos ini sedang tidak aktif dan tidak menerima pesanan.
                </p>
              )}

              {/* Kartu info */}
              <section className="rounded-3xl border border-gray-200 p-5 md:p-6" aria-labelledby="judul-kos">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h1 id="judul-kos" className="font-poppins text-2xl md:text-3xl font-bold tracking-tight [text-wrap:balance]">{kos.kos_name}</h1>
                    <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-semibold">Kos {String(kos.gender_type || '').toLowerCase()}</span>
                  </div>
                  <p className="text-sm shrink-0 flex items-center gap-1">
                    <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                    {rating.total
                      ? <><span className="font-semibold">{rating.average.toFixed(1)}</span><span className="text-gray-500">({rating.total} ulasan)</span></>
                      : <span className="text-gray-500">Belum ada ulasan</span>}
                  </p>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-sm text-gray-600">
                  <svg className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" /><circle cx="12" cy="10" r="3" /></svg>
                  {kos.address}, {kos.city}
                </p>

                <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <ul className="flex flex-wrap gap-x-6 gap-y-2">
                    {facts.slice(1).map((f) => (
                      <li key={f.label} className="flex items-center gap-2 text-sm text-gray-700">
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d={f.icon} /></svg>
                        {f.label}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={toggleWishlist}
                    disabled={wishlistLoading}
                    aria-pressed={isWishlisted}
                    className={`inline-flex items-center gap-2 min-h-10 px-4 rounded-full border text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 ${ring} ${isWishlisted ? 'bg-red-50 border-red-200 text-red-600' : 'border-gray-200 text-gray-700 hover:border-red-200 hover:text-red-600'}`}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                    </svg>
                    {isWishlisted ? 'Tersimpan' : 'Simpan'}
                  </button>
                </div>
              </section>

              {/* Tentang */}
              <section className="mt-10" aria-labelledby="judul-tentang">
                <h2 id="judul-tentang" className={sectionTitle}>Tentang kos ini</h2>
                {description ? (
                  <>
                    <p id="deskripsi-kos" className={`text-[15px] text-gray-700 leading-relaxed whitespace-pre-line max-w-prose ${longDesc && !descOpen ? 'line-clamp-5' : ''}`}>
                      {description}
                    </p>
                    {longDesc && (
                      <button
                        type="button"
                        onClick={() => setDescOpen((v) => !v)}
                        aria-expanded={descOpen}
                        aria-controls="deskripsi-kos"
                        className={`mt-2 min-h-10 text-sm font-semibold text-blue-700 underline underline-offset-4 cursor-pointer rounded ${ring}`}
                      >
                        {descOpen ? 'Tampilkan lebih sedikit' : 'Selengkapnya'}
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-500 italic">Belum ada deskripsi dari pemilik.</p>
                )}
              </section>

              {/* Fasilitas */}
              <section className="mt-10" aria-labelledby="judul-fasilitas">
                <h2 id="judul-fasilitas" className={sectionTitle}>Fasilitas umum</h2>
                {kos.facilities?.length ? (
                  <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4">
                    {kos.facilities.map((fac) => (
                      <ItemBubble key={fac.facility_id} iconUrl={fac.icon_url} label={fac.facility_name} />
                    ))}
                  </ul>
                ) : <p className="text-sm text-gray-500">Belum ada informasi fasilitas.</p>}
              </section>

              {/* Peraturan */}
              <section className="mt-10" aria-labelledby="judul-peraturan">
                <h2 id="judul-peraturan" className={sectionTitle}>Peraturan kos</h2>
                {kos.rules?.length ? (
                  <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
                    {kos.rules.map((rule) => (
                      <li key={rule.rule_id} className="flex items-start gap-2.5 text-sm text-gray-700">
                        <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-blue-600 text-white flex items-center justify-center" aria-hidden="true">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg>
                        </span>
                        {rule.rule_name}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-gray-500">Belum ada peraturan khusus.</p>}
              </section>

              {/* Lokasi */}
              {kos.latitude && kos.longitude && (
                <section ref={mapSectionRef} className="mt-10 scroll-mt-28" aria-labelledby="judul-lokasi">
                  <style>{leafletFixStyle}</style>
                  <h2 id="judul-lokasi" className={sectionTitle}>Lokasi</h2>
                  <div className="relative w-full rounded-3xl overflow-hidden" style={{ height: '320px' }}>
                    {/* Peta selalu dirender agar tidak muncul blank */}
                    <MapContainer
                      key={`${kos.latitude}-${kos.longitude}`}
                      center={[parseFloat(kos.latitude), parseFloat(kos.longitude)]}
                      zoom={16}
                      style={{ width: '100%', height: '100%' }}
                      scrollWheelZoom={false}
                      zoomControl={isLoggedIn}
                      dragging={isLoggedIn}
                      doubleClickZoom={isLoggedIn}
                      keyboard={isLoggedIn}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker position={[parseFloat(kos.latitude), parseFloat(kos.longitude)]} icon={redIcon}>
                        <Popup>{kos.kos_name}</Popup>
                      </Marker>
                    </MapContainer>

                    {/* Overlay blur + CTA jika belum login */}
                    {!isLoggedIn && (
                      <div className="absolute inset-0 z-[999] flex flex-col items-center justify-center backdrop-blur-sm bg-white/60">
                        <div className="bg-white shadow-lg rounded-3xl px-6 py-5 flex flex-col items-center gap-3 max-w-xs text-center">
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">Masuk untuk melihat lokasi</p>
                            <p className="text-xs text-gray-600 mt-1">Lokasi lengkap hanya tersedia untuk pengguna yang sudah masuk.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('login')}
                            className={`w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-full transition-colors cursor-pointer ${ring}`}
                          >
                            Masuk sekarang
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Ulasan */}
              <section className="mt-10" aria-labelledby="judul-ulasan">
                <h2 id="judul-ulasan" className={sectionTitle}>Ulasan</h2>
                <UlasanKos
                  kosId={kosId}
                  canReview={kos.can_review}
                  isOwner={isOwnKos}
                  onSummary={setRating}
                  onReviewed={() => setKos(k => ({ ...k, can_review: false }))}
                />
              </section>
            </div>

            {/* ── SIDEBAR: pesan kamar (menempel saat scroll di desktop) ── */}
            <aside id="pilih-kamar" className="mt-10 lg:mt-0 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto scroll-mt-28 rounded-3xl bg-white border border-gray-200 p-5 md:p-6 [scrollbar-width:thin]" aria-labelledby="judul-pesan">
              <h2 id="judul-pesan" className="sr-only">Pesan kamar</h2>
              {/* Harga: info utama kartu ini */}
              <p className="flex items-baseline flex-wrap gap-x-1.5">
                {roomTypes.length > 1 && <span className="text-sm text-gray-500">Mulai</span>}
                <span className="font-poppins text-2xl md:text-[1.75rem] font-bold text-blue-600 tracking-tight">Rp{minPrice.toLocaleString('id-ID')}</span>
                <span className="text-sm text-gray-500">/bulan</span>
              </p>
              {bookableRooms.length > 0 ? (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-green-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600" aria-hidden="true" />
                  {bookableRooms.reduce((n, r) => n + Number(r.available_unit || 0), 0)} kamar tersedia
                </p>
              ) : (
                <p className="mt-1 text-sm text-gray-500">Semua kamar sedang penuh</p>
              )}

              <div className="mt-5 pt-5 border-t border-gray-100">
                <p className="text-sm font-semibold text-gray-900 mb-3">
                  {canPick ? 'Pilih tipe kamar' : 'Tipe kamar'}
                  {roomTypes.length > 1 && <span className="font-normal text-gray-400"> · {roomTypes.length} pilihan</span>}
                </p>
                <RoomTypeList roomTypes={roomTypes} selectable={canPick} selectedId={selectedRoom?.room_type_id} onSelect={(room) => setSelectedRoomId(room.room_type_id)} />

                <div className={`mt-5 grid gap-2.5 ${canPick ? 'grid-cols-2' : ''}`}>
                  <button
                    type="button"
                    onClick={contactOwner}
                    disabled={isLoggedIn && !kos.whatsapp_contact}
                    aria-label={canPick ? 'Tanya pemilik lewat WhatsApp' : undefined}
                    title="Tanya pemilik lewat WhatsApp"
                    className={`inline-flex items-center justify-center gap-2 min-h-12 rounded-full border border-gray-300 hover:border-green-600 hover:text-green-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${canPick ? 'px-3' : 'w-full'} ${ring}`}
                  >
                    {!isLoggedIn ? lockIcon : (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35zM12.04 21.5h-.01a9.4 9.4 0 01-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 01-1.45-5.03c0-5.2 4.24-9.44 9.45-9.44a9.4 9.4 0 016.68 2.77 9.38 9.38 0 012.76 6.68c0 5.21-4.24 9.44-9.45 9.44zm8.04-17.49A11.3 11.3 0 0012.04.7C5.77.7.67 5.8.67 12.06c0 2 .52 3.96 1.52 5.68L.57 23.7l6.1-1.6a11.33 11.33 0 005.37 1.37h.01c6.26 0 11.36-5.1 11.36-11.36 0-3.03-1.18-5.89-3.33-8.03z"/></svg>
                    )}
                    {canPick ? <span>Tanya pemilik</span> : 'Tanya pemilik lewat WhatsApp'}
                  </button>
                  {canPick && (
                    <button
                      type="button"
                      onClick={() => selectedRoom && pickRoom(selectedRoom)}
                      disabled={!selectedRoom}
                      className={`inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${ring}`}
                    >
                      {!isLoggedIn && lockIcon}
                      {selectedRoom ? 'Pilih kamar' : 'Kamar penuh'}
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </main>
        </div>

        <div className="mt-10">
          <KosSerupa kosId={kosId} onOpen={(id) => onNavigate(`detail-${id}`)} />
        </div>
      </div>

      {/* === BAR AKSI BAWAH (HP/tablet): harga + satu aksi utama === */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-gray-100 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <p className="min-w-0">
            <span className="block text-base font-bold truncate">Rp{Number(kos.price).toLocaleString('id-ID')}<span className="text-sm font-normal text-gray-500"> / bulan</span></span>
            {roomTypes.length > 1 && <span className="block text-xs text-gray-500">harga mulai</span>}
          </p>
          {canPick ? (
            <button type="button" onClick={scrollToRooms} disabled={!canBook} className={`shrink-0 min-h-11 px-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${ring}`}>
              {canBook ? 'Pilih kamar' : 'Kamar penuh'}
            </button>
          ) : (
            <button type="button" onClick={contactOwner} disabled={isLoggedIn && !kos.whatsapp_contact} className={`shrink-0 min-h-11 px-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 inline-flex items-center gap-2 ${ring}`}>
              {!isLoggedIn && lockIcon}
              Hubungi pemilik
            </button>
          )}
        </div>
      </div>

      {cartRoom && (
        <AddToCartModal
          kos={kos}
          roomType={cartRoom}
          onClose={() => setCartRoom(null)}
          onGoToCart={() => onNavigate('keranjang')}
          onSessionExpired={() => onNavigate('login')}
        />
      )}
    </div>
  );
}
