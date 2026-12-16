import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { TWRSTOREE_CATALOG_PRODUCTS } from './src/lib/twrstoreeCatalog.ts';
import { validateUpiUtr } from './src/lib/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const AUTHORIZED_ADMIN_EMAIL = 'rehan62088@gmail.com';
const UPSTREAM_TIMEOUT_MS = 8000;
const FIRESTORE_REST_TIMEOUT_MS = 3000;

interface FirebaseConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

const CATALOG_PRICE_MAP = new Map<string, number>(
  TWRSTOREE_CATALOG_PRODUCTS.map((p) => [p.id, Math.round(p.price)])
);

function loadFirebaseConfig(): FirebaseConfig | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    if (!parsed.projectId || !parsed.apiKey) return null;
    return {
      projectId: String(parsed.projectId),
      apiKey: String(parsed.apiKey),
      firestoreDatabaseId: String(parsed.firestoreDatabaseId || '(default)'),
    };
  } catch {
    return null;
  }
}

type FirestoreValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
};

function readFsNumber(field?: FirestoreValue): number | null {
  if (!field) return null;
  if (typeof field.doubleValue === 'number' && Number.isFinite(field.doubleValue)) {
    return field.doubleValue;
  }
  if (typeof field.integerValue === 'string') {
    const num = Number(field.integerValue);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

async function fetchPublicFirestoreDoc(
  fbConfig: FirebaseConfig,
  collectionName: string,
  docId: string
): Promise<{ exists: boolean; fields?: Record<string, FirestoreValue>; unreachable?: boolean }> {
  const safeCollection = encodeURIComponent(collectionName);
  const safeId = encodeURIComponent(docId);
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    fbConfig.projectId
  )}/databases/${encodeURIComponent(
    fbConfig.firestoreDatabaseId
  )}/documents/${safeCollection}/${safeId}?key=${encodeURIComponent(fbConfig.apiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(FIRESTORE_REST_TIMEOUT_MS),
    });
    if (res.status === 404) {
      return { exists: false };
    }
    if (!res.ok) {
      return { exists: false, unreachable: true };
    }
    const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    return { exists: true, fields: json.fields ?? {} };
  } catch {
    return { exists: false, unreachable: true };
  }
}

async function verifyAdminBearerToken(
  authHeader?: string
): Promise<{ authorized: boolean; email?: string; reason?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { authorized: false, reason: 'Missing bearer token' };
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    return { authorized: false, reason: 'Invalid bearer token' };
  }

  const fbConfig = loadFirebaseConfig();
  if (!fbConfig?.apiKey) {
    return { authorized: false, reason: 'Firebase configuration missing on server' };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        fbConfig.apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      }
    );

    if (!lookupRes.ok) {
      return { authorized: false, reason: 'Invalid or expired Firebase ID token' };
    }

    const data = (await lookupRes.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean; localId?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.email || user.emailVerified !== true) {
      return { authorized: false, reason: 'Verified email required' };
    }
    if (user.email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
      return { authorized: false, reason: 'Account is not authorized for admin access' };
    }
    return { authorized: true, email: user.email };
  } catch {
    return { authorized: false, reason: 'Token verification failed' };
  }
}

const PINCODE_REGION_MAP: Record<
  string,
  { region: string; estDaysMin: number; estDaysMax: number; codSupported: boolean }
