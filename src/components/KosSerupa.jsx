import { useEffect, useState } from 'react';
import KosCard from './KosCard';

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
    <section className="mb-6">
      <h2 className="font-poppins text-xl font-bold mb-4">Kos serupa</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        {items.map((k) => (
          <KosCard key={k.kos_id} kos={k} onOpen={() => onOpen(k.kos_id)} />
        ))}
      </div>
    </section>
  );
}
