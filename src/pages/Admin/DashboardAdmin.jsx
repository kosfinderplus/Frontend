import { useState, useEffect, useCallback, useRef } from 'react';
import LogoKosfinder from '../../assets/Logo-Kosfinder.svg';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

// ─── ICONS ───────────────────────────────────────────────────────────────────
const Icon = ({ d, className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const IC = {
  check:   "M20 6L9 17l-5-5",
  x:       "M18 6L6 18M6 6l12 12",
  logout:  ["M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4","M16 17l5-5-5-5","M21 12H9"],
  user:    ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2","M12 11a4 4 0 100-8 4 4 0 000 8z"],
  shield:  ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  eye:     ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z","M12 15a3 3 0 100-6 3 3 0 000 6z"],
  id:      ["M2 3h20v14H2z","M8 21h8","M12 17v4"],
  camera:  ["M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z","M12 17a4 4 0 100-8 4 4 0 000 8z"],
  search:  ["M11 19a8 8 0 100-16 8 8 0 000 16z","M21 21l-4.35-4.35"],
  refresh: ["M23 4v6h-6","M1 20v-6h6","M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  phone:   "M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.8 19.79 19.79 0 01.02 1.18 2 2 0 012 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.11 7.94a16 16 0 006 6l1.21-1.21a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 14.92z",
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z","M12 9v4","M12 17h.01"],
};

// ─── TOAST ───────────────────────────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  const tone = { success: 'bg-green-600', error: 'bg-red-600', info: 'bg-blue-600', warning: 'bg-amber-600' }[type] || 'bg-blue-600';
  return (
    <div role="status" className={`fixed bottom-7 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg max-w-[calc(100vw-2rem)] ${tone}`}>
      <Icon d={type === 'error' ? IC.x : type === 'warning' ? IC.warning : IC.check} className="w-4 h-4 shrink-0" />
      {message}
    </div>
  );
}

// ─── CONFIRM MODAL ───────────────────────────────────────────────────────────
function ConfirmModal({ title, message, confirmLabel, danger, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-gray-900/45 p-5" onClick={onCancel}>
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-[28px] bg-white p-7 shadow-xl">
        <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${danger ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-700'}`}>
          <Icon d={danger ? IC.x : IC.check} className="w-6 h-6" />
        </div>
        <h2 id="confirm-title" className="font-poppins text-lg font-semibold text-gray-900">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{message}</p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancel} className={`h-11 rounded-full border border-blue-100 bg-white text-sm font-semibold text-gray-800 hover:bg-blue-50 transition-colors cursor-pointer ${ring}`}>
            Batal
          </button>
          <button type="button" onClick={onConfirm} className={`h-11 rounded-full text-sm font-semibold text-white transition-colors cursor-pointer ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'} ${ring}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── IMAGE PREVIEW MODAL ─────────────────────────────────────────────────────
function ImageModal({ src, label, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div onClick={onClose} className="fixed inset-0 z-[1000] flex items-center justify-center bg-gray-900/75 p-5">
      <div role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()} className="w-full max-w-xl overflow-hidden rounded-[28px] bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 px-6 py-4">
          <p className="font-semibold text-gray-900 truncate">{label}</p>
          <button type="button" onClick={onClose} aria-label="Tutup" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-blue-50 cursor-pointer ${ring}`}>
            <Icon d={IC.x} className="w-5 h-5" />
          </button>
        </div>
        <div className="flex min-h-[300px] items-center justify-center bg-blue-50 p-4">
          {src
            ? <img src={src} alt={label} className="max-h-[460px] max-w-full rounded-2xl object-contain" />
            : <div className="text-center text-gray-400">
                <Icon d={IC.eye} className="w-9 h-9 mx-auto" />
                <p className="mt-2 text-sm">Gambar tidak tersedia</p>
              </div>
          }
        </div>
      </div>
    </div>
  );
}

// ─── STATUS BADGE ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    pending:  { cls: 'bg-yellow-100 text-yellow-700', label: 'Menunggu review' },
    approved: { cls: 'bg-green-100 text-green-700',   label: 'Diverifikasi' },
    rejected: { cls: 'bg-red-100 text-red-700',       label: 'Ditolak' },
    none:     { cls: 'bg-gray-100 text-gray-600',     label: 'Belum mengajukan' },
  };
  const s = map[status] || map.none;
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

// ─── IMAGE THUMB ─────────────────────────────────────────────────────────────
function ImageThumb({ src, label, icon, onClick }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!src}
      className={`group flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-blue-100 bg-blue-50 text-left transition-colors enabled:hover:border-blue-600 enabled:cursor-pointer ${ring}`}
    >
      <div className="relative flex h-28 items-center justify-center overflow-hidden">
        {src ? (
          <>
            {!loaded && <Icon d={icon} className="w-7 h-7 text-blue-200" />}
            <img src={src} alt={label} onLoad={() => setLoaded(true)} className={`h-full w-full object-cover ${loaded ? 'block' : 'hidden'}`} />
            {loaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/0 text-white opacity-0 transition group-hover:bg-gray-900/30 group-hover:opacity-100">
                <Icon d={IC.eye} className="w-6 h-6" />
              </div>
            )}
          </>
        ) : (
          <div className="text-center text-blue-200">
            <Icon d={icon} className="w-7 h-7 mx-auto" />
            <p className="mt-1 text-xs text-gray-500">Tidak ada foto</p>
          </div>
        )}
      </div>
      <p className="px-3 py-2 text-xs font-semibold text-gray-700">{label}</p>
    </button>
  );
}

