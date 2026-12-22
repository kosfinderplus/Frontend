/** Footer gelap ala Beranda, dipakai di Beranda dan halaman Kelola kos. */
export default function HomeFooter({ onNavigate }) {
  return (
    <footer className="mx-3 md:mx-5 mb-3 md:mb-5 rounded-[28px] md:rounded-[36px] bg-gray-900 text-white px-6 py-10 md:px-12">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-lg font-semibold">KosFinder<span className="text-yellow-400">+</span></p>
          <p className="mt-1 text-sm text-white/70">Platform pencarian kos untuk mahasiswa.</p>
        </div>
        <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-2 gap-y-1 text-sm text-white/80">
          {[
            { label: 'Tentang Kami', key: 'tentang' },
            { label: 'Kebijakan Privasi', key: 'kebijakan' },
            { label: 'Kredit & Atribut', key: 'kredit' },
            { label: 'Bantuan', key: 'bantuan' },
          ].map((l) => (
            <button key={l.key} onClick={() => onNavigate(l.key)} className="min-h-11 px-3 rounded-full hover:bg-white/10 hover:text-white transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white">
              {l.label}
            </button>
          ))}
        </nav>
      </div>
      <p className="max-w-6xl mx-auto mt-8 pt-6 border-t border-white/10 text-xs text-white/60">© {new Date().getFullYear()} KosFinder+</p>
    </footer>
  );
}