> = {
  '1': { region: 'Delhi NCR & Northern India', estDaysMin: 2, estDaysMax: 4, codSupported: true },
  '2': { region: 'Uttar Pradesh & Uttarakhand', estDaysMin: 3, estDaysMax: 5, codSupported: true },
  '3': { region: 'Rajasthan & Gujarat', estDaysMin: 3, estDaysMax: 5, codSupported: true },
  '4': { region: 'Maharashtra, Goa & Madhya Pradesh', estDaysMin: 2, estDaysMax: 4, codSupported: true },
  '5': { region: 'Telangana, Andhra Pradesh & Karnataka', estDaysMin: 2, estDaysMax: 4, codSupported: true },
  '6': { region: 'Tamil Nadu & Kerala', estDaysMin: 3, estDaysMax: 5, codSupported: true },
  '7': { region: 'West Bengal, Odisha & Eastern India', estDaysMin: 4, estDaysMax: 6, codSupported: true },
  '8': { region: 'Bihar & Jharkhand', estDaysMin: 4, estDaysMax: 6, codSupported: true },
  '9': { region: 'Army Postal Service / Special Zone', estDaysMin: 6, estDaysMax: 9, codSupported: false },
};

// Sliding-window rate limiter store with bounded memory pruning
interface RateLimitBucket {
  count: number;
  resetAt: number;
}
const MAX_MAP_ENTRIES = 10_000;
const rateLimitStore = new Map<string, RateLimitBucket>();
const recentSubmittedUtrs = new Map<string, number>();
const UTR_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function pruneMemoryCaches() {
  const now = Date.now();
  for (const [k, v] of rateLimitStore) {
    if (v.resetAt <= now) rateLimitStore.delete(k);
  }
  while (rateLimitStore.size > MAX_MAP_ENTRIES) {
    const oldestKey = rateLimitStore.keys().next().value;
    if (oldestKey === undefined) break;
    rateLimitStore.delete(oldestKey);
  }
  for (const [utr, seenAt] of recentSubmittedUtrs) {
    if (now - seenAt > UTR_CACHE_TTL_MS) recentSubmittedUtrs.delete(utr);
  }
  while (recentSubmittedUtrs.size > MAX_MAP_ENTRIES) {
    const oldestKey = recentSubmittedUtrs.keys().next().value;
    if (oldestKey === undefined) break;
    recentSubmittedUtrs.delete(oldestKey);
  }
}

const pruneTimer = setInterval(pruneMemoryCaches, 5 * 60_000);
pruneTimer.unref?.();

function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateLimitStore.size > 4000) {
    pruneMemoryCaches();
  }
  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

