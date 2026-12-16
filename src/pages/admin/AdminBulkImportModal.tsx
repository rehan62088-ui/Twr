import { useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Images,
  Instagram,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EDITORIAL_ASSETS } from '../../lib/assets';
import { db, handleFirestoreError, OperationType, storage } from '../../lib/firebase';
import {
  PRODUCT_CATEGORIES,
  sanitizeId,
  slugify,
  STANDARD_COLORS,
  STANDARD_SIZES,
  type Category,
  type FulfilmentMode,
  type GenderSegment,
  type ProductStatus,
} from '../../lib/types';

interface AdminBulkImportModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  notify: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

interface BulkDraftRow {
  id: string;
  title: string;
  category: string;
  gender: GenderSegment;
  price: string;
  compareAtPrice: string;
  stock: string;
  sizesText: string;
  colorsText: string;
  description: string;
  fulfilmentMode: FulfilmentMode;
  supplierName: string;
  purchasePrice: string;
  imageUrl: string;
  file?: File;
  previewUrl: string;
}

const SAMPLE_CSV = [
  'title,category,gender,price,compareAtPrice,stock,sizes,colors,imageUrl,description,fulfilmentMode,supplierName,purchasePrice',
  'Heavyweight Boxy Tee,T-Shirts,unisex,1299,1699,30,S|M|L|XL,Graphite Black|Warm Ivory,https://example.com/tee.jpg,320 GSM combed cotton oversized t-shirt crafted for everyday wear.,own_inventory,TWRSTOREE In-House,650',
  'Relaxed Linen Camp Shirt,Shirts,men,1999,2499,20,M|L|XL,Muted Sand,https://example.com/shirt.jpg,Breathable cotton-linen blend shirt with tailored collar.,supplier_direct,Partner Supplier,1100',
].join('\n');

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function cleanTitleFromFilename(name: string, index: number): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (base.length >= 3 && !/^(img|dsc|pxl|screenshot|whatsapp image)\s*\d+/i.test(base)) {
    return base.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 120);
  }
  return `TWRSTOREE Drop Piece #${index + 1}`;
}

function extractPriceFromCaption(caption: string, fallback: string): string {
  const match = caption.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]{1,6})/i);
  if (!match) return fallback;
  const num = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(num) && num > 0 ? String(num) : fallback;
}

