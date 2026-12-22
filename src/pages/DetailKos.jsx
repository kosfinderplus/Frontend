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

function ItemBubble({ iconUrl, label, variant = 'facility' }) {
  const borderClass = variant === 'rule'
    ? 'border-amber-100 bg-amber-50'
    : 'border-blue-100 bg-blue-50';

  const isCustomIcon = iconUrl && !DEFAULT_ICONS.includes(iconUrl);
  const fullUrl = isCustomIcon
    ? (iconUrl.startsWith('http') ? iconUrl : `${ICON_BASE_URL}${iconUrl}`)
    : null;

  return (
    <div className={`border ${borderClass} px-4 py-2 rounded-full flex items-center gap-2`}>
      {fullUrl
        ? <img src={fullUrl} className="w-5 h-5 object-contain flex-shrink-0" alt="" aria-hidden="true" />
        : (
          <svg className="w-5 h-5 flex-shrink-0 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"/>
          </svg>
        )
      }
      <span className="text-sm font-medium text-gray-800">{label}</span>
    </div>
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
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxStart, setLightboxStart] = useState(0);

  const [rating, setRating] = useState({ average: 0, total: 0 }); // ringkasan dari UlasanKos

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

  const openLocation = () => {
    if (!isLoggedIn) { onNavigate('login'); return; }
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  const btnBase = `min-w-0 min-h-11 text-[13px] sm:text-sm font-semibold px-3 sm:px-4 rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${ring}`;
  const btnOutline = `${btnBase} bg-white border border-blue-200 text-blue-700 hover:bg-blue-50`;
  const btnLocked = `${btnBase} bg-gray-100 border border-gray-200 text-gray-500`;

  // Tombol aksi; dipakai di kartu harga (desktop) dan bar bawah (HP)
  const actionButtons = (extra = '') => (
    <>
      <button
        type="button"
        onClick={openLocation}
        disabled={isLoggedIn && (!kos.latitude || !kos.longitude)}
        className={`${isLoggedIn ? btnOutline : btnLocked} ${extra}`}
      >
        {!isLoggedIn && lockIcon}
        Lihat Lokasi
      </button>

      {/* Pilih kamar — disembunyikan untuk akun pemilik dan kos nonaktif (aturan sama dengan backend) */}
      {canPick && (
        <button
          type="button"
          onClick={scrollToRooms}
          disabled={!canBook}
          title={!canBook ? 'Kamar sedang tidak tersedia' : 'Pilih tipe kamar'}
          className={`${btnOutline} ${extra}`}
        >
          <span className="truncate">{!canBook ? 'Penuh' : 'Pilih Kamar'}</span>
        </button>
      )}

      <button
        type="button"
        onClick={contactOwner}
        disabled={isLoggedIn && !kos.whatsapp_contact}
        className={`${isLoggedIn ? `${btnBase} bg-blue-600 hover:bg-blue-700 text-white shadow-sm` : btnLocked} ${extra}`}
      >
        {!isLoggedIn && lockIcon}
        Hubungi Pemilik
      </button>
    </>
  );

  const card = 'bg-white rounded-3xl shadow-sm p-5 md:p-6';
  const sectionTitle = 'font-poppins text-xl font-bold mb-4';

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta pb-28 lg:pb-16 text-gray-900">

      {lightboxOpen && (
        <ImageLightbox
          images={displayUrls}
          startIndex={lightboxStart}
          onClose={() => setLightboxOpen(false)}
        />
      )}

      <SiteHeader onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto px-3 md:px-6 pt-4 md:pt-6">
        <button type="button" onClick={onBack} className={`inline-flex items-center gap-1.5 min-h-10 px-3 -ml-3 rounded-full text-sm font-medium text-gray-600 hover:text-blue-700 cursor-pointer ${ring}`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          Kembali
        </button>

        <div className="mt-2">
          <GallerySlider images={displayUrls} alt={kos.kos_name} onOpen={openLightbox} />
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-3 md:px-6 pt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8 lg:items-start">
        <div className="min-w-0">

          {/* === INFO DASAR === */}
          <div className={`${card} mb-6`}>
            {!isActive && (
              <p className="mb-4 bg-gray-100 text-gray-700 text-sm font-semibold rounded-2xl px-4 py-3" role="status">
                Kos ini sedang tidak aktif dan tidak menerima pesanan.
              </p>
            )}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                    {kos.gender_type}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${kos.available_unit > 0 ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                    {kos.available_unit > 0 ? `${kos.available_unit} kamar tersedia` : 'Penuh'}
                  </span>
                </div>
                <h1 className="font-poppins text-2xl md:text-4xl font-bold tracking-tight text-balance">{kos.kos_name}</h1>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm mt-3">
                  <StarRating value={rating.average} />
                  <span className="font-semibold">{rating.total ? rating.average.toFixed(1) : 'Baru'}</span>
                  <span className="text-gray-500">({rating.total} ulasan)</span>
                </div>
                <p className="text-gray-600 text-sm mt-2">{kos.address}, {kos.city}</p>
              </div>

              <button
                type="button"
                onClick={toggleWishlist}
                disabled={wishlistLoading}
                aria-pressed={isWishlisted}
                aria-label={isWishlisted ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
                title={isWishlisted ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
                className={`shrink-0 w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 ${ring} ${isWishlisted ? 'bg-red-50 border-red-200 text-red-500' : 'bg-white border-gray-200 text-gray-500 hover:text-red-500 hover:border-red-200'}`}
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                </svg>
              </button>
            </div>

            {/* Harga untuk HP/tablet; di desktop ada di kartu samping */}
            <p className="lg:hidden mt-5 pt-5 border-t border-gray-100 text-2xl font-bold text-blue-600">
              {roomTypes.length > 1 && <span className="text-sm text-gray-500 font-medium">mulai </span>}
              Rp {Number(kos.price).toLocaleString('id-ID')}
              <span className="text-sm text-gray-500 font-normal">/bulan</span>
            </p>
          </div>

          {/* === DESKRIPSI === */}
          <section className={`${card} mb-6`}>
            <h2 className={sectionTitle}>Deskripsi</h2>
            <div className="text-sm md:text-base text-gray-700 space-y-3 leading-relaxed">
              {kos.description
                ? <p className="whitespace-pre-line">{kos.description}</p>
                : <p className="text-gray-500 italic">Belum ada deskripsi dari pemilik.</p>
              }
            </div>
          </section>

          {/* === TIPE KAMAR === */}
          <section id="pilih-kamar" className={`${card} mb-6 scroll-mt-28`}>
            <h2 className={sectionTitle}>Pilih tipe kamar</h2>
            <RoomTypeList roomTypes={roomTypes} canBook={canPick} onPick={pickRoom} />
          </section>

          {/* === FASILITAS & PERATURAN === */}
          <section className={`${card} mb-6`}>
            <h2 className={sectionTitle}>Fasilitas umum</h2>
            <div className="flex flex-wrap gap-2.5">
              {kos.facilities && kos.facilities.length > 0
                ? kos.facilities.map((fac) => (
                    <ItemBubble key={fac.facility_id} iconUrl={fac.icon_url} label={fac.facility_name} variant="facility" />
                  ))
                : <p className="text-sm text-gray-500">Belum ada informasi fasilitas.</p>
              }
            </div>

            <h2 className={`${sectionTitle} mt-8`}>Peraturan kos</h2>
            <div className="flex flex-wrap gap-2.5">
              {kos.rules && kos.rules.length > 0
                ? kos.rules.map((rule) => (
                    <ItemBubble key={rule.rule_id} iconUrl={rule.icon_url} label={rule.rule_name} variant="rule" />
                  ))
                : <p className="text-sm text-gray-500">Belum ada peraturan khusus.</p>
              }
            </div>
          </section>

          {/* === PETA LOKASI === */}
          {kos.latitude && kos.longitude && (
            <section ref={mapSectionRef} className={`${card} mb-6 scroll-mt-28`}>
              <style>{leafletFixStyle}</style>
              <h2 className={sectionTitle}>Lokasi</h2>
              <div className="relative w-full rounded-2xl overflow-hidden" style={{ height: '320px' }}>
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
                      <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0-1.657 1.343-3 3-3s3 1.343 3 3-1.343 3-3 3-3-1.343-3-3z"/>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                        </svg>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">Masuk untuk melihat lokasi</p>
                        <p className="text-xs text-gray-600 mt-1">Lokasi lengkap hanya tersedia untuk pengguna yang sudah masuk.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('login')}
                        className={`w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-full transition-colors cursor-pointer ${ring}`}
                      >
                        Masuk Sekarang
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <p className="text-sm text-gray-600 mt-3">{kos.address}, {kos.city}</p>
            </section>
          )}

          <UlasanKos
            kosId={kosId}
            canReview={kos.can_review}
            isOwner={isOwnKos}
            onSummary={setRating}
            onReviewed={() => setKos(k => ({ ...k, can_review: false }))}
          />

          <KosSerupa kosId={kosId} onOpen={(id) => onNavigate(`detail-${id}`)} />
        </div>

        {/* === KARTU HARGA (desktop) === */}
        <aside className="hidden lg:block sticky top-28">
          <div className={card}>
            <p className="text-sm text-gray-500">{roomTypes.length > 1 ? 'Harga mulai' : 'Harga'}</p>
            <p className="text-3xl font-bold text-blue-600 mt-1">
              Rp {Number(kos.price).toLocaleString('id-ID')}
              <span className="text-sm text-gray-500 font-normal">/bulan</span>
            </p>
            <p className={`text-sm font-medium mt-2 ${kos.available_unit > 0 ? 'text-green-700' : 'text-red-600'}`}>
              {kos.available_unit > 0 ? `${kos.available_unit} kamar tersedia` : 'Kamar penuh'}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              {actionButtons('w-full')}
            </div>
          </div>
        </aside>
      </main>

      {/* === BAR AKSI BAWAH (HP/tablet) === */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 px-3 pb-3">
        <div className="max-w-3xl mx-auto bg-white/95 backdrop-blur-md shadow-[0_10px_40px_-10px_rgba(16,24,40,0.35)] rounded-full p-1.5 flex gap-1.5">
          {actionButtons('flex-1')}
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
