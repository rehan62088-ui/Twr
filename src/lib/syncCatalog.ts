import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { TWRSTOREE_CATALOG_PRODUCTS } from './twrstoreeCatalog';
import type { Product } from './types';

/**
 * Persists all missing TWRSTOREE catalog products (from twrstore-2.myshopify.com)
 * into Cloud Firestore `/products` and `/productSuppliers`.
 * Only creates documents whose IDs do not already exist in Firestore so admin edits
 * are preserved and `createdAt == request.time` passes firestore.rules.
 */
export async function syncStoreCatalogToFirestore(
  existingProducts: Product[]
): Promise<{ addedCount: number; skippedCount: number }> {
  const existingIds = new Set(existingProducts.map((p) => p.id));
  const missing = TWRSTOREE_CATALOG_PRODUCTS.filter((item) => !existingIds.has(item.id));

  if (missing.length === 0) {
    return { addedCount: 0, skippedCount: TWRSTOREE_CATALOG_PRODUCTS.length };
  }

  // Firestore allows max 500 writes per batch; 2 writes per product => max 200 items per batch
  const CHUNK_SIZE = 200;
  for (let start = 0; start < missing.length; start += CHUNK_SIZE) {
    const chunk = missing.slice(start, start + CHUNK_SIZE);
    const batch = writeBatch(db);

    for (const item of chunk) {
      const { id, demoPurchasePrice, ...prod } = item;
      batch.set(doc(db, 'products', id), {
        ...prod,
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'productSuppliers', id), {
        productId: id,
        fulfilmentMode: prod.fulfilmentMode,
        supplierName: 'TWRSTOREE Own Stock',
        supplierSku: prod.sku,
        purchasePrice: demoPurchasePrice,
        dispatchLeadDays: 2,
        notes: 'Synced from twrstore-2.myshopify.com official storefront.',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  }

  return {
    addedCount: missing.length,
    skippedCount: TWRSTOREE_CATALOG_PRODUCTS.length - missing.length,
  };
}
