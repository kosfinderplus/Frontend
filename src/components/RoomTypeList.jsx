import { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import { formatRupiah } from '../lib/cartApi';

/**
 * Daftar tipe kamar di halaman detail kos.
 * Mode pilih (selectable): tiap baris jadi radio; tombol pesan ada di luar (di kartu Pesan kamar).
 * @param {object[]} roomTypes   data.room_types dari GET /kos/{id}
 * @param {boolean}  selectable  false → hanya daftar (pemilik, kos sendiri, kos nonaktif)
 * @param {number}   selectedId  room_type_id yang dipilih
 * @param {(room) => void} onSelect
 */
export default function RoomTypeList({ roomTypes, selectable, selectedId, onSelect }) {
  const [gallery, setGallery] = useState(null);

  if (!roomTypes?.length) {
    return <p className="text-sm text-gray-400">Belum ada tipe kamar.</p>;
  }

  return (
    <div role={selectable ? 'radiogroup' : undefined} aria-label={selectable ? 'Tipe kamar' : undefined} className="space-y-2">
      {gallery && <ImageLightbox images={gallery} startIndex={0} onClose={() => setGallery(null)} />}

      {roomTypes.map((room) => {
        const photos = room.images.map((img) => img.image_url);
        const full = room.available_unit < 1;
        const disabled = full || !room.is_active;
        const on = selectable && room.room_type_id === selectedId;
        const sisaTone = full ? 'text-gray-500' : room.available_unit <= 2 ? 'text-red-600' : 'text-green-700';

        const body = (
          <>
            {selectable && (
              <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors ${on ? 'border-blue-600' : 'border-gray-300'}`} aria-hidden="true">
                {on && <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />}
              </span>
            )}
            <span className="flex-1 min-w-0">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-gray-900 leading-snug">
                  {room.name}
                  {!room.is_active && (
                    <span className="ml-2 align-middle text-[10px] font-bold uppercase bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">Nonaktif</span>
                  )}
                </span>
                <span className="shrink-0 text-sm font-semibold text-gray-900">{formatRupiah(room.price)}</span>
              </span>
              {room.facilities.length > 0 && (
                <span className="block text-xs text-gray-500 mt-1 line-clamp-1">{room.facilities.map((f) => f.facility_name).join(' · ')}</span>
              )}
              <span className="mt-1.5 flex items-center justify-between gap-3">
                <span className={`text-xs font-medium ${sisaTone}`}>{full ? 'Penuh' : `Sisa ${room.available_unit} kamar`}</span>
                {photos.length > 0 && <span className="text-xs text-gray-400">{photos.length} foto</span>}
              </span>
            </span>
          </>
        );

        return (
          <div
            key={room.room_type_id}
            className={`flex items-stretch gap-3 rounded-2xl border p-3 transition-colors ${on ? 'border-blue-600 bg-blue-50/60' : 'border-gray-200'} ${disabled ? 'opacity-60' : selectable ? 'hover:border-blue-300' : ''}`}
          >
            {/* Foto hanya kalau ada; tombol terpisah untuk membuka galeri kamar */}
            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => setGallery(photos)}
                aria-label={`Lihat ${photos.length} foto ${room.name}`}
                className="w-14 h-14 shrink-0 self-center rounded-xl overflow-hidden bg-gray-100 cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <img src={photos[0]} alt="" className="w-full h-full object-cover" />
              </button>
            )}

            {selectable ? (
              <button
                type="button"
                role="radio"
                aria-checked={on}
                disabled={disabled}
                onClick={() => onSelect(room)}
                className="flex-1 min-w-0 flex items-start gap-3 text-left cursor-pointer disabled:cursor-not-allowed rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {body}
              </button>
            ) : (
              <div className="flex-1 min-w-0 flex items-start gap-3">{body}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
