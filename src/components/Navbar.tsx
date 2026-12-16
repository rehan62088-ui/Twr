import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const { settings, cartCount, setCartDrawerOpen } = useStore();
  const { user, localWishlist, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-xs uppercase tracking-[0.14em] whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b ${
      isActive
        ? 'text-[#17191B] border-[#17191B] font-medium'
        : 'text-[#737B80] border-transparent hover:text-[#17191B] hover:border-[#17191B]/40'
    }`;

  return (
    <>
      {settings.announcementActive && settings.announcementText && !announcementDismissed && (
        <div className="bg-[#17191B] text-[#F5F3EE] text-[11px] tracking-[0.08em] px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <span className="w-5 shrink-0 hidden sm:block" aria-hidden="true" />
            <p className="text-center flex-1 truncate">{settings.announcementText}</p>
            <button
              type="button"
              onClick={() => setAnnouncementDismissed(true)}
              aria-label="Dismiss announcement"
              className="text-[#B5A58C] hover:text-[#F5F3EE] p-0.5 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#F5F3EE]/95 backdrop-blur-sm border-b border-[#17191B]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 text-[#17191B] cursor-pointer"
            >
              <Menu className="w-5 h-5 stroke-[1.5]" />
            </button>
            <Link
              to="/"
              className="font-serif text-xl sm:text-2xl font-semibold tracking-[0.18em] text-[#17191B] whitespace-nowrap shrink-0"
            >
              {settings.storeName || 'TWRSTOREE'}
            </Link>
          </div>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            <NavLink to="/shop" className={navLinkClass}>
              Shop All
            </NavLink>
            <NavLink to="/collections/men" className={navLinkClass}>
              Men
            </NavLink>
            <NavLink to="/shop?category=Co-Ords" className={navLinkClass}>
              Co-Ords
            </NavLink>
            <NavLink to="/collections/unisex" className={navLinkClass}>
              Unisex
            </NavLink>
            <NavLink to="/track-order" className={navLinkClass}>
              Track Order
            </NavLink>
          </nav>

          {/* Zone 3: Utilities & Primary Bag Action */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search garments"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#17191B] hover:text-[#294C45] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px] stroke-[1.5]" />
            </button>
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 text-[#17191B] hover:text-[#294C45] transition-colors hidden sm:inline-flex"
            >
              <Heart className="w-[18px] h-[18px] stroke-[1.5]" />
              {localWishlist.length > 0 && (
                <span className="absolute top-1 right-1 font-mono text-[10px] leading-none text-[#294C45] font-medium tabular-nums">
                  {localWishlist.length}
                </span>
              )}
            </Link>
            <Link
              to="/account"
              aria-label={user ? 'My Account' : 'Sign In'}
              className="p-2 text-[#17191B] hover:text-[#294C45] transition-colors"
            >
              <User className="w-[18px] h-[18px] stroke-[1.5]" />
            </Link>
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#17191B] text-[#F5F3EE] text-xs font-medium tracking-wider uppercase hover:bg-[#294C45] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Bag</span>
              <span className="font-mono tabular-nums">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#17191B]/10 bg-[#F5F3EE] px-4 sm:px-6 lg:px-8 py-4">
            <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex items-center gap-3">
              <Search className="w-4 h-4 text-[#737B80] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search overshirts, hoodies, linen shirts, trousers..."
                autoFocus
                className="flex-1 bg-transparent text-sm text-[#17191B] placeholder:text-[#737B80] focus:outline-none py-1.5"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] transition-colors cursor-pointer whitespace-nowrap"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-2 text-[#737B80] hover:text-[#17191B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#17191B]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-[#F5F3EE] h-full flex flex-col justify-between p-6 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#17191B]/10">
                <span className="font-serif text-xl font-semibold tracking-[0.18em]">
                  {settings.storeName || 'TWRSTOREE'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-[#17191B] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="mt-5 mb-6 flex border-b border-[#17191B]/20 pb-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search catalog..."
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                />
                <button type="submit" aria-label="Submit search" className="text-[#17191B] p-1">
                  <Search className="w-4 h-4" />
                </button>
              </form>

              <nav className="flex flex-col space-y-1">
                {[
                  { to: '/shop', label: 'Shop All Products' },
                  { to: '/collections/men', label: "Men's Collection" },
                  { to: '/shop?category=Co-Ords', label: 'Co-Ord Sets & Combos' },
                  { to: '/collections/unisex', label: 'Unisex Streetwear' },
                  { to: '/wishlist', label: `Wishlist (${localWishlist.length})` },
                  { to: '/track-order', label: 'Order Tracking' },
                  { to: '/account', label: user ? 'My Account' : 'Sign In' },
                  { to: '/about', label: 'About Us' },
                  { to: '/contact', label: 'Contact Us' },
                  { to: '/faqs', label: 'FAQs' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-sm tracking-wide text-[#17191B] hover:text-[#294C45] min-h-[44px] flex items-center"
                  >
                    {item.label}
                  </Link>
                ))}
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-xs uppercase tracking-widest text-[#294C45] font-medium pt-3 border-t border-[#17191B]/10"
                  >
                    Admin Console
                  </Link>
                )}
              </nav>
            </div>

            <div className="pt-6 border-t border-[#17191B]/10 text-xs text-[#737B80] space-y-2">
              <p>Complimentary delivery above ₹{settings.freeShippingThreshold.toLocaleString('en-IN')}</p>
              <p>{settings.returnWindowDays}-day return policy · Pan-India shipping</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
