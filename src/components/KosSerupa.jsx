import { useEffect, useState } from 'react';
import { formatRupiah } from '../lib/cartApi';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/** Rekomendasi kos serupa; tidak tampil kalau tidak ada yang cocok. */
export default function KosSerupa({ kosId, onOpen }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/kos/${kosId}/similar`, { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((res) => { if (!cancelled) setItems(res.data); })
      .catch(() => { /* rekomendasi bukan hal kritis */ });
    return () => { cancelled = true; };
  }, [kosId]);

  if (!items.length) return null;

  return (
    <section className="mb-10">
      <h2 className="text-lg font-bold mb-4">Kos Serupa</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {items.map((k) => (
          <button key={k.kos_id} onClick={() => onOpen(k.kos_id)} className="bg-white border border-gray-200 rounded-xl overflow-hidden text-left shadow-sm hover:shadow-md transition-shadow">
            <img src={k.image_url || 'https://placehold.co/600x400?text=KosFinder'} alt="" className="w-full h-24 object-cover bg-gray-100" />
            <span className="block p-3">
              <span className="block font-bold text-sm truncate">{k.kos_name}</span>
              <span className="block text-xs text-gray-500">{k.city} · {k.gender_type}</span>
              <span className="block text-sm font-extrabold text-blue-600 mt-1"><span className="text-xs font-medium text-gray-500">mulai </span>{formatRupiah(k.price)}<span className="text-xs font-normal text-gray-500">/bln</span></span>
              <span className="block text-xs text-gray-500">{k.average_rating ? `★ ${k.average_rating}` : 'Baru'}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
