import { useState } from 'react';
import RequiredMark from './RequiredMark';
import { formatRupiah, request } from '../lib/cartApi';

const EMPTY = { name: '', price: '', total_unit: '', available_unit: '', facilities: [] };
const INPUT = 'w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-colors';

/**
 * Kelola tipe kamar di form Kelola Kos.
 * kosId null  → kos baru: daftar disimpan lokal, dikirim sebagai room_types saat kos dipublikasikan.
 * kosId ada   → setiap simpan/hapus/nonaktifkan langsung ke server.
 * @param {object[]} roomTypes   bentuk sama dengan data.room_types dari GET /kos/{id}
 * @param {object[]} facilities  hanya fasilitas berkategori "Kamar"
 * @param {(roomTypes) => void} onChange
 */
export default function RoomTypeEditor({ kosId, roomTypes, facilities, onChange }) {
  const [form, setForm] = useState(null);       // null = form tertutup; { ...EMPTY, room_type_id? }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const replace = (room) => onChange(roomTypes.map((r) => (r.room_type_id === room.room_type_id ? room : r)));
  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try { await fn(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const openForm = (room) => {
    setError(null);
    setForm(room
      ? { ...room, facilities: room.facilities.map((f) => f.facility_id), available_unit_before: room.available_unit }
      : { ...EMPTY });
  };

  const toggleFacility = (id) => setForm((f) => ({
    ...f, facilities: f.facilities.includes(id) ? f.facilities.filter((x) => x !== id) : [...f.facilities, id],
  }));

  const save = (e) => {
    e.preventDefault();
    const body = {
      name: form.name.trim(), price: Number(form.price), total_unit: Number(form.total_unit),
      available_unit: Number(form.available_unit), facilities: form.facilities,
    };
    // Tombol ini bukan submit form kos, jadi field wajib diperiksa di sini
    if (!body.name || form.price === '' || form.total_unit === '' || form.available_unit === '') {
      setError('Lengkapi semua field yang bertanda *.');
      return;
    }
    if (body.available_unit > body.total_unit) {
      setError('Kamar tersedia tidak boleh melebihi total kamar.');
      return;
    }

    if (!kosId) { // kos baru: simpan lokal
      const local = { ...body, room_type_id: form.room_type_id ?? `baru-${Date.now()}`, is_active: true, images: [],
        facilities: facilities.filter((f) => body.facilities.includes(f.facility_id)) };
      onChange(form.room_type_id ? roomTypes.map((r) => (r.room_type_id === local.room_type_id ? local : r)) : [...roomTypes, local]);
      setForm(null);
      return;
    }

    run(async () => {
      if (form.room_type_id) {
        // Kirim angka stok lama: backend hanya memakai selisihnya, karena pesanan bisa masuk saat form terbuka
        const res = await request(`/room-types/${form.room_type_id}`, {
          method: 'PATCH', body: { ...body, available_unit_before: form.available_unit_before },
        });
        replace(res.data);
      } else {
        const res = await request(`/kos/${kosId}/room-types`, { method: 'POST', body });
        onChange([...roomTypes, res.data]);
      }
      setForm(null);
    });
  };

  const remove = (room) => {
    if (!window.confirm(`Hapus tipe kamar "${room.name}"?`)) return;
    if (!kosId) { onChange(roomTypes.filter((r) => r.room_type_id !== room.room_type_id)); return; }
    run(async () => {
      await request(`/room-types/${room.room_type_id}`, { method: 'DELETE' });
      onChange(roomTypes.filter((r) => r.room_type_id !== room.room_type_id));
    });
  };

  const toggleActive = (room) => {
    const next = !room.is_active;
    if (!next && !window.confirm(`Nonaktifkan "${room.name}"? Tipe ini tidak bisa dipesan sampai diaktifkan lagi.`)) return;
    run(async () => replace((await request(`/room-types/${room.room_type_id}`, { method: 'PATCH', body: { is_active: next } })).data));
  };

  const addPhotos = (room, files) => run(async () => {
    const body = new FormData();
    [...files].forEach((file) => body.append('images[]', file));
    replace((await request(`/room-types/${room.room_type_id}/images`, { method: 'POST', body })).data);
  });

  const removePhoto = (room, image) => run(async () => {
    await request(`/room-types/${room.room_type_id}/images/${image.image_id}`, { method: 'DELETE' });
    replace({ ...room, images: room.images.filter((i) => i.image_id !== image.image_id) });
  });

  return (
    <div className="flex flex-col gap-3">
      {roomTypes.length === 0 && !form && <p className="text-sm text-gray-500">Belum ada tipe kamar. Tambahkan minimal satu.</p>}

      {roomTypes.map((room) => (
        <div key={room.room_type_id} className={`border rounded-2xl p-4 ${room.is_active ? 'border-gray-200 bg-white' : 'border-gray-200 bg-gray-50'}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-gray-900">
                {room.name}
                {!room.is_active && <span className="ml-2 text-[10px] font-bold uppercase bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">Nonaktif</span>}
              </p>
              <p className="text-sm text-gray-600">{formatRupiah(room.price)}/bulan · sisa {room.available_unit} dari {room.total_unit} kamar</p>
              {room.facilities.length > 0 && <p className="text-xs text-gray-500">{room.facilities.map((f) => f.facility_name).join(' · ')}</p>}
            </div>
            <div className="flex gap-2 text-xs font-bold">
              <button type="button" onClick={() => openForm(room)} disabled={busy} className="border border-gray-300 rounded-lg px-3 py-1 hover:bg-gray-50">Ubah</button>
              {kosId && (
                <button type="button" onClick={() => toggleActive(room)} disabled={busy} className="border border-gray-300 rounded-lg px-3 py-1 hover:bg-gray-50">
                  {room.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              )}
              <button type="button" onClick={() => remove(room)} disabled={busy} className="border border-red-200 text-red-500 rounded-lg px-3 py-1 hover:bg-red-50">Hapus</button>
            </div>
          </div>

          {kosId && (
            <div className="flex flex-wrap gap-2 mt-3">
              {room.images.map((image) => (
                <div key={image.image_id} className="relative w-16 h-16 rounded-lg overflow-hidden group">
                  <img src={image.image_url} alt={`Foto ${room.name}`} className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removePhoto(room, image)} disabled={busy} aria-label="Hapus foto ini"
                    className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 focus:opacity-100">×</button>
                </div>
              ))}
              <label className="w-16 h-16 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-[10px] text-gray-500 cursor-pointer hover:border-blue-500 text-center">
                + Foto kamar
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only"
                  onChange={(e) => { if (e.target.files.length) addPhotos(room, e.target.files); e.target.value = ''; }} />
              </label>
            </div>
          )}
        </div>
      ))}

      {!kosId && roomTypes.length > 0 && <p className="text-xs text-gray-500">Foto kamar bisa ditambahkan setelah kos dipublikasikan, lewat tombol Edit.</p>}

      {form ? (
        <div className="border border-blue-200 bg-blue-50/40 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Tipe Kamar<RequiredMark /></label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={50} placeholder="Contoh: Kamar AC" required className={INPUT} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Harga per Bulan (Rp)<RequiredMark /></label>
            <input type="number" min="50000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Contoh: 1500000" required className={INPUT} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Total Kamar<RequiredMark /></label>
              <input type="number" min="1" value={form.total_unit} onChange={(e) => setForm({ ...form, total_unit: e.target.value })} required className={INPUT} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Kamar Tersedia<RequiredMark /></label>
              <input type="number" min="0" value={form.available_unit} onChange={(e) => setForm({ ...form, available_unit: e.target.value })} required className={INPUT} />
            </div>
          </div>
          {facilities.length > 0 && (
            <div className="md:col-span-2">
              <p className="block text-sm font-semibold text-gray-700 mb-2">Fasilitas Kamar</p>
              <div className="flex flex-wrap gap-2">
                {facilities.map((f) => (
                  <label key={f.facility_id} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm cursor-pointer ${form.facilities.includes(f.facility_id) ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200 text-gray-600'}`}>
                    <input type="checkbox" className="sr-only" checked={form.facilities.includes(f.facility_id)} onChange={() => toggleFacility(f.facility_id)} />
                    {f.facility_name}
                  </label>
                ))}
              </div>
            </div>
          )}
          {error && <p className="md:col-span-2 text-sm text-red-600" role="alert">{error}</p>}
          <div className="md:col-span-2 flex gap-2">
            <button type="button" onClick={save} disabled={busy} className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-5 py-2.5 rounded-xl disabled:opacity-60">
              {busy ? 'Menyimpan…' : 'Simpan Tipe Kamar'}
            </button>
            <button type="button" onClick={() => setForm(null)} disabled={busy} className="border border-gray-300 text-gray-600 font-bold text-sm px-5 py-2.5 rounded-xl">Batal</button>
          </div>
        </div>
      ) : (
        <>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <button type="button" onClick={() => openForm(null)} disabled={busy} className="self-start border-2 border-dashed border-blue-400 text-blue-600 font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-blue-50">
            + Tambah tipe kamar
          </button>
        </>
      )}
    </div>
  );
}