// Reject prototype pollution / injection payloads recursively
function containsUnsafeKeys(obj: unknown, depth = 0): boolean {
  if (depth > 8 || !obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) {
    return obj.some((item) => containsUnsafeKeys(item, depth + 1));
  }
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (containsUnsafeKeys((obj as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'sharklasers.com',
  'trashmail.com',
  'throwawaymail.com',
  'getnada.com',
  'dispostable.com',
]);

const FAKE_PHONE_PATTERNS = [
  /^(\d)\1{9}$/,
  /^(1234567890|0123456789|9876543210|9999988888|9876543211)$/,
];

function buildContentSecurityPolicy(isProd: boolean): string {
  const connectSources = [
    "'self'",
    'https://*.googleapis.com',
    'https://*.firebaseio.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    'https://apiv2.shiprocket.in',
    'wss://*.firebaseio.com',
  ];
  if (!isProd) {
    connectSources.push('ws:', 'wss:');
  }

  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    `connect-src ${connectSources.join(' ')}`,
    "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Enforce HTTPS redirect in production when behind TLS load balancer
  if (isProd) {
    app.use((req, res, next) => {
      const proto = req.headers['x-forwarded-proto'];
      const host = req.headers.host;
      if (
        proto === 'http' &&
        req.path !== '/api/health' &&
        typeof host === 'string' &&
        /^[a-zA-Z0-9.:-]+$/.test(host)
      ) {
        res.redirect(301, `https://${host}${req.originalUrl}`);
        return;
      }
      next();
    });
  }

  // SSL / Transport & Browser Security Headers (iframe-compatible for preview embed)
  const cspHeader = buildContentSecurityPolicy(isProd);
  app.use((req, res, next) => {
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    if (isHttps) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    res.setHeader('Content-Security-Policy', cspHeader);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.use(express.json({ limit: '256kb' }));

  // Global API rate-limiting, cache isolation, & prototype pollution / payload guard
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    if (req.body && containsUnsafeKeys(req.body)) {
      res.status(400).json({ error: 'Rejected malformed payload.' });
      return;
    }
    const ip = getClientIp(req);
    const limit = checkRateLimit(`api:${ip}`, 90, 60_000);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({
        error: 'Too many requests detected. Please wait a moment and try again.',
      });
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'twrstoree-api' });
  });

  // Server-Side Fake Payment Detector & Checkout Integrity Verification
  app.post('/api/security/verify-checkout-payment', async (req, res) => {
    const ip = getClientIp(req);
    const checkoutRate = checkRateLimit(`checkout:${ip}`, 8, 10 * 60_000);
    if (!checkoutRate.allowed) {
      res.setHeader('Retry-After', String(checkoutRate.retryAfterSec));
      res.status(429).json({
        allowed: false,
        blockedReason:
          'Too many rapid checkout attempts detected from your network. Please wait a few minutes before submitting again.',
        riskLevel: 'high',
        riskScore: 100,
        flags: ['RATE_LIMIT_EXCEEDED'],
      });
      return;
    }

    const {
      paymentMethod,
      upiUtr,
      upiUtrConfirm,
      upiApp,
      customerEmail,
      customerPhone,
      items,
      subtotal,
      discountAmount,
      couponCode,
      shippingFee,
      codFee,
      totalAmount,
      qrVisibleSeconds,
    } = req.body ?? {};

    const flags: string[] = [];
    let riskScore = 0;

    if (!['upi', 'cod', 'card', 'netbanking'].includes(String(paymentMethod))) {
      res.status(400).json({
        allowed: false,
        blockedReason: 'Unsupported payment method.',
        riskLevel: 'high',
        riskScore: 100,
        flags: ['INVALID_PAYMENT_METHOD'],
      });
      return;
    }

    // 1. Validate cart items + verify prices against Firestore/Official Catalog
    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      res.status(400).json({
        allowed: false,
        blockedReason: 'Invalid order items detected.',
        riskLevel: 'high',
        riskScore: 100,
        flags: ['INVALID_ITEMS_PAYLOAD'],
      });
      return;
    }

    const fbConfig = loadFirebaseConfig();
    const uniqueProductIds = Array.from(
      new Set(
        items
          .map((item) => String(item?.productId || '').replace(/[^a-zA-Z0-9_-]/g, ''))
          .filter(Boolean)
      )
    );

    const authoritativePriceMap = new Map<string, number>();
    if (fbConfig) {
      const lookups = await Promise.all(
        uniqueProductIds.map(async (pid) => ({
          pid,
          doc: await fetchPublicFirestoreDoc(fbConfig, 'products', pid),
        }))
      );
      for (const { pid, doc } of lookups) {
        if (doc.exists && doc.fields) {
          const fsStatus = doc.fields.status?.stringValue;
          if (fsStatus && fsStatus !== 'active') {
            res.status(400).json({
              allowed: false,
              blockedReason: 'One or more items in your bag are no longer active for purchase.',
              riskLevel: 'high',
              riskScore: 100,
              flags: ['UNAVAILABLE_PRODUCT'],
            });
            return;
          }
          const fsPrice = readFsNumber(doc.fields.price);
          if (fsPrice !== null) {
            authoritativePriceMap.set(pid, Math.round(fsPrice));
            continue;
          }
        }
        const fallbackPrice = CATALOG_PRICE_MAP.get(pid);
        if (fallbackPrice !== undefined) {
          authoritativePriceMap.set(pid, fallbackPrice);
        }
      }
    } else {
      for (const pid of uniqueProductIds) {
        const fallbackPrice = CATALOG_PRICE_MAP.get(pid);
        if (fallbackPrice !== undefined) {
          authoritativePriceMap.set(pid, fallbackPrice);
        }
      }
    }

    let computedSubtotal = 0;
    for (const item of items) {
      const pid = String(item?.productId || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const price = Number(item?.price);
      const qty = Number(item?.quantity);
      if (
        !pid ||
        !Number.isFinite(price) ||
        price <= 0 ||
        price > 500000 ||
        !Number.isInteger(qty) ||
        qty < 1 ||
        qty > 20
      ) {
        res.status(400).json({
          allowed: false,
          blockedReason: 'Tampered item price or quantity detected. Order blocked.',
          riskLevel: 'high',
          riskScore: 100,
          flags: ['PRICE_TAMPER_DETECTED'],
        });
        return;
      }

      const authPrice = authoritativePriceMap.get(pid);
      if (authPrice !== undefined && Math.abs(authPrice - price) > 1) {
        res.status(400).json({
          allowed: false,
          blockedReason:
            'Product price mismatch detected. Please refresh your shopping bag and try again.',
          riskLevel: 'high',
          riskScore: 100,
          flags: ['PRICE_TAMPER_DETECTED'],
        });
        return;
      }

      computedSubtotal += price * qty;
    }

    const numSubtotal = Number(subtotal);
    const numDiscount = Number(discountAmount || 0);
    const numShipping = Number(shippingFee || 0);
    const numCodFee = Number(codFee || 0);
    const numTotal = Number(totalAmount);
    const expectedTotal = Math.max(0, computedSubtotal - numDiscount + numShipping + numCodFee);

    if (
      !Number.isFinite(numSubtotal) ||
      !Number.isFinite(numTotal) ||
      Math.abs(computedSubtotal - numSubtotal) > 1 ||
      numDiscount < 0 ||
      numDiscount > computedSubtotal ||
      numShipping < 0 ||
      numCodFee < 0 ||
      numTotal < 1 ||
      Math.abs(expectedTotal - numTotal) > 1
    ) {
      res.status(400).json({
        allowed: false,
        blockedReason:
          'Order total mismatch detected (possible price tampering). Refresh your cart and try again.',
        riskLevel: 'high',
        riskScore: 100,
        flags: ['PRICE_TAMPER_DETECTED'],
      });
      return;
    }

    // Verify coupon discount & shipping/COD fees against live storeSettings/coupons when available
    const cleanedCoupon = String(couponCode || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');

    if (fbConfig && numDiscount > 0) {
      if (!cleanedCoupon) {
        res.status(400).json({
          allowed: false,
          blockedReason: 'Discount tampering detected without a valid coupon code.',
          riskLevel: 'high',
          riskScore: 100,
          flags: ['COUPON_TAMPER_DETECTED'],
        });
        return;
      }
      const couponDoc = await fetchPublicFirestoreDoc(fbConfig, 'coupons', cleanedCoupon);
      if (!couponDoc.unreachable) {
        if (!couponDoc.exists || !couponDoc.fields?.active?.booleanValue) {
          res.status(400).json({
            allowed: false,
            blockedReason: 'Applied coupon code is invalid or expired.',
            riskLevel: 'high',
            riskScore: 100,
            flags: ['COUPON_TAMPER_DETECTED'],
          });
          return;
        }
        const expiresStr = couponDoc.fields.expiresAt?.stringValue;
        if (expiresStr && Number.isFinite(new Date(expiresStr).getTime()) && new Date(expiresStr).getTime() < Date.now()) {
          res.status(400).json({
            allowed: false,
            blockedReason: 'Applied coupon code has expired.',
            riskLevel: 'high',
            riskScore: 100,
            flags: ['COUPON_EXPIRED'],
          });
          return;
        }
        const usageLimit = readFsNumber(couponDoc.fields.usageLimit) ?? 0;
        const usedCount = readFsNumber(couponDoc.fields.usedCount) ?? 0;
        if (usageLimit > 0 && usedCount >= usageLimit) {
          res.status(400).json({
            allowed: false,
            blockedReason: 'Applied coupon has reached its maximum usage limit.',
            riskLevel: 'high',
            riskScore: 100,
            flags: ['COUPON_LIMIT_EXCEEDED'],
          });
          return;
        }
        const minOrder = readFsNumber(couponDoc.fields.minOrderAmount) ?? 0;
        const cType = couponDoc.fields.type?.stringValue || 'fixed';
        const cVal = readFsNumber(couponDoc.fields.value) ?? 0;
        const maxDisc = readFsNumber(couponDoc.fields.maxDiscount);
        if (computedSubtotal < minOrder) {
          res.status(400).json({
            allowed: false,
            blockedReason: 'Order subtotal does not meet the minimum coupon requirement.',
            riskLevel: 'high',
            riskScore: 100,
            flags: ['COUPON_TAMPER_DETECTED'],
          });
          return;
        }
        const maxAllowedDiscount =
          cType === 'percentage'
            ? maxDisc && maxDisc > 0
              ? Math.min(Math.round((computedSubtotal * cVal) / 100), maxDisc)
              : Math.round((computedSubtotal * cVal) / 100)
            : Math.min(computedSubtotal, cVal);
        if (numDiscount > maxAllowedDiscount + 1) {
          res.status(400).json({
            allowed: false,
            blockedReason: 'Coupon discount mismatch detected. Re-apply your coupon and retry.',
            riskLevel: 'high',
            riskScore: 100,
            flags: ['COUPON_TAMPER_DETECTED'],
          });
          return;
        }
      }
    }

    if (fbConfig) {
      const settingsDoc = await fetchPublicFirestoreDoc(fbConfig, 'storeSettings', 'public');
      if (!settingsDoc.unreachable) {
        const freeThreshold =
          settingsDoc.exists && settingsDoc.fields
            ? readFsNumber(settingsDoc.fields.freeShippingThreshold) ?? 2999
            : 2999;
        const stdShipping =
          settingsDoc.exists && settingsDoc.fields
            ? readFsNumber(settingsDoc.fields.standardShippingFee) ?? 149
            : 149;
        const cfgCodFee =
          settingsDoc.exists && settingsDoc.fields
            ? readFsNumber(settingsDoc.fields.codFee) ?? 49
            : 49;
        const codEnabled =
          settingsDoc.exists && settingsDoc.fields?.codEnabled?.booleanValue !== undefined
            ? settingsDoc.fields.codEnabled.booleanValue
            : true;

        const requiredShipping = computedSubtotal >= freeThreshold ? 0 : stdShipping;
        if (numShipping < requiredShipping - 1) {
          res.status(400).json({
            allowed: false,
            blockedReason: 'Shipping fee mismatch detected. Please refresh checkout and retry.',
            riskLevel: 'high',
            riskScore: 100,
            flags: ['SHIPPING_TAMPER_DETECTED'],
          });
          return;
        }
        if (paymentMethod === 'cod') {
          if (!codEnabled) {
            res.status(400).json({
              allowed: false,
              blockedReason: 'Cash on Delivery is currently disabled.',
              riskLevel: 'high',
              riskScore: 100,
              flags: ['COD_DISABLED'],
            });
            return;
          }
          if (numCodFee < cfgCodFee - 1) {
            res.status(400).json({
              allowed: false,
              blockedReason: 'COD handling fee mismatch detected. Please refresh and retry.',
              riskLevel: 'high',
              riskScore: 100,
              flags: ['FEE_TAMPER_DETECTED'],
            });
            return;
          }
        }
      }
    }

    // 2. Fake / dummy Indian phone number detection
    const cleanPhone = String(customerPhone || '')
      .replace(/\D/g, '')
      .slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone) || FAKE_PHONE_PATTERNS.some((rx) => rx.test(cleanPhone))) {
      res.status(400).json({
        allowed: false,
        blockedReason:
          'Please enter a genuine 10-digit Indian mobile number (starting with 6–9). Dummy or repeated numbers are blocked.',
        riskLevel: 'high',
        riskScore: 90,
        flags: ['INVALID_OR_FAKE_PHONE'],
      });
      return;
    }

    // 3. Disposable email domain check
    const emailStr = String(customerEmail || '').trim().toLowerCase();
    const emailDomain = emailStr.split('@')[1] || '';
    if (DISPOSABLE_EMAIL_DOMAINS.has(emailDomain)) {
      flags.push('DISPOSABLE_EMAIL_DOMAIN');
      riskScore += 20;
    }

    // 4. Velocity check per phone number
    const phoneRate = checkRateLimit(`phone:${cleanPhone}`, 4, 15 * 60_000);
    if (!phoneRate.allowed) {
      flags.push('HIGH_VELOCITY_PHONE');
      riskScore += 35;
    }

    // 5. Strict Mandatory UPI QR Payment Verification
    if (paymentMethod === 'upi') {
      const elapsedSec = Number(qrVisibleSeconds);
      if (Number.isFinite(elapsedSec) && elapsedSec >= 0 && elapsedSec < 8) {
        res.status(400).json({
          allowed: false,
          blockedReason:
            'Itni jaldi payment verify nahi ho sakti. Pehle QR scan karke UPI app se pay karein, fir 12-digit UTR number dalein.',
          riskLevel: 'high',
          riskScore: 100,
          flags: ['IMPOSSIBLE_PAYMENT_SPEED'],
        });
        return;
      }

      const utrCheck = validateUpiUtr(String(upiUtr || ''), {
        phone: cleanPhone,
        pincode: String(req.body?.pincode || ''),
      });
      if (!utrCheck.valid) {
        res.status(400).json({
          allowed: false,
          blockedReason:
            utrCheck.reason ||
            'Valid 12-digit UPI UTR / Transaction Reference number dalna zaroori hai.',
          riskLevel: 'high',
          riskScore: 100,
          flags: utrCheck.cleaned ? ['FAKE_UTR_PATTERN_BLOCKED'] : ['UTR_REQUIRED'],
        });
        return;
      }

      const cleanedUtr = utrCheck.cleaned;
      if (typeof upiUtrConfirm === 'string') {
        const cleanedConfirm = upiUtrConfirm.replace(/\s+/g, '').trim();
        if (cleanedConfirm !== cleanedUtr) {
          res.status(400).json({
            allowed: false,
            blockedReason: 'Dono UTR fields match nahi ho rahe. Apna 12-digit UTR dhyan se dubara dalein.',
            riskLevel: 'high',
            riskScore: 95,
            flags: ['UTR_MISMATCH'],
          });
          return;
        }
      }

      const existingSeenAt = recentSubmittedUtrs.get(cleanedUtr);
      if (existingSeenAt && Date.now() - existingSeenAt < UTR_CACHE_TTL_MS) {
        res.status(409).json({
          allowed: false,
          blockedReason:
            'Duplicate UPI UTR detected — yeh UTR pehle hi kisi dusre order me use ho chuka hai.',
          riskLevel: 'high',
          riskScore: 100,
          flags: ['DUPLICATE_UTR_REPLAY'],
        });
        return;
      }

      if (typeof upiApp === 'string' && upiApp.trim().length > 40) {
        res.status(400).json({
          allowed: false,
          blockedReason: 'Invalid UPI app selection.',
          riskLevel: 'high',
          riskScore: 90,
          flags: ['INVALID_UPI_APP'],
        });
        return;
      }

      recentSubmittedUtrs.set(cleanedUtr, Date.now());
    }

    const cappedScore = Math.min(100, riskScore);
    const riskLevel: 'low' | 'medium' | 'high' =
      cappedScore >= 60 ? 'high' : cappedScore >= 25 ? 'medium' : 'low';

    res.json({
      allowed: true,
      riskLevel,
      riskScore: cappedScore,
      flags,
    });
  });

  // Protected server-side integration status check (Admin only — never exposes secret values)
  app.get('/api/admin/integrations-status', async (req, res) => {
    const authCheck = await verifyAdminBearerToken(req.headers.authorization);
    if (!authCheck.authorized) {
      res.status(403).json({ error: authCheck.reason || 'Forbidden' });
      return;
    }

    const shiprocketConfigured = Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);

    res.json({
      authorizedAdmin: authCheck.email,
      gateways: {
        upiQr: {
          configured: true,
          mode: 'direct_qr',
        },
        shiprocket: {
          configured: shiprocketConfigured,
          pickupPincode: process.env.SHIPROCKET_PICKUP_PINCODE || '400001',
        },
      },
    });
  });

  // Server-side Indian Pincode Serviceability & Shipping Estimator
  app.post('/api/shipping/pincode-check', async (req, res) => {
    const pincode = String(req.body?.pincode ?? '').trim();
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      res.status(400).json({ serviceable: false, error: 'Enter a valid 6-digit Indian pincode.' });
      return;
    }

    const srEmail = process.env.SHIPROCKET_EMAIL;
    const srPassword = process.env.SHIPROCKET_PASSWORD;
    const pickupPin = process.env.SHIPROCKET_PICKUP_PINCODE || '400001';

    if (srEmail && srPassword) {
      try {
        const loginRes = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: srEmail, password: srPassword }),
          signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        });
        if (loginRes.ok) {
          const loginData = (await loginRes.json()) as { token?: string };
          if (loginData.token) {
            const svcRes = await fetch(
              `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=${encodeURIComponent(
                pickupPin
              )}&delivery_postcode=${encodeURIComponent(pincode)}&cod=1&weight=0.5`,
              {
                headers: { Authorization: `Bearer ${loginData.token}` },
                signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
              }
            );
            if (svcRes.ok) {
              const svcData = (await svcRes.json()) as {
                data?: {
                  available_courier_companies?: Array<{
                    courier_name: string;
                    estimated_delivery_days: string;
                    cod: number;
                  }>;
                };
              };
              const couriers = svcData?.data?.available_courier_companies ?? [];
              if (couriers.length > 0) {
                const fastest = couriers[0];
                res.json({
                  serviceable: true,
                  source: 'shiprocket_live',
                  pincode,
                  codAvailable: couriers.some((c) => Number(c.cod) === 1),
                  estimatedDays: `${fastest.estimated_delivery_days || '3-5'} business days`,
                  courierCount: couriers.length,
                  note: `Live courier availability confirmed via Shiprocket (${couriers.length} partner options).`,
                });
                return;
              }
              res.json({
                serviceable: false,
                source: 'shiprocket_live',
                pincode,
                codAvailable: false,
                error: 'No courier partners currently service this pincode.',
              });
              return;
            }
          }
        }
      } catch {
        // Fall through to transparent postal zone estimate
      }
    }

    const zone = PINCODE_REGION_MAP[pincode[0]];
    res.json({
      serviceable: Boolean(zone),
      source: 'postal_zone_estimate',
      pincode,
      region: zone?.region || 'India',
      codAvailable: zone?.codSupported ?? false,
      estimatedDays: zone ? `${zone.estDaysMin}–${zone.estDaysMax} business days` : '5–7 business days',
      note: 'Estimated delivery window by Indian postal zone. Live courier rates activate when Shiprocket credentials are connected.',
    });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Global terminal error handler (prevents malformed JSON or runtime stack-trace leaks)
  app.use(
    (
      err: Error & { type?: string; status?: number },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
        res.status(400).json({ error: 'Invalid JSON request payload.' });
        return;
      }
      const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
      res.status(status).json({ error: status === 413 ? 'Payload too large.' : 'Request could not be processed.' });
    }
  );

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TWRSTOREE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
