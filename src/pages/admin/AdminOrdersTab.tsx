import { useState } from 'react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { CheckCircle2, Package, RotateCcw, ShieldAlert, Truck, X } from 'lucide-react';
import { db } from '../../lib/firebase';
import {
  formatFirestoreDate,
  formatINR,
  getSafeExternalUrl,
  type OrderRecord,
  type OrderStatus,
  type PaymentStatus,
  type ReturnRequestRecord,
  type ReturnStatus,
} from '../../lib/types';

interface AdminOrdersTabProps {
  mode: 'orders' | 'returns';
  orders: OrderRecord[];
  returns: ReturnRequestRecord[];
  notify: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'return_requested',
  'returned',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'pending_cod',
  'awaiting_upi_verification',
  'paid_verified',
  'failed',
  'suspected_fraud',
  'refunded',
];

const FRAUD_FLAG_LABELS: Record<string, string> = {
  NO_UTR_PROVIDED: 'No UTR entered',
  IMPOSSIBLE_PAYMENT_SPEED: 'Clicked "I have paid" in < 6s',
  HIGH_VALUE_UNVERIFIED_UPI: 'High-value unverified UPI',
  NON_STANDARD_UTR_FORMAT: 'Non-12-digit UTR format',
  DISPOSABLE_EMAIL_DOMAIN: 'Disposable email domain',
  HIGH_VELOCITY_PHONE: 'Multiple rapid orders from same phone',
};

const RETURN_STATUSES: ReturnStatus[] = [
  'requested',
  'approved',
  'pickup_scheduled',
  'received',
  'refunded',
  'rejected',
];

