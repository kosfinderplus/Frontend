// ─── API keranjang booking (/api/cart) ───────────────────────────────────────
// Satu tempat untuk semua pemanggilan keranjang: token, header, dan pesan error
// diseragamkan di sini, sehingga komponen cukup memanggil cartApi.add(...) dst.

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// Event global supaya badge keranjang di header ikut diperbarui
// setiap kali isi keranjang berubah dari halaman mana pun.
export const CART_CHANGED_EVENT = 'kosfinder:cart-changed';

export const CART_MIN_MONTHS = 1;
export const CART_MAX_MONTHS = 12;
export const SERVICE_FEE = 4500; // sama dengan Order::SERVICE_FEE di backend
export const MAX_START_DAYS = 3; // sama dengan Order::MAX_START_DAYS di backend

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/** `guest: true` untuk data publik yang boleh dibuka tanpa login. */
export async function request(path, { method = 'GET', body, guest = false } = {}) {
  const token = localStorage.getItem('token');
  const isForm = body instanceof FormData;
  if (!token && !guest) throw new ApiError('Silakan masuk terlebih dahulu.', 401);

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 0);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const fallback = {
      401: 'Sesi login sudah habis. Silakan masuk kembali.',
      404: 'Data tidak ditemukan.',
      422: 'Data yang dikirim tidak valid.',
    }[res.status] || 'Terjadi kesalahan pada server. Coba lagi nanti.';
    // Ambil pesan validasi pertama agar mudah ditampilkan ke pengguna
    const firstError = Object.values(data.errors || {})[0]?.[0];
    throw new ApiError(firstError || data.message || fallback, res.status, data.errors || {});
  }

  return data;
}

export function notifyChanged(summary) {
  window.dispatchEvent(new CustomEvent(CART_CHANGED_EVENT, { detail: summary }));
}

export const cartApi = {
  /** GET /cart → { items, summary } */
  async get() {
    const res = await request('/cart');
    return res.data;
  },

  /** POST /cart → item (201 baru / 200 diperbarui) */
  async add({ kosId, roomTypeId, durationMonths, startDate, price }) {
    const res = await request('/cart', {
      method: 'POST',
      body: { kos_id: kosId, room_type_id: roomTypeId, duration_months: durationMonths, start_date: startDate, agreed_price: price },
    });
    notifyChanged();
    return { item: res.data, message: res.message };
  },

  /** PATCH /cart/{id} → item */
  async update(id, { durationMonths, startDate, agreedPrice }) {
    const body = {};
    if (durationMonths !== undefined) body.duration_months = durationMonths;
    if (startDate !== undefined) body.start_date = startDate;
    if (agreedPrice !== undefined) body.agreed_price = agreedPrice;
    const res = await request(`/cart/${encodeURIComponent(id)}`, { method: 'PATCH', body });
    notifyChanged();
    return res.data;
  },

  /** DELETE /cart/{id} → { items, summary } */
  async remove(id) {
    const res = await request(`/cart/${encodeURIComponent(id)}`, { method: 'DELETE' });
    notifyChanged(res.data.summary);
    return res.data;
  },

  /** DELETE /cart → { items, summary } */
  async clear() {
    const res = await request('/cart', { method: 'DELETE' });
    notifyChanged(res.data.summary);
    return res.data;
  },
};

// ─── Helper format ───────────────────────────────────────────────────────────

export const formatRupiah = (value) => `Rp ${Number(value || 0).toLocaleString('id-ID')}`;

/** Tanggal lokal hari ini (atau sekian hari lagi) dalam format YYYY-MM-DD, untuk input type="date". */
export function todayISO(plusDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + plusDays);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Tanggal mulai harus hari ini sampai MAX_START_DAYS hari ke depan. */
export const isStartDateOk = (iso) => iso >= todayISO() && iso <= todayISO(MAX_START_DAYS);

/** "2026-12-11" → "11 Des 2026" */
export function formatDate(iso) {
  if (!iso) return '-';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Tanggal selesai sewa: mulai + N bulan, tanpa meluber ke bulan berikutnya
 * (31 Jan + 1 bulan = 28/29 Feb). Sama dengan perhitungan backend.
 */
export function addMonthsISO(iso, months) {
  const [y, m, d] = iso.split('-').map(Number);
  const lastDay = new Date(y, m - 1 + months + 1, 0).getDate();
  const end = new Date(y, m - 1 + months, Math.min(d, lastDay));
  const pad = (n) => String(n).padStart(2, '0');
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
}
