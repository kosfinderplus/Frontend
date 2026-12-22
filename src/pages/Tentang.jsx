import SiteHeader from '../components/SiteHeader';
import HomeFooter from '../components/HomeFooter';
import { CONTACT_EMAIL } from './KebijakanPrivasi';

const HERO_PHOTO = 'https://images.unsplash.com/photo-1765464184843-105e144bd54b?w=1920&q=75&auto=format&fit=crop'; // SR LEE / Unsplash, dicantumkan di halaman Kredit

// Hanya fitur yang memang ada
const FEATURES = [
  ['Pemilik kos diverifikasi', 'Admin memeriksa foto KTP dan selfie sebelum pemilik bisa memasang kos.'],
  ['Ulasan dari penyewa', 'Ulasan hanya bisa ditulis oleh penyewa yang sudah check-in.'],
  ['Informasi lengkap', 'Harga, tipe kamar, fasilitas, peraturan, dan lokasi di peta bisa dilihat sebelum memesan.'],
  ['Semua di satu tempat', 'Chat dengan pemilik, pesan kamar, lalu bayar lewat QRIS tanpa pindah aplikasi.'],
];

/** Halaman cerita KosFinder+, bergaya Beranda. */
export default function Tentang({ onNavigate }) {
  return (
    <div className="flex min-h-screen flex-col bg-blue-50 font-jakarta text-gray-900">
      <SiteHeader onNavigate={onNavigate} />
      <main className="flex-1 pb-20 pt-3 md:pt-5">
        <section className="relative mx-3 flex min-h-[460px] flex-col justify-end overflow-hidden rounded-[28px] md:mx-5 md:min-h-[520px] md:rounded-[36px]">
          <img src={HERO_PHOTO} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-gray-900/60 to-gray-900/20" aria-hidden="true" />
          <div className="relative mx-auto w-full max-w-6xl px-6 pb-10 pt-28 text-white md:px-14 md:pb-14">
            <p className="text-sm font-semibold text-yellow-400">Tentang kami</p>
            <h1 className="mt-3 max-w-2xl font-poppins text-4xl font-bold leading-[1.1] tracking-tight text-balance md:text-6xl">Cari kos tanpa menebak-nebak</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 md:text-lg">
              KosFinder+ menghubungkan mahasiswa dan pekerja rantau dengan pemilik kos secara cepat, aman, dan transparan.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <section className="mt-16 grid gap-6 md:mt-24 md:grid-cols-2 md:gap-12" aria-labelledby="judul-alasan">
            <h2 id="judul-alasan" className="font-poppins text-3xl font-semibold leading-[1.15] tracking-tight md:text-[2.5rem]">Kenapa kami membuatnya</h2>
            <div className="space-y-4 text-lg leading-relaxed text-gray-700">
              <p>Foto kos sering tidak sesuai dengan kondisi aslinya, dan informasi harga serta fasilitasnya sulit dibandingkan.</p>
              <p>Di sisi lain, pemilik kos kesulitan mempromosikan kos dan mengelola kamar kosong. KosFinder+ mempertemukan keduanya.</p>
            </div>
          </section>

          <section className="mt-16 md:mt-24" aria-labelledby="judul-fitur">
            <h2 id="judul-fitur" className="font-poppins text-3xl font-semibold leading-[1.15] tracking-tight md:text-[2.5rem]">Yang kami lakukan</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(([title, desc]) => (
                <li key={title} className="rounded-3xl border border-gray-200 bg-white p-6">
                  <p className="font-poppins text-lg font-semibold leading-snug">{title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{desc}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-16 flex flex-col justify-between gap-6 rounded-[28px] bg-blue-700 px-6 py-10 text-white md:mt-24 md:flex-row md:items-center md:rounded-[36px] md:px-12">
            <div>
              <h2 className="font-poppins text-2xl font-semibold tracking-tight md:text-3xl">Punya pertanyaan atau masukan?</h2>
              <p className="mt-2 text-blue-100">Kirim email ke {CONTACT_EMAIL}.</p>
            </div>
            <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-h-12 shrink-0 items-center self-start rounded-full bg-yellow-400 px-6 font-semibold text-gray-900 outline-none transition-colors hover:bg-yellow-300 focus-visible:ring-2 focus-visible:ring-white md:self-auto">Kirim email</a>
          </section>
        </div>
      </main>
      <HomeFooter onNavigate={onNavigate} />
    </div>
  );
}
