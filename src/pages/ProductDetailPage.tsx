import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Check,
  Heart,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { getShopifyImageVariant, ResilientImage } from '../components/ResilientImage';
import {
  cmToFeetInches,
  DEFAULT_FIT_PROFILE,
  loadStoredFitProfile,
  recommendBestSize,
  saveFitProfile,
  SizeFitModal,
  type FitProfile,
} from '../components/SizeFitModal';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import {
  formatFirestoreDate,
  formatINR,
  sanitizeId,
  type ReviewRecord,
} from '../lib/types';

interface PincodeResponse {
  serviceable: boolean;
  source?: string;
  region?: string;
  codAvailable?: boolean;
  estimatedDays?: string;
  note?: string;
  error?: string;
}

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { products, settings, addToCart, showToast, isUsingDemoPreview } = useStore();
  const { user, localWishlist, toggleWishlist, signInWithGoogle } = useAuth();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [fitProfile, setFitProfile] = useState<FitProfile>(
    () => loadStoredFitProfile() || DEFAULT_FIT_PROFILE
  );
  const [hasCustomFitProfile, setHasCustomFitProfile] = useState<boolean>(
    () => loadStoredFitProfile() !== null
  );

  // Pincode checker state
  const [pincode, setPincode] = useState('');
  const [pincodeChecking, setPincodeChecking] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<PincodeResponse | null>(null);

  // Live reviews for this product
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedImageIdx(0);
      setSelectedSize(product.sizes[0] || 'M');
      setSelectedColor(product.colors[0] || 'Graphite Black');
      setPincodeResult(null);
    }
  }, [product?.id]);

  useEffect(() => {
    if (!product || isUsingDemoPreview) {
      setReviews([]);
      return;
    }
    const qApproved = query(
      collection(db, 'reviews'),
      where('productId', '==', product.id),
      where('approved', '==', true)
    );
    const unsub = onSnapshot(
      qApproved,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setReviews(list);
      },
      () => {
        setReviews([]);
      }
    );
    return () => unsub();
  }, [product?.id, isUsingDemoPreview]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-3">Catalog</p>
        <h1 className="font-serif text-4xl mb-4">Garment Not Found</h1>
        <p className="text-sm text-[#737B80] mb-8">
          This piece may have been archived or moved to a seasonal collection.
        </p>
        <Link
          to="/shop"
          className="inline-block px-7 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const isWishlisted = localWishlist.includes(product.id);
  const inStock = product.stock > 0;
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  const relatedProducts = products
    .filter((p) => p.id !== product.id && (p.category === product.category || p.gender === product.gender))
    .slice(0, 3);

  const fitRecommendation = recommendBestSize(product, fitProfile);
  const { feet: fitFeet, inches: fitInches } = cmToFeetInches(fitProfile.heightCm);

  const handleSaveFitProfile = (next: FitProfile) => {
    setFitProfile(next);
    setHasCustomFitProfile(true);
    saveFitProfile(next);
  };

  const buildCartPayload = () => ({
    productId: product.id,
    title: product.title,
    slug: product.slug,
    price: product.price,
    image: product.images[0] || '',
    size: selectedSize || product.sizes[0] || 'M',
    color: selectedColor || product.colors[0] || 'Graphite Black',
    quantity: 1,
    codAvailable: product.codAvailable,
    fulfilmentMode: product.fulfilmentMode,
    sku: product.sku,
    isDemo: product.isDemo,
  });

  const handlePincodeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setPincodeResult({ serviceable: false, error: 'Enter a valid 6-digit Indian pincode.' });
      return;
    }
    setPincodeChecking(true);
    try {
      const res = await fetch('/api/shipping/pincode-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincode: cleaned }),
      });
      const data = (await res.json()) as PincodeResponse;
      setPincodeResult(data);
    } catch {
      setPincodeResult({
        serviceable: false,
        error: 'Unable to check pincode right now. Please try again.',
      });
    } finally {
      setPincodeChecking(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a product review.', 'error');
      return;
    }
    if (isUsingDemoPreview) {
      showToast('Reviews can be submitted once real products are published in Firestore.', 'error');
      return;
    }
    if (reviewTitle.trim().length < 2 || reviewComment.trim().length < 5) {
      showToast('Please enter a review headline and comment.', 'error');
      return;
    }

    setSubmittingReview(true);
    try {
      const revId = sanitizeId(`rev_${Date.now()}_${user.uid.slice(0, 6)}`);
      await setDoc(doc(db, 'reviews', revId), {
        productId: product.id,
        productTitle: product.title.slice(0, 140),
        userId: user.uid,
        authorName: (user.displayName || 'TWRSTOREE Client').slice(0, 80),
        rating: reviewRating,
        title: reviewTitle.trim().slice(0, 120),
        comment: reviewComment.trim().slice(0, 1200),
        verifiedPurchase: false,
        approved: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      showToast('Thank you. Your review has been submitted for moderation.', 'success');
    } catch {
      showToast('Could not submit review. Ensure the product exists in live inventory.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 lg:pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#737B80] mb-8 flex items-center gap-2">
        <Link to="/" className="hover:text-[#17191B]">Home</Link>
        <span>/</span>
        <Link to={`/collections/${product.gender}`} className="capitalize hover:text-[#17191B]">
          {product.gender}
        </Link>
        <span>/</span>
        <span className="text-[#17191B] truncate">{product.title}</span>
      </nav>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Sticky Multi-Image Gallery + Zoom */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div
            onClick={() => setZoomActive(true)}
            className="relative aspect-[4/5] bg-[#EFECE6] overflow-hidden group cursor-zoom-in"
          >
            <ResilientImage
              src={product.images[selectedImageIdx] || product.images[0]}
              alt={product.title}
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="w-full h-full object-contain transition-transform duration-500"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomActive(true);
              }}
              aria-label="Zoom garment photography"
              className="absolute bottom-4 right-4 px-3.5 py-2 bg-[#F5F3EE]/92 text-[#17191B] text-xs uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#17191B] hover:text-[#F5F3EE] transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              Zoom
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`aspect-[3/4] bg-[#EFECE6] overflow-hidden border transition-all cursor-pointer ${
                    selectedImageIdx === idx
                      ? 'border-[#17191B] opacity-100'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <ResilientImage
                    src={img}
                    alt={`${product.title} view ${idx + 1}`}
                    sizes="(max-width: 640px) 25vw, 140px"
                    className="w-full h-full object-cover object-[50%_18%]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Column */}
        <div className="lg:col-span-5 space-y-7">
          <div className="space-y-3 border-b border-[#17191B]/10 pb-6">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#737B80]">
              <span>{product.category}</span>
              <span>·</span>
              <span className="capitalize">{product.gender}</span>
              <span>·</span>
              <span className="font-mono">{product.sku}</span>
              {product.isDemo && (
                <>
                  <span>·</span>
                  <span className="text-[#294C45] font-medium">Demo Item</span>
                </>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#17191B] leading-tight">
              {product.title}
            </h1>

            <div className="flex items-baseline gap-3 pt-1 font-mono tabular-nums">
              <span className="text-2xl font-medium text-[#17191B]">
                {formatINR(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <>
                  <span className="text-base text-[#737B80] line-through">
                    {formatINR(product.compareAtPrice)}
                  </span>
                  <span className="text-xs font-sans uppercase tracking-wider text-[#294C45] font-semibold">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#737B80]">Inclusive of all taxes (MRP)</p>
          </div>

          {/* Color Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] text-[#737B80]">Color</span>
              <span className="font-medium text-[#17191B]">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`px-4 py-2 text-xs border transition-colors cursor-pointer ${
                    selectedColor === color
                      ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                      : 'bg-white text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector + Smart Fit Finder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="uppercase tracking-[0.14em] text-[#737B80]">Select Size</span>
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#17191B] hover:text-[#294C45] underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                <Ruler className="w-3.5 h-3.5" />
                Find Best Size &amp; Chart
              </button>
            </div>

            <div className="p-3 bg-white border border-[#17191B]/12 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                {hasCustomFitProfile ? (
                  <p className="text-[#17191B]">
                    Best fit ({fitFeet}&prime;{fitInches}&Prime;, {fitProfile.weightKg} kg,{' '}
                    <span className="capitalize">{fitProfile.bodyBuild}</span>):{' '}
                    <strong className="font-mono text-[#294C45]">
                      Size {fitRecommendation.primarySize}
                    </strong>
                  </p>
                ) : (
                  <p className="text-[#737B80]">
                    Apni height, weight aur body build se sahi size check karein.
                  </p>
                )}
              </div>
              {hasCustomFitProfile ? (
                <div className="flex items-center gap-2 shrink-0">
                  {selectedSize !== fitRecommendation.primarySize && (
                    <button
                      type="button"
                      onClick={() => setSelectedSize(fitRecommendation.primarySize)}
                      className="px-2.5 py-1 bg-[#294C45] text-[#F5F3EE] text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
                    >
                      Apply {fitRecommendation.primarySize}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSizeChartOpen(true)}
                    className="text-[11px] uppercase tracking-wider text-[#17191B] underline underline-offset-2 cursor-pointer whitespace-nowrap"
                  >
                    Edit Fit
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="px-3 py-1.5 bg-[#17191B] text-[#F5F3EE] text-[11px] uppercase tracking-wider hover:bg-[#294C45] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Check My Size
                </button>
              )}
            </div>

            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`py-2.5 min-h-[42px] text-xs font-medium border transition-colors cursor-pointer ${
                    selectedSize === size
                      ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                      : 'bg-white text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#737B80]">
              {inStock ? (
                <span className="text-[#294C45] font-medium">
                  In Stock · {product.stock <= 5 ? `Only ${product.stock} left` : 'Ready to dispatch'}
                </span>
              ) : (
                <span className="text-red-700 font-medium">Currently Out of Stock</span>
              )}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={!inStock}
                onClick={() => addToCart(buildCartPayload(), true)}
                className="flex-1 py-4 px-6 bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#294C45] transition-colors disabled:opacity-40 cursor-pointer"
              >
                {inStock ? 'Add to Shopping Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                onClick={() => void toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className="w-14 border border-[#17191B]/20 bg-white flex items-center justify-center text-[#17191B] hover:border-[#17191B] transition-colors cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current text-[#294C45]' : ''}`} />
              </button>
            </div>
            <button
              type="button"
              disabled={!inStock}
              onClick={() => {
                addToCart(buildCartPayload(), false);
                navigate('/checkout');
              }}
              className="w-full py-3.5 px-6 border border-[#17191B] text-[#17191B] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#17191B] hover:text-[#F5F3EE] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Buy Now
            </button>
          </div>

          {/* Pincode Delivery Checker */}
          <div className="border border-[#17191B]/12 bg-white p-5 space-y-3">
            <p className="text-xs uppercase tracking-[0.14em] text-[#17191B] font-medium">
              Check Delivery &amp; COD Availability
            </p>
            <form onSubmit={handlePincodeCheck} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit pincode (e.g. 400001)"
                className="flex-1 px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono tabular-nums focus:outline-none focus:border-[#17191B]"
              />
              <button
                type="submit"
                disabled={pincodeChecking}
                className="px-4 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {pincodeChecking ? 'Checking' : 'Check'}
              </button>
            </form>

            {pincodeResult && (
              <div className="text-xs pt-2 border-t border-[#17191B]/10 space-y-1">
                {pincodeResult.serviceable ? (
                  <>
                    <p className="text-[#294C45] font-medium flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      Deliverable · Estimated {pincodeResult.estimatedDays}
                      {pincodeResult.region ? ` (${pincodeResult.region})` : ''}
                    </p>
                    <p className="text-[#737B80]">
                      Cash on Delivery:{' '}
                      <strong className="text-[#17191B]">
                        {product.codAvailable && settings.codEnabled && pincodeResult.codAvailable
                          ? 'Available'
                          : 'Prepaid Only'}
                      </strong>
                    </p>
                    {pincodeResult.note && (
                      <p className="text-[11px] text-[#737B80]">{pincodeResult.note}</p>
                    )}
                  </>
                ) : (
                  <p className="text-red-700">{pincodeResult.error || 'Pincode not serviceable.'}</p>
                )}
              </div>
            )}
          </div>

          {/* Description & Policies */}
          <div className="space-y-5 pt-2 border-t border-[#17191B]/10 text-sm text-[#737B80] leading-relaxed">
            <div>
              <h2 className="font-sans text-xs uppercase tracking-[0.16em] text-[#17191B] font-semibold mb-2">
                Silhouette &amp; Details
              </h2>
              <p>{product.description}</p>
            </div>

            {product.fabricCare && (
              <div>
                <h2 className="font-sans text-xs uppercase tracking-[0.16em] text-[#17191B] font-semibold mb-2">
                  Fabric &amp; Care
                </h2>
                <p>{product.fabricCare}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#17191B]/10 text-xs">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#294C45] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#17191B] font-medium">Pan-India Shipping</p>
                  <p className="text-[#737B80]">
                    Free above {formatINR(settings.freeShippingThreshold)} · Standard {formatINR(settings.standardShippingFee)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#294C45] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#17191B] font-medium">{settings.returnWindowDays}-Day Easy Returns</p>
                  <p className="text-[#737B80]">
                    {product.codAvailable && settings.codEnabled
                      ? `COD available (₹${settings.codFee} handling)`
                      : 'Prepaid orders only'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-20 pt-14 border-t border-[#17191B]/10 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#737B80]">Customer Reviews</p>
          <h2 className="font-serif text-3xl font-normal text-[#17191B]">
            Share Your Impressions
          </h2>

          {user ? (
            <form onSubmit={handleReviewSubmit} className="space-y-4 bg-white border border-[#17191B]/10 p-6">
              <div>
                <span className="block text-xs uppercase tracking-wider text-[#737B80] mb-2">
                  Rating
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1 text-[#294C45] cursor-pointer"
                    >
                      <Star className={`w-5 h-5 ${star <= reviewRating ? 'fill-current' : 'opacity-25'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="review-title" className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Headline
                </label>
                <input
                  id="review-title"
                  type="text"
                  required
                  maxLength={120}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Fit, drape, fabric weight..."
                  className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <div>
                <label htmlFor="review-comment" className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Your Review
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  required
                  maxLength={1200}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share honest feedback on sizing, fabric quality, and finish."
                  className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors cursor-pointer disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review for Moderation'}
              </button>
            </form>
          ) : (
            <div className="bg-white border border-[#17191B]/10 p-6 space-y-4">
              <p className="text-sm text-[#737B80]">
                Sign in with your Google account to submit a verified customer review.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-5 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors cursor-pointer"
              >
                Sign In to Review
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-sans text-xs uppercase tracking-[0.16em] text-[#737B80]">
              Published Reviews ({reviews.length})
            </h3>
          </div>
          {reviews.length === 0 ? (
            <div className="border border-[#17191B]/10 bg-white p-10 text-center">
              <p className="font-serif text-xl text-[#17191B] mb-2">No published reviews yet</p>
              <p className="text-sm text-[#737B80]">
                Be the first customer to review this garment after trying it.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <article key={rev.id} className="border border-[#17191B]/10 bg-white p-6">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div className="flex items-center gap-1 text-[#294C45]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'opacity-25'}`} />
                    ))}
                  </div>
                  <span className="text-xs text-[#737B80]">
                    {rev.authorName} · {formatFirestoreDate(rev.createdAt)}
                  </span>
                </div>
                <h4 className="font-medium text-sm text-[#17191B] mb-1">{rev.title}</h4>
                <p className="text-sm text-[#737B80] leading-relaxed">{rev.comment}</p>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#17191B]/10">
          <h2 className="font-serif text-3xl font-normal text-[#17191B] mb-8">
            Complementary Pieces
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      {zoomActive && (
        <div
          className="fixed inset-0 z-50 bg-[#17191B]/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomActive(false)}
        >
          <button
            type="button"
            onClick={() => setZoomActive(false)}
            aria-label="Close zoomed image"
            className="absolute top-5 right-5 p-2.5 bg-[#F5F3EE] text-[#17191B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={getShopifyImageVariant(product.images[selectedImageIdx] || product.images[0] || '', 1600)}
            alt={product.title}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] object-contain"
          />
        </div>
      )}

      {/* Interactive Fit Finder & Size Chart Modal */}
      <SizeFitModal
        open={sizeChartOpen}
        onClose={() => setSizeChartOpen(false)}
        product={product}
        selectedSize={selectedSize}
        fitProfile={fitProfile}
        onSaveProfile={handleSaveFitProfile}
        onSelectSize={(size) => setSelectedSize(size)}
      />

      {/* Mobile Sticky Quick Purchase Bar (<= 15% mobile viewport cap) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F5F3EE]/95 backdrop-blur-sm border-t border-[#17191B]/15 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-[#737B80] truncate">{product.title}</p>
          <p className="font-mono text-sm font-semibold tabular-nums text-[#17191B]">
            {formatINR(product.price)}{' '}
            <span className="font-sans text-[11px] font-normal text-[#737B80]">
              · Size {selectedSize || product.sizes[0] || 'M'}
            </span>
          </p>
        </div>
        <button
          type="button"
          disabled={!inStock}
          onClick={() => addToCart(buildCartPayload(), true)}
          className="px-5 py-3 min-h-[44px] bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-wider hover:bg-[#294C45] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
        >
          {inStock ? 'Add to Bag' : 'Sold Out'}
        </button>
      </div>
    </div>
  );
}
