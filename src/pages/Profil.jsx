import React, { useState, useEffect, useRef, useCallback } from 'react';
import RequiredMark from '../components/RequiredMark';
import SiteHeader from '../components/SiteHeader';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// ─── ICONS ───────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const IC = {
  back:   "M19 12H5M12 5l-7 7 7 7",
  camera: ["M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z","M12 17a4 4 0 100-8 4 4 0 000 8z"],
  edit:   ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7","M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  user:   ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2","M12 11a4 4 0 100-8 4 4 0 000 8z"],
  phone:  "M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.8 19.79 19.79 0 01.02 1.18 2 2 0 012 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.11 7.94a16 16 0 006 6l1.21-1.21a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 14.92z",
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  upload: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4","M17 8l-5-5-5 5","M12 3v12"],
  check:  "M20 6L9 17l-5-5",
  clock:  ["M12 22a10 10 0 100-20 10 10 0 000 20z","M12 6v6l4 2"],
  star:   "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  x:      "M18 6L6 18M6 6l12 12",
  save:   ["M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z","M17 21v-8H7v8","M7 3v5h8"],
  id:     ["M2 3h20v14H2z","M8 21h8","M12 17v4"],
  lock:   ["M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z","M7 11V7a5 5 0 0110 0v4"],
  eye:    ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z","M12 15a3 3 0 100-6 3 3 0 000 6z"],
  eyeoff: ["M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94","M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19","M1 1l22 22"],
  email:  ["M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z","M22 6l-10 7L2 6"],
};

