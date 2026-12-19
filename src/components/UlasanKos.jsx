import { useCallback, useEffect, useRef, useState } from 'react';
import RequiredMark from './RequiredMark';
import ImageLightbox from './ImageLightbox';
import StarRating, { StarInput } from './StarRating';
import { request } from '../lib/cartApi';

const MIN_COMMENT = 10; // sama dengan ReviewController::RULES di backend
const MAX_PHOTOS = 5;
const PRIMARY = 'bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-5 py-2.5 rounded-xl disabled:opacity-50';
const SECONDARY = 'text-gray-600 text-sm font-semibold px-4 py-2.5';

const formatDate = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const photoUrl = (url) => (url.startsWith('http') ? url : `${import.meta.env.VITE_APP_BASE_URL}${url}`);

/** Form ulasan baru, atau ubah ulasan kalau `review` diisi. */
function ReviewForm({ kosId, review, onDone, onCancel }) {
  const [rating, setRating] = useState(review ? Math.round(review.rating) : 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [photos, setPhotos] = useState([]); // { file, url }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const addPhotos = (e) => {
    const added = Array.from(e.target.files).slice(0, MAX_PHOTOS - photos.length);
    setPhotos((prev) => [...prev, ...added.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    e.target.value = '';
  };
  const removePhoto = (photo) => {
    URL.revokeObjectURL(photo.url);
    setPhotos((prev) => prev.filter((p) => p !== photo));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) { setError('Pilih 1 sampai 5 bintang.'); return; }
    if (comment.trim().length < MIN_COMMENT) { setError(`Tulis ulasan minimal ${MIN_COMMENT} karakter.`); return; }
    setBusy(true);
    setError(null);
    try {
      if (review) {
        await request(`/reviews/${review.reviewid}`, { method: 'PATCH', body: { rating, comment } });
      } else {
        const body = new FormData();
        body.append('kos_id', kosId);
        body.append('rating', rating);
        body.append('comment', comment);
        photos.forEach((p) => body.append('photos[]', p.file));
        await request('/reviews', { method: 'POST', body });
      }
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6">
      <h3 className="font-bold text-sm mb-3">{review ? 'Ubah ulasan' : 'Tulis ulasan kamu'}</h3>
      <p className="text-xs font-semibold text-gray-600 mb-1">Rating<RequiredMark /></p>
      <StarInput value={rating} onChange={setRating} />
      <p className="text-xs font-semibold text-gray-600 mt-3 mb-1">Isi ulasan<RequiredMark /></p>
      <textarea
        aria-label="Isi ulasan"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={2000}
        rows={4}
        placeholder="Ceritakan kebersihan, fasilitas, keamanan, dan pemiliknya"
        className="w-full bg-white border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <p className="text-xs text-gray-500 text-right mb-3">{comment.length}/2000</p>

      {!review && (
        <div className="flex flex-wrap gap-2 mb-3">
          {photos.map((p, i) => (
            <div key={p.url} className="relative w-20 h-16">
              <img src={p.url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover rounded-lg border" />
              <button type="button" onClick={() => removePhoto(p)} aria-label={`Hapus foto ${i + 1}`} className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 text-white rounded-full text-sm leading-none">×</button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="w-20 h-16 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-xs text-gray-600 cursor-pointer hover:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500">
              + Foto
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addPhotos} className="sr-only" />
            </label>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-600 mb-3" role="alert">{error}</p>}
      <p className="text-xs text-gray-500 mb-3">
        {review ? 'Foto tidak bisa diganti. Ulasan akan ditandai “diedit”.' : 'Satu ulasan per pesanan. Bisa diubah sampai 30 hari setelah dikirim. Foto opsional, maksimal 5 dan 3 MB per foto.'}
      </p>
      <div className="flex gap-2">
        <button disabled={busy} className={PRIMARY}>{busy ? 'Mengirim…' : review ? 'Simpan' : 'Kirim ulasan'}</button>
        {onCancel && <button type="button" onClick={onCancel} disabled={busy} className={SECONDARY}>Batal</button>}
      </div>
    </form>
  );
}

function ReplyForm({ reviewId, onDone }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await request(`/reviews/${reviewId}/reply`, { method: 'POST', body: { owner_reply: text } });
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (!open) return <button onClick={() => setOpen(true)} className="text-xs text-blue-600 font-semibold hover:underline">Balas ulasan ini</button>;

  return (
    <form onSubmit={submit} className="mt-2">
      <textarea
        aria-label="Tanggapan pemilik" required maxLength={1000} rows={3} value={text} onChange={(e) => setText(e.target.value)}
        className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      <button disabled={busy || !text.trim()} className={PRIMARY}>{busy ? 'Mengirim…' : 'Kirim balasan'}</button>
      <button type="button" onClick={() => setOpen(false)} disabled={busy} className={SECONDARY}>Batal</button>
    </form>
  );
}

function ReviewItem({ review, isOwner, onChanged, onOpenPhotos }) {
  const [editing, setEditing] = useState(false);
  const name = review.user?.user_name || 'Pengguna';

  if (editing) return <ReviewForm review={review} onDone={onChanged} onCancel={() => setEditing(false)} />;

  return (
    <article className="border-b border-gray-100 pb-5 last:border-0">
      <div className="flex items-start gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0" aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-bold text-sm">{name}</h3>
            {review.is_verified && <span className="bg-green-100 text-green-800 text-[11px] px-2 py-0.5 rounded-full font-semibold">Penyewa terverifikasi</span>}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
            <StarRating value={review.rating} />
            <span>{formatDate(review.created_at)}{review.edited_at && ' · diedit'}</span>
            {review.stay_months && (
              <span>· {review.room_type_name ? `Menyewa: ${review.room_type_name} · ` : 'Sewa '}{review.stay_months} bulan</span>
            )}
          </div>
        </div>
        {review.can_edit && <button onClick={() => setEditing(true)} className="text-xs text-blue-600 font-semibold hover:underline">Ubah</button>}
      </div>

      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line break-words mb-3">{review.comment}</p>

      {review.photos?.length > 0 && (
        <div className="flex gap-2 mb-3 flex-wrap">
          {review.photos.map((photo, index) => (
            <button key={photo.photo_id} onClick={() => onOpenPhotos(review.photos.map((p) => photoUrl(p.photo_url)), index)} className="rounded-lg overflow-hidden border">
              <img src={photoUrl(photo.photo_url)} alt={`Foto ulasan ${index + 1}`} referrerPolicy="no-referrer" className="w-20 h-16 object-cover" />
            </button>
          ))}
        </div>
      )}

      {review.owner_reply ? (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="text-xs font-bold text-amber-800 mb-1">Tanggapan pemilik{review.owner_replied_at && ` · ${formatDate(review.owner_replied_at)}`}</p>
          <p className="text-sm text-gray-700 leading-relaxed break-words">{review.owner_reply}</p>
        </div>
      ) : isOwner && <ReplyForm reviewId={review.reviewid} onDone={onChanged} />}
    </article>
  );
}

/** Ringkasan bintang, filter, daftar, dan form ulasan satu kos. */
export default function UlasanKos({ kosId, canReview, isOwner, onSummary, onReviewed }) {
  const [filter, setFilter] = useState({}); // {} | { rating } | { with_photos: 1 } | { room_type }
  const [sort, setSort] = useState('latest');
  const [result, setResult] = useState(null); // { data, summary, meta }
  const [error, setError] = useState(null);
  const [lightbox, setLightbox] = useState(null); // { images, index }
  const seq = useRef(0); // jawaban dari filter yang sudah diganti diabaikan

  const load = useCallback((page = 1) => {
    const current = ++seq.current;
    const query = new URLSearchParams({ ...filter, sort, page });
    return request(`/kos/${encodeURIComponent(kosId)}/reviews?${query}`, { guest: true })
      .then((next) => {
        if (current !== seq.current) return;
        setError(null);
        setResult((prev) => (page > 1 ? { ...next, data: [...prev.data, ...next.data] } : next));
        onSummary(next.summary);
      })
      .catch((e) => { if (current === seq.current) setError(e.message); });
  }, [kosId, filter, sort, onSummary]);

  useEffect(() => { load(); }, [load]);

  const summary = result?.summary;
  const chips = summary && [
    { label: `Semua (${summary.total})`, value: {} },
    { label: `Dengan foto (${summary.with_photos})`, value: { with_photos: 1 } },
    ...[5, 4, 3, 2, 1].map((n) => ({ label: `★ ${n} (${summary.stars[n]})`, value: { rating: n } })),
    // Filter per tipe kamar hanya berguna kalau ulasannya berasal dari lebih dari satu tipe
    ...((summary.room_types?.length ?? 0) > 1
      ? summary.room_types.map((r) => ({ label: `${r.name} (${r.count})`, value: { room_type: r.room_type_id } }))
      : []),
  ];

  return (
    <section className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-10">
      <h2 className="text-lg font-bold mb-4">Ulasan</h2>

      {canReview && <ReviewForm kosId={kosId} onDone={() => { onReviewed(); load(); }} />}

      {error && (
        <p className="text-sm text-red-600 mb-4" role="alert">
          {error} <button onClick={() => load()} className="font-bold underline">Coba lagi</button>
        </p>
      )}
      {!result && !error && <p className="text-sm text-gray-500 py-4 text-center">Memuat ulasan…</p>}
      {summary?.total === 0 && <p className="text-sm text-gray-500 py-4 text-center">Belum ada ulasan. Penyewa bisa mengulas setelah check-in.</p>}

      {summary?.total > 0 && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 mb-5">
            <div className="text-center shrink-0">
              <p className="text-5xl font-black text-gray-900">{summary.average.toLocaleString('id-ID', { minimumFractionDigits: 1 })}</p>
              <StarRating value={summary.average} size="w-5 h-5" />
              <p className="text-xs text-gray-500 mt-1">{summary.total} ulasan</p>
            </div>
            <ul className="flex-1 space-y-1.5">
              {[5, 4, 3, 2, 1].map((n) => (
                <li key={n} className="flex items-center gap-3 text-xs text-gray-600">
                  <span className="w-16 shrink-0 whitespace-nowrap">{n} bintang</span>
                  <span className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <span className="block h-full bg-orange-400 rounded-full" style={{ width: `${(summary.stars[n] / summary.total) * 100}%` }} />
                  </span>
                  <span className="w-8 text-right">{summary.stars[n]}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-5">
            {chips.map((chip) => {
              const active = chip.value.rating === filter.rating && chip.value.with_photos === filter.with_photos
                && chip.value.room_type === filter.room_type;
              return (
                <button
                  key={chip.label}
                  onClick={() => setFilter(chip.value)}
                  aria-pressed={active}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${active ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 text-gray-700 hover:border-blue-500'}`}
                >
                  {chip.label}
                </button>
              );
            })}
            <select aria-label="Urutkan ulasan" value={sort} onChange={(e) => setSort(e.target.value)} className="sm:ml-auto text-xs border border-gray-300 rounded-full px-3 py-1.5 bg-white">
              <option value="latest">Terbaru</option>
              <option value="highest">Bintang tertinggi</option>
              <option value="lowest">Bintang terendah</option>
            </select>
          </div>

          <div className="space-y-5">
            {result.data.map((review) => (
              <ReviewItem
                // edited_at ikut di key supaya form edit tertutup setelah disimpan
                key={`${review.reviewid}-${review.edited_at}`}
                review={review}
                isOwner={isOwner}
                onChanged={() => load()}
                onOpenPhotos={(images, index) => setLightbox({ images, index })}
              />
            ))}
            {result.data.length === 0 && <p className="text-sm text-gray-500 text-center py-4">Tidak ada ulasan untuk filter ini.</p>}
          </div>
          {result.meta.page < result.meta.last_page && (
            <button onClick={() => load(result.meta.page + 1)} className="w-full mt-4 border border-gray-300 rounded-xl py-2.5 text-sm font-bold text-gray-700 hover:border-blue-500">
              Lihat ulasan lainnya
            </button>
          )}
        </>
      )}

      {lightbox && <ImageLightbox images={lightbox.images} startIndex={lightbox.index} onClose={() => setLightbox(null)} />}
    </section>
  );
}
