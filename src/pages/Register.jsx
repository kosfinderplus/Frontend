import React, { useState } from 'react';
import { showPopup } from '../lib/popup';
import { PrivacyContent } from './KebijakanPrivasi';
import AuthLayout, { AuthError, Spinner, authInput, authLabel, authPrimaryBtn } from '../components/AuthLayout';

const RegisterPencari = ({ onNavigateBack, onNavigateToLogin }) => {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [nomorTelepon, setNomorTelepon] = useState('');
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);

  // Countdown timer untuk resend OTP
  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // ==========================================================
  // TAHAP 1: VALIDASI EMAIL & PASSWORD → KIRIM OTP
  // ==========================================================
  const handleStep1Submit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage('Format email tidak valid. Contoh: nama@email.com');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Password dan Konfirmasi Password tidak cocok!');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password minimal 6 karakter.');
      return;
    }
    if (!agreed) {
      setErrorMessage('Kamu perlu menyetujui Kebijakan Privasi untuk membuat akun.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Gagal mengirim OTP.');
      }

      setResendCooldown(60);
      setStep(2);

    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================
  // TAHAP 2: VERIFIKASI OTP
  // ==========================================================
  const handleStep2Submit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (otp.length !== 4) {
      setErrorMessage('Kode OTP harus 4 digit.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'OTP tidak valid.');
      }

      setStep(3);

    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Kirim ulang OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setErrorMessage('');
    setIsLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Gagal mengirim ulang OTP.');

      setOtp('');
      setResendCooldown(60);

    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================
  // TAHAP 3: REGISTRASI FINAL KE DATABASE
  // ==========================================================
  const handleStep3Submit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (nomorTelepon.length < 10) {
      setErrorMessage('Nomor WhatsApp terlalu pendek (minimal 10 angka).');
      return;
    }
    if (!nomorTelepon.startsWith('08') && !nomorTelepon.startsWith('62')) {
      setErrorMessage('Nomor WhatsApp harus diawali dengan 08 atau 62.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          user_name: userName,
          email: email,
          password: password,
          phone_whatsapp: nomorTelepon,
          role: 'pencari'
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.errors) {
          const firstError = Object.values(data.errors)[0][0];
          throw new Error(firstError);
        }
        throw new Error(data.message || 'Terjadi kesalahan saat mendaftar.');
      }

      showPopup('Pendaftaran berhasil', 'Silakan masuk dengan akun barumu.');
      onNavigateToLogin();

    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const stepTitles = {
    1: { title: 'Buat akun', subtitle: 'Gratis. Cukup pakai email dan password.' },
    2: { title: 'Cek email kamu', subtitle: `Kami kirim 4 digit kode ke ${email}.` },
    3: { title: 'Sedikit lagi', subtitle: 'Isi nama dan nomor WhatsApp kamu.' },
  };

  const goBack = step === 1 ? onNavigateBack : () => { setErrorMessage(''); setStep(step - 1); };

  return (
    <AuthLayout
      title={stepTitles[step].title}
      subtitle={stepTitles[step].subtitle}
      onBack={goBack}
      onLogo={onNavigateBack}
      top={
        <div className="flex gap-1.5 mb-8" role="progressbar" aria-label="Tahap pendaftaran" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}>
          {[1, 2, 3].map((s) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${step >= s ? 'bg-blue-600' : 'bg-blue-100'}`} />
          ))}
        </div>
      }
    >
      <AuthError message={errorMessage} />

      {step === 1 && (
        <form onSubmit={handleStep1Submit} className="space-y-4">
          <div>
            <label htmlFor="reg-email" className={authLabel}>Email</label>
            <input id="reg-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={authInput} placeholder="nama@email.com" required />
          </div>
          <div>
            <label htmlFor="reg-password" className={authLabel}>Password</label>
            <input id="reg-password" type="password" autoComplete="new-password" aria-describedby="reg-password-hint" value={password} onChange={(e) => setPassword(e.target.value)} className={authInput} required />
            <p id="reg-password-hint" className="mt-1.5 pl-1 text-xs text-gray-600">Minimal 6 karakter.</p>
          </div>
          <div>
            <label htmlFor="reg-password2" className={authLabel}>Ulangi password</label>
            <input id="reg-password2" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={authInput} required />
          </div>
          <label className="flex items-start gap-3 text-sm text-gray-700">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600 cursor-pointer" required />
            <span>
              Saya telah membaca dan menyetujui{' '}
              <button type="button" onClick={() => setShowPolicy(true)} className="font-semibold text-blue-700 hover:underline cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Kebijakan Privasi</button>{' '}
              KosFinder+.
            </span>
          </label>
          <button type="submit" disabled={isLoading} className={`${authPrimaryBtn} mt-2`}>
            {isLoading ? <><Spinner /> Mengirim kode...</> : 'Lanjutkan'}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleStep2Submit} className="space-y-4">
          <div>
            <label htmlFor="reg-otp" className={authLabel}>Kode verifikasi</label>
            <input
              id="reg-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className={`${authInput} h-14 text-center text-2xl font-semibold tracking-[0.5em]`}
              placeholder="····"
              maxLength={4}
              required
            />
          </div>
          <button type="submit" disabled={isLoading} className={authPrimaryBtn}>
            {isLoading ? <><Spinner /> Memeriksa kode...</> : 'Verifikasi'}
          </button>
          <p className="text-center text-sm text-gray-700">
            Tidak menerima kode?{' '}
            {resendCooldown > 0 ? (
              <span className="text-gray-500">Kirim ulang dalam {resendCooldown} detik</span>
            ) : (
              <button type="button" onClick={handleResendOtp} disabled={isLoading} className="font-semibold text-blue-700 hover:underline cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Kirim ulang</button>
            )}
          </p>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleStep3Submit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className={authLabel}>Nama lengkap</label>
            <input id="reg-name" type="text" autoComplete="name" value={userName} onChange={(e) => setUserName(e.target.value)} className={authInput} placeholder="Nama kamu" required />
          </div>
          <div>
            <label htmlFor="reg-phone" className={authLabel}>Nomor WhatsApp</label>
            <input id="reg-phone" type="tel" inputMode="numeric" autoComplete="tel" value={nomorTelepon} onChange={(e) => setNomorTelepon(e.target.value.replace(/\D/g, ''))} className={authInput} placeholder="081234567890" required />
          </div>
          <button type="submit" disabled={isLoading} className={`${authPrimaryBtn} mt-2`}>
            {isLoading ? <><Spinner /> Menyimpan...</> : 'Selesai'}
          </button>
        </form>
      )}

      {step === 1 && (
        <p className="mt-8 text-center text-gray-700">
          Sudah punya akun?{' '}
          <button type="button" onClick={onNavigateToLogin} className="font-semibold text-blue-700 hover:underline cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Masuk</button>
        </p>
      )}
      {showPolicy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowPolicy(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="privacy-title" className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="privacy-title" className="border-b px-6 py-4 text-xl font-bold text-gray-900">Kebijakan Privasi</h2>
            <div className="overflow-y-auto px-6 py-4"><PrivacyContent /></div>
            <div className="flex justify-end gap-3 border-t px-6 py-4">
              <button type="button" onClick={() => setShowPolicy(false)} className="min-h-11 rounded-full px-5 text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer">Tutup</button>
              <button type="button" autoFocus onClick={() => { setAgreed(true); setShowPolicy(false); }} className="min-h-11 rounded-full bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer">Saya setuju</button>
            </div>
          </div>
        </div>
      )}
    </AuthLayout>
  );
};

export default RegisterPencari;