export function AdminBulkImportModal({
  open,
  onClose,
  categories,
  notify,
}: AdminBulkImportModalProps) {
  const [importTab, setImportTab] = useState<'photos' | 'csv' | 'instagram'>('photos');
  const [rows, setRows] = useState<BulkDraftRow[]>([]);
  const [urlBatchText, setUrlBatchText] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [progressText, setProgressText] = useState('');

  // Shared Batch Defaults
  const [defaultCategory, setDefaultCategory] = useState('T-Shirts');
  const [defaultGender, setDefaultGender] = useState<GenderSegment>('unisex');
  const [defaultPrice, setDefaultPrice] = useState('1499');
  const [defaultCompareAt, setDefaultCompareAt] = useState('');
  const [defaultStock, setDefaultStock] = useState('25');
  const [defaultSizes, setDefaultSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [defaultColors, setDefaultColors] = useState<string[]>(['Graphite Black']);
  const [defaultFulfilment, setDefaultFulfilment] = useState<FulfilmentMode>('own_inventory');
  const [defaultSupplierName, setDefaultSupplierName] = useState('');
  const [defaultPurchasePrice, setDefaultPurchasePrice] = useState('0');
  const [defaultStatus, setDefaultStatus] = useState<ProductStatus>('active');
  const [markAsNewArrival, setMarkAsNewArrival] = useState(true);

  if (!open) return null;

  const categoryChoices = Array.from(
    new Set([...PRODUCT_CATEGORIES, ...categories.map((c) => c.name)])
  );

  const createRowBase = (partial: Partial<BulkDraftRow>, idx: number): BulkDraftRow => {
    const title = (partial.title || `TWRSTOREE Piece #${rows.length + idx + 1}`).slice(0, 140);
    return {
      id: `bulk_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      category: partial.category || defaultCategory,
      gender: partial.gender || defaultGender,
      price: partial.price || defaultPrice,
      compareAtPrice: partial.compareAtPrice ?? defaultCompareAt,
      stock: partial.stock || defaultStock,
      sizesText: partial.sizesText || defaultSizes.join(', '),
      colorsText: partial.colorsText || defaultColors.join(', '),
      description:
        partial.description && partial.description.length >= 10
          ? partial.description
          : `${title} — curated piece from TWRSTOREE crafted with premium fabric and clean contemporary fit.`,
      fulfilmentMode: partial.fulfilmentMode || defaultFulfilment,
      supplierName: partial.supplierName ?? defaultSupplierName,
      purchasePrice: partial.purchasePrice ?? defaultPurchasePrice,
      imageUrl: partial.imageUrl || '',
      file: partial.file,
      previewUrl: partial.previewUrl || partial.imageUrl || EDITORIAL_ASSETS.studioShowcase,
    };
  };

  const handleMultiFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const validFiles = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/') && f.size <= 5 * 1024 * 1024)
      .slice(0, 40);

    if (validFiles.length === 0) {
      notify('Select JPG, PNG, or WEBP images under 5 MB each.', 'error');
      return;
    }

    const newRows = validFiles.map((file, idx) =>
      createRowBase(
        {
          title: cleanTitleFromFilename(file.name, rows.length + idx),
          file,
          previewUrl: URL.createObjectURL(file),
        },
        idx
      )
    );

    setRows((prev) => [...prev, ...newRows]);
    notify(`Added ${newRows.length} product photos to batch queue.`, 'success');
    e.target.value = '';
  };

  const handleAddImageUrlBatch = () => {
    const urls = urlBatchText
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter((u) => u.startsWith('http://') || u.startsWith('https://') || u.startsWith('/assets/'))
      .slice(0, 50);

    if (urls.length === 0) {
      notify('Paste valid image URLs (one per line).', 'error');
      return;
    }

    const newRows = urls.map((url, idx) =>
      createRowBase(
        {
          title: `TWRSTOREE Drop Piece #${rows.length + idx + 1}`,
          imageUrl: url,
          previewUrl: url,
        },
        idx
      )
    );

    setRows((prev) => [...prev, ...newRows]);
    setUrlBatchText('');
    notify(`Queued ${newRows.length} products from URLs.`, 'success');
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCsvLines(text);
      if (parsed.length < 2) {
        notify('CSV must contain a header row and at least 1 product row.', 'error');
        return;
      }

      const headers = parsed[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const idxOf = (names: string[]) => headers.findIndex((h) => names.includes(h));

      const iTitle = idxOf(['title', 'name', 'productname']);
      const iCat = idxOf(['category']);
      const iGender = idxOf(['gender', 'department']);
      const iPrice = idxOf(['price', 'sellingprice']);
      const iCompare = idxOf(['compareatprice', 'mrp']);
      const iStock = idxOf(['stock', 'qty', 'quantity']);
      const iSizes = idxOf(['sizes', 'size']);
      const iColors = idxOf(['colors', 'color']);
      const iImage = idxOf(['imageurl', 'image', 'photo']);
      const iDesc = idxOf(['description', 'desc']);
      const iFulfil = idxOf(['fulfilmentmode', 'fulfilment']);
      const iSupplier = idxOf(['suppliername', 'supplier']);
      const iPurchase = idxOf(['purchaseprice', 'cost', 'costprice']);

      const imported: BulkDraftRow[] = parsed.slice(1, 101).map((cols, idx) => {
        const rawGender = (cols[iGender] || '').toLowerCase();
        const gender: GenderSegment =
          rawGender === 'men' || rawGender === 'women' || rawGender === 'unisex'
            ? rawGender
            : defaultGender;
        const rawFulfil = (cols[iFulfil] || '').toLowerCase();
        const fulfilmentMode: FulfilmentMode =
          rawFulfil === 'supplier_direct' ? 'supplier_direct' : defaultFulfilment;
        const img = cols[iImage] || EDITORIAL_ASSETS.studioShowcase;

        return createRowBase(
          {
            title: cols[iTitle] || `Imported Product #${idx + 1}`,
            category: cols[iCat] || defaultCategory,
            gender,
            price: cols[iPrice] || defaultPrice,
            compareAtPrice: cols[iCompare] || defaultCompareAt,
            stock: cols[iStock] || defaultStock,
            sizesText: cols[iSizes] ? cols[iSizes].replace(/\|/g, ', ') : defaultSizes.join(', '),
            colorsText: cols[iColors]
              ? cols[iColors].replace(/\|/g, ', ')
              : defaultColors.join(', '),
            imageUrl: img,
            previewUrl: img,
            description: cols[iDesc] || '',
            fulfilmentMode,
            supplierName: cols[iSupplier] || defaultSupplierName,
            purchasePrice: cols[iPurchase] || defaultPurchasePrice,
          },
          idx
        );
      });

      setRows((prev) => [...prev, ...imported]);
      notify(`Loaded ${imported.length} products from CSV.`, 'success');
    } catch {
      notify('Could not parse CSV file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleInstagramJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text()) as unknown;
      const posts = Array.isArray(raw)
        ? raw
        : typeof raw === 'object' &&
          raw !== null &&
          Array.isArray((raw as { ig_posts?: unknown[] }).ig_posts)
        ? (raw as { ig_posts: unknown[] }).ig_posts
        : [];

      if (posts.length === 0) {
        notify('No posts found in this Instagram JSON file (expected posts_1.json).', 'error');
        return;
      }

      const imported: BulkDraftRow[] = posts.slice(0, 80).map((postObj, idx) => {
        const p = postObj as {
          title?: string;
          media?: Array<{ title?: string; uri?: string }>;
        };
        const caption = (p.title || p.media?.[0]?.title || '').trim();
        const firstLine =
          caption
            .split(/\r?\n/)[0]
            ?.replace(/#\S+/g, '')
            .trim()
            .slice(0, 120) || `TWRSTOREE Instagram Drop #${idx + 1}`;

        const detectedPrice = extractPriceFromCaption(caption, defaultPrice);
        return createRowBase(
          {
            title: firstLine.length >= 2 ? firstLine : `TWRSTOREE Drop #${idx + 1}`,
            price: detectedPrice,
            description:
              caption.replace(/#\S+/g, '').trim().slice(0, 1200) ||
              `${firstLine} — from TWRSTOREE official Instagram collection.`,
            imageUrl: EDITORIAL_ASSETS.studioShowcase,
            previewUrl: EDITORIAL_ASSETS.studioShowcase,
          },
          idx
        );
      });

      setRows((prev) => [...prev, ...imported]);
      notify(
        `Extracted ${imported.length} posts from Instagram export. Attach product images per row or publish.`,
        'success'
      );
    } catch {
      notify('Invalid Instagram JSON file. Export in JSON format (posts_1.json).', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const applyDefaultsToAllRows = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        category: defaultCategory,
        gender: defaultGender,
        price: defaultPrice,
        compareAtPrice: defaultCompareAt,
        stock: defaultStock,
        sizesText: defaultSizes.join(', '),
        colorsText: defaultColors.join(', '),
        fulfilmentMode: defaultFulfilment,
        supplierName: defaultSupplierName,
        purchasePrice: defaultPurchasePrice,
      }))
    );
    notify('Applied batch defaults to all queued rows.', 'neutral');
  };

  const updateRow = (id: string, patch: Partial<BulkDraftRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleRowPhotoReplace = (id: string, file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    updateRow(id, { file, previewUrl: URL.createObjectURL(file) });
  };

  const downloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'twrstoree-bulk-products-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePublishAll = async () => {
    if (rows.length === 0) {
      notify('Add at least one product photo, CSV, or URL first.', 'error');
      return;
    }

    setPublishing(true);
    setProgressText(`Preparing ${rows.length} products...`);
    try {
      const resolvedUrls: string[] = [];

      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        if (row.file) {
          setProgressText(`Uploading image ${i + 1} of ${rows.length}...`);
          const safeFile = row.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storageRef = ref(storage, `products/bulk_${Date.now()}_${i}_${safeFile}`);
          await uploadBytes(storageRef, row.file);
          const dlUrl = await getDownloadURL(storageRef);
          resolvedUrls.push(dlUrl.slice(0, 600));
        } else {
          const fallbackUrl = (row.imageUrl || EDITORIAL_ASSETS.studioShowcase).trim().slice(0, 600);
          resolvedUrls.push(fallbackUrl);
        }
      }

      // Firestore limits each batch to 500 ops; each product uses 2 ops (products + productSuppliers)
      const CHUNK_SIZE = 200;
      const baseTs = Date.now();

      for (let start = 0; start < rows.length; start += CHUNK_SIZE) {
        const chunk = rows.slice(start, start + CHUNK_SIZE);
        setProgressText(
          `Publishing products ${start + 1}–${Math.min(start + CHUNK_SIZE, rows.length)} to Firestore...`
        );
        const batch = writeBatch(db);

        chunk.forEach((row, offset) => {
          const idx = start + offset;
          const cleanTitle = row.title.trim().slice(0, 140) || `TWRSTOREE Piece #${idx + 1}`;
          const safeSlugBase = slugify(cleanTitle) || `twrstoree-piece-${idx + 1}`;
          const suffix = Math.random().toString(36).slice(2, 6);
          const cleanSlug = `${safeSlugBase.slice(0, 140)}-${suffix}`;
          const productId = sanitizeId(`prod_${baseTs}_${idx}_${suffix}`);
          const cleanSku = sanitizeId(`TWR-${baseTs.toString(36).toUpperCase()}-${idx + 1}`);

          const sizes = row.sizesText
            .split(',')
            .map((s) => s.trim().slice(0, 20))
            .filter(Boolean)
            .slice(0, 10);
          const colors = row.colorsText
            .split(',')
            .map((c) => c.trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 10);

          const rawDesc = row.description.trim();
          const cleanDesc = (
            rawDesc.length >= 10
              ? rawDesc
              : `${cleanTitle} — contemporary silhouette crafted for TWRSTOREE India.`
          ).slice(0, 3000);

          const numPrice = Math.max(0, Math.min(1000000, Number(row.price) || 0));
          const numCompare = row.compareAtPrice
            ? Math.max(0, Math.min(1000000, Number(row.compareAtPrice) || 0))
            : 0;
          const numStock = Math.max(0, Math.min(100000, Math.round(Number(row.stock) || 0)));
          const numPurchase = Math.max(0, Math.min(1000000, Number(row.purchasePrice) || 0));

          const productPayload: Record<string, unknown> = {
            title: cleanTitle,
            slug: cleanSlug,
            description: cleanDesc,
            category: row.category.trim().slice(0, 60) || defaultCategory,
            gender: row.gender,
            price: numPrice,
            sku: cleanSku,
            images: [resolvedUrls[idx]],
            sizes: sizes.length > 0 ? sizes : ['Free Size'],
            colors: colors.length > 0 ? colors : ['Graphite Black'],
            stock: numStock,
            codAvailable: true,
            featured: false,
            isNewArrival: markAsNewArrival,
            isBestSeller: false,
            isTrending: markAsNewArrival,
            status: defaultStatus,
            fulfilmentMode: row.fulfilmentMode,
            isDemo: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (numCompare > 0) productPayload.compareAtPrice = numCompare;

          const supplierPayload: Record<string, unknown> = {
            productId,
            fulfilmentMode: row.fulfilmentMode,
            purchasePrice: numPurchase,
            dispatchLeadDays: row.fulfilmentMode === 'supplier_direct' ? 4 : 2,
            updatedAt: serverTimestamp(),
          };
          if (row.supplierName.trim()) {
            supplierPayload.supplierName = row.supplierName.trim().slice(0, 120);
          }

          batch.set(doc(db, 'products', productId), productPayload);
          batch.set(doc(db, 'productSuppliers', productId), supplierPayload);
        });

        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'products');
        }
      }

      notify(`Published ${rows.length} products live to your storefront!`, 'success');
      setRows([]);
      onClose();
    } catch (err) {
      console.error('Bulk publish error:', err);
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('storage')) {
        notify(
          'Firebase Storage upload failed (check Storage rules in Firebase Console) or use Image URLs / CSV.',
          'error'
        );
      } else {
        notify('Bulk publish failed. Check product fields and Firebase permissions.', 'error');
      }
    } finally {
      setPublishing(false);
      setProgressText('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17191B]/65 flex items-center justify-center p-4"
      onClick={() => !publishing && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#F5F3EE] max-w-6xl w-full max-h-[92vh] flex flex-col border border-[#17191B]/20"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#17191B]/10 flex items-center justify-between bg-white">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#737B80]">
              Fast Catalog Builder
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-normal">
              Bulk Upload Products ({rows.length} Queued)
            </h2>
          </div>
          <button
            type="button"
            disabled={publishing}
            onClick={onClose}
            className="p-1.5 cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Import Source Selector */}
          <div className="flex flex-wrap gap-2 border-b border-[#17191B]/10 pb-4">
            {[
              { id: 'photos' as const, label: '1. Multiple Photos / URLs', icon: Images },
              { id: 'csv' as const, label: '2. CSV / Excel Sheet', icon: FileSpreadsheet },
              { id: 'instagram' as const, label: '3. Instagram Export (posts_1.json)', icon: Instagram },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = importTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setImportTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider border cursor-pointer ${
                    active
                      ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                      : 'bg-white text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Shared Batch Defaults */}
          <div className="bg-white border border-[#17191B]/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs uppercase tracking-[0.14em] text-[#294C45] font-semibold">
                Batch Defaults (Applied to Newly Added Items)
              </p>
              {rows.length > 0 && (
                <button
                  type="button"
                  onClick={applyDefaultsToAllRows}
                  className="text-xs underline underline-offset-4 text-[#17191B] hover:text-[#294C45] cursor-pointer"
                >
                  Apply Defaults to All {rows.length} Rows
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                  Category
                </label>
                <select
                  value={defaultCategory}
                  onChange={(e) => setDefaultCategory(e.target.value)}
                  className="w-full px-2.5 py-2 border border-[#17191B]/15 bg-white"
                >
                  {categoryChoices.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                  Department
                </label>
                <select
                  value={defaultGender}
                  onChange={(e) => setDefaultGender(e.target.value as GenderSegment)}
                  className="w-full px-2.5 py-2 border border-[#17191B]/15 bg-white"
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                  Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={defaultPrice}
                  onChange={(e) => setDefaultPrice(e.target.value)}
                  className="w-full px-2.5 py-2 border border-[#17191B]/15 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                  MRP (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={defaultCompareAt}
                  onChange={(e) => setDefaultCompareAt(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-2.5 py-2 border border-[#17191B]/15 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                  Stock Each
                </label>
                <input
                  type="number"
                  min={0}
                  value={defaultStock}
                  onChange={(e) => setDefaultStock(e.target.value)}
                  className="w-full px-2.5 py-2 border border-[#17191B]/15 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                  Fulfilment
                </label>
                <select
                  value={defaultFulfilment}
                  onChange={(e) => setDefaultFulfilment(e.target.value as FulfilmentMode)}
                  className="w-full px-2.5 py-2 border border-[#17191B]/15 bg-white"
                >
                  <option value="own_inventory">Own Inventory</option>
                  <option value="supplier_direct">Supplier Direct</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 text-xs">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#737B80] mb-1.5">
                  Default Sizes
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STANDARD_SIZES.map((s) => {
                    const active = defaultSizes.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          setDefaultSizes((prev) =>
                            active && prev.length > 1
                              ? prev.filter((x) => x !== s)
                              : active
                              ? prev
                              : [...prev, s]
                          )
                        }
                        className={`px-2 py-1 border cursor-pointer ${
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
                <p className="text-[11px] uppercase tracking-wider text-[#737B80] mb-1.5">
                  Default Colors
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STANDARD_COLORS.slice(0, 5).map((c) => {
                    const active = defaultColors.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setDefaultColors((prev) =>
                            active && prev.length > 1
                              ? prev.filter((x) => x !== c)
                              : active
                              ? prev
                              : [...prev, c]
                          )
                        }
                        className={`px-2 py-1 border cursor-pointer ${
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

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                    Supplier (Optional)
                  </label>
                  <input
                    type="text"
                    value={defaultSupplierName}
                    onChange={(e) => setDefaultSupplierName(e.target.value)}
                    placeholder="Supplier name"
                    className="w-full px-2.5 py-1.5 border border-[#17191B]/15"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
                    Cost Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={defaultPurchasePrice}
                    onChange={(e) => setDefaultPurchasePrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#17191B]/15 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={markAsNewArrival}
                  onChange={(e) => setMarkAsNewArrival(e.target.checked)}
                  className="accent-[#294C45]"
                />
                <span>Show in New Arrivals &amp; Trending</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <span className="text-[#737B80]">Publish as:</span>
                <select
                  value={defaultStatus}
                  onChange={(e) => setDefaultStatus(e.target.value as ProductStatus)}
                  className="px-2.5 py-1 border border-[#17191B]/15 bg-white"
                >
                  <option value="active">Active (Live Immediately)</option>
                  <option value="draft">Draft (Review Later)</option>
                </select>
              </label>
            </div>
          </div>

          {/* Source Upload Panels */}
          {importTab === 'photos' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="bg-white border border-dashed border-[#17191B]/30 p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-[#294C45] transition-colors">
                <Upload className="w-7 h-7 text-[#294C45] mb-2 stroke-[1.5]" />
                <p className="text-sm font-medium text-[#17191B]">
                  Select Multiple Product Photos (Up to 40 at once)
                </p>
                <p className="text-xs text-[#737B80] mt-1">
                  Pick all product photos together from your phone gallery or folder. Each photo
                  creates an editable product row below.
                </p>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleMultiFileSelect}
                  className="hidden"
                />
              </label>

              <div className="bg-white border border-[#17191B]/10 p-5 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#737B80] mb-1">
                    Or Paste Multiple Image URLs (One Per Line)
                  </p>
                  <textarea
                    rows={3}
                    value={urlBatchText}
                    onChange={(e) => setUrlBatchText(e.target.value)}
                    placeholder={'https://...\nhttps://...'}
                    className="w-full px-3 py-2 border border-[#17191B]/15 text-xs font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddImageUrlBatch}
                  className="self-end px-4 py-2 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider hover:bg-[#294C45] cursor-pointer"
                >
                  Add URLs to Queue
                </button>
              </div>
            </div>
          )}

          {importTab === 'csv' && (
            <div className="bg-white border border-[#17191B]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#17191B]">
                  Import 50–100+ Products via CSV Spreadsheet
                </p>
                <p className="text-xs text-[#737B80]">
                  Prepare your catalog in Google Sheets / Excel and upload as <code>.csv</code>.
                  Columns: <code>title, category, gender, price, compareAtPrice, stock, sizes, colors, imageUrl, description</code>.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#17191B]/20 text-xs uppercase tracking-wider cursor-pointer hover:border-[#17191B]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Sample CSV
                </button>
                <label className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider cursor-pointer hover:bg-[#294C45]">
                  <Upload className="w-3.5 h-3.5" />
                  Upload CSV File
                  <input type="file" accept=".csv,text/csv" onChange={handleCsvUpload} className="hidden" />
                </label>
              </div>
            </div>
          )}

          {importTab === 'instagram' && (
            <div className="bg-white border border-[#17191B]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-sm font-medium text-[#17191B]">
                  Import Captions &amp; Prices from Instagram Data Export (<code>posts_1.json</code>)
                </p>
                <p className="text-xs text-[#737B80] leading-relaxed">
                  In Instagram App → Accounts Center → Your information and permissions → Download
                  your information (select <strong>JSON format</strong>). Upload{' '}
                  <code>posts_1.json</code> here to automatically extract post titles, descriptions,
                  and ₹ prices into the queue, then attach your downloaded photos below.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-wider cursor-pointer hover:bg-[#294C45] shrink-0">
                <Instagram className="w-3.5 h-3.5" />
                Select posts_1.json
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleInstagramJsonUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* Queued Rows Inline Editor */}
          {rows.length > 0 && (
            <div className="bg-white border border-[#17191B]/10 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-[#17191B]/10 text-[11px] uppercase tracking-wider text-[#737B80]">
                    <th className="py-3 px-3 w-20">Photo</th>
                    <th className="py-3 px-3">Title &amp; Description</th>
                    <th className="py-3 px-3 w-36">Category / Dept</th>
                    <th className="py-3 px-3 w-28">Price / MRP (₹)</th>
                    <th className="py-3 px-3 w-24">Stock</th>
                    <th className="py-3 px-3 w-12 text-right">Drop</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#17191B]/10">
                  {rows.map((row) => (
                    <tr key={row.id} className="align-top">
                      <td className="p-3">
                        <label className="block w-14 h-16 bg-[#EAE6DE] border border-[#17191B]/15 overflow-hidden cursor-pointer relative group">
                          <img
                            src={row.previewUrl}
                            alt={row.title}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-x-0 bottom-0 bg-[#17191B]/75 text-[#F5F3EE] text-[9px] text-center py-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            Change
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleRowPhotoReplace(row.id, e.target.files?.[0])}
                            className="hidden"
                          />
                        </label>
                      </td>
                      <td className="p-3 space-y-1.5">
                        <input
                          type="text"
                          value={row.title}
                          maxLength={140}
                          onChange={(e) => updateRow(row.id, { title: e.target.value })}
                          placeholder="Product title"
                          className="w-full px-2.5 py-1.5 border border-[#17191B]/15 font-medium text-[#17191B]"
                        />
                        <input
                          type="text"
                          value={row.description}
                          maxLength={1200}
                          onChange={(e) => updateRow(row.id, { description: e.target.value })}
                          placeholder="Description (min 10 chars)"
                          className="w-full px-2.5 py-1 border border-[#17191B]/12 text-[#737B80]"
                        />
                      </td>
                      <td className="p-3 space-y-1.5">
                        <select
                          value={row.category}
                          onChange={(e) => updateRow(row.id, { category: e.target.value })}
                          className="w-full px-2 py-1.5 border border-[#17191B]/15 bg-white"
                        >
                          {categoryChoices.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <select
                          value={row.gender}
                          onChange={(e) =>
                            updateRow(row.id, { gender: e.target.value as GenderSegment })
                          }
                          className="w-full px-2 py-1 border border-[#17191B]/15 bg-white capitalize"
                        >
                          <option value="men">Men</option>
                          <option value="women">Women</option>
                          <option value="unisex">Unisex</option>
                        </select>
                      </td>
                      <td className="p-3 space-y-1.5">
                        <input
                          type="number"
                          min={0}
                          value={row.price}
                          onChange={(e) => updateRow(row.id, { price: e.target.value })}
                          className="w-full px-2 py-1.5 border border-[#17191B]/15 font-mono"
                        />
                        <input
                          type="number"
                          min={0}
                          value={row.compareAtPrice}
                          onChange={(e) => updateRow(row.id, { compareAtPrice: e.target.value })}
                          placeholder="MRP"
                          className="w-full px-2 py-1 border border-[#17191B]/12 font-mono text-[#737B80]"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min={0}
                          value={row.stock}
                          onChange={(e) => updateRow(row.id, { stock: e.target.value })}
                          className="w-full px-2 py-1.5 border border-[#17191B]/15 font-mono"
                        />
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                          className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                          aria-label="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#17191B]/10 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#737B80]">
            {progressText ||
              `${rows.length} product(s) ready. Images upload automatically to Firebase Storage before saving.`}
          </p>
          <div className="flex items-center gap-3">
            {rows.length > 0 && !publishing && (
              <button
                type="button"
                onClick={() => setRows([])}
                className="px-4 py-2.5 text-xs uppercase tracking-wider text-red-700 hover:underline cursor-pointer"
              >
                Clear Queue
              </button>
            )}
            <button
              type="button"
              disabled={publishing}
              onClick={onClose}
              className="px-5 py-2.5 border border-[#17191B]/20 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-40"
            >
              Close
            </button>
            <button
              type="button"
              disabled={publishing || rows.length === 0}
              onClick={() => void handlePublishAll()}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#294C45] text-[#F5F3EE] text-xs uppercase tracking-[0.16em] hover:bg-[#17191B] transition-colors cursor-pointer disabled:opacity-45"
            >
              <CheckCircle2 className="w-4 h-4" />
              {publishing ? 'Publishing Batch...' : `Publish All ${rows.length} Products`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
