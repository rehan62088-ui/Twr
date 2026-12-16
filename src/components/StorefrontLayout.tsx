import { Outlet } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function StorefrontLayout() {
  const { toast } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F3EE] text-[#17191B]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 text-xs tracking-wide shadow-lg border transition-all ${
            toast.tone === 'error'
              ? 'bg-[#17191B] text-[#F5F3EE] border-[#B5A58C]/40'
              : toast.tone === 'success'
              ? 'bg-[#294C45] text-[#F5F3EE] border-[#294C45]'
              : 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
