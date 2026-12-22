import { useRef, useState } from 'react';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

/**
 * Slider foto: geser (swipe/scroll-snap), tombol panah, penghitung, dan thumbnail.
 * Klik foto memanggil onOpen(index) untuk membuka lightbox.
 */
export default function GallerySlider({ images, alt, onOpen }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const last = images.length - 1;

  const goTo = (i) => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.max(0, Math.min(last, i));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: next * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  };

  const onScroll = (e) => {
    const { scrollLeft, clientWidth } = e.currentTarget;
    setIndex(Math.round(scrollLeft / clientWidth));
  };

  const arrow = (dir) => (
    <button
      type="button"
      onClick={() => goTo(index + dir)}
      disabled={dir < 0 ? index === 0 : index === last}
      aria-label={dir < 0 ? 'Foto sebelumnya' : 'Foto berikutnya'}
      className={`absolute top-1/2 -translate-y-1/2 ${dir < 0 ? 'left-3' : 'right-3'} w-11 h-11 rounded-full bg-white/90 backdrop-blur shadow-md text-gray-900 flex items-center justify-center hover:bg-white transition disabled:opacity-0 disabled:pointer-events-none cursor-pointer ${ring}`}
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d={dir < 0 ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  );

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Foto kos" className={images.length > 1 ? 'lg:grid lg:grid-cols-[150px_minmax(0,1fr)] lg:gap-3' : ''}>
      <div className="relative rounded-[28px] overflow-hidden bg-blue-100">
        <div
          ref={trackRef}
          onScroll={onScroll}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
          }}
          tabIndex={0}
          aria-label="Geser untuk melihat foto lain"
          className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden h-64 md:h-[460px] outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue-600"
        >
          {images.map((src, i) => (
            <button
              type="button"
              key={`${src}-${i}`}
              onClick={() => onOpen(i)}
              tabIndex={-1}
              aria-label={`Perbesar foto ${i + 1}`}
              className="w-full h-full shrink-0 snap-center cursor-zoom-in"
            >
              <img
                src={src}
                alt={i === 0 ? alt : `${alt}, foto ${i + 1}`}
                loading={i === 0 ? 'eager' : 'lazy'}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>

        {images.length > 1 && (
          <>
            {arrow(-1)}
            {arrow(1)}
          </>
        )}
        <span className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-semibold px-3 py-1.5 rounded-full" aria-live="polite">
          {index + 1} / {images.length}
        </span>
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin] lg:order-first lg:mt-0 lg:pb-0 lg:pr-1 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:h-[460px]">
          {images.map((src, i) => (
            <button
              type="button"
              key={`thumb-${src}-${i}`}
              onClick={() => goTo(i)}
              aria-label={`Tampilkan foto ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className={`shrink-0 w-20 h-14 md:w-24 md:h-16 lg:w-full lg:h-[107px] rounded-xl lg:rounded-2xl overflow-hidden border-2 transition cursor-pointer ${i === index ? 'border-blue-600' : 'border-transparent opacity-70 hover:opacity-100'} ${ring}`}
            >
              <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
