import { useEffect, useState } from 'react';
import RequiredMark from './RequiredMark';
import QRCode from 'qrcode';
import { formatRupiah } from '../lib/cartApi';
import { formatDateTime } from '../lib/orderApi';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const Ico = ({ children, className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
);

/** QR dengan nominal terkunci dan formulir unggah bukti bayar. */
export default function QrisPayment({ order, busy, onClaim }) {
  const [image, setImage] = useState(null);
  const [proof, setProof] = useState(null);
  const [preview, setPreview] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [copied, setCopied] = useState(false);
  const isOpen = order.status === 'pending';
  const inputId = `proof-${order.id}`;

  useEffect(() => {
    if (!order.qris) return undefined;
    let cancelled = false;
    QRCode.toDataURL(order.qris, { width: 480, margin: 2, errorCorrectionLevel: 'M' })
      .then((url) => { if (!cancelled) setImage(url); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [order.qris]);

  // Lepas URL pratinjau lama supaya tidak bocor memori
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pickFile = (file) => {
    setFileError(null);
    if (!file) return;
    if (!TYPES.includes(file.type)) { setFileError('Format harus JPG, PNG, atau WebP.'); return; }
    if (file.size > MAX_BYTES) { setFileError('Ukuran file lebih dari 5 MB.'); return; }
    setProof(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = (e) => {
    e.preventDefault();
    if (!proof) { setFileError('Pilih screenshot bukti bayar dulu.'); return; }
    onClaim(proof);
  };

  const copyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(Math.round(order.total)));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard tidak tersedia; abaikan */ }
  };

  const form = (
    <form onSubmit={submit} noValidate>
      <p className="text-sm font-semibold text-gray-900">Screenshot bukti bayar<RequiredMark /></p>
      <p id={`${inputId}-help`} className="text-xs text-gray-500 mt-1">Pastikan nominal, tanggal, dan status berhasil terlihat. JPG, PNG, atau WebP, maks. 5 MB.</p>

      {/* Area unggah: seluruh kotak adalah label untuk input file */}
      <label
        htmlFor={inputId}
        className={`mt-3 flex items-center gap-3 rounded-2xl border-2 border-dashed p-3 cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 ${fileError ? 'border-red-300 bg-red-50/50' : proof ? 'border-blue-300 bg-white' : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-blue-50/50'}`}
      >
        <input
          id={inputId} type="file" accept={TYPES.join(',')} className="sr-only"
          aria-describedby={`${inputId}-help`} aria-invalid={!!fileError}
          onChange={(e) => pickFile(e.target.files[0])}
        />
        {preview
          ? <img src={preview} alt="Pratinjau bukti bayar" className="w-14 h-14 shrink-0 rounded-xl object-cover" />
          : <span className="w-14 h-14 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Ico className="w-6 h-6"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" /></Ico></span>}
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold text-gray-900 truncate">{proof ? proof.name : 'Pilih screenshot'}</span>
          <span className="block text-xs text-gray-500">{proof ? `${(proof.size / 1024 / 1024).toFixed(1)} MB · ketuk untuk ganti` : 'dari galeri atau file'}</span>
        </span>
      </label>
      {fileError && <p className="text-sm text-red-600 mt-2" role="alert">{fileError}</p>}

      <button
        disabled={busy}
        aria-busy={busy}
        className="mt-3 w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        {busy
          ? <><span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" />Mengunggah…</>
          : 'Kirim bukti bayar'}
      </button>
    </form>
  );

  if (!isOpen) {
    return (
      <details className="mt-4 rounded-2xl border border-gray-200 px-4 py-3 text-sm">
        <summary className="cursor-pointer min-h-8 flex items-center text-sm font-semibold text-blue-600">Terlanjur membayar pesanan ini?</summary>
        <p className="text-sm text-gray-500 mt-1 mb-3">Laporkan di sini. Kalau uangnya ditemukan, admin akan memproses pengembalian dana.</p>
        {form}
      </details>
    );
  }

  const steps = ['Scan QR pakai aplikasi bank atau e-wallet', 'Bayar sesuai nominal di bawah, persis sampai digit terakhir', 'Unggah screenshot bukti bayar'];

  return (
    <section aria-label="Pembayaran QRIS" className="mt-5 rounded-3xl bg-blue-50 p-4 md:p-5">
      {/* Batas waktu */}
      <p className="flex items-center gap-2 rounded-2xl bg-amber-100 text-amber-900 text-sm px-4 py-2.5">
        <Ico className="w-4 h-4 shrink-0"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ico>
        <span>Bayar dan laporkan sebelum <strong className="font-semibold">{formatDateTime(order.expires_at)}</strong></span>
      </p>

      <div className="mt-4 grid md:grid-cols-[220px_minmax(0,1fr)] gap-5">
        {/* QR */}
        {order.qris ? (
          <div className="bg-white rounded-2xl p-3 text-center self-start">
            {image
              ? <img src={image} alt={`Kode QRIS ${formatRupiah(order.total)}`} className="w-full max-w-[220px] aspect-square mx-auto" />
              : <div className="w-full aspect-square rounded-xl bg-gray-100 animate-pulse" aria-hidden="true" />}
            {image && (
              <a href={image} download={`qris-${order.id}.png`} className="mt-2 w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded-full border border-gray-200 text-sm font-medium text-gray-700 hover:border-blue-300 hover:text-blue-700 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <Ico className="w-4 h-4"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" /></Ico>
                Unduh QR
              </a>
            )}
          </div>
        ) : (
          <p className="text-sm text-red-600 bg-white rounded-2xl p-4" role="alert">Kode QRIS sedang tidak bisa ditampilkan. Hubungi admin sebelum membayar.</p>
        )}

        <div className="min-w-0">
          {/* Nominal */}
          <div className="bg-white rounded-2xl p-4">
            <p className="text-xs text-gray-500">Bayar tepat</p>
            <div className="mt-0.5 flex items-center justify-between gap-3">
              <p className="font-poppins text-2xl md:text-3xl font-bold text-blue-600 tabular-nums">{formatRupiah(order.total)}</p>
              <button type="button" onClick={copyAmount} className="shrink-0 min-h-10 px-3.5 rounded-full border border-gray-200 text-sm font-medium text-gray-700 hover:border-blue-300 hover:text-blue-700 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <span aria-live="polite">{copied ? 'Tersalin ✓' : 'Salin'}</span>
              </button>
            </div>
            {order.service_fee > 0 && (
              <p className="mt-1 text-xs text-gray-500">Sudah termasuk biaya layanan {formatRupiah(order.service_fee)} dan kode unik {formatRupiah(order.unique_code)} supaya pembayaranmu mudah dikenali.</p>
            )}
          </div>

          {/* Langkah */}
          <ol className="mt-4 space-y-2">
            {steps.map((s, i) => (
              <li key={s} className="flex items-start gap-3 text-sm text-gray-700">
                <span className="w-6 h-6 shrink-0 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5">{form}</div>
        </div>
      </div>
    </section>
  );
}
