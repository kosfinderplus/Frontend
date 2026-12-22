import SiteHeader from '../components/SiteHeader';

export const PRIVACY_UPDATED = '23 Desember 2026';
const CONTACT_EMAIL = 'kosfinder2026@gmail.com';

// Isi diambil dari draft BA (bagian D) dan disesuaikan dengan fitur yang benar-benar ada.
const SECTIONS = [
  ['Pendahuluan', [
    'Kebijakan Privasi ini menjelaskan bagaimana tim pengelola KosFinder+ ("KosFinder+", "kami") mengumpulkan, menggunakan, menyimpan, mengungkapkan, dan melindungi Data Pribadi ketika Anda mengakses website atau layanan KosFinder+. Kebijakan ini berlaku bagi pengunjung, pencari kos, pemilik/pengelola kos, dan pihak lain yang menggunakan layanan kami, dan disusun dengan mengacu pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.',
  ]],
  ['Data Pribadi yang Kami Proses', [
    'Jenis data bergantung pada fitur yang Anda gunakan:',
    ['Data akun: nama, email, nomor WhatsApp, password (disimpan dalam bentuk hash, bukan teks asli), foto profil jika Anda mengunggahnya, ID akun Google jika Anda masuk dengan Google, dan peran akun (pencari, pemilik, atau admin).',
     'Data verifikasi pemilik kos: foto KTP, foto selfie, serta nama bank, nomor rekening, dan nama pemilik rekening untuk pencairan dana sewa, beserta catatan dan screenshot bukti transfer pencairan yang diunggah admin (dapat dilihat pemilik kos yang bersangkutan).',
     'Data listing: nama kos, alamat, titik lokasi, foto, harga, fasilitas, peraturan, dan ketersediaan kamar.',
     'Data pemesanan: kos dan tipe kamar yang dipesan, durasi sewa, tanggal masuk, kode booking, status pesanan, dan bukti pembayaran QRIS yang Anda unggah.',
     'Konten pengguna: ulasan, rating, dan foto ulasan.',
     'Data aktivitas: kos yang Anda simpan ke wishlist, riwayat kos yang Anda lihat, isi keranjang, dan percakapan chat dengan pemilik atau pencari kos.',
     'Data teknis: alamat IP saat halaman kos dibuka (untuk menghitung jumlah kunjungan) dan log server.'],
  ]],
  ['Sumber Data', [
    'Kami memperoleh Data Pribadi langsung dari Anda ketika membuat akun, mengisi profil, mengajukan diri sebagai pemilik kos, mengunggah listing, memesan kos, atau memberi ulasan. Jika Anda memilih masuk dengan Google, kami menerima nama, alamat email, dan ID akun Google Anda dari Google; kami tidak menerima password Google Anda. Data teknis dihasilkan otomatis ketika Anda mengakses website.',
  ]],
  ['Tujuan Pemrosesan', [
    ['Membuat dan mengelola akun serta mengautentikasi pengguna, termasuk mengirim kode verifikasi (OTP) ke email.',
     'Menampilkan pencarian, peta, dan informasi kos.',
     'Memfasilitasi komunikasi antara pencari kos dan pemilik kos.',
     'Memproses pemesanan, memverifikasi pembayaran, dan mencairkan dana sewa ke rekening pemilik setelah penyewa check-in.',
     'Memverifikasi identitas pemilik kos sebelum akunnya dapat mengunggah listing.',
     'Menampilkan ulasan dan rating, serta statistik kunjungan dan peminat listing kepada pemilik kos.',
     'Menjaga keamanan, mencegah penyalahgunaan, menangani keluhan, dan memenuhi kewajiban hukum.'],
    'Kami tidak mengirimkan promosi atau pemasaran, dan tidak menjual Data Pribadi Anda.',
  ]],
  ['Dasar Pemrosesan Data', [
    'Kami memproses Data Pribadi berdasarkan dasar pemrosesan yang diakui UU No. 27 Tahun 2022 sesuai konteksnya, terutama pemenuhan perjanjian (menyediakan layanan yang Anda gunakan), persetujuan Anda, pemenuhan kewajiban hukum, dan kepentingan sah untuk menjaga keamanan platform. Jika pemrosesan didasarkan pada persetujuan, Anda dapat menarik persetujuan tersebut sesuai ketentuan yang berlaku.',
  ]],
  ['Lokasi dan Peta', [
    'Lokasi kos ditampilkan menggunakan peta OpenStreetMap. Pencari kos tidak diminta akses lokasi perangkat. Lokasi perangkat hanya diminta ketika pemilik kos menekan tombol untuk menandai titik kos saat mengisi listing; browser akan meminta izin terlebih dahulu, dan koordinat yang disimpan adalah lokasi kos, bukan lokasi Anda sehari-hari.',
  ]],
  ['Ulasan, Rating, dan Konten Pengguna', [
    'Ulasan hanya dapat diberikan oleh penyewa yang memiliki pesanan di kos tersebut. Nama akun Anda, rating, isi ulasan, dan foto ulasan ditampilkan secara publik; kode booking tidak ditampilkan. Pemilik kos dapat membalas ulasan. Pastikan konten yang Anda unggah tidak memuat Data Pribadi orang lain tanpa dasar yang sah. Kami dapat memoderasi konten untuk menjaga keamanan dan kualitas platform.',
  ]],
  ['Informasi Pemilik Kos dan Listing', [
    'Informasi listing (nama kos, alamat, lokasi, foto, harga, fasilitas, peraturan, dan tipe kamar) ditampilkan kepada pengunjung, bersama nama dan foto profil pemilik di halaman chat. Nomor WhatsApp pemilik tidak ditampilkan kepada publik. Foto KTP, foto selfie, dan data rekening bank pemilik tidak ditampilkan kepada publik dan hanya dapat diakses oleh admin. Pemilik wajib memastikan informasi kos akurat dan berhak mengunggah foto yang diberikan.',
  ]],
  ['Chat dengan Pemilik Kos', [
    'Tombol “Chat pemilik” membuka percakapan di dalam KosFinder+. Isi pesan, waktu kirim, dan status baca disimpan di server kami agar riwayat chat bisa dibuka lagi. Percakapan hanya dapat dilihat oleh Anda dan lawan bicara Anda; lawan bicara dapat melihat nama dan foto profil Anda, tetapi tidak email atau nomor WhatsApp Anda. Pemilik kos juga dapat melihat nama akun Anda sebagai peminat kosnya. Jangan mengirim data sensitif seperti password, PIN, atau kode OTP lewat chat.',
  ]],
  ['Pihak Ketiga dan Penyedia Layanan', [
    'Kami menggunakan penyedia layanan berikut untuk menjalankan platform:',
    ['Vercel: hosting website.',
     'Render: server aplikasi dan basis data PostgreSQL.',
     'Cloudinary: penyimpanan foto kos, foto profil, foto ulasan, dokumen verifikasi pemilik, bukti pembayaran, dan bukti transfer pencairan.',
     'Brevo: pengiriman email kode verifikasi dan pertanyaan yang Anda kirim ke tim KosFinder+ dari Beranda (beserta nama dan email Anda).',
     'Google: masuk dan daftar dengan akun Google.',
     'OpenStreetMap: peta lokasi kos.'],
    'Sebagian penyedia tersebut memproses data di server di luar Indonesia. Transfer Data Pribadi ke luar Indonesia dilakukan dengan memperhatikan ketentuan UU PDP.',
  ]],
  ['Cookies dan Penyimpanan di Browser', [
    'KosFinder+ tidak menggunakan cookies pelacak, Google Analytics, Meta Pixel, atau alat iklan. Kami menyimpan token login, data akun dasar, dan halaman terakhir yang Anda buka di penyimpanan lokal browser (localStorage) agar Anda tetap masuk. Data tersebut terhapus ketika Anda keluar dari akun atau membersihkan data browser.',
  ]],
  ['Penyimpanan dan Retensi Data', [
    'Kami menyimpan Data Pribadi selama akun Anda aktif dan selama diperlukan untuk tujuan pemrosesan, penyelesaian sengketa, atau pemenuhan kewajiban hukum, misalnya catatan pesanan dan pembayaran. Setelah tujuan berakhir dan tidak ada dasar untuk menyimpan lebih lanjut, data akan dihapus atau dimusnahkan.',
  ]],
  ['Keamanan Data', [
    'Kami menerapkan langkah teknis dan organisasi yang wajar untuk melindungi Data Pribadi, antara lain password yang disimpan dalam bentuk hash, koneksi terenkripsi (HTTPS), pembatasan akses berdasarkan peran (dokumen verifikasi dan rekening hanya dapat dilihat admin), dan data rekening yang tidak pernah dikirim ke halaman publik. Tidak ada sistem elektronik yang dapat dijamin bebas risiko sepenuhnya.',
  ]],
  ['Hak Subjek Data Pribadi', [
    'Sesuai UU PDP, Anda berhak memperoleh informasi tentang pemrosesan data Anda, mengakses dan memperoleh salinan data, memperbarui atau memperbaiki data, mengakhiri pemrosesan, menarik persetujuan, meminta penghapusan atau pemusnahan data, dan meminta pembatasan pemrosesan, dengan tunduk pada pengecualian dan kewajiban penyimpanan yang berlaku. Sebagian data dapat Anda ubah sendiri di halaman Profil. Untuk permintaan lain, termasuk penghapusan akun, hubungi kami melalui email di bawah.',
  ]],
  ['Data Anak', [
    'Layanan KosFinder+ ditujukan untuk pengguna berusia 18 tahun ke atas. Pengguna di bawah 18 tahun harus menggunakan layanan dengan persetujuan dan pendampingan orang tua atau wali. Jika kami mengetahui ada data anak yang diproses tanpa persetujuan tersebut, kami akan menghapusnya.',
  ]],
  ['Insiden Pelindungan Data Pribadi', [
    'Jika terjadi kegagalan pelindungan Data Pribadi, kami akan menanganinya dan memberitahukan secara tertulis paling lambat 3 x 24 jam kepada subjek data pribadi dan lembaga yang berwenang sebagaimana diwajibkan oleh UU PDP.',
  ]],
  ['Perubahan Kebijakan', [
    'Kami dapat memperbarui Kebijakan Privasi ini untuk mencerminkan perubahan layanan, teknologi, atau ketentuan hukum. Versi terbaru selalu tersedia di halaman ini dengan tanggal pembaruan. Jika perubahan memerlukan persetujuan baru, kami akan memintanya.',
  ]],
  ['Kontak dan Pengaduan', [
    `Untuk pertanyaan, permintaan hak, atau pengaduan terkait Data Pribadi, hubungi tim KosFinder+ melalui email ${CONTACT_EMAIL}. Kami akan menangani permintaan sesuai prosedur dan batas waktu yang diwajibkan peraturan.`,
  ]],
];

