// ─── API checkout, pesanan, voucher, dan laporan ─────────────────────────────
import { request, notifyChanged } from './cartApi';

const id = encodeURIComponent;

export const orderApi = {
  vouchers: (cartItemId) => request(`/vouchers?cart_item_id=${id(cartItemId)}`).then((r) => r.data),

  checkVoucher: (cartItemId, code) =>
    request('/vouchers/check', { method: 'POST', body: { cart_item_id: cartItemId, code } }).then((r) => r.data),

  async checkout({ cartItemId, voucherCode }) {
    const res = await request('/checkout', {
      method: 'POST',
      body: { cart_item_id: cartItemId, voucher_code: voucherCode },
    });
    notifyChanged();
    return res.data;
  },

  list: () => request('/orders').then((r) => r.data),
  claimPayment: (orderId, proof) => {
    const body = new FormData();
    body.append('proof', proof);
    return request(`/orders/${id(orderId)}/claim-payment`, { method: 'POST', body });
  },
  cancel: (orderId, reason) => request(`/orders/${id(orderId)}/cancel`, { method: 'POST', body: { reason } }),
};

export const manageApi = {
  orders: (params) => request(`/manage/orders?${new URLSearchParams(params)}`),
  update: (orderId, action, note) =>
    request(`/manage/orders/${id(orderId)}`, { method: 'PATCH', body: { action, note } }).then((r) => r.data),
  report: (params) => request(`/manage/report?${new URLSearchParams(params)}`).then((r) => r.data),
  vouchers: () => request('/admin/vouchers').then((r) => r.data),
  createVoucher: (body) => request('/admin/vouchers', { method: 'POST', body }).then((r) => r.data),
  toggleVoucher: (code, isActive) =>
    request(`/admin/vouchers/${id(code)}`, { method: 'PATCH', body: { is_active: isActive } }).then((r) => r.data),
  payouts: () => request('/admin/payouts').then((r) => r.data),
  payout: (ownerId, orderIds, payoutRef, proof) => {
    const body = new FormData();
    body.append('owner_id', ownerId);
    orderIds.forEach((o) => body.append('order_ids[]', o));
    body.append('payout_ref', payoutRef);
    body.append('proof', proof);
    return request('/admin/payouts', { method: 'POST', body });
  },
};

export const ORDER_STATUS = {
  pending:          { label: 'Menunggu pembayaran', style: 'bg-amber-100 text-amber-800' },
  paid:             { label: 'Dibayar',             style: 'bg-blue-100 text-blue-700' },
  confirmed:        { label: 'Dikonfirmasi',        style: 'bg-indigo-100 text-indigo-700' },
  checked_in:       { label: 'Check-in',            style: 'bg-green-100 text-green-700' },
  completed:        { label: 'Selesai',             style: 'bg-gray-200 text-gray-700' },
  cancelled:        { label: 'Dibatalkan',          style: 'bg-red-100 text-red-700' },
  expired:          { label: 'Kedaluwarsa',         style: 'bg-red-100 text-red-700' },
  refund_requested: { label: 'Refund diproses',     style: 'bg-purple-100 text-purple-700' },
  refunded:         { label: 'Dana dikembalikan',   style: 'bg-gray-200 text-gray-700' },
};

/** Pembeli sudah melapor membayar QRIS, admin belum memeriksanya. */
export const isVerifying = (order) => !!order.payment_claimed_at && !order.paid_at;

export const statusLabel = (order) => {
  if (isVerifying(order)) return 'Menunggu verifikasi';
  // Pesanan lama yang bayar di tempat dan masih "pending" menunggu konfirmasi, bukan pembayaran
  if (order.status === 'pending' && order.payment_method === 'onsite') return 'Menunggu konfirmasi';
  return ORDER_STATUS[order.status]?.label ?? order.status;
};

export const paymentLabel = (order) =>
  order.payment_method === 'onsite'
    ? 'Bayar di tempat'
    : order.payment_type === 'voucher' ? 'Lunas dengan voucher' : 'QRIS';

export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
