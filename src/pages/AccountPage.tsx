import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { LogOut, MapPin, Package, Plus, RotateCcw, Shield, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  formatFirestoreDate,
  formatINR,
  INDIAN_STATES,
  sanitizeId,
  type OrderRecord,
  type ReturnRequestRecord,
} from '../lib/types';

type AccountTab = 'orders' | 'addresses' | 'returns' | 'profile';

export function AccountPage() {
  const {
    user,
    profile,
    loading,
    isAdmin,
    signInWithGoogle,
    signOut,
    updateCustomerProfile,
    saveAddress,
    removeAddress,
  } = useAuth();
  const { showToast } = useStore();

  const [activeTab, setActiveTab] = useState<AccountTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [returns, setReturns] = useState<ReturnRequestRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Profile form
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('Maharashtra');
  const [addrPincode, setAddrPincode] = useState('');

  // Return request modal state
  const [returnOrder, setReturnOrder] = useState<OrderRecord | null>(null);
  const [returnReason, setReturnReason] = useState('Size / Fit Issue');
  const [returnDetails, setReturnDetails] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || user?.displayName || '');
      setPhone(profile.phone || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setReturns([]);
      setLoadingOrders(false);
      return;
    }

    const qOrders = query(collection(db, 'orders'), where('userId', '==', user.uid));
    const unsubOrders = onSnapshot(
      qOrders,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setOrders(list);
        setLoadingOrders(false);
      },
      (err) => {
        setLoadingOrders(false);
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    const qReturns = query(collection(db, 'returns'), where('userId', '==', user.uid));
    const unsubReturns = onSnapshot(
      qReturns,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ReturnRequestRecord, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setReturns(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'returns');
      }
    );

    return () => {
      unsubOrders();
      unsubReturns();
    };
  }, [user]);

  const handleCancelOrder = async (order: OrderRecord) => {
    if (order.orderStatus !== 'placed') return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), {
        orderStatus: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderTracking', order.orderNumber), {
        orderStatus: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast(`Order ${order.orderNumber} cancelled.`, 'neutral');
    } catch {
      showToast('Unable to cancel order. Contact support if already confirmed.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateCustomerProfile({ displayName, phone });
      showToast('Account profile updated.', 'success');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[1-9][0-9]{5}$/.test(addrPincode.trim())) {
      showToast('Enter a valid 6-digit Indian pincode.', 'error');
      return;
    }
    await saveAddress({
      label: addrLabel,
      fullName: addrName,
      phone: addrPhone,
      line1: addrLine1,
      line2: addrLine2,
      city: addrCity,
      state: addrState,
      pincode: addrPincode.trim(),
    });
    setShowAddrForm(false);
    setAddrName('');
    setAddrPhone('');
    setAddrLine1('');
    setAddrLine2('');
    setAddrCity('');
    setAddrPincode('');
    showToast('Address saved to your account.', 'success');
  };

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !returnOrder) return;
    setSubmittingReturn(true);
    try {
      const returnId = sanitizeId(`ret_${Date.now()}_${user.uid.slice(0, 5)}`);
      await setDoc(doc(db, 'returns', returnId), {
        orderId: returnOrder.id,
        orderNumber: returnOrder.orderNumber,
        userId: user.uid,
        reason: returnReason.slice(0, 120),
        details: returnDetails.trim().slice(0, 1000),
        refundAmount: returnOrder.totalAmount,
        status: 'requested',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReturnOrder(null);
      setReturnDetails('');
      setActiveTab('returns');
      showToast('Return request submitted for review.', 'success');
    } catch {
      showToast('Unable to submit return request right now.', 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-24 text-center text-sm text-[#737B80]">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-20">
        <div className="bg-white border border-[#17191B]/10 p-8 sm:p-10 text-center space-y-6">
          <User className="w-8 h-8 stroke-[1.25] mx-auto text-[#17191B]" />
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">
              TWRSTOREE Client Portal
            </p>
            <h1 className="font-serif text-3xl font-normal text-[#17191B]">Sign In or Register</h1>
          </div>
          <p className="text-sm text-[#737B80] leading-relaxed">
            Access your saved delivery addresses, wishlist, live order history, and self-service
            return requests with verified Google authentication.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 px-6 bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#294C45] transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
          <p className="text-xs text-[#737B80]">
            Prefer not to create an account? Guest checkout is always available in your bag.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-8 border-b border-[#17191B]/10 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">My Account</p>
          <h1 className="font-serif text-4xl font-normal text-[#17191B]">
            Welcome, {profile?.displayName || user.displayName || 'Client'}
          </h1>
          <p className="text-xs text-[#737B80] mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#294C45] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#17191B] transition-colors whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5" />
              Open Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#17191B]/20 bg-white text-xs uppercase tracking-wider text-[#17191B] hover:border-[#17191B] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 border-b border-[#17191B]/10">
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'addresses', label: `Saved Addresses (${profile?.addresses?.length || 0})`, icon: MapPin },
            { id: 'returns', label: `Returns (${returns.length})`, icon: RotateCcw },
            { id: 'profile', label: 'Profile Settings', icon: User },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#17191B] text-[#F5F3EE]'
                  : 'bg-white border border-[#17191B]/12 text-[#737B80] hover:text-[#17191B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <p className="text-sm text-[#737B80]">Loading your order history...</p>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#17191B]/10 p-12 text-center">
              <h2 className="font-serif text-2xl mb-2">No orders placed yet</h2>
              <p className="text-sm text-[#737B80] mb-6">
                Orders placed while signed in will appear here with real-time tracking.
              </p>
              <Link
                to="/shop"
                className="inline-block px-6 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <article key={order.id} className="bg-white border border-[#17191B]/10 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#17191B]/10">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#17191B]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#737B80] mt-0.5">
                      {formatFirestoreDate(order.createdAt)} · {order.items.length} item(s) ·{' '}
                      <span className="uppercase">{order.paymentMethod}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span
                      className={`uppercase tracking-wider font-medium ${
                        order.paymentStatus === 'suspected_fraud'
                          ? 'text-red-700'
                          : 'text-[#294C45]'
                      }`}
                    >
                      {order.paymentStatus === 'suspected_fraud'
                        ? 'Wrong / Fake Payment Cancelled'
                        : order.orderStatus.replace('_', ' ')}
                    </span>
                    {order.paymentStatus === 'awaiting_upi_verification' && (
                      <span className="text-[11px] text-amber-800">
                        (UTR Verifying)
                      </span>
                    )}
                    <span>·</span>
                    <span className="font-mono font-semibold tabular-nums text-sm">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-[#737B80]">
                      <span>
                        {item.title} ({item.size}, {item.color}) × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums text-[#17191B]">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#17191B]/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <Link
                    to={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
                    className="uppercase tracking-wider text-[#17191B] underline underline-offset-4 hover:text-[#294C45]"
                  >
                    Track Shipment
                  </Link>
                  <div className="flex items-center gap-4">
                    {order.orderStatus === 'placed' && (
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(order)}
                        className="text-red-700 hover:underline cursor-pointer uppercase tracking-wider"
                      >
                        Cancel Order
                      </button>
                    )}
                    {order.orderStatus === 'delivered' && (
                      <button
                        type="button"
                        onClick={() => setReturnOrder(order)}
                        className="text-[#294C45] hover:underline cursor-pointer uppercase tracking-wider"
                      >
                        Request Return
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Saved Addresses Tab */}
      {activeTab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#737B80]">
              Save up to 5 delivery addresses for faster pan-India checkout.
            </p>
            <button
              type="button"
              onClick={() => setShowAddrForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleAddAddress}
              className="bg-white border border-[#17191B]/10 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home, Office)"
                className="px-3.5 py-2.5 border border-[#17191B]/15 text-sm"
              />
              <input
                type="text"
                required
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder="Recipient Full Name"
                className="px-3.5 py-2.5 border border-[#17191B]/15 text-sm"
              />
              <input
                type="tel"
                required
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="10-digit Mobile Number"
                className="px-3.5 py-2.5 border border-[#17191B]/15 text-sm font-mono"
              />
              <input
                type="text"
                required
                maxLength={6}
                value={addrPincode}
                onChange={(e) => setAddrPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-Digit Pincode"
                className="px-3.5 py-2.5 border border-[#17191B]/15 text-sm font-mono"
              />
              <input
                type="text"
                required
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                placeholder="Address Line 1"
                className="sm:col-span-2 px-3.5 py-2.5 border border-[#17191B]/15 text-sm"
              />
              <input
                type="text"
                value={addrLine2}
                onChange={(e) => setAddrLine2(e.target.value)}
                placeholder="Locality / Area (Optional)"
                className="px-3.5 py-2.5 border border-[#17191B]/15 text-sm"
              />
              <input
                type="text"
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City"
                className="px-3.5 py-2.5 border border-[#17191B]/15 text-sm"
              />
              <select
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                className="px-3.5 py-2.5 border border-[#17191B]/15 text-sm bg-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddrForm(false)}
                  className="px-4 py-2 text-xs uppercase tracking-wider text-[#737B80] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(profile?.addresses || []).map((addr) => (
              <div key={addr.id} className="bg-white border border-[#17191B]/10 p-5 flex justify-between gap-4">
                <div className="text-sm space-y-1">
                  <p className="text-xs uppercase tracking-wider font-semibold text-[#294C45]">
                    {addr.label}
                  </p>
                  <p className="font-medium text-[#17191B]">{addr.fullName}</p>
                  <p className="text-xs text-[#737B80]">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ''}
                  </p>
                  <p className="text-xs text-[#737B80]">
                    {addr.city}, {addr.state} - {addr.pincode}
                  </p>
                  <p className="text-xs font-mono text-[#737B80]">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void removeAddress(addr.id)}
                  aria-label="Delete address"
                  className="text-[#737B80] hover:text-red-700 self-start p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Returns Tab */}
      {activeTab === 'returns' && (
        <div className="space-y-4">
          {returns.length === 0 ? (
            <div className="bg-white border border-[#17191B]/10 p-10 text-center text-sm text-[#737B80]">
              No return or refund requests have been submitted yet.
            </div>
          ) : (
            returns.map((ret) => (
              <div key={ret.id} className="bg-white border border-[#17191B]/10 p-6 flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#17191B]">
                    Order {ret.orderNumber}
                  </p>
                  <p className="text-sm text-[#17191B] mt-1">{ret.reason}</p>
                  {ret.details && <p className="text-xs text-[#737B80] mt-1">{ret.details}</p>}
                  {ret.adminNotes && (
                    <p className="text-xs text-[#294C45] mt-2">Resolution Note: {ret.adminNotes}</p>
                  )}
                </div>
                <div className="sm:text-right text-xs">
                  <p className="uppercase tracking-wider font-semibold text-[#294C45]">
                    {ret.status.replace('_', ' ')}
                  </p>
                  <p className="font-mono text-sm tabular-nums mt-1">{formatINR(ret.refundAmount)}</p>
                  <p className="text-[#737B80] mt-1">{formatFirestoreDate(ret.createdAt)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Profile Settings Tab */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white border border-[#17191B]/10 p-6 sm:p-8 max-w-lg space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
              Email (Verified)
            </label>
            <input
              type="email"
              disabled
              value={user.email || ''}
              className="w-full px-3.5 py-2.5 border border-[#17191B]/10 bg-[#F5F3EE] text-sm text-[#737B80]"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
              Mobile Number
            </label>
            <input
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit Indian mobile number"
              className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] cursor-pointer disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}

      {/* Return Request Modal */}
      {returnOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#17191B]/60 flex items-center justify-center p-4"
          onClick={() => setReturnOrder(null)}
        >
          <form
            onSubmit={handleCreateReturn}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F3EE] max-w-md w-full p-6 sm:p-8 border border-[#17191B]/15 space-y-5"
          >
            <h2 className="font-serif text-2xl">Request Return · {returnOrder.orderNumber}</h2>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                Reason
              </label>
              <select
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#17191B]/15 text-sm"
              >
                <option value="Size / Fit Issue">Size / Fit Issue</option>
                <option value="Damaged or Defective Garment">Damaged or Defective Garment</option>
                <option value="Incorrect Item Delivered">Incorrect Item Delivered</option>
                <option value="Fabric / Style Expectation">Fabric / Style Expectation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                Additional Notes
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                value={returnDetails}
                onChange={(e) => setReturnDetails(e.target.value)}
                placeholder="Share garment condition or preferred resolution..."
                className="w-full px-3.5 py-2.5 bg-white border border-[#17191B]/15 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReturnOrder(null)}
                className="px-4 py-2 text-xs uppercase tracking-wider text-[#737B80] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReturn}
                className="px-6 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer disabled:opacity-50"
              >
                {submittingReturn ? 'Submitting...' : 'Submit Return Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
