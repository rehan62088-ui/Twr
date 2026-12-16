import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { ArrowRight, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';
import { useStore } from '../context/StoreContext';
import { STORE_MEDIA_ASSETS } from '../lib/assets';
import { db } from '../lib/firebase';
import { formatINR, PRODUCT_CATEGORIES, type ReviewRecord } from '../lib/types';

type ShowcaseTab = 'new' | 'bestsellers' | 'trending' | 'featured';

export function HomePage() {
  const { products, isUsingDemoPreview, productsLoading, settings } = useStore();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('new');
  const [heroLookIdx, setHeroLookIdx] = useState(0);
  const [approvedReviews, setApprovedReviews] = useState<ReviewRecord[]>([]);

  useEffect(() => {
    const revQuery = query(collection(db, 'reviews'), where('approved', '==', true));
    const unsub = onSnapshot(
      revQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
          .slice(0, 6);
        setApprovedReviews(list);
      },
      () => {
        setApprovedReviews([]);
      }
    );
    return () => unsub();
  }, []);

  const heroLooks = useMemo(() => {
    const preferredSlugs = [
      'men-s-checked-shirt-wide-leg-trousers-korean-old-money-outfit',
      'men-s-brown-high-waist-pleated-wide-leg-trousers-formal-straight-fit-pants',
      'black-red-f1-racing-jacket-for-men-embroidered-biker-bomber-jacket',
    ];
    const picked = preferredSlugs
      .map((s) => products.find((p) => p.slug === s))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (picked.length > 0) {
      return picked.map((p) => ({
        title: p.title,
        price: p.price,
        category: p.category,
        image: p.images[0],
        to: `/product/${p.slug}`,
      }));
    }

    return [
      {
        title: "Men's Checked Shirt & Wide-Leg Trousers",
        price: 3890,
        category: 'Co-Ords',
        image: STORE_MEDIA_ASSETS.heroCampaign,
        to: '/shop?category=Co-Ords',
      },
      {
        title: 'Brown High-Waist Pleated Trousers',
        price: 2790,
        category: 'Trousers',
        image: STORE_MEDIA_ASSETS.mensCollection,
        to: '/shop?category=Trousers',
      },
      {
        title: 'Black & Red F1 Racing Jacket',
        price: 1456,
        category: 'Jackets',
        image: STORE_MEDIA_ASSETS.studioShowcase,
        to: '/shop?category=Jackets',
      },
    ];
  }, [products]);

  const activeHeroLook = heroLooks[heroLookIdx] || heroLooks[0];

  const displayedProducts = useMemo(() => {
    let filtered = products;
    if (activeTab === 'new') {
      filtered = products.filter((p) => p.isNewArrival);
    } else if (activeTab === 'bestsellers') {
      filtered = products.filter((p) => p.isBestSeller);
    } else if (activeTab === 'trending') {
      filtered = products.filter((p) => p.isTrending);
    } else if (activeTab === 'featured') {
      filtered = products.filter((p) => p.featured);
    }
    return (filtered.length > 0 ? filtered : products).slice(0, 12);
  }, [products, activeTab]);

  return (
    <div>
      {/* 1. Real Storefront Hero Section (Mobile-First Image + Real Catalog Looks) */}
      <section className="relative bg-[#17191B] text-[#F5F3EE] overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch lg:min-h-[620px]">
          {/* Copy Column */}
          <div className="lg:col-span-6 px-4 sm:px-8 lg:px-12 py-9 sm:py-12 lg:py-16 flex flex-col justify-center order-last lg:order-first">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[#B5A58C] mb-3.5">
              {settings.heroEyebrow || 'New Season Drop · @twrstoree'}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.25rem] font-normal leading-[1.08] tracking-tight text-[#F5F3EE] mb-4 sm:mb-5">
              {settings.heroHeadline || 'Old Money Tailoring & Everyday Streetwear.'}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#F5F3EE]/80 leading-relaxed max-w-lg mb-7">
              {settings.heroSubheadline ||
                'Pleated wide-leg trousers, vintage-wash baggy jeans, coordinated shirt sets, jackets, and boots — ready to ship across India.'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 min-h-[44px] bg-[#F5F3EE] text-[#17191B] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#B5A58C] transition-colors whitespace-nowrap"
              >
                {settings.heroCtaText || 'Shop All Products'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/shop?category=Co-Ords"
                className="inline-flex items-center justify-center px-5 sm:px-6 py-3.5 min-h-[44px] border border-[#F5F3EE]/35 text-[#F5F3EE] text-xs uppercase tracking-[0.16em] hover:border-[#F5F3EE] transition-colors whitespace-nowrap"
              >
                Co-Ord Sets
              </Link>
            </div>
            <div className="mt-7 sm:mt-9 pt-5 border-t border-[#F5F3EE]/12 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[#B5A58C]">
              <span>Starting ₹499</span>
              <span aria-hidden="true">·</span>
              <span>Cash on Delivery</span>
              <span aria-hidden="true">·</span>
              <span>Direct UPI QR</span>
              <span aria-hidden="true">·</span>
              <span>{settings.returnWindowDays}-Day Returns</span>
            </div>
          </div>

          {/* Real Product Photography Column (Shown first on mobile for instant visual impact) */}
          <div className="lg:col-span-6 relative aspect-[4/4.3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[620px] bg-[#222528] order-first lg:order-last overflow-hidden">
            <Link to={activeHeroLook.to} className="block w-full h-full">
              <ResilientImage
                src={activeHeroLook.image}
                alt={activeHeroLook.title}
                fallbackTitle={activeHeroLook.title}
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="w-full h-full object-cover object-[50%_20%] lg:absolute lg:inset-0 transition-transform duration-700 hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#17191B]/85 via-[#17191B]/15 to-transparent pointer-events-none" />
            </Link>

            {/* Real Featured Look Selector Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <Link to={activeHeroLook.to} className="min-w-0 group">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#B5A58C]">
                  {activeHeroLook.category}
                </p>
                <p className="text-sm sm:text-base font-medium text-[#F5F3EE] truncate group-hover:underline">
                  {activeHeroLook.title}
                </p>
                <p className="font-mono text-xs sm:text-sm text-[#F5F3EE]/90 tabular-nums mt-0.5">
                  {formatINR(activeHeroLook.price)}
                </p>
              </Link>

              {heroLooks.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  {heroLooks.map((look, idx) => (
                    <button
                      key={look.to}
                      type="button"
                      onClick={() => setHeroLookIdx(idx)}
                      aria-label={`View ${look.title}`}
                      className={`w-11 h-14 overflow-hidden border transition-all cursor-pointer ${
                        heroLookIdx === idx
                          ? 'border-[#F5F3EE] opacity-100 scale-105'
                          : 'border-[#F5F3EE]/30 opacity-65 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={look.image}
                        alt={look.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Collection & Category (100% Real Store Photography) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-1.5">
              Curated Categories
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#17191B]">
              Shop by Collection
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#17191B] hover:text-[#294C45] border-b border-[#17191B]/30 pb-1 self-start sm:self-auto whitespace-nowrap"
          >
            View All {products.length || 39} Items
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-8">
          {[
            {
              title: "Men's Tailored & Shirts",
              subtitle: 'Pleated wide-leg trousers, baggy denim & button-down shirts',
              to: '/collections/men',
              image: STORE_MEDIA_ASSETS.mensCollection,
            },
            {
              title: 'Co-Ord Sets & Combos',
              subtitle: 'Matching resort shirts, wide-leg pants & ready-to-wear sets',
              to: '/shop?category=Co-Ords',
              image: STORE_MEDIA_ASSETS.coOrdsCollection,
            },
            {
              title: 'Unisex Streetwear & Footwear',
              subtitle: 'Boxy zip hoodies, biker jackets, chunky boots & sneakers',
              to: '/collections/unisex',
              image: STORE_MEDIA_ASSETS.unisexCollection,
            },
          ].map((col) => (
            <Link key={col.to} to={col.to} className="group block">
              <div className="relative aspect-[4/4.5] sm:aspect-[3/4] overflow-hidden bg-[#EAE6DE] mb-3">
                <ResilientImage
                  src={col.image}
                  alt={col.title}
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="w-full h-full object-cover object-[50%_18%] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#17191B]/75 via-[#17191B]/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-[#F5F3EE]">
                  <h3 className="font-serif text-2xl font-normal mb-1">{col.title}</h3>
                  <p className="text-xs text-[#F5F3EE]/85 leading-relaxed mb-3">{col.subtitle}</p>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#B5A58C] group-hover:text-[#F5F3EE] transition-colors">
                    Explore
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Mobile-friendly horizontal scrollable category bar */}
        <div className="mt-8 pt-5 border-t border-[#17191B]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs uppercase tracking-[0.16em] text-[#737B80] shrink-0">
            Browse Category
          </span>
          <div className="flex items-center gap-5 overflow-x-auto pb-1">
            {PRODUCT_CATEGORIES.map((cat) => (
              <Link
                key={cat}
                to={`/shop?category=${encodeURIComponent(cat)}`}
                className="text-sm text-[#17191B] hover:text-[#294C45] transition-colors whitespace-nowrap py-1.5 shrink-0"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Tabbed Signature Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 sm:mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-1.5">
              TWRSTOREE Catalog
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#17191B]">
              Signature Pieces
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EAE6DE] self-start md:self-auto overflow-x-auto max-w-full">
            {(
              [
                { id: 'new', label: 'New Arrivals' },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'trending', label: 'Trending' },
                { id: 'featured', label: 'Featured' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 sm:px-4 py-2.5 text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[#17191B] text-[#F5F3EE] font-medium'
                    : 'text-[#737B80] hover:text-[#17191B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {isUsingDemoPreview && (
          <div className="mb-8 px-5 py-3.5 border border-[#B5A58C]/60 bg-white text-xs text-[#17191B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              <strong>Sample Preview Active:</strong> Sync the real store products from Admin to replace preview items.
            </span>
          </div>
        )}

        {productsLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-[3/4] bg-[#E5E0D7] mb-3" />
                <div className="h-3 w-20 bg-[#E5E0D7] mb-2" />
                <div className="h-4 w-3/4 bg-[#E5E0D7] mb-2" />
                <div className="h-4 w-24 bg-[#E5E0D7]" />
              </div>
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="border border-[#17191B]/10 bg-white p-10 text-center">
            <h3 className="font-serif text-2xl mb-2">Restocking Soon</h3>
            <p className="text-sm text-[#737B80] max-w-md mx-auto">
              New products are being prepared. Check back shortly or subscribe below for updates.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:gap-x-8 lg:gap-y-12">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {products.length > displayedProducts.length && (
              <div className="mt-10 sm:mt-12 text-center">
                <Link
                  to="/shop"
                  className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 min-h-[44px] bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#294C45] transition-colors"
                >
                  View All {products.length} Products
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </>
        )}
      </section>

      {/* 4. Real Brand Overview Section */}
      <section className="bg-white border-y border-[#17191B]/10 py-14 sm:py-20 mt-4 sm:mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/5] max-w-lg mx-auto lg:max-w-none overflow-hidden bg-[#EAE6DE]">
              <ResilientImage
                src={STORE_MEDIA_ASSETS.brandStory}
                alt="Old Money Textured White Resort Shirt by TWRSTOREE"
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="w-full h-full object-cover object-[50%_15%]"
              />
            </div>
          </div>
          <div className="lg:col-span-6 lg:pl-6 space-y-5 sm:space-y-6">
            <p className="text-xs uppercase tracking-[0.2em] text-[#294C45] font-medium">
              About TWRSTOREE
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal leading-tight text-[#17191B]">
              {settings.brandStoryTitle || 'Clean Fits. Honest Pricing.'}
            </h2>
            <p className="text-[15px] text-[#737B80] leading-relaxed">
              {settings.brandStoryBody}
            </p>
            <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-4 border-t border-[#17191B]/10">
              <div>
                <p className="font-serif text-xl sm:text-2xl text-[#17191B]">₹499+</p>
                <p className="text-xs text-[#737B80] mt-1">Everyday Essentials</p>
              </div>
              <div>
                <p className="font-serif text-xl sm:text-2xl text-[#17191B]">Pan-India</p>
                <p className="text-xs text-[#737B80] mt-1">COD &amp; UPI Checkout</p>
              </div>
              <div>
                <p className="font-serif text-xl sm:text-2xl text-[#17191B]">{settings.returnWindowDays} Days</p>
                <p className="text-xs text-[#737B80] mt-1">Easy Exchanges</p>
              </div>
            </div>
            <div className="pt-1">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#17191B] border-b border-[#17191B] pb-1 hover:text-[#294C45] hover:border-[#294C45] transition-colors"
              >
                About Us
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Verified Customer Reviews & @twrstoree Real Product Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Live Approved Reviews */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-1.5">
                Customer Feedback
              </p>
              <h2 className="font-serif text-3xl font-normal text-[#17191B]">
                Verified Reviews
              </h2>
            </div>

            {approvedReviews.length === 0 ? (
              <div className="border border-[#17191B]/10 bg-white p-6 sm:p-8 space-y-3">
                <p className="font-serif text-xl text-[#17191B]">
                  Real customer reviews show here after orders are delivered.
                </p>
                <p className="text-sm text-[#737B80] leading-relaxed">
                  Only genuine customer feedback submitted on product pages appears here—no fake ratings.
                </p>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#294C45] font-medium pt-2"
                >
                  Browse Products
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {approvedReviews.slice(0, 3).map((review) => (
                  <article key={review.id} className="border border-[#17191B]/10 bg-white p-6">
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <div className="flex items-center gap-1 text-[#294C45]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-current' : 'opacity-25'}`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-[#737B80]">{review.authorName}</span>
                    </div>
                    <h3 className="font-sans text-sm font-semibold text-[#17191B] mb-1">
                      {review.title}
                    </h3>
                    <p className="text-sm text-[#737B80] leading-relaxed">{review.comment}</p>
                    {review.productTitle && (
                      <p className="text-[11px] uppercase tracking-wider text-[#B5A58C] mt-3">
                        {review.productTitle}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* @twrstoree Real Product Grid */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-1.5">
                  Featured Styles
                </p>
                <h2 className="font-serif text-3xl font-normal text-[#17191B]">
                  {settings.instagramHandle || '@twrstoree'}
                </h2>
              </div>
              <Link
                to="/shop"
                className="text-xs uppercase tracking-[0.14em] text-[#737B80] hover:text-[#17191B]"
              >
                Shop All
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
              {[
                { img: STORE_MEDIA_ASSETS.brandStory, caption: 'Resort & Casual Shirts', to: '/shop?category=Shirts' },
                { img: STORE_MEDIA_ASSETS.studioShowcase, caption: 'F1 & Zip Jackets', to: '/shop?category=Jackets' },
                { img: STORE_MEDIA_ASSETS.unisexCollection, caption: 'Boxy Zip Hoodies', to: '/shop?category=Hoodies' },
                { img: STORE_MEDIA_ASSETS.editorialLookbook, caption: 'Boots & Sneakers', to: '/shop?category=Accessories' },
              ].map((item, idx) => (
                <Link
                  key={idx}
                  to={item.to}
                  className="group relative aspect-square overflow-hidden bg-[#EAE6DE]"
                >
                  <ResilientImage
                    src={item.img}
                    alt={item.caption}
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="w-full h-full object-cover object-[50%_18%] transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#17191B]/75 via-[#17191B]/20 to-transparent p-3 sm:p-4">
                    <span className="text-xs font-medium text-[#F5F3EE]">
                      {item.caption}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
