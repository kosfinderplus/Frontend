import { useEffect, useState } from 'react';
import RequiredMark from './RequiredMark';
import QRCode from 'qrcode';
import { formatRupiah } from '../lib/cartApi';
import { formatDateTime } from '../lib/orderApi';

/** QR dengan nominal terkunci dan formulir unggah bukti bayar. */
export default function QrisPayment({ order, busy, onClaim }) {
  const [image, setImage] = useState(null);
  const [proof, setProof] = useState(null);
  const isOpen = order.status === 'pending';

  useEffect(() => {
    if (!order.qris) return undefined;
    let cancelled = false;
    QRCode.toDataURL(order.qris, { width: 480, margin: 2, errorCorrectionLevel: 'M' })
      .then((url) => { if (!cancelled) setImage(url); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [order.qris]);

  const form = (
    <form onSubmit={(e) => { e.preventDefault(); onClaim(proof); }}>
      <label htmlFor={`proof-${order.id}`} className="block text-sm font-bold text-gray-800 mb-1">Screenshot bukti bayar<RequiredMark /></label>
      <p className="text-xs text-gray-500 mb-2">Pastikan nominal, tanggal, dan status berhasil terlihat. JPG, PNG, atau WebP, maksimal 5 MB.</p>
      <div className="flex flex-wrap gap-2">
        <input
          id={`proof-${order.id}`} type="file" accept="image/jpeg,image/png,image/webp" required onChange={(e) => setProof(e.target.files[0])}
          className="flex-1 min-w-40 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        />
        <button disabled={busy} className="text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl px-4 py-2 disabled:opacity-60">
          {busy ? 'Mengunggah…' : 'Kirim bukti bayar'}
        </button>
      </div>
    </form>
  );

  if (!isOpen) {
    return (
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-blue-600">Terlanjur membayar pesanan ini?</summary>
        <p className="text-xs text-gray-500 my-2">Laporkan di sini. Kalau uangnya ditemukan, admin akan memproses pengembalian dana.</p>
        {form}
      </details>
    );
  }

  return (
    <section aria-label="Pembayaran QRIS" className="mt-4 bg-gray-50 rounded-xl p-4 flex flex-col sm:flex-row gap-5">
      {order.qris ? (
        <div className="shrink-0 w-56 mx-auto sm:mx-0 text-center">
          {image && <img src={image} alt={`Kode QRIS ${formatRupiah(order.total)}`} className="w-56 h-56 rounded-lg bg-white" />}
          {image && <a href={image} download={`qris-${order.id}.png`} className="inline-block text-xs font-semibold text-blue-600 mt-2">Unduh gambar QR</a>}
        </div>
      ) : (
        <p className="text-sm text-red-600" role="alert">Kode QRIS sedang tidak bisa ditampilkan. Hubungi admin sebelum membayar.</p>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-600">Bayar tepat</p>
        <p className="text-2xl font-black text-blue-600">{formatRupiah(order.total)}</p>
        {order.unique_code > 0 && (
          <p className="text-xs text-gray-500">Sudah dipotong kode unik {formatRupiah(order.unique_code)} supaya pembayaranmu mudah dikenali.</p>
        )}
        <p className="text-xs text-amber-800 mt-1 mb-4">Bayar dan laporkan sebelum {formatDateTime(order.expires_at)}.</p>
        {form}
      </div>
    </section>
  );
}
