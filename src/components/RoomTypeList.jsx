import { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import { formatRupiah } from '../lib/cartApi';

/**
 * Daftar tipe kamar di halaman detail kos (seperti pilihan kamar hotel).
 * @param {object[]} roomTypes  data.room_types dari GET /kos/{id}
 * @param {boolean}  canBook    false → tombol Pilih disembunyikan (pemilik, kos sendiri, kos nonaktif)
 * @param {(room) => void} onPick
 */
export default function RoomTypeList({ roomTypes, canBook, onPick }) {
  const [gallery, setGallery] = useState(null);

  if (!roomTypes?.length) {
    return <p className="text-sm text-gray-400">Belum ada tipe kamar.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {gallery && <ImageLightbox images={gallery} startIndex={0} onClose={() => setGallery(null)} />}

      {roomTypes.map((room) => {
        const photos = room.images.map((img) => img.image_url);
        const full = room.available_unit < 1;
        return (
          <div key={room.room_type_id} className={`flex gap-3 bg-white border border-gray-200 rounded-2xl p-3 shadow-sm ${room.is_active ? '' : 'opacity-60'}`}>
            <button
              type="button"
              onClick={() => photos.length && setGallery(photos)}
              disabled={!photos.length}
              aria-label={photos.length ? `Lihat ${photos.length} foto ${room.name}` : undefined}
              className="w-24 h-24 md:w-28 md:h-28 shrink-0 rounded-xl overflow-hidden bg-gray-100 relative"
            >
              {photos.length
                ? <img src={photos[0]} alt={room.name} className="w-full h-full object-cover" />
                : <span className="text-xs text-gray-400">Tanpa foto</span>}
              {photos.length > 1 && (
                <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{photos.length} foto</span>
              )}
            </button>

            <div className="flex-1 min-w-0 flex flex-col">
              <h3 className="font-bold text-gray-900">
                {room.name}
                {/* Hanya pemilik yang menerima tipe nonaktif dari API */}
                {!room.is_active && (
                  <span className="ml-2 align-middle text-[10px] font-bold uppercase bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">Nonaktif</span>
                )}
              </h3>
              {room.facilities.length > 0 && (
                <p className="text-xs text-gray-500 mt-0.5">{room.facilities.map((f) => f.facility_name).join(' · ')}</p>
              )}
              <p className={`text-xs font-semibold mt-1 ${full ? 'text-red-600' : 'text-green-700'}`}>
                {full ? 'Penuh' : `Sisa ${room.available_unit} kamar`}
              </p>
              <div className="mt-auto pt-2 flex items-end justify-between gap-2">
                <p className="font-black text-blue-600">
                  {formatRupiah(room.price)}<span className="text-xs text-gray-400 font-normal">/bulan</span>
                </p>
                {canBook && (
                  <button
                    type="button"
                    onClick={() => onPick(room)}
                    disabled={full}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 py-2 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {full ? 'Penuh' : 'Pilih'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
