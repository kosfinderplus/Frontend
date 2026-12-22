import React, { useState, useEffect, useRef, useCallback } from 'react';
import ChatButton from '../components/ChatButton';
import RequiredMark from '../components/RequiredMark';
import RoomTypeEditor from '../components/RoomTypeEditor';
import { request } from '../lib/cartApi';
import LogoKosfinder from '../assets/Logo-Kosfinder.svg';
import ManageOrders from './Admin/ManageOrders';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import LogoLoader from '../components/LogoLoader';
import { readUser } from '../lib/user';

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

// ── Sub-komponen: klik peta untuk pindahkan pin ───────────────────────────────
function MapClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

// ── Sub-komponen: sinkronisasi center peta ────────────────────────────────────
function MapUpdater({ lat, lng }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], map.getZoom()); }, [lat, lng, map]);
  return null;
}

// ── Geocoding via Nominatim (OpenStreetMap, GRATIS, tanpa API key) ────────────
const nominatim = (path) =>
  fetch(`https://nominatim.openstreetmap.org/${path}&format=json`, { headers: { 'Accept-Language': 'id', 'User-Agent': 'KosFinder-App' } })
    .then((res) => res.json());
const searchAddress = (query) => nominatim(`search?q=${encodeURIComponent(query)}&limit=5&countrycodes=id`);
const reverseGeocode = (lat, lng) => nominatim(`reverse?lat=${lat}&lon=${lng}&addressdetails=1`);

// ── Komponen peta picker lengkap ──────────────────────────────────────────────
function LocationPickerMap({ latitude, longitude, onChange }) {
  const [position, setPosition]         = useState([latitude, longitude]);
  const [searchQuery, setSearchQuery]   = useState('');
  const [suggestions, setSuggestions]   = useState([]);
  const [isSearching, setIsSearching]   = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);
  const [gpsError, setGpsError]         = useState('');
  const [detectedAddress, setDetectedAddress] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const markerRef   = useRef(null);
  const searchRef   = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => { setPosition([latitude, longitude]); }, [latitude, longitude]);

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const updatePosition = useCallback(async (lat, lng, fetchAddr = true) => {
    setPosition([lat, lng]);
    onChange?.(lat, lng);
    if (fetchAddr) {
      try {
        const data = await reverseGeocode(lat, lng);
        if (data?.address) {
          const a = data.address;
          setDetectedAddress([a.road, a.suburb, a.city || a.town || a.county].filter(Boolean).join(', ') || data.display_name);
        }
      } catch { setDetectedAddress(''); }
    }
  }, [onChange]);

  const handleSearchInput = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    clearTimeout(debounceRef.current);
    if (val.trim().length < 3) { setSuggestions([]); setShowSuggestions(false); return; }
    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try { const r = await searchAddress(val); setSuggestions(r); setShowSuggestions(true); }
      catch { setSuggestions([]); }
      finally { setIsSearching(false); }
    }, 500);
  };

  const handleSelectSuggestion = (item) => {
    updatePosition(parseFloat(item.lat), parseFloat(item.lon), false);
    setDetectedAddress(item.display_name);
    setSearchQuery(item.display_name);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true); setShowSuggestions(false);
    try { const r = await searchAddress(searchQuery); if (r.length > 0) handleSelectSuggestion(r[0]); }
    catch { /* alamat tidak ditemukan / layanan peta gagal: pemilik bisa geser pin manual */ } finally { setIsSearching(false); }
  };

  const handleGps = () => {
    if (!navigator.geolocation) { setGpsError('Browser tidak mendukung GPS.'); return; }
    setIsGpsLoading(true); setGpsError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { updatePosition(coords.latitude, coords.longitude); setIsGpsLoading(false); },
      (err) => {
        setGpsError(err.code === 1 ? 'Izin lokasi ditolak. Aktifkan di pengaturan browser.' : 'Gagal mendapatkan lokasi.');
        setIsGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleMarkerDrag = useCallback(() => {
    const m = markerRef.current;
    if (m) { const { lat, lng } = m.getLatLng(); updatePosition(lat, lng); }
  }, [updatePosition]);

  return (
    <div className="rounded-3xl overflow-hidden border border-blue-100 bg-white">
      {/* Search bar */}
      <div className="p-3 border-b border-blue-100 bg-blue-50">
        <div ref={searchRef} className="relative">
          <div className="flex gap-2" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearchSubmit(e); } }}>
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                {isSearching
                  ? <svg className="w-4 h-4 text-blue-500 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                  : <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"/></svg>
                }
              </div>
              <input type="text" value={searchQuery} onChange={handleSearchInput} onFocus={() => suggestions.length > 0 && setShowSuggestions(true)} placeholder="Cari alamat, nama jalan, kampus, landmark..." className="h-11 w-full pl-10 pr-4 bg-white border border-blue-100 rounded-full text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 transition-all" />
              {searchQuery && <button type="button" onClick={() => { setSearchQuery(''); setSuggestions([]); setShowSuggestions(false); }} className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg></button>}
            </div>
            <button type="button" onClick={handleSearchSubmit} disabled={isSearching} className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-full transition-colors disabled:opacity-50 flex-shrink-0">Cari</button>
            <button type="button" onClick={handleGps} disabled={isGpsLoading} title="Gunakan lokasi saya" className="px-3 py-2.5 bg-white hover:bg-blue-100 border border-blue-100 text-gray-600 rounded-full transition-colors disabled:opacity-50 flex-shrink-0 flex items-center gap-1.5">
              {isGpsLoading
                ? <svg className="w-4 h-4 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                : <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"/></svg>
              }
              <span className="text-xs font-semibold hidden sm:block">{isGpsLoading ? 'Mencari...' : 'Lokasi Saya'}</span>
            </button>
          </div>
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-blue-100 rounded-2xl shadow-xl z-[9999] max-h-60 overflow-y-auto">
              {suggestions.map((item, idx) => (
                <button key={idx} type="button" onClick={() => handleSelectSuggestion(item)} className="w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0 flex items-start gap-3">
                  <svg className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/></svg>
                  <div className="min-w-0"><p className="text-sm font-medium text-gray-800 truncate">{item.display_name}</p></div>
                </button>
              ))}
            </div>
          )}
        </div>
        {gpsError && <div className="mt-2 flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2"><svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>{gpsError}</div>}
      </div>

      {/* Peta */}
      <div style={{ height: '300px' }} className="relative">
        <style>{leafletFixStyle}</style>
        <MapContainer key={`${position[0]}-${position[1]}-picker`} center={position} zoom={15} style={{ width: '100%', height: '100%' }} scrollWheelZoom={true}>
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapUpdater lat={position[0]} lng={position[1]} />
          <MapClickHandler onClick={(lat, lng) => updatePosition(lat, lng)} />
          <Marker position={position} icon={redIcon} draggable={true} ref={markerRef} eventHandlers={{ dragend: handleMarkerDrag }} />
        </MapContainer>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[999] pointer-events-none">
          <div className="bg-black/60 text-white text-[11px] font-medium px-3 py-1.5 rounded-full backdrop-blur-sm whitespace-nowrap">
            Seret pin atau klik peta untuk pindahkan titik
          </div>
        </div>
      </div>

      {/* Info koordinat */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <svg className="w-3.5 h-3.5 text-red-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/></svg>
          <span className="font-mono font-semibold text-gray-700">{position[0].toFixed(6)}, {position[1].toFixed(6)}</span>
        </div>
        {detectedAddress && <p className="text-xs text-gray-500 truncate max-w-xs">📍 {detectedAddress}</p>}
      </div>
    </div>
  );
}

