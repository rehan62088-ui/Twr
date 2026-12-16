import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/types';
import { ResilientImage } from './ResilientImage';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    settings,
  } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const remainingForFreeShipping = Math.max(0, settings.freeShippingThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#17191B]/50 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-[#F5F3EE] h-full flex flex-col border-l border-[#17191B]/10">
        <div className="px-6 py-5 border-b border-[#17191B]/10 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#17191B]">Shopping Bag</h2>
            <p className="text-xs text-[#737B80] font-mono tabular-nums mt-0.5">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#17191B] hover:text-[#294C45] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shipping threshold indicator */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#EAE6DE] text-xs text-[#17191B]">
            {remainingForFreeShipping === 0 ? (
              <span className="text-[#294C45] font-medium">
                Your order qualifies for complimentary pan-India delivery.
              </span>
            ) : (
              <span>
                Add <span className="font-mono font-medium tabular-nums">{formatINR(remainingForFreeShipping)}</span> more for complimentary delivery.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 stroke-[1.25] text-[#737B80] mb-4" />
              <p className="font-serif text-xl text-[#17191B] mb-2">Your shopping bag is empty</p>
              <p className="text-sm text-[#737B80] max-w-xs mb-6">
                Explore our curated silhouettes across Men&apos;s, Women&apos;s, and Unisex wardrobes.
              </p>
              <Link
                to="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="px-6 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors"
              >
                Explore Shop
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#17191B]/10">
              {cart.map((item) => (
                <li
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="py-5 first:pt-0 flex gap-4"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={() => setCartDrawerOpen(false)}
                    className="w-20 h-26 shrink-0 bg-[#EAE6DE] overflow-hidden"
                  >
                    <ResilientImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="text-sm font-medium text-[#17191B] hover:text-[#294C45] line-clamp-2"
                        >
                          {item.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.size, item.color)}
                          aria-label={`Remove ${item.title}`}
                          className="text-[#737B80] hover:text-[#17191B] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-[#737B80] mt-1">
                        Size {item.size} · {item.color}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <div className="inline-flex items-center border border-[#17191B]/20">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.size, item.color, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#17191B] hover:bg-[#17191B]/5 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.size, item.color, item.quantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#17191B] hover:bg-[#17191B]/5 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-medium tabular-nums text-[#17191B]">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#17191B]/10 bg-white space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#737B80]">Subtotal</span>
              <span className="font-mono text-base font-semibold tabular-nums text-[#17191B]">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#737B80]">
              Taxes included. Shipping and coupon discounts calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="py-3 px-4 border border-[#17191B] text-[#17191B] text-xs font-medium uppercase tracking-widest text-center hover:bg-[#17191B]/5 transition-colors whitespace-nowrap"
              >
                View Bag
              </Link>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 px-4 bg-[#17191B] text-[#F5F3EE] text-xs font-medium uppercase tracking-widest hover:bg-[#294C45] transition-colors cursor-pointer whitespace-nowrap"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
