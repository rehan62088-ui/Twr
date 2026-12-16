import { useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  Database,
  Edit3,
  Layers,
  Package,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ResilientImage } from '../../components/ResilientImage';
import { EDITORIAL_ASSETS } from '../../lib/assets';
import { db, storage } from '../../lib/firebase';
import { syncStoreCatalogToFirestore } from '../../lib/syncCatalog';
import { TWRSTOREE_CATALOG_PRODUCTS } from '../../lib/twrstoreeCatalog';
import { AdminBulkImportModal } from './AdminBulkImportModal';
import {
  formatINR,
  PRODUCT_CATEGORIES,
  sanitizeId,
  slugify,
  STANDARD_COLORS,
  STANDARD_SIZES,
  type Category,
  type FulfilmentMode,
  type GenderSegment,
  type Product,
  type ProductStatus,
  type ProductSupplier,
} from '../../lib/types';

interface AdminProductsTabProps {
  mode: 'products' | 'inventory' | 'categories';
  products: Product[];
  suppliersMap: Record<string, ProductSupplier>;
  categories: Category[];
  notify: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export function AdminProductsTab({
  mode,
  products,
  suppliersMap,
  categories,
  notify,
}: AdminProductsTabProps) {
  const [search, setSearch] = useState('');
  const [filterFulfilment, setFilterFulfilment] = useState<'all' | FulfilmentMode>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Product Form Fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [fabricCare, setFabricCare] = useState('');
  const [category, setCategory] = useState('T-Shirts');
  const [gender, setGender] = useState<GenderSegment>('unisex');
  const [price, setPrice] = useState('2499');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [stock, setStock] = useState('20');
  const [status, setStatus] = useState<ProductStatus>('active');
  const [codAvailable, setCodAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [sizes, setSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [colors, setColors] = useState<string[]>(['Graphite Black']);
  const [images, setImages] = useState<string[]>([EDITORIAL_ASSETS.studioShowcase]);
  const [newImageUrl, setNewImageUrl] = useState('');

  // Admin-only Supplier & Margin Fields (stored in isolated /productSuppliers/{id})
  const [fulfilmentMode, setFulfilmentMode] = useState<FulfilmentMode>('own_inventory');
  const [supplierName, setSupplierName] = useState('');
  const [supplierContact, setSupplierContact] = useState('');
  const [supplierSku, setSupplierSku] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('0');
  const [dispatchLeadDays, setDispatchLeadDays] = useState('2');
  const [supplierNotes, setSupplierNotes] = useState('');

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catGender, setCatGender] = useState<'all' | GenderSegment>('all');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('1');
  const [savingCat, setSavingCat] = useState(false);

  const openCreateModal = () => {
    setEditingProduct(null);
    setTitle('');
    setSlug('');
    setSku(`TWR-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);
    setDescription('');
    setFabricCare('');
    setCategory('T-Shirts');
    setGender('unisex');
    setPrice('2499');
    setCompareAtPrice('');
    setStock('15');
    setStatus('active');
    setCodAvailable(true);
    setFeatured(false);
    setIsNewArrival(true);
    setIsBestSeller(false);
    setIsTrending(false);
    setSizes(['S', 'M', 'L', 'XL']);
    setColors(['Graphite Black']);
    setImages([EDITORIAL_ASSETS.studioShowcase]);
    setFulfilmentMode('own_inventory');
    setSupplierName('');
    setSupplierContact('');
    setSupplierSku('');
    setPurchasePrice('0');
    setDispatchLeadDays('2');
    setSupplierNotes('');
    setEditorOpen(true);
  };

  const openEditModal = (product: Product) => {
    const sup = suppliersMap[product.id];
    setEditingProduct(product);
    setTitle(product.title);
    setSlug(product.slug);
    setSku(product.sku);
    setDescription(product.description);
    setFabricCare(product.fabricCare || '');
    setCategory(product.category);
    setGender(product.gender);
    setPrice(String(product.price));
    setCompareAtPrice(product.compareAtPrice ? String(product.compareAtPrice) : '');
    setStock(String(product.stock));
    setStatus(product.status);
    setCodAvailable(product.codAvailable);
    setFeatured(Boolean(product.featured));
    setIsNewArrival(Boolean(product.isNewArrival));
    setIsBestSeller(Boolean(product.isBestSeller));
    setIsTrending(Boolean(product.isTrending));
    setSizes(product.sizes.length ? product.sizes : ['M']);
    setColors(product.colors.length ? product.colors : ['Graphite Black']);
    setImages(product.images.length ? product.images : [EDITORIAL_ASSETS.studioShowcase]);
    setFulfilmentMode(product.fulfilmentMode);
    setSupplierName(sup?.supplierName || '');
    setSupplierContact(sup?.supplierContact || '');
    setSupplierSku(sup?.supplierSku || '');
    setPurchasePrice(String(sup?.purchasePrice ?? 0));
    setDispatchLeadDays(String(sup?.dispatchLeadDays ?? 2));
    setSupplierNotes(sup?.notes || '');
    setEditorOpen(true);
  };

  const handleStorageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file (JPG, PNG, WEBP).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Image must be under 5 MB.', 'error');
      return;
    }
    setUploadingImg(true);
    try {
      const storageRef = ref(
        storage,
        `products/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      );
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setImages((prev) => [...prev, url].slice(0, 8));
      notify('Image uploaded to Firebase Storage.', 'success');
    } catch {
      notify(
        'Firebase Storage upload failed (verify Storage bucket rules in Firebase Console) or paste an image URL below.',
        'error'
      );
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, 140);
    const cleanSlug = slugify(slug || cleanTitle);
    const cleanSku = sanitizeId(sku.trim().toUpperCase()) || `TWR-${Date.now()}`;
    const cleanDesc = description.trim().slice(0, 3000);
    const numPrice = Math.max(0, Number(price) || 0);
    const numCompare = compareAtPrice ? Math.max(0, Number(compareAtPrice) || 0) : 0;
    const numStock = Math.max(0, Math.round(Number(stock) || 0));
    const numPurchase = Math.max(0, Number(purchasePrice) || 0);

    if (cleanTitle.length < 2 || cleanDesc.length < 10) {
      notify('Title (min 2 chars) and description (min 10 chars) are required.', 'error');
      return;
    }
    if (images.length === 0 || sizes.length === 0 || colors.length === 0) {
      notify('At least 1 image, 1 size, and 1 color are required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const productId = editingProduct
        ? editingProduct.id
        : sanitizeId(`prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);

      const productPayload: Record<string, unknown> = {
        title: cleanTitle,
        slug: cleanSlug,
        description: cleanDesc,
        category: category.trim().slice(0, 60),
        gender,
        price: numPrice,
        sku: cleanSku,
        images: images.slice(0, 8),
        sizes: sizes.slice(0, 10),
        colors: colors.slice(0, 10),
        stock: numStock,
        codAvailable,
        featured,
        isNewArrival,
        isBestSeller,
        isTrending,
        status,
        fulfilmentMode,
        isDemo: editingProduct ? Boolean(editingProduct.isDemo) : false,
        updatedAt: serverTimestamp(),
      };
      if (fabricCare.trim()) productPayload.fabricCare = fabricCare.trim().slice(0, 600);
      if (numCompare > 0) productPayload.compareAtPrice = numCompare;
      if (!editingProduct) {
        productPayload.createdAt = serverTimestamp();
      }

      const supplierPayload: Record<string, unknown> = {
        productId,
        fulfilmentMode,
        purchasePrice: numPurchase,
        dispatchLeadDays: Math.max(0, Math.min(90, Number(dispatchLeadDays) || 2)),
        updatedAt: serverTimestamp(),
      };
      if (supplierName.trim()) supplierPayload.supplierName = supplierName.trim().slice(0, 120);
      if (supplierContact.trim()) supplierPayload.supplierContact = supplierContact.trim().slice(0, 120);
      if (supplierSku.trim()) supplierPayload.supplierSku = supplierSku.trim().slice(0, 64);
      if (supplierNotes.trim()) supplierPayload.notes = supplierNotes.trim().slice(0, 1000);

      const batch = writeBatch(db);
      if (editingProduct) {
        batch.update(doc(db, 'products', productId), productPayload);
      } else {
        batch.set(doc(db, 'products', productId), productPayload);
      }
      batch.set(doc(db, 'productSuppliers', productId), supplierPayload);
      await batch.commit();

      setEditorOpen(false);
      notify(editingProduct ? 'Product updated in live database.' : 'Product created in live database.', 'success');
    } catch (err) {
      console.error(err);
      notify('Failed to save product. Check all required fields.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'products', product.id));
      batch.delete(doc(db, 'productSuppliers', product.id));
      await batch.commit();
      notify(`Deleted "${product.title}".`, 'neutral');
    } catch {
      notify('Could not delete product.', 'error');
    }
  };

  const handleQuickStockUpdate = async (product: Product, nextStock: number) => {
    const safeStock = Math.max(0, Math.min(100000, Math.round(nextStock)));
    try {
      await updateDoc(doc(db, 'products', product.id), {
        stock: safeStock,
        updatedAt: serverTimestamp(),
      });
      notify(`Updated stock for ${product.sku} to ${safeStock}.`, 'success');
    } catch {
      notify('Could not update stock.', 'error');
    }
  };

  const existingIds = new Set(products.map((p) => p.id));
  const missingCatalogCount = TWRSTOREE_CATALOG_PRODUCTS.filter((p) => !existingIds.has(p.id)).length;

  const handleSyncStoreCatalog = async () => {
    setSyncingCatalog(true);
    try {
      const { addedCount } = await syncStoreCatalogToFirestore(products);
      if (addedCount > 0) {
        notify(`Synced ${addedCount} store products into live Firestore inventory.`, 'success');
      } else {
        notify('All 39 store products are already synced in Firestore.', 'neutral');
      }
    } catch (err) {
      console.error(err);
      notify('Failed to sync store catalog to Firestore.', 'error');
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleClearDemoProducts = async () => {
    const demoItems = products.filter((p) => p.isDemo);
    if (demoItems.length === 0) return;
    try {
      const batch = writeBatch(db);
      demoItems.forEach((p) => {
        batch.delete(doc(db, 'products', p.id));
        batch.delete(doc(db, 'productSuppliers', p.id));
      });
      await batch.commit();
      notify(`Removed ${demoItems.length} demo items from live catalog.`, 'neutral');
    } catch {
      notify('Could not remove demo products.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = catName.trim().slice(0, 60);
    const cleanSlug = slugify(cleanName);
    if (cleanName.length < 2) return;
    setSavingCat(true);
    try {
      const catId = sanitizeId(`cat_${cleanSlug}_${Date.now().toString(36)}`);
      await setDoc(doc(db, 'categories', catId), {
        name: cleanName,
        slug: cleanSlug,
        gender: catGender,
        description: catDesc.trim().slice(0, 300),
        displayOrder: Math.max(0, Number(catOrder) || 0),
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCatName('');
      setCatDesc('');
      notify(`Category "${cleanName}" created.`, 'success');
    } catch {
      notify('Could not create category.', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (filterFulfilment !== 'all' && p.fulfilmentMode !== filterFulfilment) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  if (mode === 'categories') {
    return (
      <div className="space-y-8">
        <div className="bg-white border border-[#17191B]/10 p-6">
          <h2 className="font-serif text-2xl mb-4">Add Store Category</h2>
          <form onSubmit={handleAddCategory} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name (e.g. Tailored Jackets)"
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm"
            />
            <select
              value={catGender}
              onChange={(e) => setCatGender(e.target.value as 'all' | GenderSegment)}
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm bg-white"
            >
              <option value="all">All Departments</option>
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="unisex">Unisex</option>
            </select>
            <input
              type="number"
              min={0}
              value={catOrder}
              onChange={(e) => setCatOrder(e.target.value)}
              placeholder="Display order"
              className="px-3.5 py-2 border border-[#17191B]/15 text-sm font-mono"
            />
            <button
              type="submit"
              disabled={savingCat}
              className="px-5 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer"
            >
              {savingCat ? 'Saving...' : 'Create Category'}
            </button>
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Optional short editorial description"
              className="md:col-span-4 px-3.5 py-2 border border-[#17191B]/15 text-sm"
            />
          </form>
        </div>

        <div className="bg-white border border-[#17191B]/10 overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#17191B]/10 text-xs uppercase tracking-wider text-[#737B80]">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17191B]/10">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#737B80]">
                    No custom categories in Firestore yet. Default fashion categories remain active
                    on the storefront.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#F5F3EE]/50">
                    <td className="py-3 px-4 font-mono tabular-nums">{cat.displayOrder}</td>
                    <td className="py-3 px-4 font-medium">
                      {cat.name}{' '}
                      <span className="text-xs font-mono text-[#737B80]">/{cat.slug}</span>
                    </td>
                    <td className="py-3 px-4 capitalize text-[#737B80]">{cat.gender}</td>
                    <td className="py-3 px-4 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateDoc(doc(db, 'categories', cat.id), {
                            active: !cat.active,
                            updatedAt: serverTimestamp(),
                          });
                        }}
                        className="underline cursor-pointer"
                      >
                        {cat.active ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDoc(doc(db, 'categories', cat.id));
                          notify(`Deleted category "${cat.name}".`, 'neutral');
                        }}
                        className="text-red-700 hover:underline text-xs cursor-pointer"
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

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#737B80] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, SKU, category..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
            />
          </div>
          <select
            value={filterFulfilment}
            onChange={(e) => setFilterFulfilment(e.target.value as 'all' | FulfilmentMode)}
            className="px-3 py-2 bg-white border border-[#17191B]/15 text-xs"
          >
            <option value="all">All Fulfilment Modes</option>
            <option value="own_inventory">Own Inventory</option>
            <option value="supplier_direct">Supplier Direct</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {products.some((p) => p.isDemo) && (
            <button
              type="button"
              onClick={() => void handleClearDemoProducts()}
              className="px-3.5 py-2 border border-red-700/40 bg-white text-red-700 text-xs uppercase tracking-wider hover:bg-red-50 cursor-pointer whitespace-nowrap"
            >
              Remove Demo Items
            </button>
          )}
          {missingCatalogCount > 0 && (
            <button
              type="button"
              disabled={syncingCatalog}
              onClick={() => void handleSyncStoreCatalog()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#294C45] bg-[#294C45]/10 text-[#294C45] text-xs font-medium uppercase tracking-wider hover:bg-[#294C45] hover:text-[#F5F3EE] cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Database className="w-3.5 h-3.5" />
              {syncingCatalog
                ? 'Syncing...'
                : `Sync ${missingCatalogCount} Store Products`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#17191B] bg-white text-[#17191B] text-xs uppercase tracking-wider hover:bg-[#17191B] hover:text-[#F5F3EE] cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            Bulk Upload
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
        </div>
      </div>

      {/* Product / Inventory Table */}
      <div className="bg-white border border-[#17191B]/10 overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
              <th className="py-3 px-4">Garment</th>
              <th className="py-3 px-4">Fulfilment &amp; Supplier</th>
              <th className="py-3 px-4 text-right">Selling / Cost</th>
              <th className="py-3 px-4 text-right">Margin</th>
              <th className="py-3 px-4 text-right">Stock</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#17191B]/10">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-14 text-center">
                  <Package className="w-7 h-7 text-[#737B80] mx-auto mb-3 stroke-[1.25]" />
                  <p className="font-serif text-xl text-[#17191B] mb-1">
                    No live products synced to Firestore yet
                  </p>
                  <p className="text-xs text-[#737B80] mb-5">
                    Your 39 store products are live on the storefront. Sync them into Firestore to manage stock, pricing, and margins here.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={syncingCatalog}
                      onClick={() => void handleSyncStoreCatalog()}
                      className="px-5 py-2.5 bg-[#294C45] text-[#F5F3EE] text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                    >
                      {syncingCatalog ? 'Syncing...' : `Sync All ${TWRSTOREE_CATALOG_PRODUCTS.length} Store Products`}
                    </button>
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="px-5 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider cursor-pointer"
                    >
                      + Add New Product
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredProducts.map((p) => {
                const sup = suppliersMap[p.id];
                const cost = sup?.purchasePrice ?? 0;
                const margin = p.price - cost;
                const marginPct = p.price > 0 && cost > 0 ? Math.round((margin / p.price) * 100) : null;
                return (
                  <tr key={p.id} className="hover:bg-[#F5F3EE]/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-12 bg-[#EAE6DE] shrink-0 overflow-hidden">
                          <ResilientImage
                            src={p.images[0]}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-medium text-[#17191B] leading-snug">
                            {p.title}
                            {p.isDemo && (
                              <span className="ml-2 text-[10px] uppercase tracking-wider text-[#294C45] font-mono">
                                [DEMO]
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#737B80] font-mono">
                            {p.sku} · {p.category} · {p.gender}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-medium text-[#17191B]">
                        {p.fulfilmentMode === 'supplier_direct' ? 'Supplier Direct' : 'Own Inventory'}
                      </p>
                      <p className="text-[#737B80]">
                        {sup?.supplierName || (p.fulfilmentMode === 'own_inventory' ? 'In-House Stock' : 'Assign supplier')}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                      <p className="font-semibold text-[#17191B]">{formatINR(p.price)}</p>
                      <p className="text-[#737B80]">Cost: {formatINR(cost)}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                      {cost > 0 ? (
                        <span className={margin >= 0 ? 'text-[#294C45]' : 'text-red-700'}>
                          {formatINR(margin)} ({marginPct}%)
                        </span>
                      ) : (
                        <span className="text-[#737B80]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {mode === 'inventory' ? (
                        <input
                          type="number"
                          min={0}
                          defaultValue={p.stock}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== p.stock) void handleQuickStockUpdate(p, val);
                          }}
                          className="w-20 px-2 py-1 border border-[#17191B]/20 text-right text-xs"
                        />
                      ) : (
                        <span className={p.stock <= 5 ? 'text-amber-700 font-semibold' : ''}>
                          {p.stock}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize text-[#737B80]">{p.status}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="inline-flex items-center gap-1 text-xs text-[#17191B] hover:text-[#294C45] mr-3 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p)}
                        className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Product & Supplier Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#17191B]/60 flex items-center justify-center p-4"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F3EE] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 border border-[#17191B]/20 space-y-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#17191B]/10">
              <h2 className="font-serif text-3xl">
                {editingProduct ? 'Edit Product & Fulfilment' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!editingProduct) setSlug(slugify(e.target.value));
                  }}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  SKU *
                </label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Department *
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderSegment)}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm"
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm"
                >
                  {Array.from(new Set([...PRODUCT_CATEGORIES, ...categories.map((c) => c.name)])).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Selling Price (INR) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Compare-At MRP (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Stock Quantity *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                  Publish Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm"
                >
                  <option value="active">Active (Live on Storefront)</option>
                  <option value="draft">Draft (Admin Only)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Description *
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={3000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                Fabric &amp; Care Instructions
              </label>
              <input
                type="text"
                maxLength={600}
                value={fabricCare}
                onChange={(e) => setFabricCare(e.target.value)}
                placeholder="e.g. 100% Organic Cotton (320 GSM). Cold wash."
                className="w-full px-3.5 py-2 bg-white border border-[#17191B]/15 text-sm"
              />
            </div>

            {/* Sizes & Colors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#737B80] mb-2">Available Sizes</p>
                <div className="flex flex-wrap gap-2">
                  {STANDARD_SIZES.map((s) => {
                    const active = sizes.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          setSizes((prev) =>
                            active ? prev.filter((x) => x !== s) : [...prev, s]
                          )
                        }
                        className={`px-3 py-1 text-xs border cursor-pointer ${
                          active
                            ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                            : 'bg-white border-[#17191B]/15'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-[#737B80] mb-2">Available Colors</p>
                <div className="flex flex-wrap gap-2">
                  {STANDARD_COLORS.map((c) => {
                    const active = colors.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setColors((prev) =>
                            active ? prev.filter((x) => x !== c) : [...prev, c]
                          )
                        }
                        className={`px-3 py-1 text-xs border cursor-pointer ${
                          active
                            ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                            : 'bg-white border-[#17191B]/15'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Product Images (Firebase Storage Upload + URL) */}
            <div className="space-y-3 pt-2 border-t border-[#17191B]/10">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider text-[#737B80]">
                  Product Images ({images.length}/8)
                </p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#17191B]/20 text-xs cursor-pointer hover:border-[#17191B]">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImg ? 'Uploading...' : 'Upload to Firebase Storage'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleStorageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Or paste image URL / asset path"
                  className="flex-1 px-3 py-2 bg-white border border-[#17191B]/15 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newImageUrl.trim()) {
                      setImages((prev) => [...prev, newImageUrl.trim()].slice(0, 8));
                      setNewImageUrl('');
                    }
                  }}
                  className="px-4 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider cursor-pointer"
                >
                  Add URL
                </button>
              </div>
              <div className="flex flex-wrap gap-3">
                {images.map((img, idx) => (
                  <div key={idx} className="relative w-16 h-20 bg-[#EAE6DE] border border-[#17191B]/15">
                    <ResilientImage src={img} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-[#17191B] text-white flex items-center justify-center text-xs cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Merchandising Toggles */}
            <div className="flex flex-wrap gap-5 pt-2 border-t border-[#17191B]/10 text-xs">
              {[
                { label: 'COD Eligible', val: codAvailable, set: setCodAvailable },
                { label: 'New Arrival', val: isNewArrival, set: setIsNewArrival },
                { label: 'Best Seller', val: isBestSeller, set: setIsBestSeller },
                { label: 'Trending', val: isTrending, set: setIsTrending },
                { label: 'Featured', val: featured, set: setFeatured },
              ].map((flag) => (
                <label key={flag.label} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flag.val}
                    onChange={(e) => flag.set(e.target.checked)}
                    className="accent-[#294C45]"
                  />
                  <span>{flag.label}</span>
                </label>
              ))}
            </div>

            {/* Reselling & Supplier Fulfilment Mode (Admin-Only Isolated Collection) */}
            <div className="p-5 bg-white border border-[#17191B]/15 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#294C45] font-semibold">
                  Fulfilment Mode &amp; Supplier Economics (Private — Admin Only)
                </p>
                <p className="text-xs text-[#737B80] mt-0.5">
                  Purchase cost and supplier details are isolated in /productSuppliers and never
                  exposed to storefront visitors. Supplier Direct orders are tracked manually unless
                  an external supplier API is integrated.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Fulfilment Mode
                  </label>
                  <select
                    value={fulfilmentMode}
                    onChange={(e) => setFulfilmentMode(e.target.value as FulfilmentMode)}
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-sm bg-white"
                  >
                    <option value="own_inventory">1. Own Inventory (In-House Dispatch)</option>
                    <option value="supplier_direct">2. Supplier Direct (Reselling / Drop-Dispatch)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Purchase / Cost Price (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="Supplier or brand name"
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Supplier Contact / Reference
                  </label>
                  <input
                    type="text"
                    value={supplierContact}
                    onChange={(e) => setSupplierContact(e.target.value)}
                    placeholder="Supplier contact or email"
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Supplier SKU
                  </label>
                  <input
                    type="text"
                    value={supplierSku}
                    onChange={(e) => setSupplierSku(e.target.value)}
                    placeholder="Supplier catalog SKU"
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Dispatch Lead Time (Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={dispatchLeadDays}
                    onChange={(e) => setDispatchLeadDays(e.target.value)}
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Internal Sourcing Notes
                  </label>
                  <input
                    type="text"
                    value={supplierNotes}
                    onChange={(e) => setSupplierNotes(e.target.value)}
                    placeholder="MOQ, dispatch cutoff, quality notes..."
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#17191B]/10">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-5 py-2.5 text-xs uppercase tracking-wider text-[#737B80] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-7 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Publish Product'}
              </button>
            </div>
          </form>
        </div>
      )}
      <AdminBulkImportModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        categories={categories}
        notify={notify}
      />
    </div>
  );
}