// Ulasan satu kos, ditandai nama & id kosnya. Gagal → kosong, supaya kos lain tetap tampil.
const reviewsOf = (kos) =>
  request(`/kos/${kos.kos_id}/reviews`, { guest: true })
    .then((r) => (r.data || []).map((rv) => ({ ...rv, _kos_name: kos.kos_name, _kos_id: kos.kos_id })))
    .catch(() => []);

const toggleIn = (setter) => (id) => setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

// ── Komponen helper: bintang rating (read-only) ─────────────────────────────
function StarRating({ count = 5, max = 5, size = 'sm' }) {
  const cls = size === 'lg' ? 'w-5 h-5' : 'w-3.5 h-3.5';
  return (
    <div className="flex items-center gap-0.5">
      {[...Array(max)].map((_, i) => (
        <svg key={i} className={`${cls} ${i < count ? 'text-amber-400' : 'text-gray-200'}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

// ── Gaya bersama (sama dengan panel admin) ──────────────────────────────────
const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
const CARD = 'rounded-[28px] border border-blue-100 bg-white p-5';
const BTN = `h-11 rounded-full px-5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default ${ring}`;
const PRIMARY = `${BTN} bg-blue-600 text-white enabled:hover:bg-blue-700`;
const SECONDARY = `${BTN} border border-blue-100 bg-white text-gray-800 enabled:hover:bg-blue-50`;
const LABEL = 'mb-1.5 block text-sm font-semibold text-gray-800';
const FIELD = 'h-12 w-full rounded-full border border-blue-100 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20';
const AREA = 'w-full resize-none rounded-3xl border border-blue-100 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20';
const SECTION = 'mb-5 flex items-center gap-3 font-poppins text-lg font-semibold text-gray-900';
const STEP = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white';

const TABS = [['dashboard', 'Ringkasan'], ['kos-saya', 'Kos saya'], ['upload', 'Tambah kos'], ['review', 'Ulasan'], ['pesanan', 'Pesanan & laporan']];

const Icon = ({ d, className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const IC = {
  check:   'M20 6L9 17l-5-5',
  x:       'M18 6L6 18M6 6l12 12',
  plus:    'M12 5v14M5 12h14',
  refresh: ['M23 4v6h-6', 'M1 20v-6h6', 'M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15'],
  eye:     ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 15a3 3 0 100-6 3 3 0 000 6z'],
  users:   ['M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2', 'M9 11a4 4 0 100-8 4 4 0 000 8z', 'M23 21v-2a4 4 0 00-3-3.87', 'M16 3.13a4 4 0 010 7.75'],
  star:    'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  chat:    'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  chart:   ['M3 3v18h18', 'M7 15l4-4 3 3 5-6'],
  home:    ['M3 10.5L12 3l9 7.5', 'M5 9v11h14V9'],
  chevron: 'M9 18l6-6-6-6',
  edit:    ['M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7', 'M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z'],
  trash:   ['M3 6h18', 'M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6', 'M10 11v6M14 11v6', 'M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2'],
  image:   ['M21 15l-5-5L5 21', 'M3 5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2z', 'M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z'],
  reply:   ['M9 17l-5-5 5-5', 'M20 18v-2a4 4 0 00-4-4H4'],
  warning: ['M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z', 'M12 9v4', 'M12 17h.01'],
};

// Pilihan centang (fasilitas/peraturan): kotak centang asli, disembunyikan secara visual
function CheckTile({ checked, onChange, label }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-blue-600 ${checked ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-blue-100 bg-white text-gray-700 hover:bg-blue-50'}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 bg-white'}`}>
        {checked && <Icon d={IC.check} className="w-3.5 h-3.5" />}
      </span>
      {label}
    </label>
  );
}


export default function KelolaKos({ onNavigateBack, onNavigateProfil, onNavigateChat }) {
  // State untuk mengontrol tab mana yang sedang aktif
  const [activeTab, setActiveTab] = useState('dashboard');

  // Pemilik tanpa rekening pencairan tidak bisa menerima dana QRIS
  const [needsBank, setNeedsBank] = useState(false);
  useEffect(() => {
    request('/user')
      .then((u) => setNeedsBank(u?.role === 'pemilik' && !u.bank_account_number))
      .catch(() => {});
  }, []);
  
  const [formData, setFormData] = useState({
    kos_name: '',
    gender_type: 'Campur',
    city: '',
    address: '',
    description: '',
    whatsapp_contact: '',
    latitude: -7.282356,
    longitude: 112.794925,
  });

  
  const [selectedFacilities, setSelectedFacilities] = useState([]);
  const [selectedRules, setSelectedRules] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]); // harga & stok sekarang per tipe kamar
  const [photos, setPhotos] = useState([]);
  const [isUploading, setIsUploading] = useState(false);

  // State untuk menyimpan daftar Kos Saya dari database
  const [myKosList, setMyKosList] = useState([]);
  const [isLoadingKos, setIsLoadingKos] = useState(false);

  // Ambil data dari server SETIAP KALI tab berubah ke 'kos-saya'
  useEffect(() => {
    if (activeTab === 'kos-saya') {
      fetchMyKos();
    }
  }, [activeTab]);

  const fetchMyKos = async () => {
    setIsLoadingKos(true);
    try {
      setMyKosList((await request('/my-kos')).data);
    } catch { /* daftar lama tetap ditampilkan */ } finally {
      setIsLoadingKos(false);
    }
  };

  // Kos nonaktif hilang dari pencarian dan tidak bisa dipesan; pesanan & ulasan lama tetap
  const handleToggleStatus = (kos) => {
    const next = kos.status === 'nonaktif' ? 'aktif' : 'nonaktif';
    const message = next === 'nonaktif'
      ? `Nonaktifkan "${kos.kos_name}"? Kos tidak tampil di pencarian dan tidak bisa dipesan.`
      : `Aktifkan kembali "${kos.kos_name}"?`;
    showConfirm(message, async () => {
      try {
        await request(`/kos/${kos.kos_id}/status`, { method: 'PATCH', body: { status: next } });
        fetchMyKos();
      } catch (err) {
        alert(err.message);
      }
    });
  };

  const handleDeleteKos = (kosId) => showConfirm(
    'Apakah Anda yakin ingin menghapus properti ini? Data yang dihapus tidak dapat dikembalikan.',
    async () => {
      try {
        await request(`/kos/${kosId}`, { method: 'DELETE' });
        alert('Properti berhasil dihapus!');
        fetchMyKos();
      } catch (err) {
        alert(err.message);
      }
    },
  );

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const handleEditKos = async (kos) => {
    // 1. Isi form dengan data lama
    setFormData({
      kos_name: kos.kos_name,
      gender_type: kos.gender_type,
      city: kos.city,
      address: kos.address,
      description: kos.description ?? '',
      whatsapp_contact: kos.whatsapp_contact || '',
      latitude: parseFloat(kos.latitude) || null,
      longitude: parseFloat(kos.longitude) || null,
    });

    // 2. Data lengkap kos (tipe kamar, fasilitas, rules, foto); gagal → form kosong
    const full = await request(`/kos/${kos.kos_id}`).then((r) => r.data || {}, () => ({}));
    setRoomTypes(full.room_types || []);
    setSelectedFacilities((full.facilities || []).map((f) => f.facility_id ?? f.id).filter(Boolean));
    setSelectedRules((full.rules || []).map((r) => r.rule_id ?? r.id).filter(Boolean));
    setPhotos((full.photos || full.images || []).map((p, idx) => {
      const url = p.photo_url || p.image_url || p.url || '';
      return {
        id: `existing-${p.photo_id || p.id || idx}`,
        previewUrl: url.startsWith('http') ? url : `${import.meta.env.VITE_APP_BASE_URL}${url}`,
        isExisting: true,
        photoId: p.photo_id || p.id,
      };
    }));

    // 3. Set mode edit
    setIsEditing(true);
    setEditingId(kos.kos_id);
    setActiveTab('upload'); // Pindah ke tab upload
    window.scrollTo(0, 0);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      kos_name: '', gender_type: 'Campur', city: '', address: '', description: '',
      whatsapp_contact: '',
      latitude: -7.282356, longitude: 112.794925,
    });
    setSelectedFacilities([]);
    setSelectedRules([]);
    setRoomTypes([]);
    // Revoke object URLs untuk foto baru agar tidak memory leak
    setPhotos(prev => { prev.filter(p => !p.isExisting).forEach(p => URL.revokeObjectURL(p.previewUrl)); return []; });
    setActiveTab('kos-saya');
  };


  // Daftar fasilitas & rules dari backend
  const [listFasilitas, setListFasilitas] = useState([]);
  const [listRules, setListRules] = useState([]);

  useEffect(() => {
    request('/facilities', { guest: true }).then((r) => setListFasilitas(r.data)).catch(() => {});
    request('/rules', { guest: true }).then((r) => setListRules(r.data)).catch(() => {});
  }, []);

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFacilityToggle = toggleIn(setSelectedFacilities);
  const handleRuleToggle = toggleIn(setSelectedRules);

  // Foto baru ditambahkan, tidak menimpa foto lama
  const addPhotos = (files) => setPhotos((prev) => [...prev, ...files.map((file) => ({
    id: `new-${Date.now()}-${Math.random()}`, previewUrl: URL.createObjectURL(file), isExisting: false, file,
  }))]);
  const handlePhotoChange = (e) => {
    addPhotos(Array.from(e.target.files));
    e.target.value = ''; // supaya file yang sama bisa dipilih lagi
  };
  const handlePhotoDrop = (e) => {
    e.preventDefault();
    addPhotos(Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/')));
  };

  // Fungsi untuk hapus foto satu per satu
  const handleRemovePhoto = (id) => {
    setPhotos(prev => {
      const toRemove = prev.find(p => p.id === id);
      if (toRemove && !toRemove.isExisting) URL.revokeObjectURL(toRemove.previewUrl);
      return prev.filter(p => p.id !== id);
    });
  };

  // Fungsi saat tombol submit ditekan
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    
    // Validasi: Wajib ada foto JIKA sedang buat kos baru (Upload Baru).
    const newPhotos = photos.filter(p => !p.isExisting && p.file);
    if (!isEditing && newPhotos.length === 0) {
      alert('Harap unggah setidaknya 1 foto properti Anda.');
      return;
    }

    if (!isEditing && roomTypes.length === 0) {
      alert('Tambahkan minimal satu tipe kamar.');
      return;
    }

    const confirmMessage = isEditing
      ? 'Apakah Anda yakin ingin mengubah data kos ini?'
      : 'Apakah Anda yakin ingin mempublikasikan kos ini?';

    showConfirm(confirmMessage, () => doUploadSubmit());
  };

  const doUploadSubmit = async () => {
    setIsUploading(true);

    const body = new FormData();
    ['kos_name', 'gender_type', 'city', 'address', 'description', 'whatsapp_contact'].forEach((k) => body.append(k, formData[k]));
    body.append('latitude', formData.latitude ?? '');
    body.append('longitude', formData.longitude ?? '');
    body.append('facilities', JSON.stringify(selectedFacilities));
    body.append('rules', JSON.stringify(selectedRules));
    // Hanya foto baru; foto lama sudah ada di server
    photos.filter((p) => !p.isExisting && p.file).forEach((p) => body.append('images[]', p.file));

    if (isEditing) {
      body.append('_method', 'PUT'); // Laravel tidak membaca FormData di request PUT asli, jadi tetap POST
    } else {
      // Saat edit, tipe kamar disimpan langsung oleh RoomTypeEditor
      body.append('room_types', JSON.stringify(roomTypes.map((r) => ({
        name: r.name, price: r.price, total_unit: r.total_unit, available_unit: r.available_unit,
        facilities: r.facilities.map((f) => f.facility_id),
      }))));
    }

    try {
      await request(isEditing ? `/kos/${editingId}` : '/kos', { method: 'POST', body });
      alert(isEditing ? 'Sukses! Properti kos berhasil diperbarui.' : 'Sukses! Properti kos Anda berhasil dipublikasikan.');
      handleCancelEdit();
    } catch (err) {
      alert(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  // ── State: Review Tab ────────────────────────────────────────────────────
  const [allReviews, setAllReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewFilter, setReviewFilter] = useState('semua');
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState('');
  // ────────────────────────────────────────────────────────────────────────

  const fetchAllReviews = useCallback(async (kosList) => {
    setReviewsLoading(true);
    const results = await Promise.all(kosList.map(reviewsOf));
    setAllReviews(results.flat().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    setReviewsLoading(false);
  }, []);

  // Tab review: muat daftar kos dulu kalau belum ada; ulasannya dimuat efek di bawah begitu daftarnya terisi
  const hasKosList = myKosList.length > 0;
  useEffect(() => {
    if (activeTab !== 'review' || hasKosList) return;
    const loadKosList = async () => {
      setReviewsLoading(true);
      const list = await request('/my-kos').then((r) => r.data, () => []);
      if (list.length > 0) setMyKosList(list);
      else setReviewsLoading(false);
    };
    loadKosList();
  }, [activeTab, hasKosList]);

  useEffect(() => {
    if (activeTab === 'review' && myKosList.length > 0) fetchAllReviews(myKosList);
  }, [activeTab, myKosList, fetchAllReviews]);

  const handleSubmitReply = async (reviewid) => {
    if (!replyText.trim()) return;
    setReplySubmitting(true);
    setReplyError('');
    try {
      const { data } = await request(`/reviews/${reviewid}/reply`, { method: 'POST', body: { owner_reply: replyText } });
      setReplyTarget(null);
      setReplyText('');
      setAllReviews((prev) => prev.map((rv) => (rv.reviewid === reviewid
        ? { ...rv, owner_reply: data.owner_reply, owner_replied_at: data.owner_replied_at }
        : rv)));
    } catch (err) {
      setReplyError(err.message);
    } finally {
      setReplySubmitting(false);
    }
  };

  const [confirmModal, setConfirmModal] = useState(null); // { message, onConfirm }
  const showConfirm = (message, onConfirm) => setConfirmModal({ message, onConfirm });
  const handleConfirmYes = () => { confirmModal?.onConfirm?.(); setConfirmModal(null); };
  const handleConfirmNo = () => setConfirmModal(null);

  // ── State: Dashboard ────────────────────────────────────────────────────
  const [dashboardStats, setDashboardStats] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);
  // ────────────────────────────────────────────────────────────────────────

  const fetchDashboard = useCallback(async () => {
    setDashboardLoading(true);
    try {
      // Bagian yang gagal dihitung kosong supaya dashboard tetap tampil
      const [kosData, leadsData, viewsData] = await Promise.all(
        ['/my-kos', '/dashboard/leads', '/dashboard/views'].map((p) => request(p).catch(() => ({}))),
      );
      const kosList = kosData.data ?? [];
      const leads = leadsData.data ?? [];

      // Ambil semua review dari semua kos untuk hitung rating & total
      let totalReviews = 0;
      let totalRating = 0;
      let activity = [];

      if (kosList.length > 0) {
        setMyKosList((prev) => (prev.length === 0 ? kosList : prev));

        const allRv = (await Promise.all(kosList.map(reviewsOf))).flat();
        totalReviews = allRv.length;
        totalRating = allRv.length > 0
          ? allRv.reduce((s, r) => s + parseFloat(r.rating), 0) / allRv.length
          : 0;

        // Susun aktivitas terbaru: review + leads, diurutkan waktu
        const reviewActivity = allRv.map(rv => ({
          type: 'review',
          label: 'Ulasan Baru',
          description: `${rv.user?.user_name || 'Seseorang'} memberikan ulasan bintang ${Math.round(parseFloat(rv.rating))} untuk ${rv._kos_name}`,
          timestamp: new Date(rv.created_at),
          rating: Math.round(parseFloat(rv.rating)),
          reviewid: rv.reviewid,
          kos_id: rv._kos_id,
          hasReply: !!rv.owner_reply,
        }));

        const leadItems = leads.map(lead => ({
          type: 'lead',
          label: 'Leads Baru',
          description: `${lead.user?.user_name || 'Seseorang'} tertarik pada ${lead.kos_name}`,
          timestamp: new Date(lead.created_at),
        }));

        activity = [...reviewActivity, ...leadItems]
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 10);
      }

      setDashboardStats({
        pengunjung: viewsData.total ?? 0,
        leads: (leadsData.total ?? 0) + (viewsData.total ?? 0) + totalReviews,
        rating: totalRating > 0 ? totalRating.toFixed(1) : '—',
        review: totalReviews,
      });
      setRecentActivity(activity);
    } catch {
      setDashboardStats({ pengunjung: 0, leads: 0, rating: '—', review: 0 });
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'dashboard') {
      fetchDashboard();
    }
  }, [activeTab, fetchDashboard]);

  const user = readUser();
  const unreplied = allReviews.filter((r) => !r.owner_reply).length;
  const avgRating = allReviews.length ? (allReviews.reduce((s, r) => s + parseFloat(r.rating), 0) / allReviews.length).toFixed(1) : '—';
  const filteredReviews = reviewFilter === 'semua' ? allReviews : allReviews.filter((r) => r._kos_id === reviewFilter);

  const pageHead = (title, desc, action) => (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-poppins text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        <p className="mt-2 text-gray-700">{desc}</p>
      </div>
      {action}
    </div>
  );
  const refreshBtn = (onClick, busy) => (
    <button type="button" onClick={onClick} disabled={busy} aria-label="Muat ulang" title="Muat ulang" className={`flex h-12 w-12 shrink-0 items-center justify-center self-start rounded-full border border-blue-100 bg-white text-gray-700 hover:bg-blue-100 transition-colors cursor-pointer disabled:opacity-60 md:self-auto ${ring}`}>
      <Icon d={IC.refresh} className={`w-6 h-6 ${busy ? 'animate-spin motion-reduce:animate-none' : ''}`} />
    </button>
  );
  const emptyBox = (icon, title, desc, action) => (
    <div className="flex flex-col items-center rounded-[28px] border border-dashed border-blue-200 bg-white px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-500"><Icon d={icon} className="w-7 h-7" /></span>
      <p className="mt-4 font-poppins font-semibold text-gray-900">{title}</p>
      <p className="mt-1 text-sm text-gray-600">{desc}</p>
      {action}
    </div>
  );
  // Dari tab lain, "Tambah kos" selalu membuka form kosong; di form edit sendiri tidak mereset apa pun
  const goUpload = () => { if (isEditing && activeTab !== 'upload') handleCancelEdit(); setActiveTab('upload'); };

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900">

      {/* ─── NAVBAR (gaya panel admin) ─── */}
      <div className="sticky top-0 z-40 px-3 pt-3 md:px-5 md:pt-5">
        <header className="flex items-center justify-between gap-3 rounded-full bg-white/95 px-4 py-2 shadow-md backdrop-blur-md md:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <button type="button" onClick={onNavigateBack} aria-label="KosFinder+ — Beranda" className={`flex shrink-0 items-center gap-2 rounded-lg cursor-pointer md:gap-3 ${ring}`}>
            <img src={LogoKosfinder} alt="KosFinder+" className="h-8 w-auto md:h-9" />
            <span className="hidden rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-700 sm:inline">Pemilik kos</span>
          </button>

          <nav aria-label="Menu pengelola" className="hidden lg:flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 p-1 text-sm font-medium">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => (key === 'upload' ? goUpload() : setActiveTab(key))}
                aria-current={activeTab === key ? 'page' : undefined}
                className={`min-h-10 rounded-full px-4 transition-colors cursor-pointer ${ring} ${activeTab === key ? 'bg-white text-blue-800 shadow-sm' : 'text-gray-700 hover:bg-blue-100 hover:text-blue-800'}`}
              >
                {key === 'upload' && isEditing && activeTab === 'upload' ? 'Edit kos' : label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 lg:justify-self-end">
            <ChatButton onClick={onNavigateChat} />
            <button type="button" onClick={onNavigateProfil} aria-label="Profil saya" className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-blue-100 text-sm font-bold text-blue-700 hover:border-blue-200 transition-colors cursor-pointer ${ring}`}>
              {user?.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover" /> : (user?.name || 'P').slice(0, 2).toUpperCase()}
            </button>
          </div>
        </header>

        {/* Menu di layar kecil: pil yang bisa digeser */}
        <nav aria-label="Menu pengelola" className="lg:hidden mt-2 flex gap-1 overflow-x-auto rounded-full border border-blue-100 bg-white p-1 text-sm font-medium">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => (key === 'upload' ? goUpload() : setActiveTab(key))}
              aria-current={activeTab === key ? 'page' : undefined}
              className={`min-h-10 shrink-0 whitespace-nowrap rounded-full px-4 transition-colors cursor-pointer ${ring} ${activeTab === key ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-blue-50'}`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-6 md:pt-12">
        {needsBank && (
          <div role="alert" className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
            <p className="flex items-center gap-2"><Icon d={IC.warning} className="w-5 h-5 shrink-0" /><span><b>Isi rekening pencairan</b> supaya dana pesanan QRIS bisa dicairkan admin ke kamu.</span></p>
            <button type="button" onClick={onNavigateProfil} className={`h-11 rounded-full bg-amber-600 px-5 font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer ${ring}`}>Isi rekening</button>
          </div>
        )}

        {/* --- RINGKASAN --- */}
        {activeTab === 'dashboard' && (
          <>
            {pageHead('Dashboard pengelola', 'Ringkasan kunjungan, minat, dan ulasan untuk semua kos kamu.', refreshBtn(fetchDashboard, dashboardLoading))}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ['Total pengunjung', dashboardStats?.pengunjung, IC.eye, 'bg-blue-50 text-blue-600'],
                ['Total interaksi', dashboardStats?.leads, IC.users, 'bg-green-50 text-green-700'],
                ['Rating rata-rata', dashboardStats?.rating, IC.star, 'bg-yellow-100 text-yellow-700'],
                ['Total ulasan', dashboardStats?.review, IC.chat, 'bg-blue-50 text-blue-600'],
              ].map(([label, value, icon, tone]) => (
                <div key={label} className={CARD}>
                  <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tone}`}><Icon d={icon} /></span>
                  {dashboardLoading
                    ? <div className="mt-4 h-9 w-16 rounded-full bg-blue-50 animate-pulse motion-reduce:animate-none" />
                    : <p className="mt-4 font-poppins text-3xl font-bold tabular-nums">{value ?? '—'}</p>}
                  <p className="mt-1 text-sm text-gray-600">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
              <section className={`${CARD} md:p-7`} aria-labelledby="judul-aktivitas">
                <div className="mb-4 flex items-center justify-between">
                  <h2 id="judul-aktivitas" className="font-poppins text-lg font-semibold">Aktivitas terbaru</h2>
                  {recentActivity.length > 0 && <span className="text-xs text-gray-500">{recentActivity.length} aktivitas</span>}
                </div>
                {dashboardLoading ? (
                  <div className="space-y-4" aria-hidden="true">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex gap-4 animate-pulse motion-reduce:animate-none">
                        <div className="h-10 w-10 shrink-0 rounded-full bg-blue-50" />
                        <div className="flex-1 space-y-2 py-1"><div className="h-3 w-1/3 rounded-full bg-blue-50" /><div className="h-3 w-2/3 rounded-full bg-blue-50" /></div>
                      </div>
                    ))}
                  </div>
                ) : recentActivity.length === 0 ? (
                  <p className="rounded-2xl bg-blue-50 px-4 py-10 text-center text-sm text-gray-600">Belum ada aktivitas. Ulasan dan minat calon penyewa akan muncul di sini.</p>
                ) : (
                  <ul>
                    {recentActivity.map((item, idx) => {
                      const day = item.timestamp.toDateString();
                      const showDivider = idx === 0 || day !== recentActivity[idx - 1].timestamp.toDateString();
                      const dateLabel = day === new Date().toDateString() ? 'Hari ini'
                        : day === new Date(Date.now() - 86400000).toDateString() ? 'Kemarin'
                        : item.timestamp.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
                      const diffMin = Math.floor((Date.now() - item.timestamp) / 60000);
                      const timeLabel = diffMin < 60 ? `${diffMin || 1} menit lalu`
                        : diffMin < 1440 ? `${Math.floor(diffMin / 60)} jam lalu`
                        : item.timestamp.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
                      return (
                        <li key={idx}>
                          {showDivider && <p className="pb-2 pt-4 text-xs font-semibold text-gray-500 first:pt-0">{dateLabel}</p>}
                          <div className="flex gap-3 border-b border-blue-50 py-3 last:border-0">
                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${item.type === 'review' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-50 text-green-700'}`}>
                              <Icon d={item.type === 'review' ? IC.chat : IC.users} className="w-5 h-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-semibold">{item.type === 'review' ? 'Ulasan baru' : 'Calon penyewa tertarik'}</p>
                                <span className="shrink-0 text-xs text-gray-500">{timeLabel}</span>
                              </div>
                              <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{item.description}</p>
                              {item.type === 'review' && (
                                <div className="mt-1.5 flex items-center gap-3">
                                  <StarRating count={item.rating} max={5} />
                                  {item.hasReply
                                    ? <span className="flex items-center gap-1 text-xs font-semibold text-green-700"><Icon d={IC.check} className="w-3.5 h-3.5" />Sudah dibalas</span>
                                    : <button type="button" onClick={() => setActiveTab('review')} className={`rounded-full text-xs font-semibold text-blue-600 hover:underline cursor-pointer ${ring}`}>Balas</button>}
                                </div>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className={`${CARD} md:p-7 flex flex-col gap-3`} aria-labelledby="judul-pintasan">
                <h2 id="judul-pintasan" className="font-poppins text-lg font-semibold">Pintasan</h2>
                {[
                  ['pesanan', 'Pesanan & laporan keuangan', 'Pesanan masuk, pendapatan, dan grafik penjualan.', IC.chart],
                  ['upload', 'Tambah kos baru', 'Foto, fasilitas, lokasi, dan tipe kamar.', IC.plus],
                  ['review', 'Balas ulasan', unreplied ? `${unreplied} ulasan belum dibalas.` : 'Tanggapi ulasan dari penyewa.', IC.chat],
                ].map(([key, title, desc, icon]) => (
                  <button key={key} type="button" onClick={() => (key === 'upload' ? goUpload() : setActiveTab(key))} className={`group flex items-center gap-3 rounded-2xl border border-blue-100 p-3 text-left hover:border-blue-600 transition-colors cursor-pointer ${ring}`}>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Icon d={icon} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{title}</span>
                      <span className="block text-xs text-gray-600">{desc}</span>
                    </span>
                    <Icon d={IC.chevron} className="w-4 h-4 text-gray-400 group-hover:text-blue-600" />
                  </button>
                ))}
              </section>
            </div>
          </>
        )}

        {/* --- PESANAN & LAPORAN --- */}
        {activeTab === 'pesanan' && <ManageOrders />}

        {/* --- KOS SAYA --- */}
        {activeTab === 'kos-saya' && (
          <>
            {pageHead('Kos saya', 'Kelola data, harga, dan ketersediaan kos kamu.', (
              <button type="button" onClick={goUpload} className={`${PRIMARY} flex items-center gap-2 self-start md:self-auto`}>
                <Icon d={IC.plus} className="w-4 h-4" /> Tambah kos
              </button>
            ))}

            {isLoadingKos ? (
              <LogoLoader label="Memuat kos kamu..." />
            ) : myKosList.length === 0 ? (
              emptyBox(IC.home, 'Belum ada kos', 'Kos yang kamu publikasikan akan muncul di sini.', (
                <button type="button" onClick={goUpload} className={`${PRIMARY} mt-5`}>Tambah kos</button>
              ))
            ) : (
              <div className="grid gap-4">
                {myKosList.map((kos) => {
                  const off = kos.status === 'nonaktif';
                  return (
                    <article key={kos.kos_id} className={`flex flex-col gap-4 rounded-[28px] border border-blue-100 bg-white p-3 sm:flex-row ${off ? 'opacity-80' : ''}`}>
                      <img src={kos.image_url} alt="" className="aspect-[4/3] w-full shrink-0 rounded-3xl object-cover bg-blue-50 sm:aspect-auto sm:w-60 sm:self-stretch sm:min-h-44" />
                      <div className="flex min-w-0 flex-1 flex-col py-1 pr-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h2 className="truncate font-poppins text-lg font-semibold">{kos.kos_name}</h2>
                            <p className="mt-0.5 truncate text-sm text-gray-600">{[kos.address, kos.city].filter(Boolean).join(', ')}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${off ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-700'}`}>{off ? 'Nonaktif' : 'Aktif'}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium text-gray-700">
                          <span className="rounded-full bg-blue-50 px-2.5 py-1">Kos {kos.gender_type}</span>
                          {kos.room_types_count > 0 && <span className="rounded-full bg-blue-50 px-2.5 py-1">{kos.room_types_count} tipe kamar</span>}
                        </div>
                        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-blue-50 pt-4">
                          <p>
                            {kos.room_types_count > 1 && <span className="text-xs text-gray-500">Mulai </span>}
                            <span className="font-poppins text-lg font-bold text-blue-600 tabular-nums">Rp{Number(kos.price).toLocaleString('id-ID')}</span>
                            <span className="text-xs text-gray-500"> /bulan</span>
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => handleEditKos(kos)} className={`${SECONDARY} flex items-center gap-1.5`}><Icon d={IC.edit} className="w-4 h-4" /> Edit</button>
                            <button type="button" onClick={() => handleToggleStatus(kos)} className={SECONDARY}>{off ? 'Aktifkan' : 'Nonaktifkan'}</button>
                            <button type="button" onClick={() => handleDeleteKos(kos.kos_id)} aria-label={`Hapus ${kos.kos_name}`} className={`${BTN} flex items-center gap-1.5 border border-red-200 bg-white text-red-600 hover:bg-red-50`}><Icon d={IC.trash} className="w-4 h-4" /> Hapus</button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* --- TAMBAH / EDIT KOS --- */}
        {activeTab === 'upload' && (
          <>
            {pageHead(isEditing ? 'Edit kos' : 'Tambah kos', isEditing ? 'Perbarui data kos kamu. Tipe kamar langsung tersimpan saat diubah.' : 'Isi data kos selengkap mungkin supaya calon penyewa yakin.', isEditing && (
              <button type="button" onClick={handleCancelEdit} className={`${SECONDARY} self-start md:self-auto`}>Batal edit</button>
            ))}

            <form onSubmit={handleUploadSubmit} className="grid gap-4">
              <section className={`${CARD} md:p-7`}>
                <h2 className={SECTION}><span className={STEP}>1</span>Informasi dasar</h2>
                <div className="grid gap-5 md:grid-cols-2">
                  <label className="md:col-span-2 block">
                    <span className={LABEL}>Nama kos<RequiredMark /></span>
                    <input type="text" name="kos_name" value={formData.kos_name} onChange={handleInputChange} placeholder="Contoh: Kos Melati Putri Residence" required className={FIELD} />
                  </label>
                  <label className="block">
                    <span className={LABEL}>Tipe kos<RequiredMark /></span>
                    <select name="gender_type" value={formData.gender_type} onChange={handleInputChange} className={`${FIELD} cursor-pointer`}>
                      <option value="Campur">Campur (pria & wanita)</option>
                      <option value="Pria">Khusus pria</option>
                      <option value="Wanita">Khusus wanita</option>
                    </select>
                  </label>
                  <div className="md:col-span-2">
                    <label htmlFor="wa-kos" className={LABEL}>Nomor WhatsApp<RequiredMark /> <span className="font-normal text-gray-500">(nomor penjaga atau nomor kamu)</span></label>
                    <div className="flex rounded-full border border-blue-100 bg-white focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20">
                      <span className="flex items-center border-r border-blue-100 pl-4 pr-3 text-sm font-semibold text-gray-600 select-none">+62</span>
                      <input id="wa-kos" type="tel" name="whatsapp_contact" value={formData.whatsapp_contact} onChange={handleInputChange} placeholder="81234567890" required aria-describedby="wa-hint" className="h-12 flex-1 rounded-r-full bg-transparent px-3 text-sm outline-none" />
                    </div>
                    <p id="wa-hint" className="mt-1.5 text-xs text-gray-500">Tanpa angka 0 di depan. Contoh: 81234567890</p>
                  </div>
                </div>
              </section>

              <section className={`${CARD} md:p-7`}>
                <h2 className={SECTION}><span className={STEP}>2</span>Lokasi & titik peta</h2>
                <div className="grid gap-5">
                  <label className="block">
                    <span className={LABEL}>Kota / kabupaten<RequiredMark /></span>
                    <input type="text" name="city" value={formData.city} onChange={handleInputChange} placeholder="Contoh: Surabaya" required className={FIELD} />
                  </label>
                  <label className="block">
                    <span className={LABEL}>Alamat lengkap<RequiredMark /></span>
                    <textarea name="address" value={formData.address} onChange={handleInputChange} placeholder="Nama jalan, RT/RW, kelurahan, dan patokan terdekat" required rows="2" className={AREA} />
                  </label>
                  <div>
                    <p className={LABEL}>Tandai lokasi di peta</p>
                    <LocationPickerMap
                      latitude={formData.latitude ?? -7.282356}
                      longitude={formData.longitude ?? 112.794925}
                      onChange={(lat, lng) => setFormData({ ...formData, latitude: lat, longitude: lng })}
                    />
                  </div>
                </div>
              </section>

              <section className={`${CARD} md:p-7`}>
                <h2 className={SECTION}><span className={STEP}>3</span>Fasilitas & deskripsi</h2>
                <fieldset>
                  <legend className={LABEL}>Fasilitas umum</legend>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    {listFasilitas.filter((fac) => fac.category !== 'Kamar').map((fac) => (
                      <CheckTile key={fac.facility_id} checked={selectedFacilities.includes(fac.facility_id)} onChange={() => handleFacilityToggle(fac.facility_id)} label={fac.facility_name} />
                    ))}
                  </div>
                </fieldset>
                <fieldset className="mt-6">
                  <legend className={LABEL}>Peraturan kos</legend>
                  <div className="grid gap-2 md:grid-cols-2">
                    {listRules.map((rule) => (
                      <CheckTile key={rule.rule_id} checked={selectedRules.includes(rule.rule_id)} onChange={() => handleRuleToggle(rule.rule_id)} label={rule.rule_name} />
                    ))}
                  </div>
                </fieldset>
                <label className="mt-6 block">
                  <span className={LABEL}>Deskripsi</span>
                  <textarea name="description" value={formData.description} onChange={handleInputChange} placeholder="Ceritakan kelebihan kos kamu, misalnya dekat kampus, suasana tenang, bebas jam malam" required rows="4" className={AREA} />
                </label>
              </section>

              <section className={`${CARD} md:p-7`}>
                <h2 className={SECTION}><span className={STEP}>4</span>Tipe kamar<RequiredMark /></h2>
                <p className="-mt-2 mb-4 text-sm text-gray-600">Harga, jumlah kamar, fasilitas kamar, dan foto kamar diatur per tipe.</p>
                <RoomTypeEditor
                  kosId={isEditing ? editingId : null}
                  roomTypes={roomTypes}
                  facilities={listFasilitas.filter((fac) => fac.category === 'Kamar')}
                  onChange={setRoomTypes}
                />
              </section>

              <section className={`${CARD} md:p-7`}>
                <h2 className={SECTION}><span className={STEP}>5</span>Foto kos<RequiredMark /></h2>
                {photos.length > 0 && (
                  <ul className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                    {photos.map((photo) => (
                      <li key={photo.id} className="relative aspect-square overflow-hidden rounded-2xl bg-blue-50">
                        <img src={photo.previewUrl} alt="" className="h-full w-full object-cover" />
                        <span className={`absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${photo.isExisting ? 'bg-white/90 text-gray-700' : 'bg-blue-600 text-white'}`}>{photo.isExisting ? 'Lama' : 'Baru'}</span>
                        <button type="button" onClick={() => handleRemovePhoto(photo.id)} aria-label="Hapus foto ini" className={`absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-red-600 hover:bg-white cursor-pointer ${ring}`}>
                          <Icon d={IC.x} className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <label
                  className="relative flex cursor-pointer flex-col items-center rounded-3xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-6 py-8 text-center hover:border-blue-600 hover:bg-blue-50 transition-colors focus-within:ring-2 focus-within:ring-blue-600"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handlePhotoDrop}
                >
                  <input type="file" multiple accept="image/*" onChange={handlePhotoChange} className="sr-only" />
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-blue-600"><Icon d={IC.image} className="w-6 h-6" /></span>
                  <span className="mt-3 text-sm font-semibold">Klik atau seret foto ke sini</span>
                  <span className="mt-1 text-xs text-gray-600">
                    {photos.length > 0
                      ? `${photos.length} foto (${photos.filter((p) => !p.isExisting).length} baru). Foto baru ditambahkan, tidak menggantikan.`
                      : 'Pilih satu atau beberapa foto, maks 2MB per foto'}
                  </span>
                </label>
              </section>

              <button type="submit" disabled={isUploading} className={`${PRIMARY} h-14 w-full text-base`}>
                {isUploading ? 'Menyimpan...' : isEditing ? 'Simpan perubahan' : 'Simpan & publikasikan kos'}
              </button>
            </form>
          </>
        )}

        {/* --- ULASAN --- */}
        {activeTab === 'review' && (
          <>
            {pageHead('Ulasan', 'Semua ulasan dari penyewa di seluruh kos kamu.', refreshBtn(() => fetchAllReviews(myKosList), reviewsLoading))}

            {reviewsLoading ? (
              <LogoLoader label="Memuat ulasan..." />
            ) : allReviews.length === 0 && myKosList.length === 0 ? (
              emptyBox(IC.chat, 'Belum ada kos', 'Tambahkan kos dulu untuk mulai menerima ulasan.', (
                <button type="button" onClick={goUpload} className={`${PRIMARY} mt-5`}>Tambah kos</button>
              ))
            ) : (
              <>
                {allReviews.length > 0 && (
                  <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                      ['Total ulasan', allReviews.length, 'text-gray-900'],
                      ['Rating rata-rata', `${avgRating} ★`, 'text-gray-900'],
                      ['Belum dibalas', unreplied, unreplied ? 'text-red-600' : 'text-gray-900'],
                      ['Sudah dibalas', allReviews.length - unreplied, 'text-green-700'],
                    ].map(([label, value, tone]) => (
                      <div key={label} className={CARD}>
                        <p className="text-sm text-gray-600">{label}</p>
                        <p className={`mt-1 font-poppins text-3xl font-bold tabular-nums ${tone}`}>{value}</p>
                      </div>
                    ))}
                  </div>
                )}

                {myKosList.length > 1 && (
                  <div role="tablist" aria-label="Filter kos" className="mb-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-blue-100 bg-white p-1">
                    {[['semua', 'Semua kos'], ...myKosList.map((k) => [k.kos_id, k.kos_name])].map(([id, name]) => (
                      <button key={id} type="button" role="tab" aria-selected={reviewFilter === id} onClick={() => setReviewFilter(id)} className={`min-h-10 max-w-[220px] shrink-0 truncate whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors cursor-pointer ${ring} ${reviewFilter === id ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-blue-50'}`}>
                        {name}
                      </button>
                    ))}
                  </div>
                )}

                {filteredReviews.length === 0 ? (
                  emptyBox(IC.chat, 'Belum ada ulasan', 'Ulasan penyewa untuk kos ini akan muncul di sini.')
                ) : (
                  <div className="grid gap-4">
                    {filteredReviews.map((review) => (
                      <article key={review.reviewid} className={`${CARD} md:p-6`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                              {(review.user?.user_name || 'U').charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <p className="font-semibold">{review.user?.user_name || 'Pengguna'}</p>
                              <StarRating count={Math.round(parseFloat(review.rating))} max={5} />
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xs text-gray-500">{new Date(review.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                            {reviewFilter === 'semua' && <p className="mt-1 max-w-[180px] truncate rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-gray-700">{review._kos_name}</p>}
                          </div>
                        </div>

                        <p className="mt-3 text-sm leading-relaxed text-gray-700">{review.comment}</p>

                        {review.photos?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {review.photos.map((photo, idx) => (
                              <img
                                key={photo.photo_id}
                                src={photo.photo_url.startsWith('http') ? photo.photo_url : `${import.meta.env.VITE_APP_BASE_URL}${photo.photo_url}`}
                                alt={`Foto ulasan ${idx + 1}`}
                                className="h-16 w-20 rounded-2xl object-cover"
                              />
                            ))}
                          </div>
                        )}

                        {review.owner_reply ? (
                          <div className="mt-4 rounded-2xl bg-blue-50 p-4">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-700"><Icon d={IC.reply} className="w-3.5 h-3.5" />Tanggapan kamu</p>
                            <p className="mt-1.5 text-sm leading-relaxed text-gray-800">{review.owner_reply}</p>
                            {review.owner_replied_at && <p className="mt-1.5 text-xs text-gray-500">{new Date(review.owner_replied_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
                          </div>
                        ) : replyTarget === review.reviewid ? (
                          <div className="mt-4 rounded-2xl border border-blue-100 p-4">
                            <label htmlFor={`balas-${review.reviewid}`} className={LABEL}>Tulis tanggapan</label>
                            <textarea
                              id={`balas-${review.reviewid}`}
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Balas dengan sopan dan informatif"
                              rows={3}
                              className={AREA}
                            />
                            {replyError && <p role="alert" className="mt-2 text-sm text-red-600">{replyError}</p>}
                            <div className="mt-3 flex gap-2">
                              <button type="button" onClick={() => { setReplyTarget(null); setReplyText(''); setReplyError(''); }} className={SECONDARY}>Batal</button>
                              <button type="button" onClick={() => handleSubmitReply(review.reviewid)} disabled={replySubmitting || !replyText.trim()} className={PRIMARY}>
                                {replySubmitting ? 'Mengirim...' : 'Kirim balasan'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button type="button" onClick={() => { setReplyTarget(review.reviewid); setReplyText(''); setReplyError(''); }} className={`${SECONDARY} mt-4 flex items-center gap-1.5`}>
                            <Icon d={IC.reply} className="w-4 h-4" /> Balas ulasan
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* ─── KONFIRMASI ─── */}
      {confirmModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-gray-900/45 p-5" onClick={handleConfirmNo}>
          <div role="dialog" aria-modal="true" aria-labelledby="konfirmasi-judul" onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-[28px] bg-white p-7 shadow-xl">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 text-yellow-700"><Icon d={IC.warning} className="w-6 h-6" /></span>
            <h2 id="konfirmasi-judul" className="font-poppins text-lg font-semibold">Konfirmasi</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{confirmModal.message}</p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button type="button" onClick={handleConfirmNo} className={SECONDARY}>Batal</button>
              <button type="button" onClick={handleConfirmYes} autoFocus className={PRIMARY}>Ya, lanjutkan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
