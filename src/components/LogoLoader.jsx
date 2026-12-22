import LogoKosfinder from '../assets/Logo-Kosfinder.svg';

// Ikon rumah ada di x=60..150 dari viewBox 445x90 logo; dipotong supaya hanya ikonnya yang tampil
const SIZE = 56;

/**
 * Indikator memuat: ikon rumah KosFinder+ melompat kecil dengan bayangan yang ikut mengecil.
 * Gerakan dimatikan kalau pengguna memilih "kurangi gerakan".
 */
export default function LogoLoader({ label = 'Memuat...', className = 'py-24' }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-4 ${className}`}>
      <div className="relative flex flex-col items-center" aria-hidden="true">
        <div className="kf-hop overflow-hidden" style={{ width: SIZE, height: SIZE }}>
          <img
            src={LogoKosfinder}
            alt=""
            style={{ height: SIZE, width: SIZE * 445 / 90, maxWidth: 'none', marginLeft: -SIZE * 60 / 90 }}
          />
        </div>
        <div className="kf-shadow mt-1.5 h-1.5 w-10 rounded-full bg-blue-900/15" />
      </div>
      <p className="text-sm font-medium text-gray-600">{label}</p>

      <style>{`
        @keyframes kf-hop {
          0%, 100% { transform: translateY(0) scale(1, 1); }
          12%      { transform: translateY(0) scale(1.08, 0.9); }
          45%      { transform: translateY(-18px) scale(0.96, 1.05); }
          75%      { transform: translateY(0) scale(1.05, 0.94); }
          88%      { transform: translateY(0) scale(1, 1); }
        }
        @keyframes kf-shadow {
          0%, 100%, 75% { transform: scaleX(1); opacity: 1; }
          45%           { transform: scaleX(0.55); opacity: 0.5; }
        }
        .kf-hop    { transform-origin: 50% 100%; animation: kf-hop 1.1s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
        .kf-shadow { animation: kf-shadow 1.1s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
        @media (prefers-reduced-motion: reduce) {
          .kf-hop, .kf-shadow { animation: none; }
        }
      `}</style>
    </div>
  );
}
