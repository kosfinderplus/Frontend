import { useEffect, useRef, useState } from 'react';
import { request } from '../lib/cartApi';
import { PrivacyModal } from '../pages/KebijakanPrivasi';
import { AuthError, Spinner, authInput, authLabel, authPrimaryBtn } from './AuthLayout';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GSI_SRC = 'https://accounts.google.com/gsi/client';

function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let s = document.querySelector(`script[src="${GSI_SRC}"]`);
    if (!s) {
      s = Object.assign(document.createElement('script'), { src: GSI_SRC, async: true });
      document.head.appendChild(s);
    }
    s.addEventListener('load', resolve);
    s.addEventListener('error', reject);
  });
}

/**
 * Tombol "Lanjutkan dengan Google". Akun baru diminta melengkapi nama, WhatsApp,
 * dan persetujuan privasi dulu. `onSuccess(data)` menerima { user, token } seperti /login.
 */
export default function GoogleSignIn({ onSuccess }) {
  const btnRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const [credential, setCredential] = useState(null);
  const [profile, setProfile] = useState(null); // { email, name } saat akun belum ada
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { onSuccessRef.current = onSuccess; });

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGsi().then(() => {
      if (cancelled || !btnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: async ({ credential: cred }) => {
          setError('');
          setLoading(true);
          try {
            const data = await request('/auth/google', { method: 'POST', guest: true, body: { credential: cred } });
            if (data.needs_profile) {
              setCredential(cred);
              setProfile(data);
              setName((data.name || '').slice(0, 20));
            } else {
              onSuccessRef.current(data);
            }
          } catch (err) {
            setError(err.message);
          } finally {
            setLoading(false);
          }
        },
      });
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: btnRef.current.offsetWidth || 320,
      });
    }).catch(() => !cancelled && setError('Gagal memuat login Google. Periksa koneksi internetmu.'));
    return () => { cancelled = true; };
  }, [profile]);

  if (!CLIENT_ID) return null;

  const completeProfile = async (e) => {
    e.preventDefault();
    setError('');
    if (!agreed) return setError('Kamu perlu menyetujui Kebijakan Privasi untuk membuat akun.');
    setLoading(true);
    try {
      const data = await request('/auth/google', {
        method: 'POST', guest: true,
        body: { credential, user_name: name, phone_whatsapp: phone, agree_privacy: true },
      });
      onSuccessRef.current(data);
    } catch (err) {
      // Token Google berlaku 1 jam; kalau kedaluwarsa, mulai lagi dari tombol Google
      if (err.status === 401) setProfile(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-4 my-6 text-sm text-gray-500">
        <span className="h-px flex-1 bg-blue-100" />
        atau
        <span className="h-px flex-1 bg-blue-100" />
      </div>

      <AuthError message={error} />

      {!profile ? (
        <div className="flex flex-col items-center gap-2">
          <div ref={btnRef} className="flex w-full justify-center" />
          {loading && <p className="flex items-center gap-2 text-sm text-gray-600"><Spinner /> Memproses...</p>}
        </div>
      ) : (
        <form onSubmit={completeProfile} className="space-y-4 rounded-2xl border border-blue-100 p-4">
          <p className="text-sm text-gray-700">Satu langkah lagi untuk <b>{profile.email}</b>: isi nama dan nomor WhatsApp kamu.</p>
          <div>
            <label htmlFor="g-name" className={authLabel}>Nama lengkap</label>
            <input id="g-name" type="text" autoComplete="name" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} className={authInput} required />
          </div>
          <div>
            <label htmlFor="g-phone" className={authLabel}>Nomor WhatsApp</label>
            <input id="g-phone" type="tel" inputMode="numeric" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} className={authInput} placeholder="081234567890" required />
          </div>
          <label className="flex items-start gap-3 text-sm text-gray-700">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600 cursor-pointer" required />
            <span>
              Saya telah membaca dan menyetujui{' '}
              <button type="button" onClick={() => setShowPolicy(true)} className="font-semibold text-blue-700 hover:underline cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Kebijakan Privasi</button>{' '}
              KosFinder+.
            </span>
          </label>
          <button type="submit" disabled={loading} className={authPrimaryBtn}>
            {loading ? <><Spinner /> Menyimpan...</> : 'Buat akun'}
          </button>
        </form>
      )}

      {showPolicy && <PrivacyModal onClose={() => setShowPolicy(false)} onAgree={() => setAgreed(true)} />}
    </>
  );
}
