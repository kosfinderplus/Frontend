import { useState } from 'react';
import { showPopup } from '../lib/popup';
import { request } from '../lib/cartApi';
import GoogleSignIn from '../components/GoogleSignIn';
import AuthLayout, { AuthError, Spinner, authInput, authLabel, authPrimaryBtn } from '../components/AuthLayout';

// Tambah prop baru: onLoginAsAdmin
const LoginPencari = ({ onNavigateBack, onNavigateToRegister, onLoginSuccess, onLoginAsAdmin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const finishLogin = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));

    // Admin langsung ke dashboard tanpa popup
    if (data.user.role === 'admin') {
      onLoginAsAdmin?.();
    } else {
      showPopup('Login berhasil', `Selamat datang, ${data.user.user_name}.`);
      onLoginSuccess?.();
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // 1. VALIDASI FRONTEND
    if (!email.endsWith('@gmail.com')) {
      setErrorMessage('Email harus menggunakan domain @gmail.com');
      return;
    }

    // 2. VALIDASI BACKEND
    setIsLoading(true);
    try {
      // Server menjawab tapi menolak → pesan seragam; gagal koneksi → pesan koneksi
      const data = await request('/login', { method: 'POST', guest: true, body: { email, password } })
        .catch((err) => { throw err.status ? new Error('Email atau Password yang Anda masukkan salah.') : err; });

      finishLogin(data);

    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <AuthLayout
      title="Masuk ke akunmu"
      subtitle="Lanjutkan cari kos, buka wishlist, dan pantau pesananmu."
      onBack={onNavigateBack}
      onLogo={onNavigateBack}
    >
      <AuthError message={errorMessage} />

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label htmlFor="login-email" className={authLabel}>Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authInput}
            placeholder="nama@gmail.com"
            required
          />
        </div>

        <div>
          <label htmlFor="login-password" className={authLabel}>Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={authInput}
            required
          />
        </div>

        <button type="submit" disabled={isLoading} className={`${authPrimaryBtn} mt-2`}>
          {isLoading ? <><Spinner /> Memproses...</> : 'Masuk'}
        </button>
      </form>

      <GoogleSignIn onSuccess={finishLogin} />

      <p className="mt-8 text-center text-gray-700">
        Belum punya akun?{' '}
        <button type="button" onClick={onNavigateToRegister} className="font-semibold text-blue-700 hover:underline cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Daftar</button>
      </p>
    </AuthLayout>
  );
};

export default LoginPencari;