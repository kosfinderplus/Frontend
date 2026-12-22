import { useEffect, useRef, useState } from 'react';
import HomeHeader from '../components/HomeHeader';
import HomeFooter from '../components/HomeFooter';
import { readUser } from '../lib/user';
import { BENEFITS, PEMILIK_ICONS, REQUIREMENTS, UPGRADE_STEPS } from '../lib/pemilik';

const unsplash = (id, w = 1920) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
const HERO_PHOTO = unsplash('1784853879843-f3c5aacf2569');
const ROOM_PHOTO = unsplash('1781249144056-ec397e444dfa', 480);
const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

function Icon({ name, className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PEMILIK_ICONS[name]} />
    </svg>
  );
}

// Pratinjau mini tampilan pemilik untuk tiap manfaat (ilustrasi, bukan data asli)
function BenefitPreview({ step }) {
  const card = 'w-full max-w-sm bg-white rounded-3xl border border-gray-200 p-4';
  if (step === 0) return (
    <div className={card}>
      <p className="font-poppins text-sm font-semibold text-gray-900">Tambah tipe kamar</p>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <img src={ROOM_PHOTO} alt="" className="aspect-square rounded-xl object-cover" />
        <img src={unsplash('1765464184843-105e144bd54b', 300)} alt="" className="aspect-square rounded-xl object-cover" />
        <span className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-lg">+</span>
      </div>
      {[['Nama', 'Kamar standar'], ['Harga / bulan', 'Rp 850.000']].map(([k, v]) => (
        <div key={k} className="mt-2.5">
          <p className="text-[11px] text-gray-500">{k}</p>
          <p className="mt-0.5 h-9 rounded-xl border border-gray-200 px-3 flex items-center text-xs text-gray-900">{v}</p>
        </div>
      ))}
      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-medium">
        {['AC', 'WiFi', 'KM dalam'].map((f) => <span key={f} className="rounded-full bg-blue-600 text-white px-2.5 py-1">✓ {f}</span>)}
        <span className="rounded-full border border-gray-200 text-gray-600 px-2.5 py-1">Kasur</span>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl border border-gray-200 p-1 pl-3">
        <span className="text-[11px] text-gray-500">Kamar kosong</span>
        <span className="flex items-center gap-2 text-xs font-semibold text-gray-900">
          <span className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center">−</span>3<span className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center">+</span>
        </span>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className={card}>
      <div className="flex items-center justify-between">
        <p className="font-poppins text-sm font-semibold text-gray-900">Pesanan masuk</p>
        <span className="rounded-full bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5">2 baru</span>
      </div>
      {[
        { n: 'Rina A.', r: 'Kamar standar · 6 bulan', d: 'Mulai 2 Jan 2027', s: 'Lunas', t: 'bg-green-50 text-green-700' },
        { n: 'Dimas P.', r: 'Kamar AC · 3 bulan', d: 'Mulai 5 Jan 2027', s: 'Menunggu verifikasi', t: 'bg-amber-50 text-amber-800' },
      ].map((o) => (
        <div key={o.n} className="mt-3 rounded-2xl border border-gray-200 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-900">{o.n}</p>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${o.t}`}>{o.s}</span>
          </div>
          <p className="mt-1 text-[11px] text-gray-600">{o.r}</p>
          <p className="text-[11px] text-gray-400">{o.d}</p>
        </div>
      ))}
    </div>
  );
  if (step === 2) return (
    <div className={card}>
      <p className="font-poppins text-sm font-semibold text-gray-900">Pencairan dana</p>
      <div className="mt-3 rounded-2xl bg-blue-50 p-3">
        <p className="text-[11px] text-gray-500">Dicairkan ke</p>
        <p className="text-xs font-semibold text-gray-900">BCA · ••••4821</p>
        <p className="mt-2 font-poppins text-xl font-bold text-blue-600">Rp5.100.000</p>
      </div>
      <ol className="mt-3 space-y-2">
        {[['Penyewa bayar lewat QRIS', true], ['Penyewa check-in', true], ['Dana dicairkan ke rekeningmu', false]].map(([t, done]) => (
          <li key={t} className="flex items-center gap-2 text-[11px] text-gray-700">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${done ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'}`}>{done ? '✓' : '3'}</span>
            {t}
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <div className={`${card} space-y-2.5`}>
      <p className="font-poppins text-sm font-semibold text-gray-900">Chat KosFinder+</p>
      <p className="max-w-[85%] rounded-2xl rounded-tl-md bg-gray-100 px-3 py-2 text-xs text-gray-800">Halo kak, kamar standarnya masih ada? Boleh survei hari Sabtu?</p>
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-blue-600 px-3 py-2 text-xs text-white">Masih ada 3 kamar kosong. Boleh, Sabtu jam 10 ya 🙂</p>
      <p className="max-w-[60%] rounded-2xl rounded-tl-md bg-gray-100 px-3 py-2 text-xs text-gray-800">Siap, terima kasih!</p>
    </div>
  );
}

/** Halaman publik "Kelola kos": ajakan, manfaat, persyaratan, dan alur upgrade jadi Pemilik Kos. */
export default function JadiPemilik({ onNavigate }) {
  const user = readUser();
  const role = user?.role;
  const verification = (() => { try { return JSON.parse(localStorage.getItem('user'))?.verification_status ?? null; } catch { return null; } })();
  const pending = role === 'pencari' && verification === 'pending';

  const [activeBenefit, setActiveBenefit] = useState(0);
  const [reached, setReached] = useState(0); // jumlah langkah alur yang sudah terlewati saat scroll
  const benefitsRef = useRef(null);
  const stickyRef = useRef(null);
  const flowRef = useRef(null);

  // Scroll: (1) manfaat terbuka satu per satu di bagian yang ditahan (desktop),
  //         (2) langkah alur menyala satu per satu saat melewati tengah layar.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const onScroll = () => {
      const section = benefitsRef.current, sticky = stickyRef.current;
      if (desktop.matches && section && sticky) {
        const top = parseFloat(getComputedStyle(sticky).top) || 0;
        const span = section.offsetHeight - sticky.offsetHeight;
        if (span > 0) {
          const progress = (top - section.getBoundingClientRect().top) / span;
          setActiveBenefit(Math.min(Math.max(Math.floor(progress * BENEFITS.length), 0), BENEFITS.length - 1));
        }
      }
      const items = flowRef.current?.querySelectorAll('[data-step]') ?? [];
      const line = window.innerHeight * 0.6;
      let n = 0;
      items.forEach((el) => { if (el.getBoundingClientRect().top < line) n += 1; });
      setReached(n);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);

  // Klik manfaat: di desktop gulir ke posisinya supaya tetap sinkron dengan scroll
  const goToBenefit = (i) => {
    const section = benefitsRef.current, sticky = stickyRef.current;
    if (!window.matchMedia('(min-width: 768px)').matches || !section || !sticky) { setActiveBenefit(i); return; }
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const span = section.offsetHeight - sticky.offsetHeight;
    const target = window.scrollY + section.getBoundingClientRect().top - top + ((i + 0.5) / BENEFITS.length) * span;
    window.scrollTo({ top: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  // Aksi utama menyesuaikan status: tamu → daftar, pencari → formulir verifikasi, pemilik → dasbor
  const cta = role === 'pemilik'
    ? { label: 'Buka Dashboard pengelola', go: () => onNavigate('kelola-kos') }
    : role === 'pencari'
    ? { label: 'Ajukan upgrade akun', go: () => { sessionStorage.setItem('profil-open', 'upgrade'); onNavigate('profil'); } }
    : { label: 'Daftar & mulai', go: () => onNavigate('register') };

  const ctaButton = (dark = false) => pending ? (
    <p className={`rounded-2xl px-4 py-3 text-sm ${dark ? 'bg-white/10 text-white' : 'bg-amber-50 border border-amber-100 text-amber-900'}`}>
      Pengajuanmu sedang diverifikasi. Harap tunggu hingga 1×24 jam.
    </p>
  ) : (
    <button
      type="button"
      onClick={cta.go}
      className={`group min-h-12 inline-flex items-center gap-2 pl-6 pr-5 rounded-full font-semibold transition-colors cursor-pointer ${ring} ${dark ? 'bg-yellow-400 hover:bg-yellow-300 text-gray-900 focus-visible:ring-offset-blue-700' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
    >
      {cta.label}
      <svg className="w-4 h-4 motion-safe:transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    </button>
  );

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900 flex flex-col">
      <HomeHeader onNavigate={onNavigate} active="kelola" />

      <main className="flex-1 w-full flex flex-col pt-3 md:pt-5 pb-20">
        {/* HERO — seperti Beranda: foto penuh, teks di kiri */}
        <section className="relative mx-3 md:mx-5 rounded-[28px] md:rounded-[36px] min-h-[560px] md:min-h-[600px] pt-32 md:pt-28 pb-10 flex flex-col overflow-hidden">
          <img src={HERO_PHOTO} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-blue-50/85 md:bg-transparent md:bg-gradient-to-r md:from-blue-50/95 md:via-blue-50/75 md:to-transparent" aria-hidden="true" />

          <div className="relative z-10 flex-1 flex flex-col justify-center">
            <div className="w-full max-w-6xl mx-auto px-6 md:px-14">
              <div className="max-w-xl">
                <p className="text-sm font-semibold text-blue-600">Untuk pemilik kos</p>
                <h1 className="mt-3 font-poppins text-4xl md:text-6xl font-bold leading-[1.1] tracking-tight text-balance">
                  Punya kos? <span className="text-blue-600">Isi kamar kosongmu</span> di sini.
                </h1>
                <p className="mt-5 text-gray-800 text-base md:text-xl leading-relaxed">
                  Upgrade akunmu jadi Pemilik Kos, lalu kelola kos, kamar, dan pesanan penyewa dari satu tempat.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  {ctaButton()}
                  {!pending && role !== 'pemilik' && (
                    <button
                      type="button"
                      onClick={() => document.getElementById('persyaratan')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
                      className={`min-h-12 inline-flex items-center px-5 rounded-full bg-white/70 hover:bg-white text-sm font-semibold text-gray-900 transition-colors cursor-pointer ${ring}`}
                    >
                      Lihat persyaratan
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MANFAAT — ditahan saat scroll, satu per satu (seperti "Cara sewa" di Beranda) */}
        <section ref={benefitsRef} className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:h-[260vh]" aria-labelledby="judul-manfaat">
          <div ref={stickyRef} className="md:sticky md:top-24 md:pt-6">
            <h2 id="judul-manfaat" className="font-poppins text-3xl md:text-[2.5rem] font-semibold tracking-tight leading-[1.15]">Kelola kos lebih mudah</h2>

            <div className="mt-8 md:mt-10 grid md:grid-cols-[1fr_1.05fr] gap-6 md:gap-12 items-start">
              <div className="flex gap-3 md:gap-4">
                <div className="w-1.5 shrink-0 rounded-full bg-blue-100 relative overflow-hidden" aria-hidden="true">
                  <div className="absolute inset-x-0 top-0 rounded-full bg-yellow-400 transition-[height] duration-300 motion-reduce:transition-none" style={{ height: `${((activeBenefit + 1) / BENEFITS.length) * 100}%` }} />
                </div>
                <ol className="flex-1 border-t border-blue-200">
                  {BENEFITS.map((b, i) => {
                    const open = activeBenefit === i;
                    return (
                      <li key={b.title} className="border-b border-blue-200">
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => goToBenefit(i)}
                          className={`w-full flex items-start gap-4 px-4 py-4 my-1 rounded-2xl text-left transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gray-900 ${open ? 'bg-blue-100' : 'hover:bg-white/70'}`}
                        >
                          <span className={`w-11 h-11 shrink-0 flex items-center justify-center transition-colors ${open ? 'text-blue-700' : 'text-blue-500'}`}>
                            <Icon name={b.icon} />
                          </span>
                          <span className="flex-1 pt-2.5">
                            <span className="block text-lg font-medium leading-tight">{b.title}</span>
                            {open && <span className="block mt-2 text-gray-700 leading-relaxed motion-safe:animate-[stepIn_0.35s_ease-out]">{b.desc}</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="bg-yellow-100 rounded-3xl p-5 md:p-8 md:h-[440px] flex flex-col">
                <div key={activeBenefit} className="flex-1 flex items-center justify-center motion-safe:animate-[stepIn_0.35s_ease-out]" aria-hidden="true">
                  <BenefitPreview step={activeBenefit} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PERSYARATAN */}
        <section id="persyaratan" className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:mt-24 scroll-mt-28" aria-labelledby="judul-syarat">
          <h2 id="judul-syarat" className="font-poppins text-3xl md:text-[2.5rem] font-semibold tracking-tight leading-[1.15]">Yang perlu kamu siapkan</h2>
          <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {REQUIREMENTS.map((req) => (
              <li key={req.title} className="rounded-3xl bg-white border border-gray-200 p-5">
                <span className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center"><Icon name={req.icon} className="w-6 h-6" /></span>
                <p className="mt-4 font-semibold text-gray-900">{req.title}</p>
                <p className="mt-1 text-sm text-gray-500 leading-relaxed">{req.desc}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-gray-500">Dokumen dienkripsi dan hanya dipakai untuk verifikasi.</p>
        </section>

        {/* ALUR — tiap langkah menyala saat digulir melewatinya */}
        <section className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:mt-24" aria-labelledby="judul-alur">
          <div className="rounded-[28px] md:rounded-[36px] bg-white border border-gray-200 p-6 md:p-12 grid md:grid-cols-[1fr_1.4fr] gap-8 md:gap-12">
            <div className="md:sticky md:top-28 self-start">
              <h2 id="judul-alur" className="font-poppins text-3xl md:text-[2.5rem] font-semibold tracking-tight leading-[1.15]">Alurnya</h2>
              <p className="mt-3 text-gray-600 leading-relaxed">Dari pengajuan sampai uang sewa masuk ke rekeningmu.</p>
              <p className="mt-6 text-sm font-semibold text-blue-600" aria-live="polite">{Math.min(reached, UPGRADE_STEPS.length)} / {UPGRADE_STEPS.length} langkah</p>
            </div>

            <ol ref={flowRef} className="relative">
              {/* Garis dasar + garis progres */}
              <span className="absolute left-[21px] top-3 bottom-3 w-1 rounded-full bg-blue-100" aria-hidden="true" />
              <span
                className="absolute left-[21px] top-3 w-1 rounded-full bg-blue-600 transition-[height] duration-500 ease-out motion-reduce:transition-none"
                style={{ height: `calc((100% - 1.5rem) * ${Math.max(reached - 1, 0) / (UPGRADE_STEPS.length - 1)})` }}
                aria-hidden="true"
              />
              {UPGRADE_STEPS.map((step, i) => {
                const on = i < reached;
                return (
                  <li key={step} data-step className="relative flex gap-5 pb-14 last:pb-0">
                    <span className={`relative z-10 w-11 h-11 shrink-0 rounded-full flex items-center justify-center font-bold transition-colors duration-300 ${on ? 'bg-blue-600 text-white' : 'bg-white border-2 border-blue-100 text-gray-400'}`}>
                      {i + 1}
                    </span>
                    <div className={`pt-2 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${on ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-1'}`}>
                      <p className="text-xs font-semibold text-blue-600">Langkah {i + 1}</p>
                      <p className="mt-1 text-lg text-gray-900 leading-relaxed">{step}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* AJAKAN PENUTUP */}
        <section className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-20 md:mt-24">
          <div className="rounded-[28px] md:rounded-[36px] bg-blue-700 text-white px-6 py-10 md:px-12 md:py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-poppins text-2xl md:text-3xl font-semibold tracking-tight">Siap mulai menyewakan kos?</h2>
              <p className="mt-2 text-blue-100">{role === 'pemilik' ? 'Akunmu sudah Pemilik Kos. Lanjutkan ke Dashboard pengelola.' : 'Prosesnya singkat, verifikasi paling lama 1×24 jam.'}</p>
            </div>
            <div className="shrink-0">{ctaButton(true)}</div>
          </div>
        </section>
      </main>

      <HomeFooter onNavigate={onNavigate} />

      <style>{'@keyframes stepIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }'}</style>
    </div>
  );
}
