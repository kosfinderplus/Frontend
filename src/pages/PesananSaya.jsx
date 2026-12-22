import SiteHeader from '../components/SiteHeader';
import OrderList from '../components/OrderList';

/** Halaman pesanan tersendiri (dipakai pemilik; pencari melihatnya di tab Keranjang). */
export default function PesananSaya({ onNavigate, onNavigateDetail }) {
  return (
    <div className="min-h-screen bg-blue-50 font-jakarta flex flex-col">
      <SiteHeader active="pesanan" onNavigate={onNavigate} />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-8 mt-8 mb-20">
        <h1 className="font-poppins text-3xl md:text-4xl font-bold text-gray-900 mb-6 tracking-tight">Pesanan Saya</h1>
        <OrderList onNavigate={onNavigate} onNavigateDetail={onNavigateDetail} />
      </main>
    </div>
  );
}
