import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import { sanitizeId } from '../lib/types';

export function Footer() {
  const { settings, showToast } = useStore();
  const { isAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const subId = sanitizeId(`sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      await setDoc(doc(db, 'newsletterSubscribers', subId), {
        email: cleaned,
        createdAt: serverTimestamp(),
      });
      setEmail('');
      showToast('Subscribed to TWRSTOREE private releases.', 'success');
    } catch {
      showToast('Unable to subscribe right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#17191B] text-[#F5F3EE] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-[#F5F3EE]/12">
          {/* Brand & Updates */}
          <div className="lg:col-span-5 space-y-5">
            <Link
              to="/"
              className="inline-block font-serif text-2xl font-semibold tracking-[0.2em] text-[#F5F3EE]"
            >
              {settings.storeName || 'TWRSTOREE'}
            </Link>
            <p className="text-sm text-[#B5A58C] leading-relaxed max-w-md">
              TWRSTOREE — Pleated trousers, baggy denim, co-ord sets, outerwear, and everyday
              footwear delivered across India.
            </p>
            <form onSubmit={handleSubscribe} className="pt-2 max-w-md">
              <label htmlFor="footer-newsletter" className="block text-xs uppercase tracking-[0.14em] text-[#F5F3EE]/80 mb-2">
                Private Releases &amp; Seasonal Lookbooks
              </label>
              <div className="flex border-b border-[#F5F3EE]/30 focus-within:border-[#B5A58C] transition-colors">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 bg-transparent py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#737B80] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#B5A58C] hover:text-[#F5F3EE] pl-3 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {submitting ? 'Joining' : 'Subscribe'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>

          {/* Shop Column */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs uppercase tracking-[0.16em] text-[#B5A58C] mb-4">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F5F3EE]/80">
              <li><Link to="/shop" className="hover:text-[#F5F3EE] transition-colors">Shop All</Link></li>
              <li><Link to="/collections/men" className="hover:text-[#F5F3EE] transition-colors">Men&apos;s Collection</Link></li>
              <li><Link to="/collections/women" className="hover:text-[#F5F3EE] transition-colors">Women&apos;s Collection</Link></li>
              <li><Link to="/collections/unisex" className="hover:text-[#F5F3EE] transition-colors">Unisex Collection</Link></li>
              <li><Link to="/wishlist" className="hover:text-[#F5F3EE] transition-colors">Saved Wishlist</Link></li>
            </ul>
          </div>

          {/* Client Care Column */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs uppercase tracking-[0.16em] text-[#B5A58C] mb-4">
              Client Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F5F3EE]/80">
              <li><Link to="/track-order" className="hover:text-[#F5F3EE] transition-colors">Order Tracking</Link></li>
              <li><Link to="/account" className="hover:text-[#F5F3EE] transition-colors">My Account</Link></li>
              <li><Link to="/faqs" className="hover:text-[#F5F3EE] transition-colors">FAQs</Link></li>
              <li><Link to="/contact" className="hover:text-[#F5F3EE] transition-colors">Contact Us</Link></li>
              <li><Link to="/about" className="hover:text-[#F5F3EE] transition-colors">About TWRSTOREE</Link></li>
            </ul>
          </div>

          {/* Policies Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-sans text-xs uppercase tracking-[0.16em] text-[#B5A58C] mb-4">
              Policies &amp; Legal
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F5F3EE]/80">
              <li><Link to="/shipping-policy" className="hover:text-[#F5F3EE] transition-colors">Shipping Policy</Link></li>
              <li><Link to="/return-refund-policy" className="hover:text-[#F5F3EE] transition-colors">Return &amp; Refund Policy</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-[#F5F3EE] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms-conditions" className="hover:text-[#F5F3EE] transition-colors">Terms &amp; Conditions</Link></li>
            </ul>
            <p className="pt-3 text-xs text-[#737B80] leading-relaxed">
              {settings.supportHours || 'Monday to Saturday, 10:00 AM – 7:00 PM IST'} · India
            </p>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#737B80]">
          <p>© {new Date().getFullYear()} TWRSTOREE. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <span>UPI QR · Cash on Delivery</span>
            <span>·</span>
            <span>{settings.instagramHandle || '@twrstoree'}</span>
            <span>·</span>
            <Link to="/admin" className="text-[#B5A58C] hover:text-[#F5F3EE] transition-colors">
              {isAdmin ? 'Admin Console' : 'Store Admin'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
