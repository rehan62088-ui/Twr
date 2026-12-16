import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Lock, QrCode, ShieldCheck, Tag, X } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { StaticUpiQrPayment } from '../components/StaticUpiQrPayment';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import {
  formatINR,
  generateOrderNumber,
  INDIAN_STATES,
  sanitizeId,
  UPI_APPS,
  validateUpiUtr,
  type FraudRiskLevel,
  type OrderFulfilmentMode,
  type PaymentMethod,
} from '../lib/types';

interface FraudCheckResult {
  allowed: boolean;
  blockedReason?: string;
  riskLevel: FraudRiskLevel;
  riskScore: number;
  flags: string[];
}

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    settings,
    appliedCoupon,
    couponDiscount,
    applyCouponCode,
    removeCoupon,
    clearCart,
    showToast,
  } = useStore();
  const { user, profile, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Delivery Form State
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');

  // UPI QR is the primary payment method for all online payments
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiApp, setUpiApp] = useState<string>(UPI_APPS[0]);
  const [upiUtr, setUpiUtr] = useState('');
  const [upiUtrConfirm, setUpiUtrConfirm] = useState('');
  const [upiPaidAck, setUpiPaidAck] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const qrShownAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (paymentMethod === 'upi') {
      qrShownAtRef.current = Date.now();
    }
  }, [paymentMethod]);

  // Pre-fill signed-in customer info
  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(profile?.displayName || user.displayName || '');
      if (!customerEmail) setCustomerEmail(user.email || '');
      if (!customerPhone && profile?.phone) setCustomerPhone(profile.phone);
    }
  }, [user, profile]);

  const allItemsSupportCod = useMemo(() => cart.every((i) => i.codAvailable), [cart]);
  const codAllowed = settings.codEnabled && allItemsSupportCod;

  const shippingFee = Math.round(
    cartSubtotal === 0 || cartSubtotal >= settings.freeShippingThreshold
      ? 0
      : settings.standardShippingFee
  );
  const codFee = paymentMethod === 'cod' ? Math.round(settings.codFee) : 0;
  const roundedSubtotal = Math.round(cartSubtotal);
  const roundedDiscount = Math.round(couponDiscount);
  const totalAmount = Math.max(0, roundedSubtotal - roundedDiscount + shippingFee + codFee);

  const computeFulfilmentMode = (): OrderFulfilmentMode => {
    const modes = new Set(cart.map((c) => c.fulfilmentMode));
    if (modes.size > 1) return 'mixed';
    return modes.has('supplier_direct') ? 'supplier_direct' : 'own_inventory';
  };

  const applySavedAddress = (addrId: string) => {
    const found = profile?.addresses?.find((a) => a.id === addrId);
    if (!found) return;
    setCustomerName(found.fullName);
    setCustomerPhone(found.phone);
    setLine1(found.line1);
    setLine2(found.line2 || '');
    setLandmark(found.landmark || '');
    setCity(found.city);
    setStateName(found.state);
    setPincode(found.pincode);
  };

  const cleanedUtr = upiUtr.replace(/\D/g, '').slice(0, 12);
  const cleanedUtrConfirm = upiUtrConfirm.replace(/\D/g, '').slice(0, 12);
  const utrCheck = validateUpiUtr(cleanedUtr, {
    phone: customerPhone,
    pincode,
  });
  const isUpiReady =
    paymentMethod !== 'upi' ||
    (utrCheck.valid && cleanedUtr === cleanedUtrConfirm && upiPaidAck);

  const validateForm = (): string | null => {
    if (cart.length === 0) return 'Your shopping bag is empty.';
    if (customerName.trim().length < 2) return 'Please enter the recipient full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      return 'Please enter a valid email address for order confirmation.';
    }
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (line1.trim().length < 4) return 'Please enter your complete house/street delivery address.';
    if (city.trim().length < 2) return 'Please enter your city.';
    if (!stateName) return 'Please select your state.';
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      return 'Please enter a valid 6-digit Indian pincode.';
    }
    if (paymentMethod === 'cod' && !codAllowed) {
      return 'Cash on Delivery is unavailable for one or more items in your bag.';
    }
    if (paymentMethod === 'upi') {
      if (!utrCheck.valid) {
        return utrCheck.reason || 'Please enter a valid 12-digit UPI UTR / Reference number.';
      }
      if (cleanedUtr !== cleanedUtrConfirm) {
        return 'Your 12-digit UTR and Confirm UTR entries do not match.';
      }
      if (!upiPaidAck) {
        return 'Please check the payment confirmation box after transferring the exact UPI amount.';
      }
    }
    return null;
  };

  const persistOrderToFirestore = async (
    orderNumber: string,
    paymentStatus: 'pending_cod' | 'awaiting_upi_verification',
    utrValue?: string,
    fraudAudit?: { riskLevel: FraudRiskLevel; riskScore: number; flags: string[] }
  ) => {
    const isSignedInVerified = Boolean(user && user.emailVerified);
    const orderId = sanitizeId(`ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    const fulfilmentMode = computeFulfilmentMode();
    const itemCount = cart.reduce((acc, item) => acc + item.quantity, 0);

    const shippingAddress: Record<string, string> = {
      line1: line1.trim().slice(0, 200),
      city: city.trim().slice(0, 80),
      state: stateName.trim().slice(0, 80),
      pincode: pincode.trim().slice(0, 6),
    };
    if (line2.trim()) shippingAddress.line2 = line2.trim().slice(0, 200);
    if (landmark.trim()) shippingAddress.landmark = landmark.trim().slice(0, 120);

    const orderDoc: Record<string, unknown> = {
      orderNumber,
      userId: isSignedInVerified && user ? user.uid : 'guest',
      isGuest: !isSignedInVerified,
      customerName: customerName.trim().slice(0, 100),
      customerEmail: customerEmail.trim().toLowerCase().slice(0, 160),
      customerPhone: customerPhone.replace(/\D/g, '').slice(0, 16),
      shippingAddress,
      items: cart.map((item) => ({
        productId: item.productId,
        title: item.title.slice(0, 140),
        sku: item.sku.slice(0, 64),
        size: item.size.slice(0, 20),
        color: item.color.slice(0, 40),
        price: Math.round(item.price),
        quantity: item.quantity,
        image: item.image.slice(0, 600),
        fulfilmentMode: item.fulfilmentMode,
      })),
      subtotal: roundedSubtotal,
      discountAmount: roundedDiscount,
      shippingFee,
      codFee,
      totalAmount,
      paymentMethod,
      paymentStatus,
      orderStatus: 'placed',
      fulfilmentMode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (appliedCoupon?.code) {
      orderDoc.couponCode = appliedCoupon.code;
    }
    if (utrValue) {
      orderDoc.upiUtr = utrValue;
    }
    if (paymentMethod === 'upi' && upiApp) {
      orderDoc.upiApp = upiApp.slice(0, 40);
    }
    if (fraudAudit) {
      orderDoc.fraudRiskLevel = fraudAudit.riskLevel;
      orderDoc.fraudScore = fraudAudit.riskScore;
      orderDoc.fraudFlags = fraudAudit.flags.slice(0, 10);
    }

    const trackingDoc = {
      orderNumber,
      orderId,
      orderStatus: 'placed',
      paymentMethod,
      paymentStatus,
      fulfilmentMode,
      destinationCity: city.trim().slice(0, 80),
      destinationState: stateName.trim().slice(0, 80),
      itemCount,
      totalAmount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderDoc);
    batch.set(doc(db, 'orderTracking', orderNumber), trackingDoc);
    // Atomic anti-replay UTR lock: Firestore rejects the entire batch if this UTR was ever submitted before
    if (utrValue) {
      batch.set(doc(db, 'usedUtrs', utrValue), {
        utr: utrValue,
        orderId,
        orderNumber,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return orderId;
  };

  const submitOrder = async () => {
    setErrorMsg('');

    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      // Step 1: Server-side Fake Payment Detector & Anti-Tamper Check
      const qrVisibleSeconds = Math.floor((Date.now() - qrShownAtRef.current) / 1000);
      const secRes = await fetch('/api/security/verify-checkout-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          upiUtr: paymentMethod === 'upi' ? cleanedUtr : '',
          upiUtrConfirm: paymentMethod === 'upi' ? cleanedUtrConfirm : '',
          upiApp: paymentMethod === 'upi' ? upiApp : '',
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.replace(/\D/g, ''),
          pincode: pincode.trim(),
          items: cart.map((i) => ({
            productId: i.productId,
            price: Math.round(i.price),
            quantity: i.quantity,
          })),
          subtotal: roundedSubtotal,
          discountAmount: roundedDiscount,
          couponCode: appliedCoupon?.code || '',
          shippingFee,
          codFee,
          totalAmount,
          qrVisibleSeconds,
        }),
      });
      const contentType = secRes.headers.get('content-type') || '';
      const fraudCheck = contentType.includes('application/json')
        ? ((await secRes.json()) as FraudCheckResult)
        : ({
            allowed: false,
            blockedReason: 'Verification server returned an unexpected response. Please try again.',
            riskLevel: 'high',
            riskScore: 100,
            flags: ['VERIFICATION_ERROR'],
          } as FraudCheckResult);
      if (!secRes.ok || !fraudCheck.allowed) {
        setErrorMsg(
          fraudCheck.blockedReason ||
            'Payment security check rejected this submission. Please verify your payment details and try again.'
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const orderNumber = generateOrderNumber();

      // Step 2: Atomic Firestore Order + Tracking + Duplicate-UTR Lock Write
      if (paymentMethod === 'upi') {
        await persistOrderToFirestore(
          orderNumber,
          'awaiting_upi_verification',
          cleanedUtr,
          {
            riskLevel: fraudCheck.riskLevel,
            riskScore: fraudCheck.riskScore,
            flags: fraudCheck.flags,
          }
        );
        clearCart();
        showToast(
          `Order ${orderNumber} placed! UPI UTR ${cleanedUtr} verification ke liye submit ho gaya hai.`,
          'success'
        );
        navigate(`/track-order?order=${encodeURIComponent(orderNumber)}&confirmed=1`);
        return;
      }

      // Cash on Delivery Flow
      await persistOrderToFirestore(orderNumber, 'pending_cod', undefined, {
        riskLevel: fraudCheck.riskLevel,
        riskScore: fraudCheck.riskScore,
        flags: fraudCheck.flags,
      });
      clearCart();
      showToast(`Order ${orderNumber} placed with Cash on Delivery.`, 'success');
      navigate(`/track-order?order=${encodeURIComponent(orderNumber)}&confirmed=1`);
    } catch (err) {
      console.error('Order creation error:', err);
      const msg = err instanceof Error ? err.message : '';
      if (paymentMethod === 'upi' && cleanedUtr && msg.toLowerCase().includes('permission')) {
        setErrorMsg(
          'Duplicate or invalid UPI UTR detected — this UTR has already been used for an earlier order and was blocked by our security system.'
        );
      } else {
        setErrorMsg(
          'Could not submit your order right now. Please verify your delivery details, pincode, and payment reference.'
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    void submitOrder();
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <h1 className="font-serif text-4xl mb-4">Your Bag Is Empty</h1>
        <p className="text-sm text-[#737B80] mb-8">
          Add garments to your shopping bag before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-block px-7 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-8 border-b border-[#17191B]/10 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">Secure Checkout</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">
            Delivery &amp; Payment
          </h1>
        </div>
        {!user && (
          <div className="text-xs text-[#737B80] flex items-center gap-3">
            <span>Checking out as Guest</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="text-[#17191B] underline underline-offset-4 hover:text-[#294C45] cursor-pointer"
            >
              Sign in for order history
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Delivery & Payment Details */}
        <div className="lg:col-span-7 space-y-8">
          {errorMsg && (
            <div className="p-4 bg-white border border-red-700/40 text-red-800 text-sm flex items-start gap-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Saved addresses picker for signed-in users */}
          {user && profile?.addresses && profile.addresses.length > 0 && (
            <div className="bg-white border border-[#17191B]/10 p-6 space-y-3">
              <p className="text-xs uppercase tracking-[0.14em] text-[#737B80]">
                Use Saved Address
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profile.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr.id)}
                    className="text-left p-3.5 border border-[#17191B]/15 hover:border-[#17191B] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#294C45] mb-1">
                      {addr.label}
                    </p>
                    <p className="text-sm font-medium text-[#17191B]">{addr.fullName}</p>
                    <p className="text-xs text-[#737B80] line-clamp-2">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contact Details */}
          <section className="bg-white border border-[#17191B]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl font-normal">1. Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Recipient full name"
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Mobile Number (India) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={16}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm font-mono tabular-nums focus:outline-none focus:border-[#17191B]"
                />
              </div>
            </div>
          </section>

          {/* Delivery Address */}
          <section className="bg-white border border-[#17191B]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl font-normal">2. Delivery Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Address Line 1 (House / Flat / Street) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Flat number, building, street name"
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Address Line 2 (Area / Locality)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Colony, sector, road"
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near station, park, etc."
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai, Bengaluru, Delhi..."
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  State *
                </label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm bg-white focus:outline-none focus:border-[#17191B]"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  6-Digit Pincode *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="400001"
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm font-mono tabular-nums focus:outline-none focus:border-[#17191B]"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="bg-white border border-[#17191B]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl font-normal">3. Payment Method</h2>

            <div className="space-y-4">
              {/* Primary Option: Direct UPI QR Scan & Pay */}
              <div
                className={`border transition-colors ${
                  paymentMethod === 'upi'
                    ? 'border-[#17191B] bg-[#F5F3EE]'
                    : 'border-[#17191B]/15 hover:border-[#17191B]/40'
                }`}
              >
                <label className="block p-4 cursor-pointer">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="upi"
                      checked={paymentMethod === 'upi'}
                      onChange={() => setPaymentMethod('upi')}
                      className="mt-1 accent-[#294C45]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#17191B] inline-flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-[#294C45]" />
                          Pay via UPI QR (Scan &amp; Pay)
                        </span>
                        <span className="font-mono text-xs text-[#294C45] font-medium">
                          No extra fee
                        </span>
                      </div>
                      <p className="text-xs text-[#737B80] mt-1">
                        Scan with PhonePe, Google Pay, Paytm, BHIM, or any Indian UPI app.
                      </p>
                    </div>
                  </div>
                </label>

                {paymentMethod === 'upi' && (
                  <StaticUpiQrPayment
                    amount={totalAmount}
                    upiApp={upiApp}
                    onUpiAppChange={setUpiApp}
                    utrValue={upiUtr}
                    onUtrChange={setUpiUtr}
                    confirmUtrValue={upiUtrConfirm}
                    onConfirmUtrChange={setUpiUtrConfirm}
                    paidAck={upiPaidAck}
                    onPaidAckChange={setUpiPaidAck}
                    customerPhone={customerPhone}
                    pincode={pincode}
                    onConfirmPaid={() => void submitOrder()}
                    submitting={submitting}
                  />
                )}
              </div>

              {/* Secondary Option: Cash on Delivery */}
              <label
                className={`block p-4 border transition-colors cursor-pointer ${
                  paymentMethod === 'cod'
                    ? 'border-[#17191B] bg-[#F5F3EE]'
                    : 'border-[#17191B]/15 hover:border-[#17191B]/40'
                } ${!codAllowed ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    disabled={!codAllowed}
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#294C45]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#17191B]">
                        Cash on Delivery (COD)
                      </span>
                      <span className="font-mono text-xs text-[#737B80]">
                        {settings.codFee > 0 ? `+${formatINR(settings.codFee)} COD fee` : 'No extra fee'}
                      </span>
                    </div>
                    <p className="text-xs text-[#737B80] mt-1">
                      {codAllowed
                        ? 'Pay in cash or UPI directly to the courier partner upon delivery across India.'
                        : 'Cash on Delivery is unavailable for one or more items in your bag.'}
                    </p>
                  </div>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#17191B]/10 p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl font-normal">Order Summary</h2>

          <ul className="divide-y divide-[#17191B]/10 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => (
              <li
                key={`${item.productId}-${item.size}-${item.color}`}
                className="py-3.5 first:pt-0 flex gap-3.5"
              >
                <div className="w-14 h-18 bg-[#EAE6DE] shrink-0 overflow-hidden">
                  <ResilientImage
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#17191B] truncate">{item.title}</p>
                  <p className="text-xs text-[#737B80] mt-0.5">
                    {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-mono text-sm tabular-nums text-[#17191B] shrink-0">
                  {formatINR(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {/* Coupon Input */}
          <div className="pt-4 border-t border-[#17191B]/10 space-y-2">
            {appliedCoupon ? (
              <div className="flex items-center justify-between px-3 py-2 bg-[#F5F3EE] text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[#294C45]">
                  <Tag className="w-3.5 h-3.5" />
                  {appliedCoupon.code} applied (-{formatINR(couponDiscount)})
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[#737B80] hover:text-[#17191B] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="flex-1 px-3 py-2 border border-[#17191B]/15 text-xs font-mono uppercase focus:outline-none focus:border-[#17191B]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await applyCouponCode(couponInput);
                    setCouponMsg(res.message);
                    if (res.ok) setCouponInput('');
                  }}
                  className="px-4 py-2 border border-[#17191B] text-xs uppercase tracking-wider hover:bg-[#17191B] hover:text-[#F5F3EE] transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
            {couponMsg && <p className="text-xs text-[#737B80]">{couponMsg}</p>}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#17191B]/10 text-sm">
            <div className="flex justify-between">
              <span className="text-[#737B80]">Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(cartSubtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#294C45]">
                <span>Discount</span>
                <span className="font-mono tabular-nums">-{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#737B80]">Shipping</span>
              <span className="font-mono tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}
              </span>
            </div>
            {codFee > 0 && (
              <div className="flex justify-between">
                <span className="text-[#737B80]">COD Handling Fee</span>
                <span className="font-mono tabular-nums">{formatINR(codFee)}</span>
              </div>
            )}
            <div className="flex justify-between pt-4 border-t border-[#17191B]/15 text-base font-semibold">
              <span>Total Payable</span>
              <span className="font-mono tabular-nums">{formatINR(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !isUpiReady}
            className="w-full py-4 bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#294C45] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Lock className="w-3.5 h-3.5" />
            {submitting
              ? 'Verifying & Placing Order...'
              : paymentMethod === 'cod'
              ? `Confirm COD Order · ${formatINR(totalAmount)}`
              : !isUpiReady
              ? 'Enter Valid 12-Digit UTR Above to Confirm'
              : `Confirm Order · ${formatINR(totalAmount)}`}
          </button>

          <div className="flex items-center justify-between text-[11px] text-[#737B80] pt-2">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#294C45]" />
              Direct UPI QR &amp; COD
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#294C45]" />
              {settings.returnWindowDays}-Day Returns
            </span>
          </div>
        </aside>
      </form>
    </div>
  );
}

