import type { Product } from './types';

/**
 * Verified real product photography directly from TWRSTOREE (twrstore-2.myshopify.com).
 * Zero AI-generated stock or synthetic editorial placeholders.
 */
export const STORE_MEDIA_ASSETS = {
  heroCampaign: 'https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037631.jpg',
  mensCollection: 'https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037763.jpg',
  coOrdsCollection: 'https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036031.jpg',
  unisexCollection: 'https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037553.jpg',
  brandStory: 'https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037552.jpg',
  studioShowcase: 'https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035963.jpg',
  editorialLookbook: 'https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036871.jpg',
};

/**
 * Backward-compatible alias pointing solely to real product photos.
 */
export const EDITORIAL_ASSETS = STORE_MEDIA_ASSETS;

/**
 * Optional fallback templates using real store product images if ever needed.
 */
export const DEMO_CATALOG_TEMPLATES: Array<
  Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & { id: string; demoPurchasePrice: number }
> = [];
