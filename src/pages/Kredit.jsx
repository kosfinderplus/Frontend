import SiteHeader from '../components/SiteHeader';
import { CONTACT_EMAIL } from './KebijakanPrivasi';

const link = 'font-semibold text-blue-700 hover:underline rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-600';
const UNSPLASH = 'https://unsplash.com/license';
const thumb = (id) => `https://images.unsplash.com/photo-${id}?w=480&q=70&auto=format&fit=crop`;

const PHOTOS = [
  ['Irena Oze', 'Beranda, halaman masuk, dan Kelola kos', '1781249144056-ec397e444dfa'],
  ['SR LEE', 'Beranda, Kelola kos, dan Tentang kami', '1765464184843-105e144bd54b'],
  ['SM Rodriguez', 'Beranda dan Kelola kos', '1784853879843-f3c5aacf2569'],
  ['Kontributor Unsplash', 'Promo di Beranda', '1758521540517-18c081ca355b'],
  ['Kontributor Unsplash', 'Pengganti untuk kos tanpa foto', '1505693314120-0d443867891c'],
];

// Setiap baris: [nama, keterangan, lisensi, tautan]
const CREDITS = [
  ['Peta', [
    ['OpenStreetMap', 'Data peta © kontributor OpenStreetMap. Pencarian alamat memakai Nominatim.', 'ODbL', 'https://www.openstreetmap.org/copyright'],
    ['Leaflet', 'Penampil peta interaktif.', 'BSD 2-Clause', 'https://leafletjs.com'],
    ['React Leaflet', 'Penghubung Leaflet dengan React.', 'Hippocratic 2.1', 'https://react-leaflet.js.org'],
    ['leaflet-color-markers', 'Pin merah penanda lokasi kos, oleh pointhi.', 'BSD 2-Clause', 'https://github.com/pointhi/leaflet-color-markers'],
  ]],
  ['Ikon dan huruf', [
    ['Lucide', 'Acuan gaya ikon garis.', 'ISC', 'https://lucide.dev'],
    ['Material Symbols', 'Ikon pencarian, oleh Google.', 'Apache 2.0', 'https://fonts.google.com/icons'],
    ['Poppins dan Plus Jakarta Sans', 'Huruf dari Google Fonts.', 'OFL', 'https://fonts.google.com'],
  ]],
  ['Perangkat lunak', [
    ['QRIS Dinamis', 'Dasar pembuatan QRIS dengan nominal terkunci, oleh verssache.', 'MIT', 'https://github.com/verssache/qris-dinamis'],
    ['node-qrcode', 'Menggambar kode QR.', 'MIT', 'https://github.com/soldair/node-qrcode'],
    ['React, Vite, Tailwind CSS, dan Laravel', 'Kerangka utama website dan server.', 'MIT'],
  ]],
];

/** Daftar sumber karya pihak lain: galeri foto, lalu tabel per kategori. */
export default function Kredit({ onNavigate }) {
  return (
    <div className="min-h-screen bg-white font-jakarta text-gray-900">
      <SiteHeader onNavigate={onNavigate} />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 md:px-8 md:pt-14">
        <h1 className="font-poppins text-3xl font-bold tracking-tight md:text-4xl">Kredit & Atribut</h1>
        <p className="mt-2 text-gray-600">Karya pihak lain yang dipakai di KosFinder+, beserta lisensinya.</p>

        <section className="mt-10" aria-labelledby="kredit-foto">
          <h2 id="kredit-foto" className="font-poppins text-xl font-semibold">Foto</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-5">
            {PHOTOS.map(([name, used, id]) => (
              <li key={id}>
                <img src={thumb(id)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-xl bg-gray-100 object-cover" />
                <p className="mt-2 text-sm font-semibold">{name}</p>
                <p className="text-xs text-gray-600">{used}</p>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-gray-600">
            Semua foto di atas memakai <a href={UNSPLASH} target="_blank" rel="noreferrer" className={link}>Unsplash License</a>. Foto kos, kamar, dan ulasan diunggah oleh pemilik kos dan penyewa.
          </p>
        </section>

        {CREDITS.map(([group, items]) => (
          <section key={group} className="mt-10 grid gap-x-8 gap-y-2 border-t border-gray-200 pt-8 md:grid-cols-[180px_minmax(0,1fr)]">
            <h2 className="font-poppins text-xl font-semibold">{group}</h2>
            <ul className="divide-y divide-gray-100">
              {items.map(([name, desc, license, url]) => (
                <li key={name} className="flex items-start justify-between gap-4 py-3 md:first:pt-0.5">
                  <div className="min-w-0">
                    {url
                      ? <a href={url} target="_blank" rel="noreferrer" className={link}>{name}</a>
                      : <span className="font-semibold">{name}</span>}
                    <p className="text-sm text-gray-600">{desc}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">{license}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="mt-10 border-t border-gray-200 pt-6 text-sm text-gray-600">
          Ada karya yang belum tercantum? Kabari kami di <a href={`mailto:${CONTACT_EMAIL}`} className={link}>{CONTACT_EMAIL}</a>.
        </p>
      </main>
    </div>
  );
}
