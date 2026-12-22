export const POPUP_EVENT = 'kosfinder:popup';

/** Pengganti alert(): tidak memblokir, jadi aman dipanggil tepat sebelum pindah halaman. Ditampilkan oleh components/Popup. */
export function showPopup(title, message, type = 'success') {
  window.dispatchEvent(new CustomEvent(POPUP_EVENT, { detail: { title, message, type } }));
}