// ─── TOAST ───────────────────────────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  // Pesan baru memulai hitungan 3,5 detik dari awal
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose, message]);
  const tone = { success: 'bg-green-600', error: 'bg-red-600', info: 'bg-blue-600' }[type] || 'bg-blue-600';
  return (
    <div role="status" className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white ${tone} motion-safe:animate-[toastIn_0.25s_ease-out]`}>
      <Icon d={type === 'error' ? IC.x : IC.check} size={16} />
      {message}
    </div>
  );
}

// ─── CARD ─────────────────────────────────────────────────────────────────────
function Card({ children, className = '', active = false }) {
  return (
    <section className={`bg-white rounded-3xl border p-5 md:p-6 ${active ? 'border-blue-200 motion-safe:animate-[fadeIn_0.2s_ease-out]' : 'border-gray-200'} ${className}`}>
      {children}
    </section>
  );
}

// ─── SECTION HEADER ──────────────────────────────────────────────────────────
function SectionHeader({ title, desc, onClose, action }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-5">
      <div>
        <h2 className="font-poppins text-lg font-semibold text-gray-900">{title}</h2>
        {desc && <p className="mt-1 text-sm text-gray-500">{desc}</p>}
      </div>
      {action}
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Tutup" className="w-10 h-10 -mr-2 -mt-1 shrink-0 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
          <Icon d={IC.x} size={18} />
        </button>
      )}
    </div>
  );
}

// ─── FIELD ───────────────────────────────────────────────────────────────────
function Field({ label, icon, value, onChange, type = 'text', placeholder, disabled, hint, rightEl, required, list, inputMode, maxLength }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-semibold text-gray-900 mb-1.5">{label}{required && <RequiredMark />}</label>
      <div className={`group flex items-center gap-2.5 min-h-12 rounded-2xl border px-4 transition-colors focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 ${disabled ? 'bg-gray-50 border-gray-200' : 'bg-white border-gray-200'}`}>
        <span className="shrink-0 text-gray-400 group-focus-within:text-blue-600"><Icon d={icon} size={16} /></span>
        <input
          type={type} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled}
          list={list} inputMode={inputMode} maxLength={maxLength} aria-label={label}
          className={`flex-1 min-w-0 bg-transparent outline-none text-sm ${disabled ? 'text-gray-400' : 'text-gray-900'}`}
        />
        {rightEl}
      </div>
      {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

// ─── REKENING PENCAIRAN ──────────────────────────────────────────────────────
const BANKS = ['BCA', 'BRI', 'BNI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Danamon', 'BTN', 'SeaBank', 'Jago'];
const EMPTY_BANK = { bank_name: '', bank_account_number: '', bank_account_name: '' };
const bankComplete = (b) => b.bank_name.trim() && /^\d{5,30}$/.test(b.bank_account_number) && b.bank_account_name.trim();

function BankFields({ value, onChange }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  return (
    <>
      <Field required label="Nama Bank" icon={IC.shield} value={value.bank_name} onChange={set('bank_name')}
        placeholder="Contoh: BCA" list="daftar-bank" maxLength={50} />
      <datalist id="daftar-bank">{BANKS.map((b) => <option key={b} value={b} />)}</datalist>
      <Field required label="Nomor Rekening" icon={IC.id} value={value.bank_account_number} inputMode="numeric" maxLength={30}
        onChange={(e) => onChange({ ...value, bank_account_number: e.target.value.replace(/\D/g, '') })}
        placeholder="Hanya angka" hint="5–30 digit, tanpa spasi atau tanda baca." />
      <Field required label="Nama Pemilik Rekening" icon={IC.user} value={value.bank_account_name} onChange={set('bank_account_name')}
        placeholder="Sesuai buku tabungan" maxLength={100} hint="Harus sama dengan nama di KTP." />
    </>
  );
}

// ─── AVATAR ──────────────────────────────────────────────────────────────────
function Avatar({ user, avatarUrl, onAvatarChange, isUploading }) {
  const ref = useRef();
  const initials = user?.user_name ? user.user_name.slice(0, 2).toUpperCase() : '??';
  return (
    <div className="relative w-24 h-24 shrink-0">
      <div className="w-24 h-24 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center font-poppins text-3xl font-bold text-white ring-4 ring-blue-50">
        {avatarUrl ? <img src={avatarUrl} alt="Foto profil" className="w-full h-full object-cover" /> : initials}
      </div>
      <button
        type="button" onClick={() => ref.current?.click()} disabled={isUploading} aria-label="Ganti foto profil"
        className="absolute -bottom-0.5 -right-0.5 w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:text-blue-600 hover:border-blue-300 transition-colors cursor-pointer disabled:cursor-wait outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        {isUploading
          ? <span className="w-4 h-4 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" aria-hidden="true" />
          : <Icon d={IC.camera} size={16} />}
      </button>
      <input ref={ref} type="file" accept="image/*" className="hidden"
        onChange={e => e.target.files[0] && onAvatarChange(e.target.files[0])} />
    </div>
  );
}

// ─── DROP ZONE ───────────────────────────────────────────────────────────────
function DropZone({ label, sublabel, file, onChange, icon, required }) {
  const ref = useRef();
  return (
    <button
      type="button" onClick={() => ref.current?.click()}
      className={`w-full rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${file ? 'border-green-400 bg-green-50' : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-blue-50/50'}`}
    >
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={onChange} />
      <span className={`mx-auto mb-2 w-11 h-11 rounded-xl flex items-center justify-center ${file ? 'bg-green-100 text-green-700' : 'bg-blue-50 text-blue-600'}`}>
        <Icon d={file ? IC.check : icon} size={22} />
      </span>
      <span className={`block text-sm font-semibold ${file ? 'text-green-800' : 'text-gray-900'}`}>{label}{required && <RequiredMark />}</span>
      <span className="block mt-0.5 text-xs text-gray-500 truncate">{file ? file.name : sublabel}</span>
    </button>
  );
}