export function PrivacyContent() {
  return (
    <div className="space-y-6 text-[15px] leading-relaxed text-gray-700">
      {SECTIONS.map(([title, blocks], i) => (
        <section key={title}>
          <h2 className="mb-2 text-lg font-bold text-gray-900">{i + 1}. {title}</h2>
          {blocks.map((b, j) => Array.isArray(b)
            ? <ul key={j} className="mb-2 list-disc space-y-1 pl-5">{b.map((li) => <li key={li}>{li}</li>)}</ul>
            : <p key={j} className="mb-2">{b}</p>)}
        </section>
      ))}
    </div>
  );
}

export function PrivacyModal({ onClose, onAgree }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="privacy-title" className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="privacy-title" className="border-b px-6 py-4 text-xl font-bold text-gray-900">Kebijakan Privasi</h2>
        <div className="overflow-y-auto px-6 py-4"><PrivacyContent /></div>
        <div className="flex justify-end gap-3 border-t px-6 py-4">
          <button type="button" onClick={onClose} className="min-h-11 rounded-full px-5 text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer">Tutup</button>
          <button type="button" autoFocus onClick={() => { onAgree(); onClose(); }} className="min-h-11 rounded-full bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer">Saya setuju</button>
        </div>
      </div>
    </div>
  );
}

export default function KebijakanPrivasi({ onNavigate }) {
  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900">
      <SiteHeader onNavigate={onNavigate} />
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 md:px-6 md:pt-12">
        <h1 className="text-3xl font-extrabold text-gray-900">Kebijakan Privasi</h1>
        <p className="mb-8 mt-2 text-sm text-gray-600">Terakhir diperbarui: {PRIVACY_UPDATED}</p>
        <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <PrivacyContent />
        </div>
      </main>
    </div>
  );
}
