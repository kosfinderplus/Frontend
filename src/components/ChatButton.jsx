import { useEffect, useState } from 'react';
import { chatApi, CHAT_CHANGED_EVENT } from '../lib/chatApi';

/** Ikon chat + jumlah pesan belum dibaca, untuk header (sebelah ikon keranjang). */
export default function ChatButton({ onClick, active = false }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => chatApi.list()
      .then((r) => { if (!cancelled) setUnread(r.unread_total || 0); })
      .catch(() => { /* badge bukan hal kritis */ });

    refresh();
    // shortcut: polling 30 detik, ganti ke websocket (Reverb/Pusher) kalau butuh realtime
    const timer = setInterval(refresh, 30000);
    window.addEventListener(CHAT_CHANGED_EVENT, refresh);
    return () => { cancelled = true; clearInterval(timer); window.removeEventListener(CHAT_CHANGED_EVENT, refresh); };
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      title="Chat"
      aria-label={`Chat${unread > 0 ? `, ${unread} pesan belum dibaca` : ''}`}
      aria-current={active ? 'page' : undefined}
      className={`relative w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center transition border-2 cursor-pointer ${
        active
          ? 'bg-amber-500 border-amber-500 text-white'
          : 'bg-white border-gray-200 text-gray-600 hover:text-amber-600 hover:border-amber-200'
      }`}
    >
      <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
        {/* Dua gelembung (Lucide messages-square): kotak masuk chat */}
        <path d="M14 9a2 2 0 01-2 2H6l-4 4V4a2 2 0 012-2h8a2 2 0 012 2z" />
        <path d="M18 9h2a2 2 0 012 2v11l-4-4h-6a2 2 0 01-2-2v-1" />
      </svg>
      {unread > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center leading-none bg-red-500 text-white">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  );
}
