const STAR = 'M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z';
const LABELS = ['Pilih bintang', 'Sangat buruk', 'Kurang', 'Cukup', 'Bagus', 'Sangat bagus'];

function Stars({ className, size }) {
  return (
    <span className={`flex gap-0.5 ${className}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} className={`${size} shrink-0`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d={STAR} /></svg>
      ))}
    </span>
  );
}

/** Bintang untuk dibaca; 4,3 tampil sebagai 4 bintang lebih sedikit. */
export default function StarRating({ value, size = 'w-4 h-4' }) {
  return (
    <span role="img" aria-label={`${value} dari 5 bintang`} className="relative inline-flex">
      <Stars className="text-gray-200" size={size} />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>
        <Stars className="text-orange-400" size={size} />
      </span>
    </span>
  );
}

/** Bintang untuk dipilih. Memakai radio asli, jadi bisa dipakai lewat keyboard. */
export function StarInput({ value, onChange }) {
  return (
    <fieldset className="flex items-center gap-1 mb-3">
      <legend className="sr-only">Bintang</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="relative cursor-pointer rounded focus-within:ring-2 focus-within:ring-blue-500">
          <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={`${n} bintang, ${LABELS[n]}`} />
          <svg className={`w-8 h-8 transition-colors ${n <= value ? 'text-orange-400' : 'text-gray-200 hover:text-orange-200'}`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d={STAR} /></svg>
        </label>
      ))}
      <span className="text-sm text-gray-600 ml-2">{LABELS[value]}</span>
    </fieldset>
  );
}