// ─── STATUS BADGE ────────────────────────────────────────────────────────────
function StatusBadge({ status, role }) {
  const map = {
    pemilik:  { label:'Pemilik Kos',        cls:'bg-green-50 text-green-700' },
    pencari:  { label:'Pencari Kos',        cls:'bg-blue-50 text-blue-700' },
    pending:  { label:'Menunggu Verifikasi', cls:'bg-amber-50 text-amber-800' },
    verified: { label:'Terverifikasi',      cls:'bg-green-50 text-green-700' },
    rejected: { label:'Ditolak',            cls:'bg-red-50 text-red-700' },
  };
  const cfg = map[status] || map[role] || map.pencari;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cfg.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

// ─── BTN ─────────────────────────────────────────────────────────────────────
function Btn({ onClick, disabled, loading, children, variant = 'primary', className = '' }) {
  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    ghost:   'border border-gray-300 text-gray-800 hover:border-blue-600 hover:text-blue-700',
    danger:  'bg-red-600 hover:bg-red-700 text-white',
  };
  return (
    <button
      type="button" onClick={onClick} disabled={disabled || loading} aria-busy={loading}
      className={`inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-full text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${variants[variant]} ${className}`}
    >
      {loading && <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
export default function Profil({ onNavigateBack, onNavigate }) {
  const [user, setUser]           = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);

  // Edit profil
  const [isEditMode, setIsEditMode] = useState(false);
  const [editForm, setEditForm]     = useState({ user_name:'', phone_whatsapp:'' });
  const [isSaving, setIsSaving]     = useState(false);

  // Ubah password
  const [isPassMode, setIsPassMode]   = useState(false);
  const [passForm, setPassForm]       = useState({ current_password:'', new_password:'', confirm_password:'' });
  const [showPass, setShowPass]       = useState({ current:false, new:false, confirm:false });
  const [isSavingPass, setIsSavingPass] = useState(false);

  // Upgrade akun
  // Dibuka langsung dari kartu "Upgrade akun" di Pengaturan
  const [isUpgradeMode, setIsUpgradeMode] = useState(() => sessionStorage.getItem('profil-open') === 'upgrade');
  // Penanda hanya berlaku sekali; dihapus setelah halaman terpasang (aman untuk StrictMode)
  useEffect(() => { sessionStorage.removeItem('profil-open'); }, []);
  const [ktpFile, setKtpFile]             = useState(null);
  const [selfieFile, setSelfieFile]       = useState(null);
  const [isSubmitting, setIsSubmitting]   = useState(false);
  const [bankForm, setBankForm]           = useState(EMPTY_BANK);
  const [isBankMode, setIsBankMode]       = useState(false);
  const [isSavingBank, setIsSavingBank]   = useState(false);

  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => setToast({ message, type });
  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    const s = localStorage.getItem('user');
    if (s) {
      const u = JSON.parse(s);
      setUser(u);
      setEditForm({ user_name: u.user_name || '', phone_whatsapp: u.phone_whatsapp || '' });
      if (u.avatar_url) setAvatarUrl(u.avatar_url);
    }
    // Rekening tidak ada di data login lama; ambil hanya field rekening dari server
    fetch(`${API_BASE}/user`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh) => {
        if (!fresh) return;
        const bank = Object.fromEntries(['bank_name', 'bank_account_number', 'bank_account_name', 'bank_updated_at'].map((k) => [k, fresh[k] ?? null]));
        setUser((prev) => {
          if (!prev) return prev;
          const upd = { ...prev, ...bank };
          localStorage.setItem('user', JSON.stringify(upd));
          return upd;
        });
      })
      .catch(() => {});
  }, []);

  // ── Avatar ──
  const handleAvatarChange = async (file) => {
    setAvatarUrl(URL.createObjectURL(file));
    setIsAvatarUploading(true);
    const fd = new FormData(); fd.append('avatar', file);
    try {
      const r = await fetch(`${API_BASE}/update-avatar`, {
        method:'POST', headers:{ Authorization:`Bearer ${localStorage.getItem('token')}`, Accept:'application/json' }, body:fd
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      const upd = { ...user, avatar_url: d.avatar_url };
      setUser(upd); localStorage.setItem('user', JSON.stringify(upd));
      showToast('Foto profil berhasil diperbarui.');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsAvatarUploading(false); }
  };

  // ── Simpan profil ──
  const handleSaveProfile = async () => {
    if (!editForm.user_name.trim()) return showToast('Nama tidak boleh kosong.', 'error');

    // Validasi: cek jika nomor telepon berbeda dari nomor saat ini
    const newPhone = editForm.phone_whatsapp.trim();
    const currentPhone = (user.phone_whatsapp || '').trim();

    if (newPhone && newPhone !== currentPhone) {
      // Format check
      if (!/^(08|62)\d{8,12}$/.test(newPhone)) {
        return showToast('Format nomor tidak valid. Gunakan 08xx atau 62xx.', 'error');
      }

      // Cek duplikasi nomor ke server
      setIsSaving(true);
      try {
        const checkRes = await fetch(`${API_BASE}/check-phone`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ phone_whatsapp: newPhone }),
        });
        const checkData = await checkRes.json();
        if (!checkRes.ok) throw new Error(checkData.message);
        if (checkData.exists) {
          setIsSaving(false);
          return showToast('Nomor WhatsApp sudah digunakan oleh akun lain.', 'error');
        }
      } catch (e) {
        setIsSaving(false);
        // Jika endpoint check-phone tidak tersedia, lanjutkan dan biarkan server menolak saat save
        if (!e.message.includes('already') && !e.message.includes('sudah')) {
          // Lanjut ke proses simpan, biarkan server validasi
        } else {
          return showToast(e.message, 'error');
        }
      }
    }

    setIsSaving(true);
    try {
      const r = await fetch(`${API_BASE}/update-profile`, {
        method:'PUT',
        headers:{ Authorization:`Bearer ${localStorage.getItem('token')}`, 'Content-Type':'application/json', Accept:'application/json' },
        body: JSON.stringify(editForm)
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      const upd = { ...user, ...editForm };
      setUser(upd); localStorage.setItem('user', JSON.stringify(upd));
      setIsEditMode(false);
      showToast('Profil berhasil diperbarui.');
    } catch (e) {
      // Tangkap pesan error duplikasi nomor dari server
      const msg = e.message.toLowerCase();
      if (msg.includes('phone') || msg.includes('telepon') || msg.includes('whatsapp') || msg.includes('nomor')) {
        showToast('Nomor WhatsApp sudah digunakan oleh akun lain.', 'error');
      } else {
        showToast(e.message, 'error');
      }
    }
    finally { setIsSaving(false); }
  };

  // ── Ubah password ──
  const handleChangePassword = async () => {
    if (!passForm.current_password) return showToast('Masukkan password saat ini.', 'error');
    if (passForm.new_password.length < 6) return showToast('Password baru minimal 6 karakter.', 'error');
    if (passForm.new_password !== passForm.confirm_password) return showToast('Konfirmasi password tidak cocok.', 'error');
    setIsSavingPass(true);
    try {
      const r = await fetch(`${API_BASE}/change-password`, {
        method:'PUT',
        headers:{ Authorization:`Bearer ${localStorage.getItem('token')}`, 'Content-Type':'application/json', Accept:'application/json' },
        body: JSON.stringify({ current_password: passForm.current_password, new_password: passForm.new_password })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setPassForm({ current_password:'', new_password:'', confirm_password:'' });
      setIsPassMode(false);
      showToast('Password berhasil diubah.');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsSavingPass(false); }
  };

  // ── Upgrade akun ──
  const handleUpgradeSubmit = async () => {
    if (!ktpFile || !selfieFile) return showToast('Harap unggah foto KTP dan Selfie.', 'error');
    if (!bankComplete(bankForm)) return showToast('Lengkapi rekening pencairan. Nomor rekening 5–30 digit angka.', 'error');
    setIsSubmitting(true);
    const fd = new FormData(); fd.append('ktp_image', ktpFile); fd.append('selfie_image', selfieFile);
    Object.entries(bankForm).forEach(([k, v]) => fd.append(k, v.trim()));
    try {
      const r = await fetch(`${API_BASE}/upgrade-account`, {
        method:'POST', headers:{ Authorization:`Bearer ${localStorage.getItem('token')}`, Accept:'application/json' }, body:fd
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setUser(d.user); localStorage.setItem('user', JSON.stringify(d.user));
      setIsUpgradeMode(false);
      showToast('Dokumen terkirim! Verifikasi 1×24 jam.');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsSubmitting(false); }
  };

  // ── Rekening pencairan (pemilik) ──
  const openBankForm = () => {
    setBankForm({
      bank_name: user.bank_name || '', bank_account_number: user.bank_account_number || '', bank_account_name: user.bank_account_name || '',
    });
    setIsBankMode(true);
  };

  const handleSaveBank = async () => {
    if (!bankComplete(bankForm)) return showToast('Lengkapi rekening pencairan. Nomor rekening 5–30 digit angka.', 'error');
    setIsSavingBank(true);
    try {
      const r = await fetch(`${API_BASE}/bank-account`, {
        method:'PUT',
        headers:{ Authorization:`Bearer ${localStorage.getItem('token')}`, 'Content-Type':'application/json', Accept:'application/json' },
        body: JSON.stringify(Object.fromEntries(Object.entries(bankForm).map(([k, v]) => [k, v.trim()]))),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      const upd = { ...user, ...d.data };
      setUser(upd); localStorage.setItem('user', JSON.stringify(upd));
      setIsBankMode(false);
      showToast('Rekening pencairan disimpan.');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsSavingBank(false); }
  };

  const togglePass = (field) => setShowPass(p => ({ ...p, [field]: !p[field] }));
  // Fungsi biasa (bukan komponen) supaya tombol tidak dibuat ulang dan fokusnya tidak hilang
  const eyeBtn = (field) => (
    <button type="button" onClick={() => togglePass(field)} aria-label={showPass[field] ? 'Sembunyikan password' : 'Tampilkan password'}
      className="w-9 h-9 -mr-2 shrink-0 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
      <Icon d={showPass[field] ? IC.eyeoff : IC.eye} size={16} />
    </button>
  );
  const resetPass = () => { setIsPassMode(false); setPassForm({ current_password:'', new_password:'', confirm_password:'' }); };

  // Kekuatan password: 0–4
  const pw = passForm.new_password;
  const pwScore = (pw.length >= 6 ? 1 : 0) + (pw.length >= 10 ? 1 : 0) + (/[A-Z]/.test(pw) ? 1 : 0) + (/[0-9]/.test(pw) ? 1 : 0);
  const pwTone = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-600'][pwScore - 1] || 'bg-red-500';

  if (!user) return (
    <div className="min-h-screen bg-blue-50 font-jakarta flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-sm text-gray-500">
        <span className="w-9 h-9 rounded-full border-[3px] border-blue-100 border-t-blue-600 animate-spin" aria-hidden="true" />
        Memuat profil...
      </div>
    </div>
  );

  const infoRows = [
    { icon: IC.user,  label:'Nama',     val: user.user_name },
    { icon: IC.email, label:'Email',    val: user.email },
    { icon: IC.phone, label:'WhatsApp', val: user.phone_whatsapp || '—' },
    { icon: IC.star,  label:'Peran',    val: user.role === 'pemilik' ? 'Pemilik Kos' : 'Pencari Kos' },
  ];
  const nothingOpen = !isEditMode && !isPassMode && !isUpgradeMode;

  return (
    <>
      <style>{`
        @keyframes toastIn { from { opacity:0; transform:translate(-50%, 12px); } to { opacity:1; transform:translate(-50%, 0); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
      `}</style>

      {toast && <Toast {...toast} onClose={closeToast} />}

      <div className="min-h-screen bg-blue-50 font-jakarta">
        <SiteHeader active="pengaturan" onNavigate={onNavigate} />

        <main className="w-full max-w-6xl mx-auto px-4 md:px-8 mt-8 mb-20">
          <button onClick={onNavigateBack} className="inline-flex items-center gap-1.5 min-h-10 text-sm font-medium text-gray-600 hover:text-blue-700 cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
            <Icon d={IC.back} size={16} /> Pengaturan
          </button>
          <h1 className="font-poppins text-3xl md:text-4xl font-bold tracking-tight text-gray-900 mt-1">Profil Saya</h1>

          <div className="mt-6 grid lg:grid-cols-[360px_minmax(0,1fr)] gap-5 lg:gap-6 items-start">

            {/* ── KIRI: kartu profil ── */}
            <Card className="lg:sticky lg:top-28">
              <div className="flex flex-col items-center text-center">
                <Avatar user={user} avatarUrl={avatarUrl} onAvatarChange={handleAvatarChange} isUploading={isAvatarUploading} />
                <h2 className="mt-4 font-poppins text-xl font-semibold text-gray-900 max-w-full truncate">{user.user_name}</h2>
                <p className="mt-0.5 text-sm text-gray-500 max-w-full truncate">{user.email}</p>
                <div className="mt-3"><StatusBadge status={user.verification_status} role={user.role} /></div>
              </div>

              <dl className="mt-6 divide-y divide-gray-100 border-y border-gray-100">
                {infoRows.map(({ icon, label, val }) => (
                  <div key={label} className="flex items-center gap-3 py-3 text-sm min-w-0">
                    <span className="w-9 h-9 shrink-0 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500"><Icon d={icon} size={16} /></span>
                    <dt className="w-20 shrink-0 text-gray-500">{label}</dt>
                    <dd className="flex-1 min-w-0 font-medium text-gray-900 truncate">{val}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Btn onClick={() => { setIsEditMode(true); setIsPassMode(false); setIsUpgradeMode(false); }} variant={isEditMode ? 'primary' : 'ghost'}>
                  <Icon d={IC.edit} size={16} /> Edit profil
                </Btn>
                <Btn onClick={() => { setIsPassMode(true); setIsEditMode(false); setIsUpgradeMode(false); }} variant={isPassMode ? 'primary' : 'ghost'}>
                  <Icon d={IC.lock} size={16} /> Password
                </Btn>
              </div>
            </Card>

            {/* ── KANAN: panel aksi ── */}
            <div className="flex flex-col gap-5">
              {isEditMode && (
                <Card active>
                  <SectionHeader title="Edit data diri" desc="Nama dan nomor WhatsApp dipakai pemilik kos untuk menghubungimu." onClose={() => setIsEditMode(false)} />
                  <Field required label="Nama pengguna" icon={IC.user} value={editForm.user_name}
                    onChange={e => setEditForm(f => ({ ...f, user_name: e.target.value }))}
                    placeholder="Nama lengkap" />
                  <Field required label="No. WhatsApp" icon={IC.phone} value={editForm.phone_whatsapp} inputMode="tel"
                    onChange={e => setEditForm(f => ({ ...f, phone_whatsapp: e.target.value }))}
                    placeholder="08xx atau 62xx" hint="Format: 08xxxxxxxx atau 62xxxxxxxx" />
                  <Field label="Email" icon={IC.email} value={user.email} disabled hint="Email tidak dapat diubah" />
                  <div className="mt-2 flex gap-2.5">
                    <Btn onClick={() => setIsEditMode(false)} variant="ghost" className="flex-1">Batal</Btn>
                    <Btn onClick={handleSaveProfile} loading={isSaving} className="flex-[2]">
                      <Icon d={IC.save} size={16} /> Simpan perubahan
                    </Btn>
                  </div>
                </Card>
              )}

              {isPassMode && (
                <Card active>
                  <SectionHeader title="Ubah password" desc="Gunakan password yang tidak kamu pakai di situs lain." onClose={resetPass} />
                  <Field required label="Password saat ini" icon={IC.lock} type={showPass.current ? 'text' : 'password'}
                    value={passForm.current_password} onChange={e => setPassForm(f => ({ ...f, current_password: e.target.value }))}
                    placeholder="Masukkan password lama" rightEl={eyeBtn('current')} />
                  <Field required label="Password baru" icon={IC.lock} type={showPass.new ? 'text' : 'password'}
                    value={passForm.new_password} onChange={e => setPassForm(f => ({ ...f, new_password: e.target.value }))}
                    placeholder="Minimal 6 karakter" rightEl={eyeBtn('new')} />
                  {pw && (
                    <div className="-mt-2 mb-4" aria-live="polite">
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map(i => <span key={i} className={`flex-1 h-1.5 rounded-full transition-colors ${i <= pwScore ? pwTone : 'bg-gray-200'}`} />)}
                      </div>
                      <p className="mt-1.5 text-xs text-gray-500">Kekuatan: <span className="font-medium text-gray-700">{['Terlalu lemah', 'Lemah', 'Cukup kuat', 'Kuat'][pwScore - 1] || 'Terlalu lemah'}</span></p>
                    </div>
                  )}
                  <Field required label="Konfirmasi password baru" icon={IC.lock} type={showPass.confirm ? 'text' : 'password'}
                    value={passForm.confirm_password} onChange={e => setPassForm(f => ({ ...f, confirm_password: e.target.value }))}
                    placeholder="Ulangi password baru" rightEl={eyeBtn('confirm')} />
                  <div className="mt-2 flex gap-2.5">
                    <Btn onClick={resetPass} variant="ghost" className="flex-1">Batal</Btn>
                    <Btn onClick={handleChangePassword} loading={isSavingPass} className="flex-[2]">
                      <Icon d={IC.lock} size={16} /> Simpan password
                    </Btn>
                  </div>
                </Card>
              )}

              {/* Ringkasan akun saat tidak ada panel terbuka */}
              {nothingOpen && (
                <Card>
                  <SectionHeader title="Kelola akun" desc="Perbarui data diri atau keamanan akunmu." />
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { icon: IC.edit, title: 'Edit data diri', desc: 'Nama dan nomor WhatsApp', onClick: () => setIsEditMode(true) },
                      { icon: IC.lock, title: 'Ubah password', desc: 'Ganti password akunmu', onClick: () => setIsPassMode(true) },
                    ].map((a) => (
                      <button key={a.title} type="button" onClick={a.onClick} className="group flex items-center gap-3 rounded-2xl border border-gray-200 p-4 text-left hover:border-blue-300 hover:bg-blue-50/50 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                        <span className="w-11 h-11 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Icon d={a.icon} size={18} /></span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm font-semibold text-gray-900">{a.title}</span>
                          <span className="block text-xs text-gray-500 mt-0.5">{a.desc}</span>
                        </span>
                        <span className="text-gray-300 group-hover:text-blue-600 transition-colors" aria-hidden="true">›</span>
                      </button>
                    ))}
                  </div>
                </Card>
              )}

              {/* Upgrade akun (pencari) */}
              {user.role === 'pencari' && !isEditMode && !isPassMode && (
                isUpgradeMode && (
                  <Card active>
                    <SectionHeader title="Verifikasi identitas" desc="Unggah dokumen untuk upgrade akun menjadi Pemilik Kos." onClose={() => setIsUpgradeMode(false)} />

                    {/* Langkah */}
                    <ol className="mb-5 flex items-center gap-2">
                      {['Foto KTP', 'Selfie', 'Rekening'].map((st, i) => {
                        const done = (i === 0 && ktpFile) || (i === 1 && selfieFile) || (i === 2 && bankComplete(bankForm));
                        return (
                          <li key={st} className="flex-1 flex items-center gap-2 min-w-0">
                            <span className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${done ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                              {done ? <Icon d={IC.check} size={13} /> : i + 1}
                            </span>
                            <span className="text-xs font-medium text-gray-700 truncate">{st}</span>
                          </li>
                        );
                      })}
                    </ol>

                    <div className="grid sm:grid-cols-2 gap-3 mb-6">
                      <DropZone required label="Foto KTP asli" sublabel="Klik untuk unggah" icon={IC.id} file={ktpFile}
                        onChange={e => e.target.files[0] && setKtpFile(e.target.files[0])} />
                      <DropZone required label="Selfie + KTP" sublabel="Wajah & KTP terlihat" icon={IC.camera} file={selfieFile}
                        onChange={e => e.target.files[0] && setSelfieFile(e.target.files[0])} />
                    </div>

                    <h3 className="font-semibold text-gray-900">Rekening pencairan dana</h3>
                    <p className="mt-1 mb-4 text-sm text-gray-500">Uang sewa yang dibayar lewat QRIS dicairkan admin ke rekening ini setelah penyewa check-in.</p>
                    <BankFields value={bankForm} onChange={setBankForm} />

                    <p className="mb-4 flex items-start gap-2 rounded-2xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-900">
                      <span className="mt-0.5 shrink-0"><Icon d={IC.shield} size={15} /></span>
                      Dokumen Anda dienkripsi dan hanya digunakan untuk keperluan verifikasi.
                    </p>

                    <Btn onClick={handleUpgradeSubmit} loading={isSubmitting} disabled={!ktpFile || !selfieFile || !bankComplete(bankForm)} className="w-full">
                      <Icon d={IC.upload} size={16} /> Kirim pengajuan verifikasi
                    </Btn>
                  </Card>
                )
              )}

              {/* Rekening pencairan (pemilik) */}
              {user.role === 'pemilik' && !isEditMode && !isPassMode && (
                <Card active={isBankMode}>
                  <SectionHeader
                    title="Rekening pencairan"
                    onClose={isBankMode ? () => setIsBankMode(false) : undefined}
                    action={!isBankMode && (
                      <button type="button" onClick={openBankForm} className="min-h-10 px-4 rounded-full border border-gray-300 text-sm font-semibold text-gray-800 hover:border-blue-600 hover:text-blue-700 transition-colors cursor-pointer">
                        {user.bank_account_number ? 'Ubah' : 'Isi rekening'}
                      </button>
                    )}
                  />
                  {isBankMode ? (
                    <>
                      <BankFields value={bankForm} onChange={setBankForm} />
                      <p className="mb-4 text-sm text-gray-500">Admin akan melihat bahwa rekening baru saja diubah sebelum mentransfer.</p>
                      <Btn onClick={handleSaveBank} loading={isSavingBank} disabled={!bankComplete(bankForm)} className="w-full">Simpan rekening</Btn>
                    </>
                  ) : user.bank_account_number ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-gray-50 px-4 py-3">
                      <span className="w-10 h-10 shrink-0 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-600"><Icon d={IC.shield} size={18} /></span>
                      <div className="min-w-0 text-sm">
                        <p className="font-semibold text-gray-900">{user.bank_name} · <span className="font-mono">{user.bank_account_number}</span></p>
                        <p className="text-gray-500 truncate">a.n. {user.bank_account_name}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-2xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-900">Belum diisi. Dana pesanan QRIS tidak bisa dicairkan sebelum rekening diisi.</p>
                  )}
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
