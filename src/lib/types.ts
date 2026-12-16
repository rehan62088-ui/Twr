import type { Timestamp } from 'firebase/firestore';

export type GenderSegment = 'men' | 'women' | 'unisex';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type FulfilmentMode = 'own_inventory' | 'supplier_direct';
export type OrderFulfilmentMode = 'own_inventory' | 'supplier_direct' | 'mixed';
export type PaymentMethod = 'cod' | 'upi' | 'card' | 'netbanking';
export type PaymentStatus =
  | 'pending_cod'
  | 'awaiting_upi_verification'
  | 'awaiting_gateway'
  | 'paid_verified'
  | 'failed'
  | 'suspected_fraud'
  | 'refunded';
export type FraudRiskLevel = 'low' | 'medium' | 'high';
export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'returned';
export type ReturnStatus = 'requested' | 'approved' | 'pickup_scheduled' | 'received' | 'refunded' | 'rejected';

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  fabricCare?: string;
  category: string;
  gender: GenderSegment;
  price: number;
  compareAtPrice?: number;
  sku: string;
  images: string[];
  sizes: string[];
  colors: string[];
  stock: number;
  codAvailable: boolean;
  featured?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  status: ProductStatus;
  fulfilmentMode: FulfilmentMode;
  isDemo?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductSupplier {
  productId: string;
  fulfilmentMode: FulfilmentMode;
  supplierName?: string;
  supplierContact?: string;
  supplierSku?: string;
  purchasePrice: number;
  dispatchLeadDays?: number;
  notes?: string;
  updatedAt?: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  gender: 'all' | GenderSegment;
  description?: string;
  imageUrl?: string;
  displayOrder: number;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface UserProfile {
  uid: string;
  displayName?: string;
  email: string;
  phone?: string;
  addresses: SavedAddress[];
  wishlist: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CartItem {
  productId: string;
  title: string;
  slug: string;
  price: number;
  image: string;
  size: string;
  color: string;
  quantity: number;
  codAvailable: boolean;
  fulfilmentMode: FulfilmentMode;
  sku: string;
  isDemo?: boolean;
}

export interface ShippingAddressPayload {
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItemPayload {
  productId: string;
  title: string;
  sku: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  image: string;
  fulfilmentMode: FulfilmentMode;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  isGuest: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddressPayload;
  items: OrderItemPayload[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingFee: number;
  codFee?: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  upiUtr?: string;
  upiApp?: string;
  fraudRiskLevel?: FraudRiskLevel;
  fraudScore?: number;
  fraudFlags?: string[];
  paymentReference?: string;
  orderStatus: OrderStatus;
  fulfilmentMode: OrderFulfilmentMode;
  supplierOrderRef?: string;
  courierPartner?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  adminNotes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderTrackingRecord {
  orderNumber: string;
  orderId: string;
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  fulfilmentMode?: OrderFulfilmentMode;
  courierPartner?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  destinationCity: string;
  destinationState: string;
  itemCount: number;
  totalAmount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CouponRecord {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ReviewRecord {
  id: string;
  productId: string;
  productTitle?: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase?: boolean;
  approved: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ReturnRequestRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  reason: string;
  details?: string;
  refundAmount: number;
  status: ReturnStatus;
  adminNotes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StoreSettings {
  storeName: string;
  announcementText?: string;
  announcementActive: boolean;
  heroEyebrow?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  heroCtaText?: string;
  brandStoryTitle?: string;
  brandStoryBody?: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  codFee: number;
  codEnabled: boolean;
  returnWindowDays: number;
  supportChannelNote?: string;
  supportHours?: string;
  instagramHandle?: string;
  updatedAt?: Timestamp;
}

export interface ContactInquiryRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  orderNumber?: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  createdAt?: Timestamp;
}

export interface NewsletterSubscriberRecord {
  id: string;
  email: string;
  createdAt?: Timestamp;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'TWRSTOREE',
  announcementText: 'Complimentary Express Delivery Across India on Orders Above ₹2,999 · COD Available',
  announcementActive: true,
  heroEyebrow: 'New Season Drop · @twrstoree',
  heroHeadline: 'Old Money Tailoring & Everyday Streetwear.',
  heroSubheadline:
    'Pleated wide-leg trousers, vintage-wash baggy jeans, coordinated shirt sets, jackets, and boots — ready to ship across India.',
  heroCtaText: 'Shop All Products',
  brandStoryTitle: 'Clean Fits. Honest Pricing.',
  brandStoryBody:
    'TWRSTOREE brings together structured formal trousers, relaxed co-ord sets, heavyweight hoodies, and statement footwear built for Indian weather and daily wear—with direct UPI QR checkout and Cash on Delivery across India.',
  freeShippingThreshold: 2999,
  standardShippingFee: 149,
  codFee: 49,
  codEnabled: true,
  returnWindowDays: 7,
  supportChannelNote: 'Use the Customer Concierge form on this page for order assistance, sizing advice, and return requests.',
  supportHours: 'Monday to Saturday, 10:00 AM – 7:00 PM IST',
  instagramHandle: '@twrstoree',
};

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const PRODUCT_CATEGORIES = [
  'T-Shirts',
  'Hoodies',
  'Jackets',
  'Shirts',
  'Jeans',
  'Trousers',
  'Co-Ords',
  'Accessories',
];

export const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

export const STANDARD_COLORS = [
  'Graphite Black',
  'Warm Ivory',
  'Muted Sand',
  'Steel Grey',
  'Deep Forest',
  'Charcoal Melange',
  'Slate Navy',
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150);
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `TWR-${y}${m}${d}-${rand}`;
}

export function formatFirestoreDate(ts?: Timestamp): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getSafeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const UPI_APPS = [
  'PhonePe',
  'Google Pay',
  'Paytm',
  'BHIM',
  'Amazon Pay',
  'Bank UPI',
] as const;

const PLACEHOLDER_UTRS = new Set([
  '432198765432',
  '123456789012',
  '012345678901',
  '987654321098',
  '111122223333',
  '123412341234',
  '999988887777',
  '112233445566',
  '665544332211',
]);

const SEQUENTIAL_5_DIGITS = [
  '01234',
  '12345',
  '23456',
  '34567',
  '45678',
  '56789',
  '98765',
  '87654',
  '76543',
  '65432',
  '54321',
  '43210',
];

export function validateUpiUtr(
  raw: string,
  context?: { phone?: string; pincode?: string }
): {
  valid: boolean;
  cleaned: string;
  reason?: string;
} {
  const cleaned = String(raw || '').replace(/\s+/g, '').trim();
  if (!cleaned) {
    return {
      valid: false,
      cleaned: '',
      reason: 'UPI UTR / Ref No. required hai. Bina UTR ke order submit nahi hoga.',
    };
  }
  if (!/^\d+$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      reason:
        'UPI UTR / Ref No. sirf 12 numeric digits (0–9) ka hota hai. Apne UPI app se 12-digit UTR number dalein.',
    };
  }
  if (cleaned.length !== 12) {
    return {
      valid: false,
      cleaned,
      reason: `Real Indian UPI UTR exactly 12 digits ka hota hai (${cleaned.length}/12 digits entered).`,
    };
  }
  if (cleaned.startsWith('00')) {
    return {
      valid: false,
      cleaned,
      reason: 'Invalid UTR prefix (00...). Apne UPI receipt ka sahi 12-digit UTR dalein.',
    };
  }
  if (PLACEHOLDER_UTRS.has(cleaned)) {
    return {
      valid: false,
      cleaned,
      reason: 'Sample / dummy UTR blocked. Apni asli payment receipt ka 12-digit UTR dalein.',
    };
  }
  if (/(\d)\1{4,}/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      reason: 'Fake repeated-digit UTR pattern detected. Sahi 12-digit UPI UTR dalein.',
    };
  }
  if (/^(\d{2,4})\1+$/.test(cleaned) || /(\d{2})\1{2,}/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      reason: 'Repeating pattern UTR blocked. Genuine 12-digit UPI transaction reference dalein.',
    };
  }
  if (SEQUENTIAL_5_DIGITS.some((seq) => cleaned.includes(seq))) {
    return {
      valid: false,
      cleaned,
      reason: 'Sequential number pattern blocked. Genuine 12-digit UPI UTR dalein.',
    };
  }
  if (cleaned === cleaned.split('').reverse().join('')) {
    return {
      valid: false,
      cleaned,
      reason: 'Invalid UTR pattern detected. Please enter the exact 12-digit UTR from your UPI receipt.',
    };
  }
  const phoneDigits = String(context?.phone || '').replace(/\D/g, '').slice(-10);
  if (phoneDigits.length === 10 && (cleaned.includes(phoneDigits) || cleaned.includes(phoneDigits.slice(0, 8)))) {
    return {
      valid: false,
      cleaned,
      reason: 'Mobile number digits UTR me nahi ho sakte. Apne UPI receipt ka asli 12-digit UTR dalein.',
    };
  }
  const pinDigits = String(context?.pincode || '').replace(/\D/g, '');
  if (pinDigits.length === 6 && cleaned === `${pinDigits}${pinDigits}`) {
    return {
      valid: false,
      cleaned,
      reason: 'Pincode repeat pattern blocked. Asli 12-digit UPI UTR dalein.',
    };
  }
  const uniqueDigits = new Set(cleaned.split('')).size;
  if (uniqueDigits < 5) {
    return {
      valid: false,
      cleaned,
      reason: 'Dummy or low-variety UTR pattern detected. Asli 12-digit UPI UTR dalein.',
    };
  }
  return { valid: true, cleaned };
}
