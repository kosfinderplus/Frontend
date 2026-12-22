// ─── API chat pencari ↔ pemilik kos (/api/chats) ─────────────────────────────
import { request } from './cartApi';

// Badge chat di header ikut diperbarui saat pesan dibaca/dikirim
export const CHAT_CHANGED_EVENT = 'kosfinder:chat-changed';
export const notifyChat = () => window.dispatchEvent(new Event(CHAT_CHANGED_EVENT));

const id = encodeURIComponent;

export const chatApi = {
  /** → { data: [...percakapan], unread_total } */
  list: () => request('/chats'),
  /** Buka/buat percakapan untuk kos ini → chat_id */
  start: (kosId) => request('/chats', { method: 'POST', body: { kos_id: kosId } }).then((r) => r.data.chat_id),
  /** Pertanyaan umum ke KosFinder+ (email + chat admin) → chat_id */
  ask: (body) => request('/questions', { method: 'POST', body: { body } }).then((r) => r.data.chat_id),
  /** Detail + pesan setelah id `after` (polling) */
  show: (chatId, after = 0) => request(`/chats/${id(chatId)}?after=${after}`).then((r) => r.data),
  send: (chatId, body) => request(`/chats/${id(chatId)}/messages`, { method: 'POST', body: { body } }).then((r) => r.data),
};