export function AdminOrdersTab({ mode, orders, returns, notify }: AdminOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_upi' | OrderStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  // Order Editor fields
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('placed');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending_cod');
  const [paymentReference, setPaymentReference] = useState('');
  const [supplierOrderRef, setSupplierOrderRef] = useState('');
  const [courierPartner, setCourierPartner] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const openOrderEditor = (order: OrderRecord) => {
    setSelectedOrder(order);
    setOrderStatus(order.orderStatus);
    setPaymentStatus(order.paymentStatus);
    setPaymentReference(order.paymentReference || order.upiUtr || '');
    setSupplierOrderRef(order.supplierOrderRef || '');
    setCourierPartner(order.courierPartner || '');
    setTrackingNumber(order.trackingNumber || '');
    setTrackingUrl(order.trackingUrl || '');
    setAdminNotes(order.adminNotes || '');
  };

  const handleQuickVerifyUpi = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const nextOrderStatus: OrderStatus =
        selectedOrder.orderStatus === 'placed' ? 'confirmed' : selectedOrder.orderStatus;
      const verifiedRef = (paymentReference.trim() || selectedOrder.upiUtr || '').slice(0, 128);

      const orderUpdate: Record<string, unknown> = {
        orderStatus: nextOrderStatus,
        paymentStatus: 'paid_verified',
        updatedAt: serverTimestamp(),
      };
      if (verifiedRef) orderUpdate.paymentReference = verifiedRef;

      const trackingUpdate: Record<string, unknown> = {
        orderStatus: nextOrderStatus,
        paymentStatus: 'paid_verified',
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', selectedOrder.id), orderUpdate);
      batch.update(doc(db, 'orderTracking', selectedOrder.orderNumber), trackingUpdate);
      await batch.commit();

      setSelectedOrder(null);
      notify(`UPI payment verified & Order ${selectedOrder.orderNumber} confirmed.`, 'success');
    } catch (err) {
      console.error(err);
      notify('Could not verify UPI payment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkFakePayment = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const notePrefix = '[FAKE PAYMENT BLOCKED] Unverified/fake payment claim rejected by admin.';
      const nextNotes = adminNotes.trim()
        ? `${notePrefix} ${adminNotes.trim()}`.slice(0, 1000)
        : notePrefix;

      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', selectedOrder.id), {
        orderStatus: 'cancelled',
        paymentStatus: 'suspected_fraud',
        adminNotes: nextNotes,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderTracking', selectedOrder.orderNumber), {
        orderStatus: 'cancelled',
        paymentStatus: 'suspected_fraud',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setSelectedOrder(null);
      notify(`Order ${selectedOrder.orderNumber} flagged as Fake Payment & Cancelled.`, 'error');
    } catch (err) {
      console.error(err);
      notify('Could not mark order as fake payment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    if (
      selectedOrder.paymentMethod === 'upi' &&
      paymentStatus === 'awaiting_upi_verification' &&
      ['confirmed', 'packed', 'shipped', 'delivered'].includes(orderStatus)
    ) {
      notify(
        'Pehle UPI UTR verify karein ("Verify UPI & Confirm Order" ya Payment Status: paid_verified), fir hi order confirm/dispatch karein.',
        'error'
      );
      return;
    }
    const trimmedUrl = trackingUrl.trim();
    let safeTrackingUrl: string | null = null;
    if (trimmedUrl) {
      safeTrackingUrl = getSafeExternalUrl(trimmedUrl);
      if (!safeTrackingUrl) {
        notify('Courier Tracking URL must start with https:// or http://.', 'error');
        return;
      }
    }
    setSaving(true);
    try {
      const orderUpdate: Record<string, unknown> = {
        orderStatus,
        paymentStatus,
        updatedAt: serverTimestamp(),
      };
      if (paymentReference.trim()) orderUpdate.paymentReference = paymentReference.trim().slice(0, 128);
      if (supplierOrderRef.trim()) orderUpdate.supplierOrderRef = supplierOrderRef.trim().slice(0, 100);
      if (courierPartner.trim()) orderUpdate.courierPartner = courierPartner.trim().slice(0, 80);
      if (trackingNumber.trim()) orderUpdate.trackingNumber = trackingNumber.trim().slice(0, 100);
      if (safeTrackingUrl) orderUpdate.trackingUrl = safeTrackingUrl.slice(0, 400);
      if (adminNotes.trim()) orderUpdate.adminNotes = adminNotes.trim().slice(0, 1000);

      const trackingUpdate: Record<string, unknown> = {
        orderStatus,
        paymentStatus,
        updatedAt: serverTimestamp(),
      };
      if (courierPartner.trim()) trackingUpdate.courierPartner = courierPartner.trim().slice(0, 80);
      if (trackingNumber.trim()) trackingUpdate.trackingNumber = trackingNumber.trim().slice(0, 100);
      if (safeTrackingUrl) trackingUpdate.trackingUrl = safeTrackingUrl.slice(0, 400);

      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', selectedOrder.id), orderUpdate);
      batch.update(doc(db, 'orderTracking', selectedOrder.orderNumber), trackingUpdate);
      await batch.commit();

      setSelectedOrder(null);
      notify(`Order ${selectedOrder.orderNumber} updated and synced to customer tracking.`, 'success');
    } catch (err) {
      console.error(err);
      notify('Could not update order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReturnStatusUpdate = async (ret: ReturnRequestRecord, nextStatus: ReturnStatus) => {
    try {
      await updateDoc(doc(db, 'returns', ret.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      notify(`Return for ${ret.orderNumber} marked as ${nextStatus.replace('_', ' ')}.`, 'success');
    } catch {
      notify('Could not update return request.', 'error');
    }
  };

  if (mode === 'returns') {
    return (
      <div className="bg-white border border-[#17191B]/10 overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
              <th className="py-3 px-4">Order #</th>
              <th className="py-3 px-4">Reason &amp; Details</th>
              <th className="py-3 px-4 text-right">Refund Amount</th>
              <th className="py-3 px-4">Requested</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#17191B]/10">
            {returns.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#737B80]">
                  <RotateCcw className="w-6 h-6 mx-auto mb-2 stroke-[1.25]" />
                  No return or refund requests have been submitted yet.
                </td>
              </tr>
            ) : (
              returns.map((ret) => (
                <tr key={ret.id} className="hover:bg-[#F5F3EE]/50">
                  <td className="py-3 px-4 font-mono text-xs font-semibold">{ret.orderNumber}</td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#17191B]">{ret.reason}</p>
                    {ret.details && <p className="text-xs text-[#737B80]">{ret.details}</p>}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatINR(ret.refundAmount)}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#737B80]">
                    {formatFirestoreDate(ret.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={ret.status}
                      onChange={(e) =>
                        void handleReturnStatusUpdate(ret, e.target.value as ReturnStatus)
                      }
                      className="px-2.5 py-1.5 border border-[#17191B]/15 text-xs bg-white"
                    >
                      {RETURN_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  const pendingUpiCount = orders.filter(
    (o) => o.paymentStatus === 'awaiting_upi_verification' && o.orderStatus !== 'cancelled'
  ).length;

  const filteredOrders =
    statusFilter === 'all'
      ? orders
      : statusFilter === 'pending_upi'
      ? orders.filter((o) => o.paymentStatus === 'awaiting_upi_verification' && o.orderStatus !== 'cancelled')
      : orders.filter((o) => o.orderStatus === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('pending_upi')}
          className={`px-3 py-1.5 text-xs uppercase tracking-wider border cursor-pointer ${
            statusFilter === 'pending_upi'
              ? 'bg-amber-800 text-white border-amber-800'
              : pendingUpiCount > 0
              ? 'bg-amber-50 text-amber-900 border-amber-700/40 hover:border-amber-800'
              : 'bg-white text-[#737B80] border-[#17191B]/15 hover:text-[#17191B]'
          }`}
        >
          Pending UPI Verify ({pendingUpiCount})
        </button>
        {(['all', ...ORDER_STATUSES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs uppercase tracking-wider border cursor-pointer ${
              statusFilter === st
                ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                : 'bg-white text-[#737B80] border-[#17191B]/15 hover:text-[#17191B]'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#17191B]/10 overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Customer &amp; City</th>
              <th className="py-3 px-4">Fulfilment</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#17191B]/10">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#737B80]">
                  <Package className="w-6 h-6 mx-auto mb-2 stroke-[1.25]" />
                  No orders matching this filter yet. Live customer checkouts will appear here
                  automatically.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#F5F3EE]/50">
                  <td className="py-3 px-4">
                    <p className="font-mono text-xs font-semibold text-[#17191B]">
                      {order.orderNumber}
                    </p>
                    <p className="text-[11px] text-[#737B80]">
                      {formatFirestoreDate(order.createdAt)} · {order.items.length} item(s)
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="font-medium text-[#17191B]">
                      {order.customerName}{' '}
                      {order.isGuest && <span className="text-[#737B80]">(Guest)</span>}
                    </p>
                    <p className="text-[#737B80]">
                      {order.shippingAddress.city}, {order.shippingAddress.state} -{' '}
                      {order.shippingAddress.pincode}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="capitalize text-[#17191B]">
                      {order.fulfilmentMode.replace('_', ' ')}
                    </p>
                    {order.trackingNumber && (
                      <p className="font-mono text-[11px] text-[#294C45]">{order.trackingNumber}</p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="uppercase font-medium text-[#17191B]">{order.paymentMethod}</p>
                    <p
                      className={
                        order.paymentStatus === 'suspected_fraud'
                          ? 'text-red-700 font-semibold'
                          : order.paymentStatus === 'awaiting_upi_verification'
                          ? 'text-amber-800 font-medium'
                          : order.paymentStatus === 'paid_verified'
                          ? 'text-[#294C45] font-medium'
                          : 'text-[#737B80]'
                      }
                    >
                      {order.paymentStatus.replace(/_/g, ' ')}
                    </p>
                    {order.upiUtr && (
                      <p className="font-mono text-[11px] text-[#17191B] mt-0.5">
                        UTR: {order.upiUtr}
                        {order.upiApp ? ` (${order.upiApp})` : ''}
                      </p>
                    )}
                    {order.fraudRiskLevel && order.fraudRiskLevel !== 'low' && (
                      <p
                        className={`text-[11px] font-medium mt-0.5 inline-flex items-center gap-1 ${
                          order.fraudRiskLevel === 'high' ? 'text-red-700' : 'text-amber-800'
                        }`}
                      >
                        <ShieldAlert className="w-3 h-3" />
                        {order.fraudRiskLevel === 'high' ? 'High Risk' : 'Medium Risk'} (
                        {order.fraudScore ?? 0}/100)
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                    {formatINR(order.totalAmount)}
                  </td>
                  <td className="py-3 px-4 text-xs uppercase tracking-wider font-medium text-[#294C45]">
                    {order.orderStatus.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openOrderEditor(order)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#17191B]/20 text-xs hover:bg-[#17191B] hover:text-[#F5F3EE] transition-colors cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      Dispatch
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail & Dispatch Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#17191B]/60 flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <form
            onSubmit={handleUpdateOrder}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F3EE] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 border border-[#17191B]/20 space-y-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#17191B]/10">
              <div>
                <p className="font-mono text-xs text-[#737B80]">Order Management</p>
                <h2 className="font-serif text-3xl">{selectedOrder.orderNumber}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Items */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-[#17191B]/10 p-4 text-xs">
              <div className="space-y-1">
                <p className="uppercase tracking-wider text-[#737B80]">Customer</p>
                <p className="font-semibold text-[#17191B]">{selectedOrder.customerName}</p>
                <p>{selectedOrder.customerEmail}</p>
                <p className="font-mono">{selectedOrder.customerPhone}</p>
              </div>
              <div className="space-y-1">
                <p className="uppercase tracking-wider text-[#737B80]">Delivery Address</p>
                <p>{selectedOrder.shippingAddress.line1}</p>
                {selectedOrder.shippingAddress.line2 && <p>{selectedOrder.shippingAddress.line2}</p>}
                <p>
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} -{' '}
                  {selectedOrder.shippingAddress.pincode}
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#17191B]/10 p-4 space-y-2 text-xs">
              <p className="uppercase tracking-wider text-[#737B80] mb-1">Line Items</p>
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span>
                    {item.title} ({item.size}, {item.color}) × {item.quantity} ·{' '}
                    <span className="text-[#294C45]">
                      {item.fulfilmentMode === 'supplier_direct' ? 'Supplier Direct' : 'Own Stock'}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums">{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#17191B]/10 flex justify-between font-semibold">
                <span>Total ({selectedOrder.paymentMethod.toUpperCase()})</span>
                <span className="font-mono tabular-nums">{formatINR(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            {(selectedOrder.paymentMethod === 'upi' || selectedOrder.upiUtr) && (
              <div
                className={`bg-white border p-4 space-y-3 ${
                  selectedOrder.fraudRiskLevel === 'high' ||
                  selectedOrder.paymentStatus === 'suspected_fraud'
                    ? 'border-red-700/50'
                    : 'border-[#294C45]/30'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="uppercase tracking-wider text-[#737B80]">
                        Fake Payment Detector &amp; UPI Verification
                      </p>
                      {selectedOrder.fraudRiskLevel && (
                        <span
                          className={`font-mono text-[10px] uppercase px-1.5 py-0.5 border ${
                            selectedOrder.fraudRiskLevel === 'high'
                              ? 'border-red-700 text-red-700 bg-red-50'
                              : selectedOrder.fraudRiskLevel === 'medium'
                              ? 'border-amber-700 text-amber-800 bg-amber-50'
                              : 'border-[#294C45] text-[#294C45] bg-[#F5F3EE]'
                          }`}
                        >
                          {selectedOrder.fraudRiskLevel} risk · {selectedOrder.fraudScore ?? 0}/100
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-sm font-semibold text-[#17191B]">
                      {selectedOrder.upiUtr
                        ? `UTR: ${selectedOrder.upiUtr}${selectedOrder.upiApp ? ` · ${selectedOrder.upiApp}` : ''}`
                        : 'No UTR entered'}
                    </p>
                    <p className="text-[11px] text-[#737B80]">
                      Open your Axis Bank / UPI app, confirm credit of{' '}
                      <strong>{formatINR(selectedOrder.totalAmount)}</strong> matching this 12-digit
                      UTR before confirming dispatch.
                    </p>
                  </div>
                </div>

                {selectedOrder.fraudFlags && selectedOrder.fraudFlags.length > 0 && (
                  <div className="pt-2 border-t border-[#17191B]/10 flex flex-wrap gap-1.5">
                    {selectedOrder.fraudFlags.map((flag) => (
                      <span
                        key={flag}
                        className="text-[11px] px-2 py-0.5 bg-[#F5F3EE] border border-[#17191B]/15 text-[#17191B]"
                      >
                        {FRAUD_FLAG_LABELS[flag] || flag.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                )}

                {selectedOrder.paymentStatus !== 'paid_verified' &&
                  selectedOrder.paymentStatus !== 'suspected_fraud' && (
                    <div className="pt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleQuickVerifyUpi()}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#294C45] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#17191B] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verify UPI &amp; Confirm Order
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleMarkFakePayment()}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-red-700 text-red-700 text-xs uppercase tracking-wider hover:bg-red-700 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Fake Payment — Cancel Order
                      </button>
                    </div>
                  )}
              </div>
            )}

            {/* Status & Courier Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Order Status
                </label>
                <select
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm"
                >
                  {PAYMENT_STATUSES.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Courier Partner (e.g. Shiprocket / Delhivery)
                </label>
                <input
                  type="text"
                  value={courierPartner}
                  onChange={(e) => setCourierPartner(e.target.value)}
                  placeholder="Shiprocket / Blue Dart / Delhivery"
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  AWB / Tracking Number
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Enter real courier AWB"
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Courier Tracking URL
                </label>
                <input
                  type="url"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  placeholder="https://shiprocket.co/tracking/..."
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Supplier Order Ref (For Supplier Direct)
                </label>
                <input
                  type="text"
                  value={supplierOrderRef}
                  onChange={(e) => setSupplierOrderRef(e.target.value)}
                  placeholder="Manual supplier dispatch ID"
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Verified Payment Reference
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="UPI UTR / COD Receipt ID"
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Internal Admin Notes
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#17191B]/15 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#17191B]/10">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 text-xs uppercase tracking-wider text-[#737B80] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-7 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Updating...' : 'Save & Sync Tracking'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
