const FALLBACK_IMG = 'https://placehold.co/600x450?text=KosFinder%2B';
const genderLabel = { Pria: 'Putra', Wanita: 'Putri', Campur: 'Campur' };

/**
 * Kartu kos (Cari Kos, Wishlist, Riwayat, Kos serupa).
 * @param {string} [photoNote]  teks kecil di pojok kiri bawah foto, mis. tanggal dilihat
 * @param {node}   [action]     tombol tambahan di pojok kanan bawah foto (di luar tombol kartu)
 */
export default function KosCard({ kos, onOpen, photoNote, action }) {
  const sisa = kos.available_unit == null ? null : parseInt(kos.available_unit);
  const fasilitas = (kos.facilities || []).map((f) => f.facility_name);
  // Hijau = masih banyak, merah = tinggal sedikit, abu = penuh
  const statusTone = sisa === 0 ? 'bg-gray-100 border-gray-200 text-gray-500'
    : sisa <= 2 ? 'bg-red-50 border-red-200 text-red-700'
    : 'bg-green-50 border-green-200 text-green-700';
  const lokasi = [kos.address, kos.city].filter(Boolean).join(', ');
  // Spesifikasi singkat dengan ikon
  const specs = [
    lokasi && { key: 'lokasi', icon: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" /><circle cx="12" cy="10" r="3" /></>, text: lokasi },
    kos.gender_type && { key: 'tipe', icon: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></>, text: `Kos ${(genderLabel[kos.gender_type] || kos.gender_type).toLowerCase()}` },
    fasilitas.length > 0 && { key: 'fasilitas', icon: <path d="M22 11.08V12a10 10 0 11-5.93-9.14M22 4L12 14.01l-3-3" />, text: fasilitas.slice(0, 2).join(', ') + (fasilitas.length > 2 ? ` +${fasilitas.length - 2}` : '') },
  ].filter(Boolean);

  return (
    <div className="relative h-full">
      <button
        type="button"
        onClick={onOpen}
        className="group w-full h-full flex flex-col text-left bg-white rounded-3xl p-2 md:p-2.5 shadow-sm hover:shadow-lg hover:shadow-blue-900/10 transition-shadow duration-300 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        {/* Foto + chip */}
        <div className="relative w-full aspect-[4/3] rounded-[18px] overflow-hidden bg-blue-100">
          <img
            src={kos.image_url || FALLBACK_IMG}
            alt=""
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transition-none motion-reduce:transform-none ${sisa === 0 ? 'grayscale-[60%]' : ''}`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 to-transparent to-40%" aria-hidden="true" />
          <div className="absolute inset-x-2 md:inset-x-3 top-2 md:top-3 flex items-start justify-end gap-2">
            <span className="shrink-0 flex items-center gap-1 text-xs font-semibold text-white drop-shadow">
              <svg className="w-3.5 h-3.5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
              </svg>
              {kos.average_rating ? Number(kos.average_rating).toFixed(1) : 'Baru'}
            </span>
          </div>
          {photoNote && (
            <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[11px] font-medium px-2.5 py-1 rounded-full">
              {photoNote}
            </span>
          )}
        </div>

        {/* Isi */}
        <div className="flex flex-col flex-1 w-full px-1.5 md:px-2.5 pt-3 md:pt-4 pb-1.5 md:pb-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-poppins font-semibold text-[15px] md:text-lg text-gray-900 leading-snug line-clamp-2">{kos.kos_name}</h3>
            {sisa !== null && (
              <span className={`hidden sm:block shrink-0 mt-0.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusTone}`}>
                {sisa === 0 ? 'Penuh' : sisa <= 2 ? `Sisa ${sisa}` : `${sisa} kosong`}
              </span>
            )}
          </div>
          {specs.length > 0 && (
            <ul className="mt-2 md:mt-3 space-y-1.5">
              {specs.map((sp) => (
                <li key={sp.key} className="flex items-center gap-2 text-xs md:text-sm text-gray-600 min-w-0">
                  <svg className="w-4 h-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">{sp.icon}</svg>
                  <span className="truncate">{sp.text}</span>
                </li>
              ))}
            </ul>
          )}
          {/* Mobile: status kamar sebagai teks kecil karena pil tidak muat */}
          {sisa !== null && (
            <p className={`sm:hidden mt-1 text-xs font-medium ${sisa === 0 ? 'text-gray-500' : sisa <= 2 ? 'text-red-600' : 'text-green-700'}`}>
              {sisa === 0 ? 'Penuh' : sisa <= 2 ? `Sisa ${sisa} kamar` : `${sisa} kamar kosong`}
            </p>
          )}

          <div className="mt-auto pt-3 md:pt-5 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate">
              <span className="font-bold text-base md:text-lg text-blue-600">Rp{Number(kos.price).toLocaleString('id-ID')}</span>
              <span className="text-xs md:text-sm text-gray-500"> /bln</span>
            </p>
          </div>
        </div>
      </button>

      {/* Lapisan seukuran foto agar tombol tambahan menempel di pojok foto tanpa bersarang di tombol kartu */}
      {action && (
        <div className="absolute inset-x-2 md:inset-x-2.5 top-2 md:top-2.5 aspect-[4/3] pointer-events-none flex items-end justify-end p-2">
          <div className="pointer-events-auto">{action}</div>
        </div>
      )}
    </div>
  );
}
