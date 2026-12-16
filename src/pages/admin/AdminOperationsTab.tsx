import { useEffect, useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, Download, Star, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import {
  formatFirestoreDate,
  formatINR,
  type ContactInquiryRecord,
  type CouponRecord,
  type NewsletterSubscriberRecord,
  type OrderRecord,
  type ReviewRecord,
  type StoreSettings,
  type UserProfile,
} from '../../lib/types';

export interface GatewayStatusResponse {
  authorizedAdmin?: string;
  gateways?: {
    upiQr?: { configured: boolean; mode: string };
    shiprocket: { configured: boolean; pickupPincode: string };
  };
}

interface AdminOperationsTabProps {
  mode: 'coupons' | 'reviews' | 'customers' | 'cms' | 'settings';
  coupons: CouponRecord[];
  reviews: ReviewRecord[];
  customers: UserProfile[];
  inquiries: ContactInquiryRecord[];
  subscribers: NewsletterSubscriberRecord[];
  orders: OrderRecord[];
  settings: StoreSettings;
  gatewayStatus: GatewayStatusResponse | null;
  notify: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export function AdminOperationsTab({
  mode,
  coupons,
  reviews,
  customers,
  inquiries,
  subscribers,
  orders,
  settings,
  gatewayStatus,
  notify,
}: AdminOperationsTabProps) {
  // Coupon Form
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponValue, setCouponValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('1499');
  const [maxDiscount, setMaxDiscount] = useState('1000');
  const [usageLimit, setUsageLimit] = useState('100');
  const [expiresAt, setExpiresAt] = useState('');
  const [savingCoupon, setSavingCoupon] = useState(false);

  // CMS & Settings Form
  const [cmsState, setCmsState] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setCmsState(settings);
  }, [settings]);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 3 || code.length > 24) {
      notify('Coupon code must be 3–24 uppercase alphanumeric characters.', 'error');
      return;
    }
    const val = Number(couponValue);
    if (!Number.isFinite(val) || val <= 0 || (couponType === 'percentage' && val > 90)) {
      notify('Enter a valid discount value (percentage max 90%).', 'error');
      return;
    }

    setSavingCoupon(true);
    try {
      const payload: Record<string, unknown> = {
        code,
        type: couponType,
        value: val,
        minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
        usedCount: 0,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (maxDiscount && Number(maxDiscount) > 0) payload.maxDiscount = Number(maxDiscount);
      if (usageLimit && Number(usageLimit) > 0) payload.usageLimit = Number(usageLimit);
      if (expiresAt.trim()) payload.expiresAt = expiresAt.trim();

      await setDoc(doc(db, 'coupons', code), payload);
      setCouponCode('');
      notify(`Coupon ${code} created and activated.`, 'success');
    } catch {
      notify('Could not create coupon.', 'error');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const payload: Record<string, unknown> = {
        storeName: (cmsState.storeName || 'TWRSTOREE').trim().slice(0, 60),
        announcementText: (cmsState.announcementText || '').trim().slice(0, 160),
        announcementActive: Boolean(cmsState.announcementActive),
        heroEyebrow: (cmsState.heroEyebrow || '').trim().slice(0, 80),
        heroHeadline: (cmsState.heroHeadline || '').trim().slice(0, 120),
        heroSubheadline: (cmsState.heroSubheadline || '').trim().slice(0, 300),
        heroCtaText: (cmsState.heroCtaText || '').trim().slice(0, 40),
        brandStoryTitle: (cmsState.brandStoryTitle || '').trim().slice(0, 120),
        brandStoryBody: (cmsState.brandStoryBody || '').trim().slice(0, 1500),
        freeShippingThreshold: Math.max(0, Number(cmsState.freeShippingThreshold) || 0),
        standardShippingFee: Math.max(0, Number(cmsState.standardShippingFee) || 0),
        codFee: Math.max(0, Number(cmsState.codFee) || 0),
        codEnabled: Boolean(cmsState.codEnabled),
        returnWindowDays: Math.max(0, Math.min(60, Number(cmsState.returnWindowDays) || 7)),
        supportChannelNote: (cmsState.supportChannelNote || '').trim().slice(0, 240),
        supportHours: (cmsState.supportHours || '').trim().slice(0, 120),
        instagramHandle: (cmsState.instagramHandle || '').trim().slice(0, 60),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'storeSettings', 'public'), payload);
      notify('Storefront content & settings published live.', 'success');
    } catch {
      notify('Failed to save store settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const exportOrdersCsv = () => {
    if (orders.length === 0) {
      notify('No live orders available to export.', 'neutral');
      return;
    }
    const headers = [
      'OrderNumber',
      'Date',
      'CustomerName',
      'City',
      'State',
      'PaymentMethod',
      'PaymentStatus',
      'UpiUtr',
      'OrderStatus',
      'FulfilmentMode',
      'SubtotalINR',
      'DiscountINR',
      'ShippingINR',
      'TotalINR',
    ];
    const csvCell = (val: unknown): string => {
      const str = String(val ?? '');
      const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };
    const rows = orders.map((o) => [
      csvCell(o.orderNumber),
      csvCell(formatFirestoreDate(o.createdAt)),
      csvCell(o.customerName),
      csvCell(o.shippingAddress.city),
      csvCell(o.shippingAddress.state),
      csvCell(o.paymentMethod),
      csvCell(o.paymentStatus),
      csvCell(o.upiUtr || o.paymentReference || ''),
      csvCell(o.orderStatus),
      csvCell(o.fulfilmentMode),
      o.subtotal,
      o.discountAmount,
      o.shippingFee,
      o.totalAmount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twrstoree-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Orders CSV exported.', 'success');
  };

  if (mode === 'coupons') {
    return (
      <div className="space-y-8">
        <form onSubmit={handleCreateCoupon} className="bg-white border border-[#17191B]/10 p-6 space-y-4">
          <h2 className="font-serif text-2xl">Create Discount Coupon</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="Code (e.g. TWR10)"
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono uppercase"
            />
            <select
              value={couponType}
              onChange={(e) => setCouponType(e.target.value as 'percentage' | 'fixed')}
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm bg-white"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Flat Discount (₹)</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={couponValue}
              onChange={(e) => setCouponValue(e.target.value)}
              placeholder="Value"
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
            />
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              placeholder="Min order ₹"
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
            />
            <input
              type="number"
              min={0}
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(e.target.value)}
              placeholder="Max discount cap ₹"
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
            />
            <input
              type="number"
              min={0}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Usage limit"
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
            />
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm"
            />
            <button
              type="submit"
              disabled={savingCoupon}
              className="px-5 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer"
            >
              {savingCoupon ? 'Creating...' : 'Create Coupon'}
            </button>
          </div>
        </form>

        <div className="bg-white border border-[#17191B]/10 overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Discount</th>
                <th className="py-3 px-4">Min Order</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17191B]/10">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#737B80]">
                    No coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-mono font-semibold">{c.code}</td>
                    <td className="py-3 px-4 font-mono">
                      {c.type === 'percentage' ? `${c.value}%` : formatINR(c.value)}
                      {c.maxDiscount ? ` (cap ${formatINR(c.maxDiscount)})` : ''}
                    </td>
                    <td className="py-3 px-4 font-mono">{formatINR(c.minOrderAmount)}</td>
                    <td className="py-3 px-4 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateDoc(doc(db, 'coupons', c.id), {
                              active: !c.active,
                              updatedAt: serverTimestamp(),
                            });
                            notify(`Coupon ${c.code} ${!c.active ? 'activated' : 'paused'}.`, 'success');
                          } catch {
                            notify('Could not update coupon status.', 'error');
                          }
                        }}
                        className="underline cursor-pointer"
                      >
                        {c.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteDoc(doc(db, 'coupons', c.id));
                            notify(`Deleted coupon ${c.code}.`, 'neutral');
                          } catch {
                            notify('Could not delete coupon.', 'error');
                          }
                        }}
                        className="text-xs text-red-700 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'reviews') {
    return (
      <div className="bg-white border border-[#17191B]/10 overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
              <th className="py-3 px-4">Product &amp; Author</th>
              <th className="py-3 px-4">Rating</th>
              <th className="py-3 px-4">Feedback</th>
              <th className="py-3 px-4">Moderation</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#17191B]/10">
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#737B80]">
                  No customer reviews submitted yet.
                </td>
              </tr>
            ) : (
              reviews.map((rev) => (
                <tr key={rev.id}>
                  <td className="py-3 px-4 text-xs">
                    <p className="font-medium text-[#17191B]">{rev.productTitle || rev.productId}</p>
                    <p className="text-[#737B80]">
                      {rev.authorName} · {formatFirestoreDate(rev.createdAt)}
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-0.5 text-[#294C45]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'opacity-20'}`} />
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4 max-w-md">
                    <p className="font-medium text-xs text-[#17191B]">{rev.title}</p>
                    <p className="text-xs text-[#737B80] line-clamp-2">{rev.comment}</p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className={rev.approved ? 'text-[#294C45] font-medium' : 'text-amber-700'}>
                      {rev.approved ? 'Published' : 'Pending Review'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-3 text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'reviews', rev.id), {
                            approved: !rev.approved,
                            updatedAt: serverTimestamp(),
                          });
                          notify(rev.approved ? 'Review hidden.' : 'Review approved and published.', 'success');
                        } catch {
                          notify('Could not update review status.', 'error');
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[#294C45] hover:underline cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {rev.approved ? 'Hide' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteDoc(doc(db, 'reviews', rev.id));
                          notify('Review deleted.', 'neutral');
                        } catch {
                          notify('Could not delete review.', 'error');
                        }
                      }}
                      className="inline-flex items-center gap-1 text-red-700 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (mode === 'customers') {
    return (
      <div className="space-y-8">
        {/* Registered Customers */}
        <section className="bg-white border border-[#17191B]/10 overflow-x-auto">
          <div className="px-5 py-4 border-b border-[#17191B]/10 flex items-center justify-between">
            <h2 className="font-serif text-xl">Registered Customers ({customers.length})</h2>
          </div>
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17191B]/10">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#737B80]">
                    No registered customer profiles yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const custOrders = orders.filter((o) => o.userId === c.uid && o.orderStatus !== 'cancelled');
                  const spend = custOrders.reduce((s, o) => s + o.totalAmount, 0);
                  return (
                    <tr key={c.uid}>
                      <td className="py-3 px-4 font-medium">{c.displayName || 'Client'}</td>
                      <td className="py-3 px-4 text-xs text-[#737B80]">{c.email}</td>
                      <td className="py-3 px-4 text-xs font-mono text-[#737B80]">{c.phone || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{custOrders.length}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(spend)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </section>

        {/* Contact Inquiries */}
        <section className="bg-white border border-[#17191B]/10 overflow-x-auto">
          <div className="px-5 py-4 border-b border-[#17191B]/10">
            <h2 className="font-serif text-xl">Client Care Inquiries ({inquiries.length})</h2>
          </div>
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
                <th className="py-3 px-4">Sender</th>
                <th className="py-3 px-4">Subject &amp; Message</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17191B]/10">
              {inquiries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-[#737B80]">
                    No contact form inquiries yet.
                  </td>
                </tr>
              ) : (
                inquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-medium text-[#17191B]">{inq.name}</p>
                      <p className="text-[#737B80]">{inq.email}</p>
                    </td>
                    <td className="py-3 px-4 max-w-md text-xs">
                      <p className="font-medium text-[#17191B]">
                        {inq.subject} {inq.orderNumber ? `(${inq.orderNumber})` : ''}
                      </p>
                      <p className="text-[#737B80] mt-0.5">{inq.message}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#737B80]">
                      {formatFirestoreDate(inq.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={inq.status}
                        onChange={async (e) => {
                          try {
                            await updateDoc(doc(db, 'contactInquiries', inq.id), {
                              status: e.target.value,
                            });
                            notify('Inquiry status updated.', 'success');
                          } catch {
                            notify('Could not update inquiry status.', 'error');
                          }
                        }}
                        className="px-2 py-1 border border-[#17191B]/15 text-xs bg-white"
                      >
                        <option value="new">New</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Newsletter Subscribers */}
        <section className="bg-white border border-[#17191B]/10 p-5">
          <h2 className="font-serif text-xl mb-3">
            Newsletter Subscribers ({subscribers.length})
          </h2>
          {subscribers.length === 0 ? (
            <p className="text-xs text-[#737B80]">No newsletter subscribers yet.</p>
          ) : (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#737B80] font-mono">
              {subscribers.map((s) => (
                <span key={s.id}>{s.email}</span>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // CMS & Store Settings + Reports / Integrations
  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveSettings} className="bg-white border border-[#17191B]/10 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[#17191B]/10 pb-4">
          <h2 className="font-serif text-2xl">
            {mode === 'cms' ? 'Website Content Management (Live CMS)' : 'Store Shipping, COD & Policy Settings'}
          </h2>
          <button
            type="submit"
            disabled={savingSettings}
            className="px-6 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] cursor-pointer disabled:opacity-50"
          >
            {savingSettings ? 'Publishing...' : 'Publish Changes'}
          </button>
        </div>

        {mode === 'cms' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Brand Name
              </label>
              <input
                type="text"
                value={cmsState.storeName}
                onChange={(e) => setCmsState({ ...cmsState, storeName: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Instagram Handle
              </label>
              <input
                type="text"
                value={cmsState.instagramHandle || ''}
                onChange={(e) => setCmsState({ ...cmsState, instagramHandle: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#17191B] mb-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmsState.announcementActive}
                  onChange={(e) => setCmsState({ ...cmsState, announcementActive: e.target.checked })}
                  className="accent-[#294C45]"
                />
                Show Top Announcement Bar
              </label>
              <input
                type="text"
                maxLength={160}
                value={cmsState.announcementText || ''}
                onChange={(e) => setCmsState({ ...cmsState, announcementText: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Hero Eyebrow
              </label>
              <input
                type="text"
                maxLength={80}
                value={cmsState.heroEyebrow || ''}
                onChange={(e) => setCmsState({ ...cmsState, heroEyebrow: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Hero Primary CTA Label
              </label>
              <input
                type="text"
                maxLength={40}
                value={cmsState.heroCtaText || ''}
                onChange={(e) => setCmsState({ ...cmsState, heroCtaText: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                maxLength={120}
                value={cmsState.heroHeadline || ''}
                onChange={(e) => setCmsState({ ...cmsState, heroHeadline: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Hero Subheadline
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={cmsState.heroSubheadline || ''}
                onChange={(e) => setCmsState({ ...cmsState, heroSubheadline: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Brand Story Heading
              </label>
              <input
                type="text"
                maxLength={120}
                value={cmsState.brandStoryTitle || ''}
                onChange={(e) => setCmsState({ ...cmsState, brandStoryTitle: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Brand Story Narrative
              </label>
              <textarea
                rows={4}
                maxLength={1500}
                value={cmsState.brandStoryBody || ''}
                onChange={(e) => setCmsState({ ...cmsState, brandStoryBody: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Free Shipping Threshold (INR)
              </label>
              <input
                type="number"
                min={0}
                value={cmsState.freeShippingThreshold}
                onChange={(e) =>
                  setCmsState({ ...cmsState, freeShippingThreshold: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Standard Shipping Fee (INR)
              </label>
              <input
                type="number"
                min={0}
                value={cmsState.standardShippingFee}
                onChange={(e) =>
                  setCmsState({ ...cmsState, standardShippingFee: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                COD Handling Fee (INR)
              </label>
              <input
                type="number"
                min={0}
                value={cmsState.codFee}
                onChange={(e) => setCmsState({ ...cmsState, codFee: Number(e.target.value) })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Return Window (Days)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={cmsState.returnWindowDays}
                onChange={(e) =>
                  setCmsState({ ...cmsState, returnWindowDays: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Support Hours Text
              </label>
              <input
                type="text"
                value={cmsState.supportHours || ''}
                onChange={(e) => setCmsState({ ...cmsState, supportHours: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmsState.codEnabled}
                  onChange={(e) => setCmsState({ ...cmsState, codEnabled: e.target.checked })}
                  className="accent-[#294C45]"
                />
                <span>Enable Cash on Delivery (COD) Storewide</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Public Contact Us Guidance (Do not expose personal numbers)
              </label>
              <input
                type="text"
                value={cmsState.supportChannelNote || ''}
                onChange={(e) => setCmsState({ ...cmsState, supportChannelNote: e.target.value })}
                className="w-full px-3.5 py-2 border border-[#17191B]/15 text-sm"
              />
            </div>
          </div>
        )}
      </form>

      {/* Server-Side Gateway Readiness & CSV Reports */}
      {mode === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#17191B]/10 p-6 space-y-4">
            <h3 className="font-serif text-2xl">Payment &amp; Shipping Setup</h3>
            <div className="p-4 bg-[#F5F3EE] border border-[#17191B]/10 flex items-center gap-4">
              <div className="w-20 h-20 bg-[#0B0C0D] p-1.5 shrink-0 border border-[#17191B]/15">
                <img
                  src="/assets/twrstoree-upi-qr.png"
                  alt="Active UPI QR"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#17191B]">TWRSTOREE UPI QR Checkout</p>
                <p className="text-[#294C45] font-mono">Active (Direct QR · UTR Verification)</p>
                <p className="text-[#737B80] leading-relaxed">
                  All online checkout payments route to this QR code with zero personal name
                  displayed. Verify submitted UTRs under Orders &amp; Shipping.
                </p>
              </div>
            </div>
            <div className="divide-y divide-[#17191B]/10 text-sm">
              <div className="py-3 flex items-center justify-between">
                <span>Shiprocket Logistics API</span>
                <span className="font-mono text-xs">
                  {gatewayStatus?.gateways?.shiprocket.configured
                    ? `Connected (Pickup ${gatewayStatus.gateways.shiprocket.pickupPincode})`
                    : 'Zone Estimate Mode'}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span>Cash on Delivery (COD)</span>
                <span className="font-mono text-xs text-[#294C45]">
                  {settings.codEnabled ? 'Enabled Storewide' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#17191B]/10 p-6 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-serif text-2xl mb-2">Reports &amp; Data Export</h3>
              <p className="text-xs text-[#737B80] leading-relaxed">
                Download live Firestore order records as CSV for GST accounting, supplier
                settlement, and courier reconciliation.
              </p>
            </div>
            <button
              type="button"
              onClick={exportOrdersCsv}
              className="self-start inline-flex items-center gap-2 px-5 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Live Orders CSV ({orders.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
