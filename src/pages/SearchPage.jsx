import { useState, useEffect, useRef, useCallback } from 'react';
import SiteHeader from '../components/SiteHeader';
import IconCari from '../assets/material-symbols-light_search.svg';
import BgHero from '../assets/landing kosfinder 1.svg';
import LogoLoader from '../components/LogoLoader';
import KosListItem from '../components/KosListItem';
import SortMenu from '../components/SortMenu';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// Pintasan pencarian di hero (di-geocode ke Surabaya oleh pencarian lokasi)
const POPULAR_PLACES = ['ITS', 'UNAIR', 'UPN Veteran Jatim', 'PENS', 'UK Petra'];

// Satu bagian filter yang bisa dilipat; badge angka = jumlah pilihan aktif
function FilterSection({ id, title, count = 0, children, last, isOpen, onToggle }) {
  return (
    <div className={`py-4 ${last ? '' : 'border-b border-gray-100'}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`filter-${id}`}
        className="w-full min-h-10 flex items-center justify-between gap-2 text-left cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          {title}
          {count > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-blue-600 text-white text-[11px] font-semibold flex items-center justify-center">{count}</span>}
        </span>
        <svg className={`w-4 h-4 text-gray-400 motion-safe:transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {isOpen && <div id={`filter-${id}`} className="mt-3">{children}</div>}
    </div>
  );
}


export default function SearchPage({ initialParams, onNavigate }) {

  const [showFilter, setShowFilter] = useState(false); // panel filter di mobile
  const [moreFac, setMoreFac] = useState(false);
  const [moreRule, setMoreRule] = useState(false);
  const [closedSections, setClosedSections] = useState([]);
  const toggleSection = (id) => setClosedSections((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const [sortBy, setSortBy] = useState('rekomendasi');
  const [minRating, setMinRating] = useState(0);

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

    const matchRating = !minRating || (parseFloat(kos.average_rating) || 0) >= minRating;

    return matchRating && matchKeyword && matchGender && matchMinPrice && matchMaxPrice && matchFacilities && matchRules && matchAvailability;
  });

  // URUTAN
  const sortedKos = [...filteredKos].sort((a, b) => {
    if (sortBy === 'termurah') return (parseInt(a.price) || 0) - (parseInt(b.price) || 0);
    if (sortBy === 'termahal') return (parseInt(b.price) || 0) - (parseInt(a.price) || 0);
    if (sortBy === 'rating') return (parseFloat(b.average_rating) || 0) - (parseFloat(a.average_rating) || 0);
    return 0;
  });

  // HALAMAN — kembali ke halaman 1 tiap kali filter/urutan berubah (tanpa effect)
  const PER_PAGE = 12;
  const filterKey = JSON.stringify([searchKeyword, filterGenders, minPrice, maxPrice, filterFacilities, filterRules, isAvailable, minRating, sortBy]);
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const totalPages = Math.max(1, Math.ceil(sortedKos.length / PER_PAGE));
  const page = pageState.key === filterKey ? Math.min(pageState.page, totalPages) : 1;
  const pageKos = sortedKos.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const resultsRef = useRef(null);
  const goToPage = (p) => {
    setPageState({ key: filterKey, page: p });
    resultsRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  // Nomor halaman ringkas: 1 … 4 5 6 … 10
  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pageNumbers.push(i);
    else if (pageNumbers[pageNumbers.length - 1] !== '…') pageNumbers.push('…');
  }

  const rupiah = (v) => `Rp${Number(v).toLocaleString('id-ID')}`;
  const genderLabel = { Pria: 'Putra', Wanita: 'Putri', Campur: 'Campur' };

  // Chip filter aktif (bisa dihapus satu per satu)
  const activeChips = [
    ...filterGenders.map((g) => ({ key: `g-${g}`, label: `Kos ${genderLabel[g] || g}`, remove: () => toggleGender(g) })),
    ...((minPrice || maxPrice) ? [{
      key: 'price',
      label: minPrice && maxPrice ? `${rupiah(minPrice)} – ${rupiah(maxPrice)}` : minPrice ? `Mulai ${rupiah(minPrice)}` : `Sampai ${rupiah(maxPrice)}`,
      remove: () => { setMinPrice(''); setMaxPrice(''); },
    }] : []),
    ...(minRating ? [{ key: 'rating', label: `Rating ${minRating}+`, remove: () => setMinRating(0) }] : []),
    ...filterFacilities.map((id) => ({ key: `f-${id}`, label: listFasilitas.find((f) => f.facility_id === id)?.facility_name || 'Fasilitas', remove: () => toggleFacility(id) })),
    ...filterRules.map((id) => ({ key: `r-${id}`, label: listPeraturan.find((x) => x.rule_id === id)?.rule_name || 'Peraturan', remove: () => toggleRule(id) })),
    ...(isAvailable ? [{ key: 'avail', label: 'Ada kamar kosong', remove: () => setIsAvailable(false) }] : []),
  ];
  const clearAll = () => { setFilterGenders([]); setMinPrice(''); setMaxPrice(''); setFilterFacilities([]); setFilterRules([]); setIsAvailable(false); setMinRating(0); };

  // Gaya filter: chip toggle (aria-pressed) — lebih ringkas dari daftar checkbox
  const pill = (on) => `inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-full border text-sm font-medium transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${on ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-700 hover:border-blue-300 hover:bg-blue-50'}`;
  const moreBtn = 'mt-3 text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 cursor-pointer';
  const priceInput = 'w-full min-h-11 rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-sm text-gray-900 outline-none transition-colors focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';
  const shownFac = moreFac ? listFasilitas : listFasilitas.slice(0, 8);
  const shownRule = moreRule ? listPeraturan : listPeraturan.slice(0, 6);
  const PRICE_PRESETS = [
    { label: '< Rp1 jt', min: '', max: '1000000' },
    { label: 'Rp1–1,5 jt', min: '1000000', max: '1500000' },
    { label: 'Rp1,5–2 jt', min: '1500000', max: '2000000' },
    { label: '> Rp2 jt', min: '2000000', max: '' },
  ];
  const starIcon = <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>;


  return (
    <div className="min-h-screen bg-blue-50 font-jakarta flex flex-col">

      <SiteHeader active="search" onNavigate={onNavigate} />

      <main className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-6 mb-20 flex-1">
        {/* HERO: foto seperti Beranda + pencarian sebagai aksi utama (pola marketplace) */}
        <section className="relative rounded-[28px] md:rounded-[36px] overflow-hidden bg-blue-100">
          <img src={BgHero} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-blue-50/85 md:bg-transparent md:bg-[radial-gradient(ellipse_55%_75%_at_center,rgba(239,246,255,0.95)_0%,rgba(239,246,255,0.75)_50%,rgba(239,246,255,0)_100%)]" aria-hidden="true" />

          <div className="relative px-5 py-8 md:px-12 md:py-14">
            <div className="max-w-4xl mx-auto text-center">
              <h1 className="font-poppins text-3xl md:text-5xl font-bold text-gray-900 tracking-tight leading-[1.1]">
                {geocodeResult && searchKeyword
                  ? <>Kos dekat <span className="text-blue-600">{searchKeyword}</span></>
                  : searchKeyword
                  ? <>Hasil untuk <span className="text-blue-600">“{searchKeyword}”</span></>
                  : <>Cari kos yang <span className="text-blue-600">pas buat kamu</span></>}
              </h1>

              <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6 md:mt-8 max-w-2xl mx-auto text-left bg-white rounded-full shadow-[0_20px_50px_-24px_rgba(16,24,40,0.45)] p-2 pl-5 flex items-center gap-2 focus-within:ring-2 focus-within:ring-blue-600">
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
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 shrink-0 pr-3">
                    <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-blue-600" />
                    <span className="hidden sm:block">Mencari lokasi...</span>
                  </div>
                )}
              </form>
              {searchKeyword && !isGeocoding && (
                <p className="mt-2 px-5 text-xs text-gray-600">
                  {geocodeResult
                    ? <>Menampilkan kos dalam radius <strong className="text-gray-900">{RADIUS_KM} km</strong> dari <strong className="text-gray-900">{searchKeyword}</strong></>
                    : 'Lokasi tidak ditemukan, mencari berdasarkan teks'}
                </p>
              )}

              {/* Pintasan kampus populer */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <span className="text-sm text-gray-600 mr-1">Populer:</span>
                {POPULAR_PLACES.map((place) => {
                  const on = searchKeyword.trim().toLowerCase() === place.toLowerCase();
                  return (
                    <button
                      key={place}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSearchKeyword(on ? '' : place)}
                      className={`min-h-10 px-4 rounded-full text-sm font-medium border backdrop-blur-md transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${on ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white/80 border-white text-gray-800 hover:text-blue-600 hover:bg-white'}`}
                    >
                      {place}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <div className="mt-8 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:items-start">

          {/* SIDEBAR FILTER */}
          <aside id="panel-filter" aria-label="Filter kos" className={`${showFilter ? 'block' : 'hidden'} lg:block mb-6 lg:mb-0 bg-white rounded-3xl px-5 pt-5 pb-2 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:overscroll-contain [scrollbar-width:thin] [scrollbar-color:#e5e7eb_transparent]`}>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="font-poppins text-lg font-semibold text-gray-900 flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
                Filter
              </h2>
              {activeChips.length > 0 && <button type="button" onClick={clearAll} className="min-h-10 px-2 -mr-2 text-sm font-medium text-blue-600 hover:underline underline-offset-4 cursor-pointer">Reset</button>}
            </div>

            <FilterSection id="tipe" isOpen={!closedSections.includes('tipe')} onToggle={() => toggleSection('tipe')} title="Tipe kos" count={filterGenders.length}>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-gray-100">
                {['Pria', 'Wanita', 'Campur'].map((g) => {
                  const on = filterGenders.includes(g);
                  return (
                    <button key={g} type="button" onClick={() => toggleGender(g)} aria-pressed={on} className={`min-h-10 rounded-xl text-sm font-medium transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${on ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
                      {genderLabel[g]}
                    </button>
                  );
                })}
              </div>
            </FilterSection>

            <FilterSection id="harga" isOpen={!closedSections.includes('harga')} onToggle={() => toggleSection('harga')} title="Harga per bulan" count={minPrice || maxPrice ? 1 : 0}>
              <div className="grid grid-cols-2 gap-2">
                {[['Minimum', minPrice, setMinPrice, '0'], ['Maksimum', maxPrice, setMaxPrice, 'Bebas']].map(([label, val, set, ph]) => (
                  <label key={label} className="block min-w-0">
                    <span className="block text-xs text-gray-500 mb-1">{label}</span>
                    <span className="relative block">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400" aria-hidden="true">Rp</span>
                      <input type="number" inputMode="numeric" min="0" step="50000" placeholder={ph} value={val} onChange={(e) => { const v = e.target.value; if (v === '' || parseInt(v) >= 0) set(v); }} className={priceInput} />
                    </span>
                  </label>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {PRICE_PRESETS.map((p) => {
                  const on = minPrice === p.min && maxPrice === p.max;
                  return (
                    <button key={p.label} type="button" aria-pressed={on} onClick={() => { setMinPrice(on ? '' : p.min); setMaxPrice(on ? '' : p.max); }} className={pill(on)}>
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </FilterSection>

            <FilterSection id="rating" isOpen={!closedSections.includes('rating')} onToggle={() => toggleSection('rating')} title="Rating" count={minRating ? 1 : 0}>
              <div className="flex flex-wrap gap-2">
                {[[0, 'Semua'], [3, '3+'], [4, '4+'], [4.5, '4,5+']].map(([v, label]) => (
                  <button key={v} type="button" aria-pressed={minRating === v} onClick={() => setMinRating(v)} className={pill(minRating === v)}>
                    {v > 0 && starIcon}
                    {label}
                  </button>
                ))}
              </div>
            </FilterSection>

            <FilterSection id="fasilitas" isOpen={!closedSections.includes('fasilitas')} onToggle={() => toggleSection('fasilitas')} title="Fasilitas" count={filterFacilities.length}>
              <div className="-mx-2">
                {shownFac.map((f) => (
                  <label key={f.facility_id} className="flex items-start gap-3 min-h-10 px-2 py-2 rounded-xl hover:bg-blue-50 cursor-pointer text-sm text-gray-700 leading-snug">
                    <input type="checkbox" checked={filterFacilities.includes(f.facility_id)} onChange={() => toggleFacility(f.facility_id)} className="mt-px w-[18px] h-[18px] shrink-0 rounded accent-blue-600 cursor-pointer" />
                    {f.facility_name}
                  </label>
                ))}
              </div>
              {listFasilitas.length > 8 && (
                <button type="button" onClick={() => setMoreFac(!moreFac)} aria-expanded={moreFac} className={moreBtn}>
                  {moreFac ? 'Tampilkan lebih sedikit' : `Lihat semua (${listFasilitas.length})`}
                </button>
              )}
            </FilterSection>

            <FilterSection id="peraturan" isOpen={!closedSections.includes('peraturan')} onToggle={() => toggleSection('peraturan')} title="Peraturan" count={filterRules.length}>
              <div className="-mx-2">
                {shownRule.map((x) => (
                  <label key={x.rule_id} className="flex items-start gap-3 min-h-10 px-2 py-2 rounded-xl hover:bg-blue-50 cursor-pointer text-sm text-gray-700 leading-snug">
                    <input type="checkbox" checked={filterRules.includes(x.rule_id)} onChange={() => toggleRule(x.rule_id)} className="mt-px w-[18px] h-[18px] shrink-0 rounded accent-blue-600 cursor-pointer" />
                    {x.rule_name}
                  </label>
                ))}
              </div>
              {listPeraturan.length > 6 && (
                <button type="button" onClick={() => setMoreRule(!moreRule)} aria-expanded={moreRule} className={moreBtn}>
                  {moreRule ? 'Tampilkan lebih sedikit' : `Lihat semua (${listPeraturan.length})`}
                </button>
              )}
            </FilterSection>

            {/* Ketersediaan: saklar */}
            <div className="py-4">
              <button type="button" role="switch" aria-checked={isAvailable} onClick={() => setIsAvailable(!isAvailable)} className="w-full min-h-10 flex items-center justify-between gap-3 text-left cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <span>
                  <span className="block text-sm font-semibold text-gray-900">Ada kamar kosong</span>
                  <span className="block text-xs text-gray-500 mt-0.5">Sembunyikan kos yang penuh</span>
                </span>
                <span className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${isAvailable ? 'bg-blue-600' : 'bg-gray-300'}`} aria-hidden="true">
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow motion-safe:transition-transform ${isAvailable ? 'translate-x-5' : ''}`} />
                </span>
              </button>
            </div>

            <div className="lg:hidden pb-3">
              <button type="button" onClick={() => setShowFilter(false)} className="w-full min-h-12 rounded-full bg-blue-600 text-white text-sm font-semibold cursor-pointer">
                Lihat {filteredKos.length} kos
              </button>
            </div>
          </aside>

          {/* HASIL */}
          <section ref={resultsRef} aria-label="Hasil pencarian" className="scroll-mt-28">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600" aria-live="polite">
                {isLoading || isGeocoding ? 'Mencari...' : sortedKos.length === 0 ? '0 kos ditemukan'
                  : <>Menampilkan <strong className="text-gray-900">{(page - 1) * PER_PAGE + 1}–{(page - 1) * PER_PAGE + pageKos.length}</strong> dari <strong className="text-gray-900">{sortedKos.length}</strong> kos</>}
              </p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter} aria-controls="panel-filter" className="lg:hidden min-h-11 px-4 rounded-full bg-white border border-blue-100 text-sm font-medium text-gray-700 flex items-center gap-2 cursor-pointer">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
                  Filter{activeChips.length > 0 && ` (${activeChips.length})`}
                </button>
                <SortMenu
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: 'rekomendasi', label: 'Rekomendasi' },
                    { value: 'termurah', label: 'Harga terendah' },
                    { value: 'termahal', label: 'Harga tertinggi' },
                    { value: 'rating', label: 'Rating tertinggi' },
                  ]}
                />
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-sm text-gray-500 mr-1">Filter aktif</span>
                {activeChips.map((c) => (
                  <button key={c.key} type="button" onClick={c.remove} aria-label={`Hapus filter ${c.label}`} className="min-h-9 pl-3.5 pr-2.5 rounded-full bg-blue-600 text-white text-sm font-medium flex items-center gap-1.5 hover:bg-blue-700 transition-colors cursor-pointer">
                    {c.label}
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="min-h-9 px-2 text-sm font-medium text-red-600 underline underline-offset-4 hover:text-red-700 cursor-pointer">Hapus semua</button>
              </div>
            )}

            <div className="mt-5">
              {isLoading ? (
                <LogoLoader label="Memuat data kos..." />
              ) : sortedKos.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center bg-white rounded-3xl py-16 px-6">
                  <svg className="w-14 h-14 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                  </svg>
                  <p className="font-semibold text-lg text-gray-900">Kos tidak ditemukan</p>
                  <p className="text-sm mt-1 text-gray-500">Coba ubah kata kunci atau kurangi filter.</p>
                  {activeChips.length > 0 && <button type="button" onClick={clearAll} className="mt-5 min-h-11 px-5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer">Hapus semua filter</button>}
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {pageKos.map((kos) => (
                    <KosListItem key={kos.kos_id} kos={kos} onOpen={() => onNavigate(`detail-${kos.kos_id}`)} />
                  ))}
                </div>
              )}
            </div>

            {!isLoading && totalPages > 1 && (
              <nav aria-label="Halaman hasil" className="mt-10 flex items-center justify-center gap-1.5">
                <button type="button" onClick={() => goToPage(page - 1)} disabled={page === 1} aria-label="Halaman sebelumnya" className="w-11 h-11 rounded-full flex items-center justify-center text-gray-700 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 19l-7-7 7-7" /></svg>
                </button>
                {pageNumbers.map((n, i) => n === '…' ? (
                  <span key={`gap-${i}`} className="w-8 text-center text-gray-400" aria-hidden="true">…</span>
                ) : (
                  <button key={n} type="button" onClick={() => goToPage(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Halaman ${n}`} className={`w-11 h-11 rounded-full text-sm font-semibold transition-colors cursor-pointer ${n === page ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-white'}`}>
                    {n}
                  </button>
                ))}
                <button type="button" onClick={() => goToPage(page + 1)} disabled={page === totalPages} aria-label="Halaman berikutnya" className="w-11 h-11 rounded-full flex items-center justify-center text-gray-700 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
