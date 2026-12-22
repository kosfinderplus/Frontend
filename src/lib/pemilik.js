// Info untuk calon pemilik kos; dipakai halaman "Kelola kos" dan menu Pengaturan.
// Persyaratan mengikuti isian formulir verifikasi di halaman Profil.
export const REQUIREMENTS = [
  { icon: 'id',     title: 'Foto KTP asli', desc: 'Foto jelas, semua tulisan terbaca.' },
  { icon: 'camera', title: 'Selfie sambil memegang KTP', desc: 'Wajah dan KTP terlihat dalam satu foto.' },
  { icon: 'bank',   title: 'Rekening bank', desc: 'Untuk pencairan uang sewa. Nama pemilik rekening harus sama dengan nama di KTP.' },
  { icon: 'phone',  title: 'Nomor WhatsApp aktif', desc: 'Dipakai calon penyewa untuk bertanya. Atur di Profil saya.' },
];

export const UPGRADE_STEPS = [
  'Kirim foto KTP, selfie, dan data rekening lewat formulir verifikasi.',
  'Admin memeriksa dokumenmu, paling lama 1×24 jam.',
  'Setelah disetujui, tambahkan kos dan tipe kamar dari menu Kelola Kos.',
  'Terima pesanan. Uang sewa QRIS dicairkan ke rekeningmu setelah penyewa check-in.',
];

// Manfaat; hanya fitur yang memang ada (Kelola Kos, pesanan, QRIS, WhatsApp)
export const BENEFITS = [
  { icon: 'grid',  title: 'Atur kos & tipe kamar', desc: 'Foto, fasilitas, harga, dan jumlah kamar kosong.' },
  { icon: 'bed',   title: 'Terima pesanan', desc: 'Penyewa memesan dan memilih lama sewa langsung dari aplikasi.' },
  { icon: 'qr',    title: 'Pembayaran QRIS', desc: 'Uang sewa dicairkan ke rekeningmu setelah penyewa check-in.' },
  { icon: 'users', title: 'Dihubungi calon penyewa', desc: 'Calon penyewa bisa bertanya langsung lewat WhatsApp.' },
];

// Ikon garis gaya Lucide (dekoratif)
export const PEMILIK_ICONS = {
  id:     'M3 5h18v14H3zM7 15h4M7 11h2M15 9a2 2 0 100 4 2 2 0 000-4z',
  camera: 'M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2zM12 17a4 4 0 100-8 4 4 0 000 8z',
  bank:   'M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-7 10 7z',
  phone:  'M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.8 19.8 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0122 16.92z',
  grid:   'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  bed:    'M2 4v16M2 8h18a2 2 0 012 2v10M2 17h20M6 8v9',
  qr:     'M3 3h5v5H3zM16 3h5v5h-5zM3 16h5v5H3zM21 16h-3a2 2 0 00-2 2v3M12 7v3a2 2 0 01-2 2H7M12 16v1M16 12h1M12 21v-1',
  users:  'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
};
