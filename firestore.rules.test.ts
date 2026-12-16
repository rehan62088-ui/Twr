/**
 * Firestore Security Rules Verification Blueprint (Phase 0 TDD)
 * Validates the "Dirty Dozen" adversarial payloads against firestore.rules.
 * Run against Firebase Emulator Suite with @firebase/rules-unit-testing when testing locally.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authContext: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin Role Escalation',
    collection: 'users/attacker_uid',
    operation: 'create',
    authContext: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      email: 'attacker@example.com',
      role: 'admin',
      isAdmin: true,
      wishlist: [],
      addresses: [],
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    collection: 'products/prod_001',
    operation: 'create',
    authContext: { uid: 'spoof_uid', email: 'rehan62088@gmail.com', email_verified: false },
    payload: { title: 'Spoofed Garment', price: 1 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Client-Side Paid Order Forgery',
    collection: 'orders/ord_forged',
    operation: 'create',
    authContext: { uid: 'cust_1', email: 'buyer@example.com', email_verified: true },
    payload: {
      orderNumber: 'TWR-999999',
      userId: 'cust_1',
      isGuest: false,
      paymentStatus: 'paid_verified',
      orderStatus: 'confirmed',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-Customer PII Order Read',
    collection: 'orders/ord_victim',
    operation: 'get',
    authContext: { uid: 'cust_attacker', email: 'a@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Public OrderTracking Collection Scrape',
    collection: 'orderTracking',
    operation: 'list',
    authContext: null,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Customer Reading Supplier Purchase Margin',
    collection: 'productSuppliers/prod_001',
    operation: 'get',
    authContext: { uid: 'cust_1', email: 'buyer@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Self-Approved Review With Shadow Field',
    collection: 'reviews/rev_shadow',
    operation: 'create',
    authContext: { uid: 'cust_1', email: 'buyer@example.com', email_verified: true },
    payload: {
      productId: 'prod_001',
      userId: 'cust_1',
      authorName: 'Buyer',
      rating: 5,
      title: 'Great',
      comment: 'Injected ghost field',
      approved: true,
      ghostField: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Mutation of Terminal Delivered Order',
    collection: 'orders/ord_delivered',
    operation: 'update',
    authContext: { uid: 'cust_1', email: 'buyer@example.com', email_verified: true },
    payload: { orderStatus: 'cancelled' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path Variable ID Poisoning',
    collection: 'products/' + 'invalid id $$$ '.repeat(15),
    operation: 'create',
    authContext: { uid: 'admin_uid', email: 'rehan62088@gmail.com', email_verified: true },
    payload: { title: 'Poison' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Backdated Client Timestamp Injection',
    collection: 'contactInquiries/inq_001',
    operation: 'create',
    authContext: null,
    payload: {
      name: 'Visitor',
      email: 'visitor@example.com',
      subject: 'Hello',
      message: 'Testing timestamp forgery with static date',
      status: 'new',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned Order Without Atomic Tracking Record',
    collection: 'orders/ord_orphan',
    operation: 'create',
    authContext: null,
    payload: {
      orderNumber: 'TWR-ORPHAN1',
      userId: 'guest',
      isGuest: true,
      paymentStatus: 'pending_cod',
      orderStatus: 'placed',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Public Coupon List Scraping',
    collection: 'coupons',
    operation: 'list',
    authContext: { uid: 'cust_1', email: 'buyer@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
