import { useEffect, useMemo, useRef, useState } from 'react';
import SiteHeader from '../components/SiteHeader';
import LogoLoader from '../components/LogoLoader';
import { chatApi, notifyChat } from '../lib/chatApi';
import { formatRupiah } from '../lib/cartApi';

const PLACEHOLDER_IMG = 'https://placehold.co/600x400?text=KosFinder';
const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1';

const SUPPORT_LABEL = 'Pertanyaan ke KosFinder+'; // chat tanpa kos, dari kotak tanya di Home

const myId = () => { try { return JSON.parse(localStorage.getItem('user'))?.user_id; } catch { return null; } };
const time = (iso) => new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const day = (iso) => new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const listTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString() ? time(iso) : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

function Avatar({ person, size = 'w-11 h-11' }) {
  return (
    <span className={`${size} shrink-0 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center overflow-hidden`}>
      {person?.avatar_url ? <img src={person.avatar_url} alt="" className="w-full h-full object-cover" /> : (person?.user_name || '?').charAt(0).toUpperCase()}
    </span>
  );
}

/**
 * Halaman chat: daftar percakapan (kiri), isi chat (tengah),
 * info kos yang ditanyakan + profil lawan bicara (kanan, layar lebar).
 */
export default function Chat({ initialChatId = null, onNavigate }) {
  const me = useMemo(myId, []);
  const [chats, setChats] = useState(null);
  const [listError, setListError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(initialChatId);
  const [detail, setDetail] = useState(null); // { kos, partner }
  const [messages, setMessages] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const bottomRef = useRef(null);
  const lastIdRef = useRef(0);

  // Daftar percakapan; di layar lebar langsung buka yang teratas
  useEffect(() => {
    let alive = true;
    const load = (first) => chatApi.list()
      .then((r) => {
        if (!alive) return;
        setChats(r.data);
        setListError('');
        if (first && r.data.length && window.matchMedia('(min-width: 768px)').matches) {
          setSelectedId((cur) => cur || r.data[0].chat_id);
        }
      })
      .catch((e) => { if (alive) setListError(e.message); });
    load(true);
    const timer = setInterval(() => load(false), 10000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  // Isi percakapan + polling pesan baru
  useEffect(() => {
    if (!selectedId) return;
    let alive = true;
    lastIdRef.current = 0;
    setDetail(null);
    setMessages([]);
    setSendError('');
    setLoadingChat(true);

    const append = (list) => {
      if (!list.length) return;
      lastIdRef.current = list[list.length - 1].id;
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...list.filter((m) => !seen.has(m.id))];
      });
      // Pesan yang baru terbuka sudah dibaca: nolkan badge-nya
      setChats((prev) => prev?.map((c) => (c.chat_id === selectedId ? { ...c, unread: 0 } : c)));
      notifyChat();
    };

    chatApi.show(selectedId)
      .then((d) => { if (!alive) return; setDetail({ kos: d.kos, partner: d.partner }); append(d.messages); })
      .catch((e) => { if (alive) setDetail({ error: e.message }); })
      .finally(() => { if (alive) setLoadingChat(false); });

    // shortcut: polling 4 detik, ganti ke websocket kalau pengguna aktif sudah banyak
    const timer = setInterval(() => {
      chatApi.show(selectedId, lastIdRef.current).then((d) => { if (alive) append(d.messages); }).catch(() => {});
    }, 4000);
    return () => { alive = false; clearInterval(timer); };
  }, [selectedId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ block: 'end' }); }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError('');
    try {
      const msg = await chatApi.send(selectedId, body);
      setDraft('');
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      lastIdRef.current = Math.max(lastIdRef.current, msg.id);
      setChats((prev) => {
        const cur = prev?.find((c) => c.chat_id === selectedId);
        if (!cur) return prev;
        return [{ ...cur, last_message: msg }, ...prev.filter((c) => c !== cur)];
      });
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  };

  const filtered = (chats || []).filter((c) => {
    const q = query.trim().toLowerCase();
    return !q || c.partner.user_name.toLowerCase().includes(q) || (c.kos.kos_name || SUPPORT_LABEL).toLowerCase().includes(q);
  });
  const { kos, partner } = detail || {};
  const partnerRole = { pemilik: 'Pemilik kos', admin: 'Admin KosFinder+' }[partner?.role] || 'Pencari kos';

  return (
    <div className="h-dvh bg-blue-50 font-jakarta text-gray-900 flex flex-col overflow-hidden">
      <SiteHeader active="chat" onNavigate={onNavigate} />

      <main className="flex-1 min-h-0 w-full max-w-7xl mx-auto px-3 md:px-8 mt-4 md:mt-6 mb-3 md:mb-6 flex flex-col">
        <h1 className="sr-only">Chat</h1>
        <div className="flex-1 min-h-0 bg-white rounded-[28px] border border-gray-200 overflow-hidden grid grid-rows-[minmax(0,1fr)] md:grid-cols-[300px_1fr] lg:grid-cols-[300px_1fr_300px]">

          {/* ── Daftar percakapan ── */}
          <section aria-label="Daftar chat" className={`flex-col min-h-0 border-r border-gray-100 ${selectedId ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-4 border-b border-gray-100">
              <p className="font-poppins text-lg font-bold mb-3">Chat</p>
              <label className="relative block">
                <span className="sr-only">Cari chat</span>
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama atau kos" className={`w-full min-h-11 pl-10 pr-4 rounded-full bg-blue-50 text-sm placeholder:text-gray-400 ${ring}`} />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto">
              {chats === null && !listError && <LogoLoader label="Memuat chat..." className="py-16" />}
              {listError && <p className="p-6 text-sm text-red-600">{listError}</p>}
              {chats?.length === 0 && (
                <div className="p-6 text-center">
                  <p className="text-sm font-semibold text-gray-700">Belum ada chat</p>
                  <p className="mt-1 text-xs text-gray-500">Buka halaman kos lalu tekan “Chat pemilik” untuk mulai bertanya.</p>
                  <button type="button" onClick={() => onNavigate('search')} className={`mt-4 min-h-11 px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer ${ring}`}>Cari kos</button>
                </div>
              )}
              <ul className="p-2 space-y-1">
                {filtered.map((c) => {
                  const on = c.chat_id === selectedId;
                  return (
                    <li key={c.chat_id}>
                      <button type="button" onClick={() => setSelectedId(c.chat_id)} aria-current={on ? 'true' : undefined}
                        className={`w-full flex items-center gap-3 px-3 py-3 text-left rounded-2xl transition-colors cursor-pointer ${on ? 'bg-amber-50 ring-1 ring-amber-300' : 'hover:bg-gray-50'} ${ring}`}>
                        <Avatar person={c.partner} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-semibold truncate">{c.partner.user_name}</span>
                            <span className="text-[11px] text-gray-400 shrink-0">{listTime(c.last_message?.created_at)}</span>
                          </span>
                          <span className="block text-xs text-blue-700 truncate">{c.kos.kos_name || SUPPORT_LABEL}</span>
                          <span className="flex items-center justify-between gap-2">
                            <span className={`text-xs truncate ${c.unread ? 'text-gray-900 font-semibold' : 'text-gray-500'}`}>
                              {c.last_message ? `${c.last_message.sender_id === me ? 'Kamu: ' : ''}${c.last_message.body}` : 'Belum ada pesan'}
                            </span>
                            {c.unread > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-gray-900 text-[10px] font-bold flex items-center justify-center shrink-0">{c.unread}</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {/* ── Isi percakapan ── */}
          <section aria-label="Percakapan" className={`flex-col min-h-0 bg-gray-50/60 ${selectedId ? 'flex' : 'hidden md:flex'}`}>
            {!selectedId ? (
              <div className="flex-1 flex items-center justify-center p-6 text-center text-sm text-gray-500">Pilih chat untuk mulai membaca pesan.</div>
            ) : (
              <>
                <header className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100">
                  <button type="button" onClick={() => setSelectedId(null)} aria-label="Kembali ke daftar chat" className={`md:hidden w-10 h-10 -ml-1 rounded-full flex items-center justify-center hover:bg-blue-50 cursor-pointer ${ring}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                  </button>
                  {partner && <Avatar person={partner} size="w-10 h-10" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{partner?.user_name || '...'}</p>
                    {partner && !kos && <p className="text-xs text-blue-700 truncate">{SUPPORT_LABEL}</p>}
                    {kos && (
                      <button type="button" onClick={() => onNavigate(`detail-${kos.kos_id}`)} className={`block max-w-full text-xs text-blue-700 hover:underline truncate cursor-pointer rounded ${ring}`}>
                        {kos.kos_name}
                      </button>
                    )}
                  </div>
                </header>

                <div className="flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
                  {loadingChat && <LogoLoader label="Memuat pesan..." className="py-16" />}
                  {detail?.error && <p className="text-sm text-red-600 text-center">{detail.error}</p>}
                  {!loadingChat && detail && !detail.error && messages.length === 0 && (
                    <p className="text-center text-sm text-gray-500 py-10">Belum ada pesan. Tanyakan soal kamar, harga, atau aturan kos ke {partnerRole.toLowerCase()}.</p>
                  )}
                  <ol className="flex flex-col gap-2">
                    {messages.map((m, i) => {
                      const mine = m.sender_id === me;
                      const newDay = i === 0 || new Date(m.created_at).toDateString() !== new Date(messages[i - 1].created_at).toDateString();
                      return (
                        <li key={m.id} className="flex flex-col">
                          {newDay && <span className="self-center my-3 px-3 py-1 rounded-full bg-white border border-gray-100 text-[11px] text-gray-500">{day(m.created_at)}</span>}
                          <div className={`max-w-[80%] md:max-w-[70%] px-4 py-2.5 rounded-3xl text-sm whitespace-pre-wrap break-words ${mine ? 'self-end bg-blue-600 text-white rounded-br-lg' : 'self-start bg-amber-100 text-gray-900 rounded-bl-lg'}`}>
                            {m.body}
                          </div>
                          <span className={`mt-1 text-[11px] text-gray-400 ${mine ? 'self-end' : 'self-start'}`}>{time(m.created_at)}</span>
                        </li>
                      );
                    })}
                  </ol>
                  <div ref={bottomRef} />
                </div>

                <form onSubmit={send} className="p-3 md:p-4 bg-white border-t border-gray-100">
                  {sendError && <p role="alert" className="mb-2 text-xs text-red-600">{sendError}</p>}
                  <div className="flex items-end gap-2">
                    <label className="flex-1">
                      <span className="sr-only">Tulis pesan</span>
                      <textarea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e); }}
                        rows={1}
                        maxLength={2000}
                        placeholder="Tulis pesan..."
                        disabled={!detail || !!detail.error}
                        className={`w-full max-h-32 min-h-11 px-4 py-3 rounded-3xl bg-blue-50 text-sm resize-none placeholder:text-gray-400 ${ring}`}
                      />
                    </label>
                    <button type="submit" disabled={sending || !draft.trim()} aria-label="Kirim pesan" className={`w-11 h-11 shrink-0 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${ring}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>

          {/* ── Info kos + profil lawan bicara ── */}
          <aside aria-label="Info kos dan profil" className="hidden lg:flex flex-col min-h-0 overflow-y-auto border-l border-gray-100 p-5 gap-6">
            {!kos ? (
              <p className="text-sm text-gray-500">{!selectedId ? 'Info kos akan tampil di sini.' : partner ? 'Pertanyaan umum, tidak terkait kos tertentu.' : ''}</p>
            ) : (
              <>
                <section>
                  <h2 className="text-xs font-bold uppercase tracking-wide text-gray-700 mb-3">Kos yang ditanyakan</h2>
                  <img src={kos.image_url || PLACEHOLDER_IMG} alt="" className="w-full aspect-[4/3] object-cover rounded-2xl bg-amber-100" />
                  <p className="mt-3 font-poppins font-bold leading-snug">{kos.kos_name}</p>
                  <p className="text-xs text-gray-500">{kos.address}, {kos.city}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-2xl bg-amber-50 p-3"><dt className="text-gray-500">Harga mulai</dt><dd className="font-semibold">{formatRupiah(kos.price)}<span className="font-normal text-gray-500">/bln</span></dd></div>
                    <div className="rounded-2xl bg-amber-50 p-3"><dt className="text-gray-500">Tipe</dt><dd className="font-semibold">{kos.gender_type}</dd></div>
                    <div className="col-span-2 rounded-2xl bg-amber-50 p-3 flex items-center justify-between">
                      <dt className="text-gray-500">Kamar tersedia</dt>
                      <dd className={`font-semibold ${kos.available_unit > 0 && kos.status === 'aktif' ? 'text-green-700' : 'text-red-600'}`}>
                        {kos.status !== 'aktif' ? 'Tidak aktif' : kos.available_unit > 0 ? `${kos.available_unit} kamar` : 'Penuh'}
                      </dd>
                    </div>
                  </dl>
                  {kos.description && <p className="mt-3 text-xs text-gray-600 leading-relaxed line-clamp-5">{kos.description}</p>}
                  <button type="button" onClick={() => onNavigate(`detail-${kos.kos_id}`)} className={`mt-4 w-full min-h-11 rounded-full border border-gray-300 hover:border-blue-600 hover:text-blue-700 text-sm font-semibold transition-colors cursor-pointer ${ring}`}>
                    Lihat detail kos
                  </button>
                </section>

                <section className="border-t border-gray-100 pt-5">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-gray-700 mb-3">{partnerRole}</h2>
                  <div className="flex items-center gap-3">
                    <Avatar person={partner} size="w-14 h-14" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{partner.user_name}</p>
                      {partner.is_verified && (
                        <p className="inline-flex items-center gap-1 text-xs text-green-700">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
                          Terverifikasi
                        </p>
                      )}
                    </div>
                  </div>
                  <dl className="mt-4 space-y-2 text-xs">
                    {partner.joined_at && <div className="flex justify-between gap-2"><dt className="text-gray-500">Bergabung</dt><dd className="font-medium">{new Date(partner.joined_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</dd></div>}
                    {partner.kos_count !== null && <div className="flex justify-between gap-2"><dt className="text-gray-500">Jumlah kos</dt><dd className="font-medium">{partner.kos_count}</dd></div>}
                  </dl>
                </section>
              </>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
