import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { TWRSTOREE_CATALOG_PRODUCTS } from '../lib/twrstoreeCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_STORE_SETTINGS,
  type CartItem,
  type Category,
  type CouponRecord,
  type Product,
  type StoreSettings,
} from '../lib/types';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'success' | 'error';
}

interface StoreContextValue {
  products: Product[];
  isUsingDemoPreview: boolean;
  productsLoading: boolean;
  categories: Category[];
  settings: StoreSettings;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, size: string, color: string, quantity: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  appliedCoupon: CouponRecord | null;
  couponDiscount: number;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'neutral' | 'success' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_STORAGE_KEY = 'twrstoree_cart_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const showToast = (text: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  };

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    const productsQuery = query(collection(db, 'products'), where('status', '==', 'active'));
    const unsubProducts = onSnapshot(
      productsQuery,
      (snap) => {
        const items: Product[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        items.sort((a, b) => {
          const tA = a.createdAt?.toMillis?.() ?? 0;
          const tB = b.createdAt?.toMillis?.() ?? 0;
          return tB - tA;
        });
        setLiveProducts(items);
        setProductsLoading(false);
      },
      (error) => {
        setProductsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'products');
      }
    );

    const catQuery = query(collection(db, 'categories'), where('active', '==', true));
    const unsubCategories = onSnapshot(
      catQuery,
      (snap) => {
        const items: Category[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Category, 'id'>),
        }));
        items.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
        setCategories(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'categories');
      }
    );

    const settingsRef = doc(db, 'storeSettings', 'public');
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_STORE_SETTINGS, ...(snap.data() as Partial<StoreSettings>) });
        }
      },
      (error) => {
        console.warn('Could not load store settings, using defaults:', error);
      }
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubSettings();
    };
  }, []);

  const isUsingDemoPreview =
    !productsLoading && liveProducts.length > 0 && liveProducts.every((p) => Boolean(p.isDemo));
  const products: Product[] = useMemo(() => {
    if (liveProducts.length > 0) return liveProducts;
    if (productsLoading) return [];
    return TWRSTOREE_CATALOG_PRODUCTS.map(({ demoPurchasePrice: _ignored, ...rest }) => rest);
  }, [liveProducts, productsLoading]);

  const addToCart = (item: CartItem, openDrawer = true) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (c) => c.productId === item.productId && c.size === item.size && c.color === item.color
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(10, updated[idx].quantity + item.quantity),
        };
        return updated;
      }
      return [...prev, { ...item, quantity: Math.min(10, item.quantity) }];
    });
    if (openDrawer) setCartDrawerOpen(true);
    showToast(`Added ${item.title} (${item.size}) to bag`, 'success');
  };

  const updateCartQty = (productId: string, size: string, color: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, size, color);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.size === size && item.color === color
          ? { ...item, quantity: Math.min(10, quantity) }
          : item
      )
    );
  };

  const removeFromCart = (productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size && item.color === color)
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.type === 'percentage') {
      const raw = Math.round((cartSubtotal * appliedCoupon.value) / 100);
      return appliedCoupon.maxDiscount ? Math.min(raw, appliedCoupon.maxDiscount) : raw;
    }
    return Math.min(cartSubtotal, appliedCoupon.value);
  }, [appliedCoupon, cartSubtotal]);

  const applyCouponCode = async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 3 || code.length > 24) {
      return { ok: false, message: 'Enter a valid alphanumeric coupon code.' };
    }
    try {
      const snap = await getDoc(doc(db, 'coupons', code));
      if (!snap.exists()) {
        return { ok: false, message: 'Coupon code not found or inactive.' };
      }
      const coupon = { id: snap.id, ...(snap.data() as Omit<CouponRecord, 'id'>) };
      if (!coupon.active) {
        return { ok: false, message: 'This coupon is currently inactive.' };
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
        return { ok: false, message: 'This coupon has expired.' };
      }
      if (coupon.usageLimit && coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
        return { ok: false, message: 'This coupon has reached its redemption limit.' };
      }
      if (cartSubtotal < coupon.minOrderAmount) {
        return {
          ok: false,
          message: `Minimum order value of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required.`,
        };
      }
      setAppliedCoupon(coupon);
      return { ok: true, message: `Coupon ${coupon.code} applied.` };
    } catch {
      return { ok: false, message: 'Coupon code not found or unavailable.' };
    }
  };

  const removeCoupon = () => setAppliedCoupon(null);

  return (
    <StoreContext.Provider
      value={{
        products,
        isUsingDemoPreview,
        productsLoading,
        categories,
        settings,
        cart,
        cartCount,
        cartSubtotal,
        cartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        appliedCoupon,
        couponDiscount,
        applyCouponCode,
        removeCoupon,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
