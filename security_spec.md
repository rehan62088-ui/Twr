# TWRSTOREE Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants

1. **Admin Authority Isolation**: Only an authenticated user with a verified email matching `rehan62088@gmail.com` (`request.auth.token.email_verified == true`) or an explicit `/admins/{uid}` record can manage products, categories, coupons, store settings, suppliers, all orders, inquiries, or moderate reviews.
2. **PII & Business Margin Isolation**:
   - Customer PII (`users/{userId}`, `orders/{orderId}`, `returns/{returnId}`) is readable only by the document owner or Admin.
   - Public order tracking (`orderTracking/{orderNumber}`) contains strictly non-PII status fields (no customer name, phone, email, or street address) and prohibits `list` scraping.
   - Supplier purchase prices and sourcing contacts are isolated in `/productSuppliers/{productId}` and are strictly Admin-only.
   - Contact inquiries (`contactInquiries`) and newsletter subscribers (`newsletterSubscribers`) are write-only for public visitors and read/manage-only for Admin.
3. **Payment Integrity**: No non-admin client may create an order with `paymentStatus == 'paid_verified'` or `orderStatus != 'placed'`. Payment capture is never spoofed client-side.
4. **Atomic Order + Tracking Guarantee**: Creating an `orders/{orderId}` document MUST atomically create the corresponding `orderTracking/{orderNumber}` document in the same batch (`existsAfter`).
5. **Immutable Audit & Identity Fields**: `uid`, `userId`, `orderNumber`, `productId`, and `createdAt` cannot be altered after creation. All timestamps must equal `request.time`.
6. **Zero Shadow Fields & Bounded Volumes**: Every entity enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, string `.size()` ceilings, numeric bounds, and bounded list sizes.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Collection | Malicious Payload / Action | Expected Result |
|---|---------------|-------------------|----------------------------|-----------------|
| 1 | Self-Assigned Admin Role | `users/{uid}` | `{ uid, email, role: "admin", isAdmin: true, ... }` | `PERMISSION_DENIED` |
| 2 | Unverified Admin Email Spoof | `products/{id}` | Auth token `{ email: "rehan62088@gmail.com", email_verified: false }` | `PERMISSION_DENIED` |
| 3 | Payment Status Forgery | `orders/{id}` | Create order with `{ paymentStatus: "paid_verified", orderStatus: "delivered" }` | `PERMISSION_DENIED` |
| 4 | Cross-User PII Read | `orders/{otherId}` | Authenticated Customer A reads Customer B's order | `PERMISSION_DENIED` |
| 5 | Public Order Tracking Scraping | `orderTracking` | Unauthenticated `list` query on `orderTracking` | `PERMISSION_DENIED` |
| 6 | Supplier Margin Exposure | `productSuppliers/{id}` | Customer attempts `get` on supplier purchase price doc | `PERMISSION_DENIED` |
| 7 | Shadow Field Injection | `reviews/{id}` | Create review with `{ approved: true, ghostField: "x" }` | `PERMISSION_DENIED` |
| 8 | Terminal Order Mutation | `orders/{id}` | Customer updates order whose `orderStatus == "delivered"` | `PERMISSION_DENIED` |
| 9 | Path ID Poisoning | `products/{200-char-junk}` | Create/get with invalid ID containing spaces/symbols > 128 chars | `PERMISSION_DENIED` |
| 10 | Timestamp Forgery | `contactInquiries/{id}` | Create inquiry with backdated client timestamp instead of `request.time` | `PERMISSION_DENIED` |
| 11 | Orphaned Order Write | `orders/{id}` | Create `orders/{id}` without atomic `orderTracking/{orderNumber}` batch doc | `PERMISSION_DENIED` |
| 12 | Coupon Scraping & Tampering | `coupons` | Customer attempts `list` on `coupons` or updates `value: 99` | `PERMISSION_DENIED` |
