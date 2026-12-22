import LogoKosfinder from '../assets/Logo-Kosfinder.svg';

// Tata letak bersama halaman Masuk & Daftar: foto kamar di kiri, form di kanan (layar lebar).
const PHOTO = 'https://images.unsplash.com/photo-1781249144056-ec397e444dfa?w=1400&q=75&auto=format&fit=crop';

export const authInput = 'w-full h-12 rounded-full bg-white border border-blue-100 px-5 text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20';
export const authLabel = 'block text-sm font-medium text-gray-800 mb-1.5 pl-1';
export const authPrimaryBtn = 'w-full h-12 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

export function Spinner() {
  return (
    <svg className="animate-spin motion-reduce:animate-none h-5 w-5" fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export function AuthError({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-5 rounded-2xl bg-red-100 px-4 py-3 text-sm font-medium text-red-700">
      {message}
    </div>
  );
}

export default function AuthLayout({ title, subtitle, onBack, onLogo, children, top }) {
  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="lg:order-2 flex flex-col px-5 py-5 md:px-10">
        <div className="flex items-center">
          <button type="button" onClick={onLogo} className="rounded-lg cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
            <img src={LogoKosfinder} alt="KosFinder+ — ke beranda" className="h-8 md:h-9 w-auto" />
          </button>
        </div>

        <main className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-md">
            <button
              type="button"
              onClick={onBack}
              className="-ml-3 mb-6 min-h-11 px-3 rounded-full text-sm font-medium text-gray-700 hover:bg-white transition-colors flex items-center gap-2 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              Kembali
            </button>
            {top}
            <h1 className="font-poppins text-3xl md:text-4xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-2 text-gray-700 leading-relaxed">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </main>
      </div>

      <aside className="hidden lg:block lg:order-1 p-4 pr-0">
        <div className="relative h-full min-h-[600px] rounded-[36px] overflow-hidden">
          <img src={PHOTO} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/75 via-gray-900/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-10 text-white">
            <p className="font-poppins text-3xl font-semibold leading-tight max-w-md">Cek kamarnya dari sini dulu. Kalau cocok, tinggal pesan.</p>
            <p className="mt-6 text-xs text-white/80">Foto: Irena Oze / Unsplash</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
