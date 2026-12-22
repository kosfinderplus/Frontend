import { useState } from 'react';
import { showPopup } from '../lib/popup';
import AuthLayout, { AuthError, Spinner, authInput, authLabel, authPrimaryBtn } from '../components/AuthLayout';

// Tambah prop baru: onLoginAsAdmin
const LoginPencari = ({ onNavigateBack, onNavigateToRegister, onLoginSuccess, onLoginAsAdmin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error('Email atau Password yang Anda masukkan salah.');
      }

      // Simpan token & data user ke localStorage (sama seperti sebelumnya)
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      // 3. ROUTING BERDASARKAN ROLE
      const role = data.user.role;

      if (role === 'admin') {
        // Admin langsung ke DashboardAdmin, tanpa alert
        if (onLoginAsAdmin) {
          onLoginAsAdmin();
        }
      } else {
        // Pencari & pemilik kos tetap seperti sebelumnya
        showPopup('Login berhasil', `Selamat datang kembali, ${data.user.user_name}.`);
        if (onLoginSuccess) {
          onLoginSuccess();
        }
      }

    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    showPopup('Segera hadir', 'Login dengan Google masih dalam pengembangan. Untuk sementara, masuk pakai email dan password dulu ya.', 'info');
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

      <div className="flex items-center gap-4 my-6 text-sm text-gray-500">
        <span className="h-px flex-1 bg-blue-100" />
        atau
        <span className="h-px flex-1 bg-blue-100" />
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        className="w-full h-12 rounded-full bg-white border border-blue-100 hover:border-blue-200 hover:bg-blue-50 text-gray-800 font-medium flex items-center justify-center gap-3 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="" className="w-5 h-5" />
        Lanjutkan dengan Google
      </button>

      <p className="mt-8 text-center text-gray-700">
        Belum punya akun?{' '}
        <button type="button" onClick={onNavigateToRegister} className="font-semibold text-blue-700 hover:underline cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Daftar</button>
      </p>
    </AuthLayout>
  );
};

export default LoginPencari;