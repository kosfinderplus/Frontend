import { useEffect, useState } from 'react';
import { cartApi, CART_CHANGED_EVENT } from '../lib/cartApi';

/**
 * Ikon keranjang + jumlah item, untuk header (sebelah avatar).
 * Hanya dirender saat user sudah login. Jumlah item diperbarui otomatis
 * ketika keranjang berubah (event CART_CHANGED_EVENT dari cartApi).
 */
export default function CartButton({ onClick, active = false }) {
  const [{ total_items: count, price_changes: changes }, setSummary] = useState({ total_items: 0, price_changes: 0 });

  useEffect(() => {
    let cancelled = false;

    const refresh = (summary) => {
      if (summary && typeof summary.total_items === 'number') {
        setSummary(summary);
        return;
      }
      cartApi.get()
        .then((data) => { if (!cancelled) setSummary(data.summary); })
        .catch(() => { /* badge bukan hal kritis; abaikan error */ });
    };

    const onChanged = (e) => refresh(e.detail);

    refresh();
    window.addEventListener(CART_CHANGED_EVENT, onChanged);
    return () => {
      cancelled = true;
      window.removeEventListener(CART_CHANGED_EVENT, onChanged);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      title={changes > 0 ? `Harga ${changes} kos di keranjangmu berubah` : 'Keranjang'}
      aria-label={`Keranjang${count > 0 ? `, ${count} item` : ''}${changes > 0 ? `, harga ${changes} kos berubah` : ''}`}
      className={`relative w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center transition border-2 ${
        active
          ? 'bg-blue-600 border-blue-600 text-white'
          : 'bg-white border-gray-200 text-gray-600 hover:text-blue-600 hover:border-blue-200'
      }`}
    >
      <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
          d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
      {count > 0 && (
        <span className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center leading-none ${changes > 0 ? 'bg-amber-400 text-black' : 'bg-red-500 text-white'}`}>
          {count > 99 ? '99+' : count}{changes > 0 && '!'}
        </span>
      )}
    </button>
  );
}