// ─── USER CARD ────────────────────────────────────────────────────────────────
function UserCard({ user, onApprove, onReject, onPreviewImage }) {
  const initials = user.user_name ? user.user_name.slice(0, 2).toUpperCase() : '??';
  const isPending = user.verification_status === 'pending';

  return (
    <article className={`flex h-full flex-col rounded-[28px] bg-white p-5 border ${isPending ? 'border-yellow-400' : 'border-blue-100'}`}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-bold text-blue-700">
          {user.avatar_url
            ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" />
            : initials
          }
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-gray-900">{user.user_name}</p>
          <p className="truncate text-sm text-gray-600">{user.email}</p>
        </div>
        <StatusBadge status={user.verification_status || 'none'} />
      </div>

      {/* Info */}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
        {user.phone_whatsapp && (
          <span className="flex items-center gap-1.5"><Icon d={IC.phone} className="w-3.5 h-3.5" /> {user.phone_whatsapp}</span>
        )}
        <span className="flex items-center gap-1.5 capitalize"><Icon d={IC.user} className="w-3.5 h-3.5" /> {user.role || 'pencari'}</span>
        {user.user_id && <span className="text-xs text-gray-400 self-center">ID {user.user_id}</span>}
      </div>

      {/* Foto Dokumen */}
      <p className="mt-5 mb-2 text-sm font-semibold text-gray-800">Dokumen identitas</p>
      <div className="flex gap-2.5">
        <ImageThumb
          src={user.ktp_image_url || null}
          label="Foto KTP"
          icon={IC.id}
          onClick={() => user.ktp_image_url && onPreviewImage(user.ktp_image_url, 'Foto KTP – ' + user.user_name)}
        />
        <ImageThumb
          src={user.selfie_image_url || null}
          label="Selfie + KTP"
          icon={IC.camera}
          onClick={() => user.selfie_image_url && onPreviewImage(user.selfie_image_url, 'Selfie + KTP – ' + user.user_name)}
        />
      </div>

      {/* Rekening pencairan: cocokkan nama dengan KTP */}
      <div className="mt-4 rounded-2xl bg-blue-50 px-4 py-3 text-sm">
        <p className="font-semibold text-gray-800">Rekening pencairan</p>
        {user.bank_account_number ? (
          <p className="mt-1 leading-relaxed text-gray-900">
            {user.bank_name} <span className="tabular-nums">{user.bank_account_number}</span><br />
            <span className="text-gray-600">a.n. {user.bank_account_name}</span>
          </p>
        ) : (
          <p className="mt-1 text-gray-500">Belum diisi</p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="mt-auto pt-5">
        {isPending ? (
          <div className="flex gap-2">
            <button type="button" onClick={() => onReject(user)} className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer ${ring}`}>
              <Icon d={IC.x} className="w-4 h-4" /> Tolak
            </button>
            <button type="button" onClick={() => onApprove(user)} className={`flex h-11 flex-[2] items-center justify-center gap-1.5 rounded-full bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer ${ring}`}>
              <Icon d={IC.check} className="w-4 h-4" /> Verifikasi
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-gray-500">
            {user.verification_status === 'approved' ? 'Verifikasi sudah disetujui.' : user.verification_status === 'rejected' ? 'Pengajuan sudah ditolak.' : 'Belum ada pengajuan verifikasi.'}
          </p>
        )}
      </div>
    </article>
  );
}

// ─── EMPTY STATE ─────────────────────────────────────────────────────────────
function EmptyState({ message }) {
  return (
    <div className="col-span-full flex flex-col items-center rounded-[28px] border border-dashed border-blue-200 bg-white px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-500">
        <Icon d={IC.shield} className="w-7 h-7" />
      </span>
      <p className="mt-4 font-poppins font-semibold text-gray-900">Belum ada pengajuan</p>
      <p className="mt-1 text-sm text-gray-600">{message}</p>
    </div>
  );
}

// ─── ADMIN NAVBAR (dipakai juga di halaman pesanan admin) ─────────────────────
const ADMIN_PAGES = [['verifikasi-admin', 'Verifikasi'], ['pesanan-admin', 'Pesanan']];

export function AdminNavbar({ current, onNavigate }) {
  const [adminUser, setAdminUser]           = useState(null);
  const [confirmLogout, setConfirmLogout]   = useState(false);
  const [profileOpen, setProfileOpen]       = useState(false);
  const profileRef = useRef(null);

  // Menu profil: tutup saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!profileOpen) return;
    const onDown = (e) => { if (!profileRef.current?.contains(e.target)) setProfileOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setProfileOpen(false); };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [profileOpen]);

  // ─── Fetch admin info ──
  useEffect(() => {
    const fetchAdmin = async () => {
      try {
        const res = await fetch(`${API_BASE}/user`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        if (res.ok) {
          const data = await res.json();
          setAdminUser(data);
        }
      } catch {
        // Nama admin di header hanya pelengkap; halaman tetap jalan tanpa itu
      }
    };
    fetchAdmin();
  }, []);

  // ─── Logout ──
  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          Accept: 'application/json',
        },
      });
    } catch {
      // Server tidak terjangkau: sesi lokal tetap dibersihkan di bawah
    }
    // Bersihkan seluruh sesi
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('currentPage');
    setConfirmLogout(false);
    // Navigasi ke home via App.jsx router (bukan hard redirect)
    if (onNavigate) {
      onNavigate('home');
    } else {
      window.location.href = '/';
    }
  };

  return (
    <>
      {/* ─── NAVBAR ─── */}
      <div className="sticky top-0 z-40 px-3 pt-3 md:px-5 md:pt-5">
        <header className="flex items-center justify-between gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr] rounded-full bg-white/95 px-4 py-2 shadow-md backdrop-blur-md md:px-6">
          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <img src={LogoKosfinder} alt="KosFinder+" className="h-8 w-auto md:h-9" />
          </div>

          <nav aria-label="Menu admin" className="hidden sm:flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 p-1 text-sm font-medium">
            {ADMIN_PAGES.map(([page, label]) => page === current
              ? <span key={page} aria-current="page" className="min-h-10 flex items-center rounded-full bg-white px-4 text-blue-800 shadow-sm">{label}</span>
              : <button key={page} type="button" onClick={() => onNavigate(page)} className={`min-h-10 rounded-full px-4 text-gray-700 hover:bg-blue-100 hover:text-blue-800 transition-colors cursor-pointer ${ring}`}>{label}</button>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:justify-self-end">
            {ADMIN_PAGES.filter(([page]) => page !== current).map(([page, label]) => (
              <button key={page} type="button" onClick={() => onNavigate(page)} className={`sm:hidden min-h-10 rounded-full bg-blue-50 px-3 text-sm font-medium text-gray-800 cursor-pointer ${ring}`}>
                {label}
              </button>
            ))}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(o => !o)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Menu profil"
                className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-bold text-blue-700 border-2 transition-colors cursor-pointer ${profileOpen ? 'border-blue-600' : 'border-white hover:border-blue-200'} ${ring}`}
              >
                {adminUser?.avatar_url
                  ? <img src={adminUser.avatar_url} alt="" className="h-full w-full object-cover" />
                  : (adminUser?.user_name || 'A').slice(0, 2).toUpperCase()
                }
              </button>

              {profileOpen && (
                <div role="menu" className="absolute right-0 top-full mt-3 w-64 rounded-3xl border border-blue-100 bg-white p-2 shadow-xl">
                  <div className="px-3 py-2.5">
                    <p className="truncate font-semibold text-gray-900">{adminUser?.user_name || 'Admin'}</p>
                    {adminUser?.email && <p className="truncate text-sm text-gray-600">{adminUser.email}</p>}
                    <span className="mt-2 inline-block rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-700">Administrator</span>
                  </div>
                  <div className="my-1 h-px bg-blue-100" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { setProfileOpen(false); setConfirmLogout(true); }}
                    className={`flex min-h-11 w-full items-center gap-2 rounded-2xl px-3 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer ${ring}`}
                  >
                    <Icon d={IC.logout} className="w-4 h-4" /> Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
      </div>
      {confirmLogout && (
        <ConfirmModal
          title="Keluar dari akun admin?"
          message="Kamu perlu masuk lagi untuk membuka panel ini."
          confirmLabel="Keluar"
          danger
          onConfirm={handleLogout}
          onCancel={() => setConfirmLogout(false)}
        />
      )}
    </>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
export default function DashboardAdmin({ onNavigate }) {
  const [users, setUsers]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [toast, setToast]             = useState(null);
  const [confirm, setConfirm]         = useState(null);   // { user, action: 'approve' | 'reject' }
  const [preview, setPreview]         = useState(null);   // { src, label }
  const [activeTab, setActiveTab]     = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [processing, setProcessing]   = useState({});

  const showToast = (message, type = 'info') => setToast({ message, type });


  // ─── Fetch users pending verifikasi ──
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/verifications`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          Accept: 'application/json',
        },
      });
      if (!res.ok) throw new Error('Gagal memuat data');
      const data = await res.json();
      setUsers(data.data || data);
    } catch (err) {
      setToast({ message: 'Gagal memuat data pengguna: ' + err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // ─── Approve ──
  const handleApprove = async (user) => {
    setProcessing(p => ({ ...p, [user.user_id]: true }));
    setConfirm(null);
    try {
      const res = await fetch(`${API_BASE}/admin/verifications/${user.user_id}/approve`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          Accept: 'application/json',
        },
      });
      if (!res.ok) throw new Error('Gagal memverifikasi');
      setUsers(prev => prev.map(u =>
        u.user_id === user.user_id ? { ...u, verification_status: 'approved', role: 'pemilik' } : u
      ));
      showToast(`${user.user_name} berhasil diverifikasi sebagai Pemilik Kos!`, 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    } finally {
      setProcessing(p => { const n = { ...p }; delete n[user.user_id]; return n; });
    }
  };

  // ─── Reject ──
  const handleReject = async (user) => {
    setProcessing(p => ({ ...p, [user.user_id]: true }));
    setConfirm(null);
    try {
      const res = await fetch(`${API_BASE}/admin/verifications/${user.user_id}/reject`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          Accept: 'application/json',
        },
      });
      if (!res.ok) throw new Error('Gagal menolak verifikasi');
      setUsers(prev => prev.map(u =>
        u.user_id === user.user_id ? { ...u, verification_status: 'rejected' } : u
      ));
      showToast(`Pengajuan ${user.user_name} telah ditolak.`, 'warning');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    } finally {
      setProcessing(p => { const n = { ...p }; delete n[user.user_id]; return n; });
    }
  };

  // ─── Filter & Stats ──
  const pendingUsers  = users.filter(u => u.verification_status === 'pending');
  const approvedUsers = users.filter(u => u.verification_status === 'approved');
  const rejectedUsers = users.filter(u => u.verification_status === 'rejected');

  const tabUsers = {
    pending: pendingUsers,
    approved: approvedUsers,
    rejected: rejectedUsers,
    all: users,
  }[activeTab] || [];

  const filteredUsers = tabUsers.filter(u => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (u.user_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.user_id || '').toLowerCase().includes(q)
    );
  });

  const tabs = [
    { key: 'all',      label: 'Semua',           count: users.length },
    { key: 'pending',  label: 'Menunggu review', count: pendingUsers.length },
    { key: 'approved', label: 'Diverifikasi',    count: approvedUsers.length },
    { key: 'rejected', label: 'Ditolak',         count: rejectedUsers.length },
  ];

  return (
    <div className="min-h-screen bg-blue-50 font-jakarta text-gray-900">
      <AdminNavbar current="verifikasi-admin" onNavigate={onNavigate} />

      {/* ─── CONTENT ─── */}
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-6 md:pt-12">
        <h1 className="font-poppins text-3xl font-bold tracking-tight md:text-4xl">Verifikasi pengguna</h1>
        <p className="mt-2 text-gray-700">Cek KTP dan selfie sebelum pengguna jadi pemilik kos.</p>

        {/* Tabs + Search */}
        <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Status pengajuan" className="flex gap-1 overflow-x-auto rounded-full border border-blue-100 bg-white p-1">
            {tabs.map(tab => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors cursor-pointer ${ring} ${active ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-blue-50'}`}
                >
                  {tab.label}
                  <span className={`min-w-6 rounded-full px-1.5 text-xs font-semibold tabular-nums ${active ? 'bg-yellow-400 text-gray-900' : 'bg-blue-50 text-gray-600'}`}>{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <label className="flex h-12 flex-1 items-center gap-2 rounded-full border border-blue-100 bg-white px-4 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20 lg:w-72 lg:flex-none">
              <Icon d={IC.search} className="w-4 h-4 text-gray-500" />
              <span className="sr-only">Cari pengguna</span>
              <input
                type="search" placeholder="Cari nama, email, atau ID"
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 outline-none"
              />
            </label>
            <button type="button" onClick={fetchUsers} aria-label="Muat ulang" title="Muat ulang" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-white text-gray-700 hover:bg-blue-100 transition-colors cursor-pointer ${ring}`}>
              <Icon d={IC.refresh} className={`w-6 h-6 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {loading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="rounded-[28px] border border-blue-100 bg-white p-5 animate-pulse motion-reduce:animate-none" aria-hidden="true">
                <div className="flex gap-3">
                  <div className="h-12 w-12 rounded-full bg-blue-50" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-3.5 rounded-full bg-blue-50" />
                    <div className="h-3 w-3/5 rounded-full bg-blue-50" />
                  </div>
                </div>
                <div className="mt-6 flex gap-2.5">
                  <div className="h-28 flex-1 rounded-2xl bg-blue-50" />
                  <div className="h-28 flex-1 rounded-2xl bg-blue-50" />
                </div>
              </div>
            ))
          ) : filteredUsers.length === 0 ? (
            <EmptyState message={
              searchQuery
                ? 'Tidak ada hasil untuk pencarian itu.'
                : activeTab === 'pending'
                  ? 'Tidak ada pengajuan verifikasi yang menunggu review.'
                  : 'Tidak ada data di kategori ini.'
            } />
          ) : (
            filteredUsers.map(user => (
              <div key={user.user_id} className={`transition-opacity ${processing[user.user_id] ? 'opacity-60 pointer-events-none' : ''}`}>
                <UserCard
                  user={user}
                  onApprove={u => setConfirm({ user: u, action: 'approve' })}
                  onReject={u => setConfirm({ user: u, action: 'reject' })}
                  onPreviewImage={(src, label) => setPreview({ src, label })}
                />
              </div>
            ))
          )}
        </div>
      </main>

      {/* ─── MODALS & OVERLAYS ─── */}
      {confirm && (
        confirm.action === 'approve'
            ? <ConfirmModal
                title="Verifikasi pengguna"
                message={`Setujui pengajuan dari ${confirm.user.user_name} dan ubah role menjadi Pemilik Kos?`}
                confirmLabel="Verifikasi"
                onConfirm={() => handleApprove(confirm.user)}
                onCancel={() => setConfirm(null)}
              />
            : <ConfirmModal
                title="Tolak pengajuan"
                message={`Tolak pengajuan verifikasi dari ${confirm.user.user_name}? Pengguna bisa mengajukan ulang.`}
                confirmLabel="Tolak"
                danger
                onConfirm={() => handleReject(confirm.user)}
                onCancel={() => setConfirm(null)}
              />
      )}

      {preview && (
        <ImageModal src={preview.src} label={preview.label} onClose={() => setPreview(null)} />
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
