import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/types';

export function CartPage() {
  const {
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    settings,
    appliedCoupon,
    couponDiscount,
    applyCouponCode,
    removeCoupon,
  } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const shippingFee =
    cartSubtotal === 0 || cartSubtotal >= settings.freeShippingThreshold
      ? 0
      : settings.standardShippingFee;
  const total = Math.max(0, cartSubtotal - couponDiscount + shippingFee);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    const res = await applyCouponCode(couponInput);
    setCouponFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
    setApplyingCoupon(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-8 border-b border-[#17191B]/10 mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">Your Selection</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">
          Shopping Bag
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="border border-[#17191B]/10 bg-white p-14 text-center max-w-xl mx-auto">
          <ShoppingBag className="w-8 h-8 stroke-[1.25] text-[#737B80] mx-auto mb-4" />
          <h2 className="font-serif text-2xl mb-2">Your bag is currently empty</h2>
          <p className="text-sm text-[#737B80] mb-7">
            Discover timeless silhouettes crafted for the modern Indian wardrobe.
          </p>
          <Link
            to="/shop"
            className="inline-block px-7 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Line Items */}
          <div className="lg:col-span-8 bg-white border border-[#17191B]/10 divide-y divide-[#17191B]/10">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="w-24 h-32 shrink-0 bg-[#EAE6DE] overflow-hidden"
                >
                  <ResilientImage
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        to={`/product/${item.slug}`}
                        className="text-base font-medium text-[#17191B] hover:text-[#294C45]"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-[#737B80] mt-1">
                        Size {item.size} · {item.color} · SKU {item.sku}
                      </p>
                      <p className="text-[11px] text-[#737B80] mt-1">
                        {item.codAvailable ? 'COD Eligible' : 'Prepaid Only'}
                        {item.isDemo ? ' · Demo Item' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.size, item.color)}
                      aria-label={`Remove ${item.title}`}
                      className="text-[#737B80] hover:text-[#17191B] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#17191B]/20">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#17191B]/5 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono text-xs tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#17191B]/5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-mono text-base font-medium tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Card */}
          <aside className="lg:col-span-4 bg-white border border-[#17191B]/10 p-6 sm:p-7 space-y-6">
            <h2 className="font-serif text-2xl font-normal">Order Summary</h2>

            {/* Coupon Code */}
            <div className="space-y-2.5 pb-5 border-b border-[#17191B]/10">
              <label htmlFor="cart-coupon" className="block text-xs uppercase tracking-[0.14em] text-[#737B80]">
                Discount Coupon
              </label>
              {appliedCoupon ? (
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#F5F3EE] border border-[#294C45]/30 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#294C45] font-medium">
                    <Tag className="w-3.5 h-3.5" />
                    {appliedCoupon.code} (-{formatINR(couponDiscount)})
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    aria-label="Remove coupon"
                    className="text-[#737B80] hover:text-[#17191B] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    id="cart-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2 border border-[#17191B]/15 text-xs font-mono uppercase focus:outline-none focus:border-[#17191B]"
                  />
                  <button
                    type="submit"
                    disabled={applyingCoupon}
                    className="px-4 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponFeedback && (
                <p className={`text-xs ${couponFeedback.ok ? 'text-[#294C45]' : 'text-red-700'}`}>
                  {couponFeedback.text}
                </p>
              )}
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#737B80]">Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#294C45]">
                  <span>Coupon Discount</span>
                  <span className="font-mono tabular-nums">-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#737B80]">Shipping</span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-4 border-t border-[#17191B]/10 text-base font-medium">
                <span>Estimated Total</span>
                <span className="font-mono tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-4 bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#294C45] transition-colors cursor-pointer"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-[#737B80] leading-relaxed">
              Cash on Delivery and Online Payments available at checkout. {settings.returnWindowDays}
              -day easy return policy on eligible garments.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
