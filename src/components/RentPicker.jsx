import RequiredMark from './RequiredMark';
import { todayISO, CART_MIN_MONTHS, CART_MAX_MONTHS, MAX_START_DAYS } from '../lib/cartApi';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

/**
 * Pilihan mulai sewa (hari ini s.d. MAX_START_DAYS hari lagi, aturan backend) + stepper lama sewa.
 * Dipakai di modal Tambah ke Keranjang dan Ubah sewa di Keranjang.
 */
export default function RentPicker({ startDate, onStartDate, duration, onDuration, idPrefix = 'sewa' }) {
  const startOptions = Array.from({ length: MAX_START_DAYS + 1 }, (_, i) => {
    const iso = todayISO(i);
    const d = new Date(`${iso}T00:00:00`);
    return {
      iso,
      top: i === 0 ? 'Hari ini' : i === 1 ? 'Besok' : d.toLocaleDateString('id-ID', { weekday: 'short' }),
      bottom: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
    };
  });
  const stepBtn = `w-11 h-11 rounded-full border border-gray-200 text-gray-700 flex items-center justify-center hover:border-blue-600 hover:text-blue-700 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-gray-700 ${ring}`;

  return (
    <>
      <fieldset>
        <legend className="text-sm font-semibold text-gray-900 mb-2">Mulai sewa<RequiredMark /></legend>
        <div className="grid grid-cols-4 gap-2">
          {startOptions.map((opt) => {
            const on = opt.iso === startDate;
            return (
              <label key={opt.iso} className={`relative flex flex-col items-center justify-center min-h-14 rounded-2xl border text-center cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 has-[:focus-visible]:ring-offset-2 ${on ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-700 hover:border-gray-300'}`}>
                <input type="radio" name={`${idPrefix}-mulai`} value={opt.iso} checked={on} onChange={() => onStartDate(opt.iso)} className="sr-only" />
                <span className="text-xs">{opt.top}</span>
                <span className="text-sm font-semibold">{opt.bottom}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <p id={`${idPrefix}-label-durasi`} className="text-sm font-semibold text-gray-900 mb-2">Lama sewa<RequiredMark /></p>
        <div className="flex items-center justify-between rounded-2xl border border-gray-200 p-1.5 pl-4">
          <span className="text-sm text-gray-500">{CART_MIN_MONTHS}–{CART_MAX_MONTHS} bulan</span>
          <div className="flex items-center gap-3" role="group" aria-labelledby={`${idPrefix}-label-durasi`}>
            <button type="button" onClick={() => onDuration(Math.max(CART_MIN_MONTHS, duration - 1))} disabled={duration <= CART_MIN_MONTHS} aria-label="Kurangi satu bulan" className={stepBtn}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
            </button>
            <span className="w-16 text-center font-semibold tabular-nums" aria-live="polite">{duration} bulan</span>
            <button type="button" onClick={() => onDuration(Math.min(CART_MAX_MONTHS, duration + 1))} disabled={duration >= CART_MAX_MONTHS} aria-label="Tambah satu bulan" className={stepBtn}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
