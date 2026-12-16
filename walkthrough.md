# TWRSTOREE Pre-Deployment Verification & Walkthrough

## Security Summary

### Reviewed Files
- `/server.ts` (Express backend, TLS/SSL headers, checkout verification, payment & shipping routes)
- `/firestore.rules` (Role-based access, order integrity, anti-replay UTR locking, PII isolation)
- `/src/pages/CheckoutPage.tsx` (Order submission, pricing normalization, UPI QR checkout)
- `/src/components/StaticUpiQrPayment.tsx` (Static QR rendering and client-side UTR guardrails)
- `/src/pages/OrderTrackingPage.tsx` (Sanitized shipment lookup and external tracking links)
- `/src/pages/AccountPage.tsx`, `/src/pages/ContactPage.tsx`, `/src/pages/CartPage.tsx`, `/src/pages/ProductDetailPage.tsx`
- `/src/pages/admin/AdminOrdersTab.tsx`, `/src/pages/admin/AdminOperationsTab.tsx`, `/src/pages/admin/AdminProductsTab.tsx`
- `/src/lib/types.ts`, `/src/lib/firebase.ts`, `/src/context/StoreContext.tsx`, `/package.json`, `/.env.example`

### Issues Resolved

| Risk | Resolution | Location |
|---|---|---|
| Plain HTTP traffic or missing TLS transport enforcement in production | Added HTTPS redirect on `x-forwarded-proto === 'http'`, `Strict-Transport-Security` header on HTTPS, `Content-Security-Policy`, `Cross-Origin-Opener-Policy`, and `Cache-Control: no-store` on `/api/*` | `/server.ts` |
| Client-supplied product prices, coupon discounts, or shipping/COD fees trusted without cross-checking live catalog | Added server-side price, coupon validity/expiration, shipping threshold, and COD fee verification against live Firestore documents and official catalog prices | `/server.ts`, `/src/pages/CheckoutPage.tsx` |
| Unbounded in-memory rate-limit & UTR replay maps over long production uptime | Added automatic TTL pruning and max-entry capping on `rateLimitStore` and `recentSubmittedUtrs` | `/server.ts` |
| Upstream gateway / verification fetches could hang indefinitely, plus missing JSON syntax error handler | Applied `AbortSignal.timeout` (3s–8s) on all upstream `fetch()` calls, added rate limits on payment initialization, and added global JSON error handler | `/server.ts` |
| External courier tracking links rendered without URL scheme check | Added `getSafeExternalUrl` (`http:`/`https:` only) validation on save and render | `/src/lib/types.ts`, `/src/pages/OrderTrackingPage.tsx`, `/src/pages/admin/AdminOrdersTab.tsx` |
| Spreadsheet formula characters in CSV order exports & missing error catches on inline admin mutations | Added `csvCell` formula neutralization (`=`, `+`, `-`, `@`) and wrapped coupon, review, and inquiry mutations in `try/catch` | `/src/pages/admin/AdminOperationsTab.tsx` |
| Decimal rounding drift during order batch writes & sticky mobile purchase bar overlap | Enforced `Math.round` rupee normalization on checkout payloads and added mobile bottom padding on product pages | `/src/pages/CheckoutPage.tsx`, `/src/pages/ProductDetailPage.tsx` |

### Safeguards Verified

| Area | Safeguard Implemented |
|---|---|
| SSL / Transport & Browser Headers | Production HTTP-to-HTTPS redirect, HSTS (`max-age=31536000; includeSubDomains`), strict iframe-compatible CSP, `nosniff`, strict `Referrer-Policy`, restrictive `Permissions-Policy`, and `no-store` API caching |
| Fake Payment & Price Tampering Defense | Server-side product price check against live Firestore/catalog, coupon/shipping/COD validation, duplicate UTR blocking in memory + permanent atomic `/usedUtrs/{utr}` Firestore lock, bot-speed check, dummy UTR & fake phone blocking |
| Admin Access & Data Isolation | Admin API endpoints verify Firebase ID token + `email_verified` + authorized admin email (`rehan62088@gmail.com`); Firestore enforces strict PII separation for `orders`, `users`, `productSuppliers`, and `usedUtrs` |
| Input & Payload Protection | Recursive prototype-pollution key rejection (`__proto__`, `constructor`, `prototype`), 256 KB body limit, Cashfree email/phone format checks, pincode regex validation |
| Runtime Dependency & Rules Audit | `npx eslint firestore.rules` exited with 0 errors; no dangerous DOM HTML injection or `eval` sinks anywhere in `src/` or `server.ts` |

---

## PoC Verification

1. **SSL & Security Header Enforcement (`/server.ts`)**:
   - Requests arriving over HTTPS (`req.secure` or `x-forwarded-proto === 'https'`) receive `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
   - In production (`NODE_ENV === 'production'`), plain HTTP requests (excluding `/api/health`) redirect with HTTP `301` to HTTPS after host validation.
   - All `/api/*` endpoints return `Cache-Control: no-store, max-age=0`, and malformed JSON bodies return clean `400` JSON without stack traces.
2. **Checkout Price, Fee & Fake-UPI Tampering Rejection (`/server.ts`, `/src/pages/CheckoutPage.tsx`, `/firestore.rules`)**:
   - Manipulated item prices in `localStorage` or direct `POST /api/security/verify-checkout-payment` requests are rejected (`400`, `PRICE_TAMPER_DETECTED`) because item prices are compared against Firestore `/products/{id}` and `CATALOG_PRICE_MAP`.
   - Zeroed shipping/COD fees or unauthorized discounts trigger `400` (`SHIPPING_TAMPER_DETECTED`, `COUPON_TAMPER_DETECTED`, `FEE_TAMPER_DETECTED`).
   - Reused UTRs are blocked in memory (`409`, `DUPLICATE_UTR_REPLAY`) and permanently blocked at the database layer via `writeBatch` creating `/usedUtrs/{utr}` (`!exists(...)`).
3. **External Link & CSV Export Safety (`/src/lib/types.ts`, `/src/pages/OrderTrackingPage.tsx`, `/src/pages/admin/AdminOperationsTab.tsx`)**:
   - `getSafeExternalUrl` rejects non-HTTP(S) schemes before storing or rendering courier tracking links.
   - `exportOrdersCsv` prefixes cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before CSV quoting.
