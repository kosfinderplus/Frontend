const FALLBACK_IMG = 'https://placehold.co/600x450?text=KosFinder%2B';
const genderLabel = { Pria: 'Putra', Wanita: 'Putri', Campur: 'Campur' };

const Ico = ({ d, className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">{d}</svg>
);

/**
 * Kartu kos versi daftar (horizontal): Cari Kos, Wishlist, Riwayat.
 * @param {string} [photoNote]  teks kecil di pojok kiri bawah foto, mis. tanggal dilihat
 * @param {node}   [action]     tombol tambahan di pojok kanan bawah foto (di luar tombol kartu)
 */
export default function KosListItem({ kos, onOpen, photoNote, action }) {
  const sisa = kos.available_unit == null ? null : parseInt(kos.available_unit);
  const fasilitas = (kos.facilities || []).map((f) => f.facility_name);
  const rating = kos.average_rating ? Number(kos.average_rating) : null;
  const lokasi = [kos.address, kos.city].filter(Boolean).join(', ');

  const star = <svg className="w-3.5 h-3.5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>;
  const sisaChip = sisa === 0 ? 'bg-gray-100 text-gray-500' : sisa <= 2 ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700';

  // Hierarki: nama → lokasi → label (tipe, ketersediaan) → fasilitas │ harga + aksi di baris bawah
  return (
    <div className="relative">
    <button
      type="button"
      onClick={onOpen}
      className="group w-full flex flex-col sm:flex-row gap-3 sm:gap-6 text-left bg-white rounded-3xl p-2.5 shadow-sm hover:shadow-lg hover:shadow-blue-900/10 transition-shadow duration-300 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
    >
      {/* Foto + rating */}
      <div className="relative w-full sm:w-60 shrink-0 aspect-[16/10] sm:aspect-auto sm:self-stretch sm:min-h-44 rounded-[18px] overflow-hidden bg-blue-100">
        <img
          src={kos.image_url || FALLBACK_IMG}
          alt=""
          loading="lazy"
          className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none ${sisa === 0 ? 'grayscale-[60%]' : ''}`}
        />
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-900 shadow-sm">
          {star}{rating ? rating.toFixed(1) : 'Baru'}
        </span>
        {photoNote && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white">{photoNote}</span>
        )}
      </div>

      {/* Isi */}
      <div className="flex-1 min-w-0 flex flex-col px-2 pb-2 sm:px-0 sm:py-4 sm:pr-5">
        {/* Nama + lokasi di kiri, label di pojok kanan atas */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-3 sm:gap-6">
          <div className="min-w-0">
            <h3 className="font-poppins text-lg md:text-xl font-semibold text-gray-900 leading-snug line-clamp-1 group-hover:text-blue-700 transition-colors">
              {kos.kos_name}
            </h3>
            {lokasi && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-gray-500 min-w-0">
                <Ico className="w-4 h-4 shrink-0 text-blue-600" d={<><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" /><circle cx="12" cy="10" r="3" /></>} />
                <span className="truncate">{lokasi}</span>
              </p>
            )}
          </div>
          <div className="shrink-0 flex flex-wrap sm:justify-end gap-1.5 text-xs font-medium">
            {kos.gender_type && (
              <span className="rounded-full bg-blue-50 text-blue-700 px-2.5 py-1">Kos {(genderLabel[kos.gender_type] || kos.gender_type).toLowerCase()}</span>
            )}
            {sisa !== null && (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${sisaChip}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                {sisa === 0 ? 'Penuh' : sisa <= 2 ? `Tinggal ${sisa} kamar` : `${sisa} kamar kosong`}
              </span>
            )}
          </div>
        </div>

        {fasilitas.length > 0 && (
          <p className="mt-4 flex items-center gap-2 text-sm text-gray-600 min-w-0">
            <Ico className="w-4 h-4 shrink-0 text-gray-400" d={<path d="M22 11.08V12a10 10 0 11-5.93-9.14M22 4L12 14.01l-3-3" />} />
            <span className="truncate">{fasilitas.slice(0, 4).join(' · ')}{fasilitas.length > 4 && ` +${fasilitas.length - 4}`}</span>
          </p>
        )}

        {/* Harga + aksi */}
        <div className="mt-auto pt-5">
          <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
            <p className="min-w-0">
              <span className="font-poppins text-xl md:text-2xl font-bold text-blue-600">Rp{Number(kos.price).toLocaleString('id-ID')}</span>
              <span className="text-sm text-gray-500"> /bulan</span>
            </p>
            <span className="shrink-0 inline-flex items-center gap-1.5 min-h-11 pl-5 pr-4 rounded-full bg-blue-600 text-white text-sm font-semibold transition-colors group-hover:bg-blue-700">
              Lihat kamar
              <svg className="w-4 h-4 motion-safe:transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
            </span>
          </div>
        </div>
      </div>
    </button>

    {/* Lapisan seukuran foto agar tombol tambahan menempel di pojok foto tanpa bersarang di tombol kartu */}
    {action && (
      <div className="absolute top-2.5 left-2.5 right-2.5 sm:right-auto sm:bottom-2.5 sm:w-60 aspect-[16/10] sm:aspect-auto pointer-events-none flex items-end justify-end p-2.5">
        <div className="pointer-events-auto">{action}</div>
      </div>
    )}
    </div>
  );
}
