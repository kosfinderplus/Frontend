import { useEffect, useState } from 'react';
import SiteHeader from '../components/SiteHeader';
import { readUser } from '../lib/user';
import { PEMILIK_ICONS, REQUIREMENTS, UPGRADE_STEPS } from '../lib/pemilik';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// Ikon garis gaya Lucide (dekoratif)
const ICONS = {
  user:    'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
  lock:    'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4',
  bag:     'M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0',
  clock:   'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2',
  home:    'M3 10l9-7 9 7v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10',
  help:    'M12 22a10 10 0 100-20 10 10 0 000 20zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',
  info:    'M12 22a10 10 0 100-20 10 10 0 000 20zM12 16v-4M12 8h.01',
  logout:  'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
  shield:  'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
};

function Icon({ name, className = 'w-[18px] h-[18px]' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/**
 * Menu kiri dikelompokkan; tiap menu menampilkan daftar baris (judul, keterangan, tombol) di panel kanan.
 * `to` = halaman tujuan tombol. `owner` = hanya pemilik, `noOwner` = disembunyikan untuk pemilik.
 */
const GROUPS = [
  { group: 'Akun', items: [
    { id: 'profil', label: 'Profil saya', icon: 'user', title: 'Profil saya', rows: [
      { title: 'Data pribadi', desc: 'Nama, foto profil, nomor HP, dan email.', action: 'Ubah profil', to: 'profil' },
    ]},
    { id: 'keamanan', label: 'Keamanan', icon: 'lock', title: 'Keamanan', rows: [
      { title: 'Password', desc: 'Ganti password secara berkala supaya akunmu tetap aman.', action: 'Ubah password', to: 'profil' },
    ]},
  ]},
  { group: 'Sewa', items: [
    { id: 'sewa', label: 'Pesanan & keranjang', icon: 'bag', title: 'Pesanan & keranjang', rows: [
      { title: 'Keranjang', desc: 'Kamar yang sudah kamu simpan dan belum dibayar.', action: 'Buka keranjang', to: 'keranjang', noOwner: true },
      { title: 'Pesanan saya', desc: 'Status pembayaran QRIS dan masa sewa kamarmu.', action: 'Lihat pesanan', to: 'pesanan' },
    ]},
    { id: 'aktivitas', label: 'Aktivitas', icon: 'clock', title: 'Aktivitas', rows: [
      { title: 'Wishlist', desc: 'Kos yang kamu simpan untuk dibandingkan nanti.', action: 'Lihat wishlist', to: 'wishlist' },
      { title: 'Riwayat pencarian', desc: 'Kos yang pernah kamu buka.', action: 'Lihat riwayat', to: 'riwayat' },
    ]},
    { id: 'jadi-pemilik', label: 'Kelola kos', icon: 'home', pencariOnly: true, title: 'Kelola kos di KosFinder+', rows: [] },
    { id: 'pemilik', label: 'Kos saya', icon: 'home', owner: true, title: 'Kos saya', rows: [
      { title: 'Kelola kos', desc: 'Tambah kos, atur tipe kamar, dan proses pesanan penyewa.', action: 'Kelola kos', to: 'kelola-kos' },
    ]},
  ]},
  { group: 'Bantuan', items: [
    { id: 'bantuan', label: 'Bantuan', icon: 'help', title: 'Bantuan', rows: [
      { title: 'Tanya KosFinder+', desc: 'Ada kendala saat mencari atau memesan kos? Tanyakan di sini.', action: 'Tanya', to: 'bantuan' },
    ]},
    { id: 'tentang', label: 'Tentang', icon: 'info', title: 'Tentang', rows: [
      { title: 'Tentang kami', desc: 'Siapa di balik KosFinder+.', action: 'Baca', to: 'tentang' },
      { title: 'Kebijakan privasi', desc: 'Data apa yang kami simpan dan untuk apa.', action: 'Baca', to: 'kebijakan' },
      { title: 'Kredit & atribut', desc: 'Sumber foto, ikon, dan peta yang dipakai.', action: 'Baca', to: 'kredit' },
    ]},
  ]},
];

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

/** Halaman pengaturan akun, dibuka dari avatar di navbar. */
export default function Pengaturan({ onNavigate }) {
  const user = readUser();
  // Bisa dibuka langsung ke menu tertentu (mis. dari section "Kelola kos" di Beranda)
  const [activeId, setActiveId] = useState(() => sessionStorage.getItem('pengaturan-tab') || 'profil');
  useEffect(() => { sessionStorage.removeItem('pengaturan-tab'); }, []);
  const isOwner = user?.role === 'pemilik';
  // Status verifikasi pemilik hanya ada di data user lengkap
  const verification = (() => { try { return JSON.parse(localStorage.getItem('user'))?.verification_status ?? null; } catch { return null; } })();
  const canUpgrade = user?.role === 'pencari';
  const openUpgrade = () => { sessionStorage.setItem('profil-open', 'upgrade'); onNavigate('profil'); };

  // Ajakan upgrade jadi pemilik (pencari saja); status menunggu ditampilkan kuning
  const upgradeCard = canUpgrade && (verification === 'pending' ? (
    <div className="flex items-start gap-4 rounded-2xl bg-amber-50 border border-amber-100 p-4 md:p-5">
      <span className="w-11 h-11 shrink-0 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center"><Icon name="clock" className="w-5 h-5" /></span>
      <div>
        <p className="font-semibold text-gray-900">Sedang diverifikasi</p>
        <p className="mt-0.5 text-sm text-amber-900 leading-relaxed">Dokumenmu sedang diperiksa. Harap tunggu hingga 1×24 jam.</p>
      </div>
    </div>
  ) : (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl bg-blue-600 text-white p-4 md:p-5">
      <span className="w-11 h-11 shrink-0 rounded-xl bg-white/15 flex items-center justify-center"><Icon name="shield" className="w-5 h-5" /></span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold">Punya kos untuk disewakan?</p>
        <p className="mt-0.5 text-sm text-blue-100 leading-relaxed">Upgrade jadi Pemilik Kos dan mulai iklankan kosmu.</p>
      </div>
      <button type="button" onClick={() => setActiveId('jadi-pemilik')} className="self-start sm:self-auto shrink-0 min-h-11 px-6 rounded-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 text-sm font-semibold transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-600">
        Upgrade akun
      </button>
    </div>
  ));
  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => (item.owner ? isOwner : item.pencariOnly ? user?.role === 'pencari' : true)),
  }));
  const allItems = groups.flatMap((g) => g.items);
  const active = allItems.find((item) => item.id === activeId) || allItems[0];
  const rows = active.rows.filter((row) => !(row.noOwner && isOwner));

  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    try {
      if (token) {
        await fetch(`${API_BASE}/logout`, {
          method: 'POST',
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        });
      }
    } catch { /* tetap logout di sisi klien */ }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    onNavigate('home');
  };

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900 flex flex-col">
      <SiteHeader active="pengaturan" onNavigate={onNavigate} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 md:px-6 pt-8 pb-20">
        <h1 className="font-poppins text-3xl md:text-4xl font-bold tracking-tight px-1">Pengaturan</h1>

        <div className="mt-6 bg-white rounded-[28px] border border-gray-200 md:grid md:grid-cols-[240px_minmax(0,1fr)] overflow-hidden">
          {/* ── Menu kiri (desktop) / tab geser (HP) ── */}
          <nav aria-label="Menu pengaturan" className="md:border-r border-gray-100 p-3 md:p-5">
            <div className="flex items-center gap-3 px-2 pb-4 mb-2 border-b border-gray-100">
              <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden shrink-0">
                {user?.avatar
                  ? <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                  : <span className="text-blue-700 font-bold">{user?.name.charAt(0).toUpperCase()}</span>}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{user?.name}</p>
                <p className="text-xs text-gray-500">{isOwner ? 'Pemilik kos' : 'Pencari kos'}</p>
              </div>
            </div>

            {/* HP: semua menu jadi satu baris pil yang bisa digeser */}
            <div className="md:hidden flex gap-2 overflow-x-auto pt-2 -mx-1 px-1 [scrollbar-width:none]">
              {allItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  aria-current={item.id === active.id ? 'page' : undefined}
                  className={`shrink-0 min-h-10 px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${ring} ${item.id === active.id ? 'bg-blue-600 text-white' : 'bg-blue-50 text-gray-700 hover:bg-blue-100'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Desktop: menu berkelompok */}
            <div className="hidden md:block space-y-5 pt-3">
              {groups.map(({ group, items }) => (
                <div key={group}>
                  <p className="text-xs font-medium text-gray-400 px-3 mb-1.5">{group}</p>
                  <ul className="space-y-0.5">
                    {items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setActiveId(item.id)}
                          aria-current={item.id === active.id ? 'page' : undefined}
                          className={`w-full flex items-center gap-3 min-h-10 px-3 rounded-full text-sm transition-colors cursor-pointer ${ring} ${item.id === active.id ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
                        >
                          <Icon name={item.icon} />
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 min-h-10 px-3 rounded-full text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <Icon name="logout" />
                  Keluar dari akun
                </button>
              </div>
            </div>
          </nav>

          {/* ── Panel kanan ── */}
          <section className="p-5 md:p-8 border-t md:border-t-0 border-gray-100" aria-labelledby="judul-panel">
            <h2 id="judul-panel" className="font-poppins text-xl font-bold">{active.title}</h2>

            <ul className="mt-4 divide-y divide-gray-100">
              {rows.map((row) => (
                <li key={row.title} className="py-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{row.title}</p>
                    <p className="text-sm text-gray-500 mt-0.5">{row.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(row.to)}
                    className={`self-start sm:self-auto shrink-0 min-h-10 px-4 rounded-full text-sm font-medium border border-blue-100 bg-white text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer ${ring}`}
                  >
                    {row.action}
                  </button>
                </li>
              ))}

              {/* Ajakan upgrade di bawah "Data pribadi" */}
              {active.id === 'profil' && upgradeCard && <li className="pt-2 pb-5">{upgradeCard}</li>}

              {active.id === 'jadi-pemilik' && (
                <li className="py-5">
                  <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">
                    Upgrade akunmu jadi <strong className="font-semibold text-gray-900">Pemilik Kos</strong> untuk mengiklankan kos, mengatur tipe kamar, dan menerima pesanan penyewa.
                  </p>

                  <h3 className="mt-6 text-sm font-semibold text-gray-900">Yang perlu kamu siapkan</h3>
                  <ul className="mt-3 grid sm:grid-cols-2 gap-3">
                    {REQUIREMENTS.map((req) => (
                      <li key={req.title} className="flex gap-3 rounded-2xl border border-gray-200 p-4">
                        <span className="w-10 h-10 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PEMILIK_ICONS[req.icon]} /></svg></span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-gray-900">{req.title}</span>
                          <span className="block text-xs text-gray-500 mt-0.5 leading-relaxed">{req.desc}</span>
                        </span>
                      </li>
                    ))}
                  </ul>

                  <h3 className="mt-7 text-sm font-semibold text-gray-900">Alurnya</h3>
                  <ol className="mt-3 space-y-3">
                    {UPGRADE_STEPS.map((step, i) => (
                      <li key={step} className="flex items-start gap-3 text-sm text-gray-700">
                        <span className="w-6 h-6 shrink-0 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
                        <span className="pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3">
                    {verification === 'pending' ? (
                      <p className="rounded-2xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-900">Pengajuanmu sedang diverifikasi. Harap tunggu hingga 1×24 jam.</p>
                    ) : (
                      <>
                        <button type="button" onClick={openUpgrade} className={`min-h-12 px-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer ${ring}`}>
                          Ajukan upgrade akun
                        </button>
                        <p className="text-xs text-gray-500">Dokumen dienkripsi dan hanya dipakai untuk verifikasi.</p>
                      </>
                    )}
                  </div>
                </li>
              )}

              {active.id === 'keamanan' && (
                <li className="py-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">Keluar</p>
                    <p className="text-sm text-gray-500 mt-0.5">Keluar dari akun di perangkat ini.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="self-start sm:self-auto shrink-0 min-h-10 px-4 rounded-full text-sm font-medium border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
                  >
                    Keluar
                  </button>
                </li>
              )}
            </ul>
          </section>
        </div>

        {/* HP: Keluar di bawah panel, rata kiri */}
        <button
          type="button"
          onClick={handleLogout}
          className="md:hidden mt-4 flex min-h-11 px-4 items-center gap-3 rounded-full text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <Icon name="logout" />
          Keluar dari akun
        </button>
      </main>
    </div>
  );
}
