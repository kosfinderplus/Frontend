import { useEffect, useRef, useState } from 'react';
import { chatApi } from '../lib/chatApi';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-800';
const DRAFT_KEY = 'tanya-draft'; // pertanyaan tamu, disimpan selama proses masuk/daftar
const primary = `min-h-12 px-6 rounded-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait ${ring}`;

/** Kotak tanya di bawah FAQ Home: terkirim ke email KosFinder+, balasannya masuk ke Chat. */
export default function TanyaKosFinder({ isLoggedIn, onNavigate }) {
  const [body, setBody] = useState(() => sessionStorage.getItem(DRAFT_KEY) || '');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [chatId, setChatId] = useState(null); // terisi = sudah terkirim
  const inputRef = useRef(null);
  const doneRef = useRef(null);

  // Form hilang setelah terkirim: pindahkan fokus supaya hasilnya terbaca pembaca layar
  useEffect(() => { if (chatId) doneRef.current?.focus(); }, [chatId]);

  const submit = async (e) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) {
      setError('Tulis dulu pertanyaanmu.');
      inputRef.current?.focus();
      return;
    }
    if (!isLoggedIn) {
      sessionStorage.setItem(DRAFT_KEY, text);
      sessionStorage.setItem('home-scroll', 'tanya'); // kembali ke kotak ini setelah masuk
      onNavigate('login');
      return;
    }
    setSending(true);
    setError('');
    try {
      const id = await chatApi.ask(text);
      sessionStorage.removeItem(DRAFT_KEY);
      setBody('');
      setChatId(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div id="tanya" className="mt-10 md:mt-14 rounded-[28px] md:rounded-[36px] bg-blue-800 text-white px-5 py-8 md:px-14 md:py-12 grid gap-6 md:grid-cols-2 md:gap-14 scroll-mt-28">
      <div>
        <h3 className="font-poppins text-2xl md:text-3xl font-semibold tracking-tight leading-tight">Masih ada pertanyaan?</h3>
        <p className="mt-3 text-blue-100 leading-relaxed max-w-md">
          Tulis di sini dan tim KosFinder+ akan membacanya. Balasannya masuk ke Chat di akunmu.
        </p>
      </div>

      {chatId ? (
        <div className="flex flex-col items-start justify-center">
          <p ref={doneRef} tabIndex={-1} className="flex items-start gap-3 font-medium outline-none">
            <span className="shrink-0 w-7 h-7 rounded-full bg-yellow-400 text-gray-900 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
            </span>
            Pertanyaanmu sudah terkirim. Cek Chat untuk melihat balasannya.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => onNavigate('chat', { chatId })} className={primary}>Buka chat</button>
            <button type="button" onClick={() => setChatId(null)} className={`min-h-12 px-6 rounded-full border border-white/60 hover:bg-white hover:text-blue-800 text-sm font-semibold transition-colors cursor-pointer ${ring}`}>Tanya lagi</button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label htmlFor="tanya-isi" className="block text-sm font-medium">Pertanyaanmu</label>
          <textarea
            id="tanya-isi"
            ref={inputRef}
            value={body}
            onChange={(e) => { setBody(e.target.value); setError(''); }}
            rows={4}
            maxLength={2000}
            placeholder="Contoh: apakah uang sewa bisa dikembalikan kalau batal?"
            aria-invalid={!!error}
            aria-describedby={error ? 'tanya-error' : undefined}
            className={`mt-2 w-full rounded-3xl bg-white text-gray-900 border-2 px-5 py-4 text-base leading-relaxed resize-y min-h-32 placeholder:text-gray-500 outline-none focus:ring-2 focus:ring-yellow-400 ${error ? 'border-red-500' : 'border-white'}`}
          />
          {error && <p id="tanya-error" role="alert" className="mt-2 text-sm font-medium text-red-200">{error}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="submit" disabled={sending} className={primary}>
              {sending ? 'Mengirim...' : isLoggedIn ? 'Kirim pertanyaan' : 'Masuk dan kirim'}
            </button>
            {!isLoggedIn && <p className="flex-1 min-w-48 text-sm text-blue-100">Perlu akun supaya balasannya bisa kamu baca. Tulisanmu tetap tersimpan.</p>}
          </div>
        </form>
      )}
    </div>
  );
}
