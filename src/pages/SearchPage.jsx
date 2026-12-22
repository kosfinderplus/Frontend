import { useState, useEffect, useRef, useCallback } from 'react';
import SiteHeader from '../components/SiteHeader';
import IconCari from '../assets/material-symbols-light_search.svg';
import LogoLoader from '../components/LogoLoader';
import KosCard from '../components/KosCard';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export default function SearchPage({ initialParams, onNavigate }) {

  const [openDropdown, setOpenDropdown] = useState(null);

  // STATE FILTER — inisialisasi dari initialParams (dikirim dari Home)
  const [searchKeyword, setSearchKeyword] = useState(() => {
    if (typeof initialParams === 'string') return initialParams;
    return initialParams?.keyword || '';
  });
  const [filterGenders, setFilterGenders] = useState(() => initialParams?.genders || []);
  const [minPrice, setMinPrice] = useState(() => initialParams?.minPrice || '');
  const [maxPrice, setMaxPrice] = useState(() => initialParams?.maxPrice || '');
  const [filterFacilities, setFilterFacilities] = useState(() => initialParams?.facilities || []);
  const [filterRules, setFilterRules] = useState(() => initialParams?.rules || []);
  const [isAvailable, setIsAvailable] = useState(() => initialParams?.isAvailable || false);

  // STATE GEOCODING — hasil pencarian koordinat dari Nominatim
  const [geocodeResult, setGeocodeResult] = useState(null); // { lat, lng, displayName } | null
  const [isGeocoding, setIsGeocoding] = useState(false);
  const debounceTimer = useRef(null);
  const RADIUS_KM = 3; // radius pencarian berbasis lokasi (km)

  // STATE AUTENTIKASI

  // STATE DATA
  const [dataKos, setDataKos] = useState([]);
  const [listFasilitas, setListFasilitas] = useState([]);
  const [listPeraturan, setListPeraturan] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const toggleDropdown = (name) => setOpenDropdown(openDropdown === name ? null : name);
  const toggleGender = (item) => setFilterGenders(prev => prev.includes(item) ? prev.filter(g => g !== item) : [...prev, item]);
  const toggleFacility = (item) => setFilterFacilities(prev => prev.includes(item) ? prev.filter(f => f !== item) : [...prev, item]);
  const toggleRule = (item) => setFilterRules(prev => prev.includes(item) ? prev.filter(r => r !== item) : [...prev, item]);

  // Hitung jarak antara dua koordinat (km) — Haversine formula
  const hitungJarak = useCallback((lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }, []);

  // Debounced geocoding — hit Nominatim 600ms setelah user berhenti mengetik
  useEffect(() => {
    const keyword = (searchKeyword || '').trim();

    // Reset geocode jika keyword kosong
    if (!keyword) {
      setGeocodeResult(null);
      return;
    }

    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(async () => {
      setIsGeocoding(true);
      try {
        // Tambahkan konteks kota agar hasil lebih akurat
        const query = encodeURIComponent(`${keyword}, Surabaya, Indonesia`);
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
          { headers: { 'Accept-Language': 'id', 'User-Agent': 'KosFinder/1.0' } }
        );
        const data = await res.json();
        if (data.length > 0) {
          setGeocodeResult({
            lat: parseFloat(data[0].lat),
            lng: parseFloat(data[0].lon),
            displayName: data[0].display_name,
          });
        } else {
          setGeocodeResult(null);
        }
      } catch {
        setGeocodeResult(null);
      } finally {
        setIsGeocoding(false);
      }
    }, 600);

    return () => clearTimeout(debounceTimer.current);
  }, [searchKeyword]);

  useEffect(() => {
    const headers = { 'Accept': 'application/json' };
    Promise.all([
      fetch(`${API_BASE}/kos`, { headers }).then(r => r.json()),
      fetch(`${API_BASE}/facilities`, { headers }).then(r => r.json()),
      fetch(`${API_BASE}/rules`, { headers }).then(r => r.json()),
    ])
      .then(([kosData, facData, ruleData]) => {
        if (kosData.success)  setDataKos(kosData.data);
        if (facData.success)  setListFasilitas(facData.data);
        if (ruleData.success) setListPeraturan(ruleData.data);
      })
      .catch((error) => console.error('Gagal mengambil data:', error))
      .finally(() => setIsLoading(false));
  }, []);

  // FILTER CLIENT-SIDE
  const filteredKos = dataKos.filter((kos) => {
    const kataKunci = (searchKeyword || '').toLowerCase();

    let matchKeyword = true;
    if (kataKunci) {
      if (geocodeResult && kos.latitude && kos.longitude) {
        // Mode lokasi — kos dalam radius RADIUS_KM dari koordinat hasil geocode
        const jarak = hitungJarak(
          geocodeResult.lat, geocodeResult.lng,
          parseFloat(kos.latitude), parseFloat(kos.longitude)
        );
        matchKeyword = jarak <= RADIUS_KM;
      } else {
        // Fallback — pencarian teks biasa (nama, alamat, kota, deskripsi)
        matchKeyword =
          (kos.kos_name || '').toLowerCase().includes(kataKunci) ||
          (kos.address || '').toLowerCase().includes(kataKunci) ||
          (kos.city || '').toLowerCase().includes(kataKunci) ||
          (kos.description || '').toLowerCase().includes(kataKunci);
      }
    }

    const matchGender = filterGenders.length === 0 || filterGenders.includes(kos.gender_type);

    const harga = parseInt(kos.price) || 0;
    const matchMinPrice = minPrice === '' || harga >= parseInt(minPrice);
    const matchMaxPrice = maxPrice === '' || harga <= parseInt(maxPrice);

    const matchFacilities = filterFacilities.length === 0 ||
      filterFacilities.every(fId => (kos.facilities || []).some(f => f.facility_id === fId));

    const matchRules = filterRules.length === 0 ||
      filterRules.every(rId => (kos.rules || []).some(r => r.rule_id === rId));

    const matchAvailability = !isAvailable || parseInt(kos.available_unit ?? 0) > 0;

    return matchKeyword && matchGender && matchMinPrice && matchMaxPrice && matchFacilities && matchRules && matchAvailability;
  });

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta flex flex-col">

      <SiteHeader active="search" onNavigate={onNavigate} />

      <main className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-8 mb-20 flex-1">
        <div className="flex items-center justify-between mb-5">
          <h1 className="font-poppins text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">
            {geocodeResult && searchKeyword
              ? `Kos dekat "${searchKeyword}"`
              : searchKeyword
              ? `Hasil untuk "${searchKeyword}"`
              : 'Semua Kos'}
          </h1>
          <span className="text-sm text-gray-500 font-medium">
            {isGeocoding ? 'Mencari...' : `${filteredKos.length} kos ditemukan`}
          </span>
        </div>

        {/* SEARCH BAR + FILTER */}
        <div className="mb-6">
            <form role="search" onSubmit={(e) => e.preventDefault()} className="bg-white rounded-full shadow-[0_20px_50px_-24px_rgba(16,24,40,0.35)] p-2 pl-4 flex items-center gap-2 mb-3 focus-within:ring-2 focus-within:ring-blue-600">
              <img src={IconCari} alt="" aria-hidden="true" className="w-5 h-5 opacity-60 shrink-0" />
              <input
                type="search"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Cari lokasi, kampus, nama kos..."
                aria-label="Cari kos"
                className="flex-1 min-w-0 min-h-11 px-2 outline-none text-sm md:text-base bg-transparent text-gray-900"
              />
              {isGeocoding && (
                <div className="flex items-center gap-1.5 text-xs text-gray-500 shrink-0 pr-2">
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-blue-600" />
                  <span className="hidden sm:block">Mencari lokasi...</span>
                </div>
              )}
            </form>

            {/* Info hasil geocode */}
            {geocodeResult && searchKeyword && (
              <div className="mb-3 flex items-center gap-2 text-xs text-blue-600 bg-white border border-blue-100 rounded-full px-4 py-2">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
                <span>Menampilkan kos dalam radius <strong>{RADIUS_KM} km</strong> dari <strong>{searchKeyword}</strong></span>
              </div>
            )}
            {!geocodeResult && searchKeyword && !isGeocoding && (
              <div className="mb-3 flex items-center gap-2 text-xs text-gray-600 bg-white border border-blue-100 rounded-full px-4 py-2">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
                <span>Lokasi tidak ditemukan — mencari berdasarkan teks</span>
              </div>
            )}
            <div className="flex flex-wrap gap-2.5">
              <div className="relative">
                <button onClick={() => toggleDropdown('gender')} className={`min-h-10 px-4 rounded-full text-sm font-medium border transition-colors cursor-pointer ${filterGenders.length > 0 || openDropdown === 'gender' ? 'bg-blue-100 border-blue-300 text-blue-800' : 'bg-white border-blue-100 text-gray-700 hover:bg-blue-100'}`}>
                  {filterGenders.length > 0 ? `Tipe (${filterGenders.length}) ▾` : 'Tipe Kos ▾'}
                </button>
                {openDropdown === 'gender' && (
                  <div className="absolute top-full left-0 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl p-3 z-50">
                    {['Pria', 'Wanita', 'Campur'].map(g => (
                      <label key={g} className="flex items-center space-x-3 py-2 px-2 hover:bg-blue-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={filterGenders.includes(g)} onChange={() => toggleGender(g)} className="w-4 h-4 rounded text-blue-600" />
                        <span className="text-sm text-gray-700">{g}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleDropdown('price')} className={`min-h-10 px-4 rounded-full text-sm font-medium border transition-colors cursor-pointer ${(minPrice || maxPrice) || openDropdown === 'price' ? 'bg-blue-100 border-blue-300 text-blue-800' : 'bg-white border-blue-100 text-gray-700 hover:bg-blue-100'}`}>
                  Harga ▾
                </button>
                {openDropdown === 'price' && (
                  <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-gray-100 rounded-2xl shadow-xl p-4 z-50 flex flex-col gap-4">
                    <div><label className="block text-xs font-semibold text-gray-500 mb-1">Min (Rp)</label><input type="number" placeholder="0" min="0" value={minPrice} onChange={(e) => { const val = e.target.value; if (val === '' || parseInt(val) >= 0) setMinPrice(val); }} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500" /></div>
                    <div><label className="block text-xs font-semibold text-gray-500 mb-1">Max (Rp)</label><input type="number" placeholder="2000000" min="0" value={maxPrice} onChange={(e) => { const val = e.target.value; if (val === '' || parseInt(val) >= 0) setMaxPrice(val); }} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500" /></div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleDropdown('facilities')} className={`min-h-10 px-4 rounded-full text-sm font-medium border transition-colors cursor-pointer ${filterFacilities.length > 0 || openDropdown === 'facilities' ? 'bg-blue-100 border-blue-300 text-blue-800' : 'bg-white border-blue-100 text-gray-700 hover:bg-blue-100'}`}>
                  {filterFacilities.length > 0 ? `Fasilitas (${filterFacilities.length}) ▾` : 'Fasilitas ▾'}
                </button>
                {openDropdown === 'facilities' && (
                  <div className="absolute top-full left-0 mt-2 w-56 bg-white border border-gray-100 rounded-2xl shadow-xl p-3 z-50 max-h-60 overflow-y-auto">
                    {listFasilitas.map(f => (
                      <label key={f.facility_id} className="flex items-center space-x-3 py-1.5 px-2 hover:bg-blue-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={filterFacilities.includes(f.facility_id)} onChange={() => toggleFacility(f.facility_id)} className="w-4 h-4 rounded text-blue-600" />
                        <span className="text-sm text-gray-700">{f.facility_name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleDropdown('rules')} className={`min-h-10 px-4 rounded-full text-sm font-medium border transition-colors cursor-pointer ${filterRules.length > 0 || openDropdown === 'rules' ? 'bg-blue-100 border-blue-300 text-blue-800' : 'bg-white border-blue-100 text-gray-700 hover:bg-blue-100'}`}>
                  {filterRules.length > 0 ? `Peraturan (${filterRules.length}) ▾` : 'Peraturan ▾'}
                </button>
                {openDropdown === 'rules' && (
                  <div className="absolute top-full left-0 mt-2 w-56 bg-white border border-gray-100 rounded-2xl shadow-xl p-3 z-50 max-h-60 overflow-y-auto">
                    {listPeraturan.map(r => (
                      <label key={r.rule_id} className="flex items-center space-x-3 py-1.5 px-2 hover:bg-blue-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={filterRules.includes(r.rule_id)} onChange={() => toggleRule(r.rule_id)} className="w-4 h-4 rounded text-blue-600" />
                        <span className="text-sm text-gray-700">{r.rule_name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={() => setIsAvailable(!isAvailable)} className={`min-h-10 px-4 rounded-full text-sm font-medium border transition-colors cursor-pointer ${isAvailable ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-blue-100 text-gray-700 hover:bg-blue-100'}`}>
                Tersedia
              </button>
              {(filterGenders.length || minPrice || maxPrice || filterFacilities.length || filterRules.length || isAvailable || searchKeyword) ? (
                <button
                  type="button"
                  onClick={() => { setSearchKeyword(''); setFilterGenders([]); setMinPrice(''); setMaxPrice(''); setFilterFacilities([]); setFilterRules([]); setIsAvailable(false); setOpenDropdown(null); }}
                  className="min-h-10 px-3 rounded-full text-sm font-medium text-gray-600 hover:text-blue-700 underline-offset-4 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              ) : null}
            </div>
        </div>

        {isLoading ? (
          <LogoLoader label="Memuat data kos..." />
        ) : filteredKos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-60 text-gray-400">
            <svg className="w-16 h-16 mb-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <p className="font-semibold text-lg">Kos tidak ditemukan</p>
            <p className="text-sm mt-1">Coba ubah kata kunci atau filter</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {filteredKos.map((kos) => (
              <KosCard key={kos.kos_id} kos={kos} onOpen={() => onNavigate(`detail-${kos.kos_id}`)} />
            ))}
          </div>
        )}
      </main>


    </div>
  );
}