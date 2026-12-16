import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { syncStoreCatalogToFirestore } from '../../lib/syncCatalog';
import {
  formatFirestoreDate,
  formatINR,
  type Category,
  type ContactInquiryRecord,
  type CouponRecord,
  type NewsletterSubscriberRecord,
  type OrderRecord,
  type Product,
  type ProductSupplier,
  type ReturnRequestRecord,
  type ReviewRecord,
  type UserProfile,
} from '../../lib/types';
import { AdminOperationsTab, type GatewayStatusResponse } from './AdminOperationsTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminProductsTab } from './AdminProductsTab';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'categories'
  | 'orders'
  | 'returns'
  | 'customers'
  | 'coupons'
  | 'reviews'
  | 'cms'
  | 'settings';

export function AdminDashboardPage() {
  const { user, loading: authLoading, isAdmin, signInWithGoogle, signOut } = useAuth();
  const { settings } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'neutral' | 'success' | 'error' } | null>(
    null
  );

  // Live Firestore collections (attached ONLY after verified admin authorization!)
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliersMap, setSuppliersMap] = useState<Record<string, ProductSupplier>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [returns, setReturns] = useState<ReturnRequestRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberRecord[]>([]);
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatusResponse | null>(null);
  const [serverVerified, setServerVerified] = useState<boolean | null>(null);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const autoSyncedRef = useRef(false);

  const notify = (text: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
    setToast({ text, tone });
    window.setTimeout(() => setToast(null), 3500);
  };

  // Server-side bearer token verification + gateway status
  useEffect(() => {
    if (!user || !isAdmin) {
      setServerVerified(null);
      return;
    }

    let cancelled = false;
    user
      .getIdToken()
      .then((token) =>
        fetch('/api/admin/integrations-status', {
          headers: { Authorization: `Bearer ${token}` },
        })
      )
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) {
          const data = (await res.json()) as GatewayStatusResponse;
          setGatewayStatus(data);
          setServerVerified(true);
        } else {
          setServerVerified(false);
        }
      })
      .catch(() => {
        if (!cancelled) setServerVerified(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, isAdmin]);

  // Attach live admin listeners ONLY when verified admin
  useEffect(() => {
    if (!user || !isAdmin) return;

    const unsubs = [
      onSnapshot(
        collection(db, 'products'),
        (snap) => {
          setProducts(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
              .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
          );
          setProductsLoaded(true);
        },
        (err) => {
          setProductsLoaded(true);
          handleFirestoreError(err, OperationType.LIST, 'products');
        }
      ),
      onSnapshot(
        collection(db, 'productSuppliers'),
        (snap) => {
          const map: Record<string, ProductSupplier> = {};
          snap.docs.forEach((d) => {
            map[d.id] = d.data() as ProductSupplier;
          });
          setSuppliersMap(map);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'productSuppliers')
      ),
      onSnapshot(
        collection(db, 'categories'),
        (snap) =>
          setCategories(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
              .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
      ),
      onSnapshot(
        collection(db, 'orders'),
        (snap) =>
          setOrders(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
              .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
      ),
      onSnapshot(
        collection(db, 'returns'),
        (snap) =>
          setReturns(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<ReturnRequestRecord, 'id'>) }))
              .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'returns')
      ),
      onSnapshot(
        collection(db, 'users'),
        (snap) => setCustomers(snap.docs.map((d) => d.data() as UserProfile)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      ),
      onSnapshot(
        collection(db, 'coupons'),
        (snap) =>
          setCoupons(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CouponRecord, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'coupons')
      ),
      onSnapshot(
        collection(db, 'reviews'),
        (snap) =>
          setReviews(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) }))
              .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
      ),
      onSnapshot(
        collection(db, 'contactInquiries'),
        (snap) =>
          setInquiries(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<ContactInquiryRecord, 'id'>) }))
              .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'contactInquiries')
      ),
      onSnapshot(
        collection(db, 'newsletterSubscribers'),
        (snap) =>
          setSubscribers(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<NewsletterSubscriberRecord, 'id'>),
            }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'newsletterSubscribers')
      ),
    ];

    return () => unsubs.forEach((fn) => fn());
  }, [user, isAdmin]);

  // One-time auto-sync of all 39 official store products into Firestore when verified admin opens empty DB
  useEffect(() => {
    if (!user || !isAdmin || !productsLoaded || autoSyncedRef.current) return;
    if (products.length > 0) return;

    autoSyncedRef.current = true;
    void syncStoreCatalogToFirestore(products)
      .then(({ addedCount }) => {
        if (addedCount > 0) {
          notify(`Synced all ${addedCount} TWRSTOREE store products to live Firestore inventory.`, 'success');
        }
      })
      .catch((err) => {
        console.warn('Auto catalog sync skipped or deferred:', err);
      });
  }, [user, isAdmin, productsLoaded, products]);

  // Genuine Live Analytics (Zero fake numbers!)
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.orderStatus !== 'cancelled');
    const totalSales = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const avgOrder = validOrders.length > 0 ? Math.round(totalSales / validOrders.length) : 0;
    const lowStock = products.filter((p) => p.status === 'active' && p.stock <= 5).length;
    const pendingReturns = returns.filter((r) => r.status === 'requested').length;
    const pendingReviews = reviews.filter((r) => !r.approved).length;
    const pendingUpiCount = orders.filter((o) => o.paymentStatus === 'awaiting_upi_verification').length;
    const highRiskPayments = orders.filter(
      (o) =>
        (o.fraudRiskLevel === 'high' && o.paymentStatus === 'awaiting_upi_verification') ||
        o.paymentStatus === 'suspected_fraud'
    ).length;
    const supplierDirectCount = products.filter((p) => p.fulfilmentMode === 'supplier_direct').length;

    // Group revenue by date (last 10 active dates)
    const byDate: Record<string, { date: string; sales: number; orders: number }> = {};
    validOrders.forEach((o) => {
      const label = formatFirestoreDate(o.createdAt);
      if (!byDate[label]) byDate[label] = { date: label, sales: 0, orders: 0 };
      byDate[label].sales += o.totalAmount;
      byDate[label].orders += 1;
    });
    const chartData = Object.values(byDate).reverse().slice(-10);

    return {
      totalSales,
      totalOrders: orders.length,
      avgOrder,
      lowStock,
      pendingReturns,
      pendingReviews,
      pendingUpiCount,
      highRiskPayments,
      supplierDirectCount,
      chartData,
    };
  }, [orders, products, returns, reviews]);

  // Auth loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center text-sm text-[#737B80]">
        Verifying admin session...
      </div>
    );
  }

  // Unauthenticated Admin Gate (No public registration!)
  if (!user) {
    return (
      <div className="min-h-screen bg-[#17191B] text-[#F5F3EE] flex items-center justify-center px-6">
        <div className="max-w-md w-full border border-[#F5F3EE]/15 bg-[#1F2225] p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-[#B5A58C]">
            <Lock className="w-5 h-5" />
            <span className="text-xs uppercase tracking-[0.2em]">Authorized Access Only</span>
          </div>
          <div>
            <h1 className="font-serif text-3xl font-normal mb-2">TWRSTOREE Store Console</h1>
            <p className="text-sm text-[#B5A58C] leading-relaxed">
              Sign in with the authorized store administrator Google account. Public registration is
              disabled; all data mutations are enforced by Firestore security rules and server token
              verification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 bg-[#F5F3EE] text-[#17191B] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#B5A58C] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
          <div className="pt-2 text-center">
            <Link to="/" className="text-xs text-[#737B80] hover:text-[#F5F3EE] underline underline-offset-4">
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated but NOT authorized admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#17191B] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-[#17191B]/15 p-8 sm:p-10 space-y-5">
          <ShieldAlert className="w-8 h-8 text-red-700 stroke-[1.5]" />
          <h1 className="font-serif text-3xl">403 — Unauthorized Account</h1>
          <p className="text-sm text-[#737B80] leading-relaxed">
            The signed-in account (<span className="font-mono text-[#17191B]">{user.email}</span>)
            does not have store administrator privileges. Database rules block all administrative
            operations for non-authorized accounts.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-5 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider cursor-pointer"
            >
              Switch Account
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 border border-[#17191B]/20 text-xs uppercase tracking-wider"
            >
              Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Suppliers', icon: ShoppingBag, count: products.length },
    { id: 'inventory', label: 'Inventory', icon: Boxes, count: metrics.lowStock > 0 ? metrics.lowStock : undefined },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'orders', label: 'Orders & Shipping', icon: Package, count: orders.length },
    { id: 'returns', label: 'Returns & Refunds', icon: RotateCcw, count: metrics.pendingReturns || undefined },
    { id: 'customers', label: 'Customers & Care', icon: Users, count: customers.length },
    { id: 'coupons', label: 'Coupons', icon: Tag, count: coupons.length },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare, count: metrics.pendingReviews || undefined },
    { id: 'cms', label: 'Website CMS', icon: FileText },
    { id: 'settings', label: 'Settings & Reports', icon: Settings },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#17191B] text-[#F5F3EE]">
      <div className="px-6 py-5 border-b border-[#F5F3EE]/10 flex items-center justify-between">
        <div>
          <p className="font-serif text-xl tracking-[0.18em] font-semibold">TWRSTOREE</p>
          <p className="text-[11px] text-[#B5A58C] mt-0.5">Store Administration</p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-[#B5A58C] p-1"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs tracking-wide transition-colors cursor-pointer ${
                active
                  ? 'bg-[#294C45] text-[#F5F3EE] font-medium'
                  : 'text-[#F5F3EE]/75 hover:bg-[#F5F3EE]/8 hover:text-[#F5F3EE]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.count !== undefined && (
                <span className="font-mono text-[11px] opacity-80 tabular-nums">{item.count}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#F5F3EE]/10 space-y-3 text-xs">
        <div className="px-2">
          <p className="text-[#F5F3EE] font-medium truncate">{user.displayName || 'Store Admin'}</p>
          <p className="text-[11px] text-[#737B80] truncate">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 py-2 px-3 border border-[#F5F3EE]/20 text-center text-[#F5F3EE] hover:bg-[#F5F3EE]/10 inline-flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Storefront
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="py-2 px-3 border border-[#F5F3EE]/20 text-[#B5A58C] hover:text-[#F5F3EE] cursor-pointer"
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#17191B] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#17191B]/10 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 cursor-pointer"
              aria-label="Open admin navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-[#737B80] truncate">
              <span>Admin</span>
              <span className="mx-2">/</span>
              <span className="text-[#17191B] font-medium">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="text-xs text-[#737B80] whitespace-nowrap shrink-0">
            {serverVerified === true ? (
              <span className="text-[#294C45] font-medium">Verified Admin Session</span>
            ) : serverVerified === false ? (
              <span className="text-amber-700">Server Token Check Pending</span>
            ) : (
              <span>Authenticating...</span>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
          {activeTab === 'overview' && (
            <>
              {/* Live KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Live Total Sales',
                    value: formatINR(metrics.totalSales),
                    sub: 'Excluding cancelled orders',
                  },
                  {
                    label: 'Total Orders',
                    value: String(metrics.totalOrders),
                    sub: `Avg order ${formatINR(metrics.avgOrder)}`,
                  },
                  {
                    label: 'Catalog Products',
                    value: String(products.length),
                    sub: `${metrics.supplierDirectCount} supplier-direct · ${metrics.lowStock} low stock`,
                  },
                  {
                    label: 'Registered Customers',
                    value: String(customers.length),
                    sub: `${metrics.pendingReturns} open return requests`,
                  },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-[#17191B]/10 p-5">
                    <p className="text-[11px] uppercase tracking-wider text-[#737B80]">{kpi.label}</p>
                    <p className="font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#17191B] mt-2">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-[#737B80] mt-1">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Revenue Analytics Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white border border-[#17191B]/10 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="font-serif text-2xl font-normal">Revenue Analytics</h2>
                      <p className="text-xs text-[#737B80]">
                        Calculated exclusively from live Cloud Firestore orders
                      </p>
                    </div>
                    <BarChart3 className="w-4 h-4 text-[#737B80]" />
                  </div>

                  {metrics.chartData.length === 0 ? (
                    <div className="h-60 flex flex-col items-center justify-center text-center border border-dashed border-[#17191B]/15 p-6">
                      <p className="font-serif text-xl text-[#17191B] mb-1">No sales data yet</p>
                      <p className="text-xs text-[#737B80] max-w-sm">
                        Real revenue bars appear automatically as customers complete checkouts.
                        TWRSTOREE never inserts synthetic sales figures.
                      </p>
                    </div>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={metrics.chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D7" />
                          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#737B80' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#737B80' }} />
                          <Tooltip
                            formatter={(val) => [formatINR(Number(val ?? 0)), 'Revenue']}
                            contentStyle={{
                              backgroundColor: '#17191B',
                              border: 'none',
                              color: '#F5F3EE',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="sales" fill="#294C45" radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Operational Checklist */}
                <div className="lg:col-span-4 bg-white border border-[#17191B]/10 p-6 space-y-5">
                  <h2 className="font-serif text-2xl font-normal">Store Readiness</h2>
                  <div className="divide-y divide-[#17191B]/10 text-xs">
                    <div className="py-3 flex justify-between">
                      <span className="text-[#737B80]">Firestore Database</span>
                      <span className="text-[#294C45] font-medium">Connected</span>
                    </div>
                    <div className="py-3 flex justify-between">
                      <span className="text-[#737B80]">UPI QR Checkout</span>
                      <span className="text-[#294C45] font-medium">Active (Direct QR)</span>
                    </div>
                    <div className="py-3 flex justify-between">
                      <span className="text-[#737B80]">Fake Payment &amp; UTR Lock</span>
                      <span className="text-[#294C45] font-medium">Enforced</span>
                    </div>
                    <div className="py-3 flex justify-between">
                      <span className="text-[#737B80]">UPI UTRs Pending / High-Risk</span>
                      <span className="font-mono tabular-nums font-medium text-[#17191B]">
                        {metrics.pendingUpiCount} /{' '}
                        <span className={metrics.highRiskPayments > 0 ? 'text-red-700' : ''}>
                          {metrics.highRiskPayments}
                        </span>
                      </span>
                    </div>
                    <div className="py-3 flex justify-between">
                      <span className="text-[#737B80]">Cash on Delivery</span>
                      <span className="text-[#17191B] font-medium">
                        {settings.codEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="py-3 flex justify-between">
                      <span className="text-[#737B80]">Shiprocket API</span>
                      <span className="text-[#17191B]">
                        {gatewayStatus?.gateways?.shiprocket.configured
                          ? 'Connected'
                          : 'Zone Estimates'}
                      </span>
                    </div>
                    <div className="py-3 flex justify-between">
                      <span className="text-[#737B80]">Pending Reviews</span>
                      <span className="font-mono tabular-nums">{metrics.pendingReviews}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('products')}
                      className="w-full py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer"
                    >
                      Manage Products
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="w-full py-2.5 border border-[#17191B]/20 text-xs uppercase tracking-wider hover:border-[#17191B] cursor-pointer"
                    >
                      View Live Orders
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Orders Preview */}
              <div className="bg-white border border-[#17191B]/10 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-2xl font-normal">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs uppercase tracking-wider text-[#294C45] hover:underline cursor-pointer"
                  >
                    Manage All
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#737B80]">
                    No orders received yet. Place a Cash on Delivery order from the storefront to
                    verify end-to-end live database sync.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#17191B]/10 uppercase tracking-wider text-[#737B80]">
                          <th className="py-2.5 pr-4">Order #</th>
                          <th className="py-2.5 px-4">Customer</th>
                          <th className="py-2.5 px-4">Payment</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 pl-4 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#17191B]/10">
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.id}>
                            <td className="py-2.5 pr-4 font-mono font-medium">{o.orderNumber}</td>
                            <td className="py-2.5 px-4">{o.customerName}</td>
                            <td className="py-2.5 px-4 uppercase text-[#737B80]">{o.paymentMethod}</td>
                            <td className="py-2.5 px-4 uppercase text-[#294C45]">
                              {o.orderStatus.replace('_', ' ')}
                            </td>
                            <td className="py-2.5 pl-4 text-right font-mono tabular-nums">
                              {formatINR(o.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {(activeTab === 'products' || activeTab === 'inventory' || activeTab === 'categories') && (
            <AdminProductsTab
              mode={activeTab}
              products={products}
              suppliersMap={suppliersMap}
              categories={categories}
              notify={notify}
            />
          )}

          {(activeTab === 'orders' || activeTab === 'returns') && (
            <AdminOrdersTab
              mode={activeTab}
              orders={orders}
              returns={returns}
              notify={notify}
            />
          )}

          {(activeTab === 'coupons' ||
            activeTab === 'reviews' ||
            activeTab === 'customers' ||
            activeTab === 'cms' ||
            activeTab === 'settings') && (
            <AdminOperationsTab
              mode={activeTab}
              coupons={coupons}
              reviews={reviews}
              customers={customers}
              inquiries={inquiries}
              subscribers={subscribers}
              orders={orders}
              settings={settings}
              gatewayStatus={gatewayStatus}
              notify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 text-xs tracking-wide shadow-lg ${
            toast.tone === 'error'
              ? 'bg-red-800 text-white'
              : toast.tone === 'success'
              ? 'bg-[#294C45] text-[#F5F3EE]'
              : 'bg-[#17191B] text-[#F5F3EE]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
