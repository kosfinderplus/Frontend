const FALLBACK_IMG = 'https://placehold.co/600x450?text=KosFinder%2B';

/**
 * Kartu kos ringkas (Cari Kos, Wishlist, Riwayat, Kos serupa).
 * @param {string} [photoNote]  teks kecil di pojok kiri bawah foto, mis. tanggal dilihat
 * @param {node}   [action]     tombol tambahan di pojok kanan bawah foto (di luar tombol kartu)
 */
export default function KosCard({ kos, onOpen, photoNote, action }) {
  const sisa = kos.available_unit == null ? null : parseInt(kos.available_unit);
  const fasilitas = kos.facilities || [];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onOpen}
        className="group w-full h-full text-left bg-white rounded-3xl p-2 shadow-sm hover:shadow-md transition-shadow cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-blue-100">
          <img
            src={kos.image_url || FALLBACK_IMG}
            alt=""
            loading="lazy"
            className={`w-full h-full object-cover ${sisa === 0 ? 'grayscale-[60%] opacity-80' : ''}`}
          />
          {kos.gender_type && (
            <span className="absolute top-2 left-2 bg-white/95 text-gray-900 text-[11px] md:text-xs font-semibold px-2.5 py-1 rounded-full">
              {kos.gender_type}
            </span>
          )}
          <span className="absolute top-2 right-2 bg-white/95 text-gray-900 text-[11px] md:text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
            <svg className="w-3 h-3 text-amber-500" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
            </svg>
            {kos.average_rating ? Number(kos.average_rating).toFixed(1) : 'Baru'}
          </span>
          {photoNote && (
            <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[11px] font-medium px-2.5 py-1 rounded-full">
              {photoNote}
            </span>
          )}
        </div>

        <div className="px-1.5 pt-2.5 pb-1.5">
          <h3 className="font-semibold text-[15px] md:text-base text-gray-900 leading-snug truncate group-hover:text-blue-700 transition-colors">
            {kos.kos_name}
          </h3>
          <p className="text-xs md:text-sm text-gray-500 truncate">{kos.city}</p>
          {fasilitas.length > 0 && (
            <p className="text-xs text-gray-500 truncate mt-0.5">
              {fasilitas.slice(0, 3).map((f) => f.facility_name).join(', ')}
              {fasilitas.length > 3 && ` +${fasilitas.length - 3}`}
            </p>
          )}

          <div className="mt-2.5 flex items-end justify-between gap-2">
            <p className="min-w-0 truncate">
              <span className="font-bold text-sm md:text-base text-gray-900">Rp{Number(kos.price).toLocaleString('id-ID')}</span>
              <span className="text-xs text-gray-500">/bln</span>
            </p>
            {sisa !== null && (
              <span className={`shrink-0 text-[11px] md:text-xs font-semibold ${sisa === 0 ? 'text-red-600' : sisa <= 2 ? 'text-amber-700' : 'text-green-700'}`}>
                {sisa === 0 ? 'Penuh' : `${sisa} kamar`}
              </span>
            )}
          </div>
        </div>
      </button>

      {/* Lapisan seukuran foto agar tombol tambahan menempel di pojok foto tanpa bersarang di tombol kartu */}
      {action && (
        <div className="absolute inset-x-2 top-2 aspect-[4/3] pointer-events-none flex items-end justify-end p-2">
          <div className="pointer-events-auto">{action}</div>
        </div>
      )}
    </div>
  );
}
