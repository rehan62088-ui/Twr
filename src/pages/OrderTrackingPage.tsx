import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle2, ExternalLink, Package, Search, ShieldAlert, Truck } from 'lucide-react';
import { db } from '../lib/firebase';
import {
  formatFirestoreDate,
  formatINR,
  getSafeExternalUrl,
  type OrderStatus,
  type OrderTrackingRecord,
} from '../lib/types';

const STATUS_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending_cod: 'Cash on Delivery (Pay on Delivery)',
  awaiting_upi_verification: 'UPI UTR Submitted (Bank Verification Pending)',
  paid_verified: 'Paid & Verified',
  failed: 'Payment Failed',
  suspected_fraud: 'Payment Could Not Be Verified (Order Cancelled)',
  refunded: 'Refunded',
};

export function OrderTrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialOrder = searchParams.get('order') || '';
  const justConfirmed =
    searchParams.get('confirmed') === '1' || searchParams.get('pending_verification') === '1';

  const [orderInput, setOrderInput] = useState(initialOrder);
  const [tracking, setTracking] = useState<OrderTrackingRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const lookupOrder = async (rawOrderNo: string) => {
    const cleaned = rawOrderNo.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!cleaned) return;
    setLoading(true);
    setNotFound(false);
    setTracking(null);
    try {
      const snap = await getDoc(doc(db, 'orderTracking', cleaned));
      if (!snap.exists()) {
        setNotFound(true);
      } else {
        setTracking(snap.data() as OrderTrackingRecord);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder) {
      void lookupOrder(initialOrder);
    }
  }, [initialOrder]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = orderInput.trim().toUpperCase();
    if (!cleaned) return;
    setSearchParams({ order: cleaned });
    void lookupOrder(cleaned);
  };

  const activeStepIdx = tracking
    ? STATUS_STEPS.findIndex((s) => s.key === tracking.orderStatus)
    : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="pb-8 border-b border-[#17191B]/10 mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">
          Live Dispatch Status
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">
          Order Tracking
        </h1>
      </div>

      {tracking && tracking.paymentStatus === 'suspected_fraud' && (
        <div className="mb-8 p-6 bg-red-50 border border-red-700/40 text-red-950 flex items-start gap-4">
          <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5 text-red-700" />
          <div>
            <h2 className="font-serif text-2xl font-normal mb-1">
              Order {tracking.orderNumber} Cancelled — Wrong / Unverified Payment
            </h2>
            <p className="text-sm text-red-900/90 leading-relaxed">
              Submitted UTR could not be matched with an incoming UPI credit for{' '}
              <strong className="font-mono">{formatINR(tracking.totalAmount)}</strong>. No shipment
              will be dispatched.
            </p>
          </div>
        </div>
      )}

      {justConfirmed && tracking && tracking.paymentStatus !== 'suspected_fraud' && (
        <div className="mb-8 p-6 bg-[#294C45] text-[#F5F3EE] flex items-start gap-4">
          <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5 text-[#B5A58C]" />
          <div>
            <h2 className="font-serif text-2xl font-normal mb-1">
              Thank you — Order {tracking.orderNumber} received.
            </h2>
            <p className="text-sm text-[#F5F3EE]/85 leading-relaxed">
              Save your order number <strong className="font-mono">{tracking.orderNumber}</strong>{' '}
              to track dispatch updates anytime.{' '}
              {tracking.paymentStatus === 'awaiting_upi_verification'
                ? 'Your 12-digit UPI UTR is submitted and will be matched with our bank credit before dispatch.'
                : 'Status updates reflect live fulfilment milestones.'}
            </p>
          </div>
        </div>
      )}

      {/* Search Form */}
      <form onSubmit={handleSearch} className="bg-white border border-[#17191B]/10 p-6 sm:p-8 mb-8">
        <label htmlFor="order-number-input" className="block text-xs uppercase tracking-[0.16em] text-[#737B80] mb-3">
          Enter Your TWRSTOREE Order Number
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="order-number-input"
            type="text"
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value.toUpperCase())}
            placeholder="e.g. TWR-261119-AB12C"
            className="flex-1 px-4 py-3 border border-[#17191B]/15 text-sm font-mono uppercase focus:outline-none focus:border-[#17191B]"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-7 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#294C45] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" />
            {loading ? 'Looking Up...' : 'Track Order'}
          </button>
        </div>
      </form>

      {notFound && (
        <div className="bg-white border border-[#17191B]/10 p-10 text-center">
          <Package className="w-7 h-7 text-[#737B80] mx-auto mb-3 stroke-[1.25]" />
          <h2 className="font-serif text-2xl mb-2">Order Not Found</h2>
          <p className="text-sm text-[#737B80] max-w-md mx-auto">
            We could not find a live order with that reference. Please double-check the order
            number from your confirmation screen or{' '}
            <Link to="/contact" className="underline text-[#17191B]">
              contact client care
            </Link>
            .
          </p>
        </div>
      )}

      {tracking && (
        <div className="bg-white border border-[#17191B]/10 p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#17191B]/10">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#737B80]">Order Reference</p>
              <p className="font-mono text-xl font-medium text-[#17191B] mt-0.5">
                {tracking.orderNumber}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs uppercase tracking-wider text-[#737B80]">Placed On</p>
              <p className="text-sm text-[#17191B] mt-0.5">{formatFirestoreDate(tracking.createdAt)}</p>
            </div>
          </div>

          {/* Stepper */}
          {tracking.orderStatus === 'cancelled' ||
          tracking.orderStatus === 'return_requested' ||
          tracking.orderStatus === 'returned' ? (
            <div className="p-4 bg-[#F5F3EE] border border-[#17191B]/15 text-sm">
              Current Status:{' '}
              <strong className="uppercase tracking-wider">{tracking.orderStatus.replace('_', ' ')}</strong>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {STATUS_STEPS.map((step, idx) => {
                const completed = activeStepIdx >= idx;
                return (
                  <div
                    key={step.key}
                    className={`p-3.5 border text-xs ${
                      completed
                        ? 'border-[#294C45] bg-[#294C45] text-[#F5F3EE]'
                        : 'border-[#17191B]/12 bg-[#F5F3EE] text-[#737B80]'
                    }`}
                  >
                    <p className="font-mono text-[10px] opacity-75 mb-1">0{idx + 1}</p>
                    <p className="font-medium">{step.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-sm">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-[#737B80]">Destination</p>
              <p className="text-[#17191B] font-medium">
                {tracking.destinationCity}, {tracking.destinationState}
              </p>
              <p className="text-xs text-[#737B80]">
                {tracking.itemCount} {tracking.itemCount === 1 ? 'item' : 'items'} · Total{' '}
                <span className="font-mono tabular-nums">{formatINR(tracking.totalAmount)}</span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-[#737B80]">Payment Status</p>
              <p className="text-[#17191B] font-medium">
                {PAYMENT_STATUS_LABELS[tracking.paymentStatus] || tracking.paymentStatus}
              </p>
              <p className="text-xs text-[#737B80] uppercase">Method: {tracking.paymentMethod}</p>
            </div>
          </div>

          {/* Courier & AWB (Shown only when actually assigned by admin) */}
          <div className="pt-6 border-t border-[#17191B]/10">
            <div className="flex items-start gap-3">
              <Truck className="w-5 h-5 text-[#294C45] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <p className="font-medium text-[#17191B]">Courier &amp; Dispatch Details</p>
                {tracking.trackingNumber ? (
                  <div className="space-y-1.5 text-xs text-[#737B80]">
                    <p>
                      Courier Partner:{' '}
                      <strong className="text-[#17191B]">
                        {tracking.courierPartner || 'Assigned Courier'}
                      </strong>
                    </p>
                    <p>
                      AWB / Tracking ID:{' '}
                      <strong className="font-mono text-[#17191B]">{tracking.trackingNumber}</strong>
                    </p>
                    {(() => {
                      const safeTrackingUrl = getSafeExternalUrl(tracking.trackingUrl);
                      return safeTrackingUrl ? (
                        <a
                          href={safeTrackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#294C45] font-medium underline underline-offset-4 pt-1"
                        >
                          Open Live Courier Tracking
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : null;
                    })()}
                  </div>
                ) : (
                  <p className="text-xs text-[#737B80] leading-relaxed">
                    Shipment AWB has not been assigned yet. Once our fulfilment desk dispatches
                    your parcel, the courier name and live tracking number will appear here.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
