import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import {
  PRODUCT_CATEGORIES,
  STANDARD_SIZES,
  type GenderSegment,
} from '../lib/types';

interface ShopPageProps {
  forcedGender?: GenderSegment;
  mode?: 'shop' | 'search';
}

export function ShopPage({ forcedGender, mode = 'shop' }: ShopPageProps) {
  const { products, productsLoading, isUsingDemoPreview } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || 'All';

  const catalogMaxPrice = useMemo(() => {
    const highest = products.reduce((max, p) => (p.price > max ? p.price : max), 15000);
    return Math.max(15000, Math.ceil(highest / 5000) * 5000);
  }, [products]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>(STANDARD_SIZES);
    products.forEach((p) => p.sizes.forEach((s) => set.add(s)));
    const preferredOrder = [
      'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'Free Size',
      '26', '28', '30', '32', '34', '36',
      '6', '7', '8', '9', '10',
    ];
    return Array.from(set).sort((a, b) => {
      const ia = preferredOrder.indexOf(a);
      const ib = preferredOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [products]);

  const [queryText, setQueryText] = useState(initialQuery);
  const [selectedGender, setSelectedGender] = useState<'all' | GenderSegment>(
    forcedGender || 'all'
  );
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [maxPriceOverride, setMaxPriceOverride] = useState<number | null>(null);
  const maxPrice = maxPriceOverride ?? catalogMaxPrice;
  const [codOnly, setCodOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const urlCat = searchParams.get('category');
    setSelectedCategory(urlCat || 'All');
  }, [searchParams]);

  useEffect(() => {
    setSelectedGender(forcedGender || 'all');
  }, [forcedGender]);

  const effectiveGender = forcedGender || selectedGender;

  const filteredProducts = useMemo(() => {
    const q = (mode === 'search' ? searchParams.get('q') || queryText : queryText)
      .trim()
      .toLowerCase();

    const list = products.filter((p) => {
      if (effectiveGender !== 'all' && p.gender !== effectiveGender) return false;
      if (selectedCategory !== 'All' && p.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      if (selectedSize !== 'All' && !p.sizes.includes(selectedSize)) return false;
      if (p.price > maxPrice) return false;
      if (codOnly && !p.codAvailable) return false;
      if (q) {
        const hay = `${p.title} ${p.description} ${p.category} ${p.gender} ${p.colors.join(' ')} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [
    products,
    effectiveGender,
    selectedCategory,
    selectedSize,
    maxPrice,
    codOnly,
    sortBy,
    queryText,
    mode,
    searchParams,
  ]);

  const pageHeading =
    mode === 'search'
      ? searchParams.get('q')
        ? `Search Results for "${searchParams.get('q')}"`
        : 'Search Catalog'
      : forcedGender === 'men'
      ? "Men's Collection"
      : forcedGender === 'women'
      ? "Women's Collection"
      : forcedGender === 'unisex'
      ? 'Unisex Collection'
      : 'Shop All';

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedSize('All');
    setMaxPriceOverride(null);
    setCodOnly(false);
    setSortBy('newest');
    if (!forcedGender) setSelectedGender('all');
    setQueryText('');
    setSearchParams({});
  };

  const FiltersPanel = (
    <div className="space-y-8">
      <div>
        <label htmlFor="catalog-search" className="block text-xs uppercase tracking-[0.16em] text-[#737B80] mb-2.5">
          Refine by Keyword
        </label>
        <input
          id="catalog-search"
          type="search"
          value={queryText}
          onChange={(e) => {
            setQueryText(e.target.value);
            if (mode === 'search') {
              setSearchParams(e.target.value ? { q: e.target.value } : {});
            }
          }}
          placeholder="Search garment, fabric, color..."
          className="w-full px-3.5 py-2.5 bg-white border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
        />
      </div>

      {!forcedGender && (
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#737B80] mb-3">Department</p>
          <div className="flex flex-wrap gap-2">
            {(['all', 'men', 'women', 'unisex'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGender(g)}
                className={`px-3 py-1.5 text-xs capitalize border transition-colors cursor-pointer ${
                  selectedGender === g
                    ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                    : 'bg-white text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                }`}
              >
                {g === 'all' ? 'All' : g}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#737B80] mb-3">Category</p>
        <ul className="space-y-2 text-sm">
          {['All', ...PRODUCT_CATEGORIES].map((cat) => (
            <li key={cat}>
              <button
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`text-left transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'text-[#17191B] font-semibold underline underline-offset-4'
                    : 'text-[#737B80] hover:text-[#17191B]'
                }`}
              >
                {cat}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#737B80] mb-3">Size</p>
        <div className="flex flex-wrap gap-2">
          {['All', ...availableSizes].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                selectedSize === size
                  ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                  : 'bg-white text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="uppercase tracking-[0.16em] text-[#737B80]">Max Price</span>
          <span className="font-mono tabular-nums text-[#17191B]">
            ₹{maxPrice.toLocaleString('en-IN')}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={catalogMaxPrice}
          step={500}
          value={maxPrice}
          onChange={(e) => setMaxPriceOverride(Number(e.target.value))}
          className="w-full accent-[#294C45]"
        />
      </div>

      <label className="flex items-center gap-2.5 text-sm text-[#17191B] cursor-pointer">
        <input
          type="checkbox"
          checked={codOnly}
          onChange={(e) => setCodOnly(e.target.checked)}
          className="w-4 h-4 accent-[#294C45]"
        />
        <span>Cash on Delivery Eligible Only</span>
      </label>

      <button
        type="button"
        onClick={resetFilters}
        className="text-xs uppercase tracking-widest text-[#737B80] hover:text-[#17191B] underline underline-offset-4 cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="pb-8 border-b border-[#17191B]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">
            TWRSTOREE Catalog
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">
            {pageHeading}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-[#17191B]/20 text-xs uppercase tracking-wider bg-white cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs uppercase tracking-wider text-[#737B80]">
              Sort
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
              className="bg-white border border-[#17191B]/15 px-3 py-2 text-xs text-[#17191B] focus:outline-none focus:border-[#17191B]"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {isUsingDemoPreview && (
        <div className="mt-6 px-4 py-3 bg-white border border-[#B5A58C]/60 text-xs text-[#17191B]">
          <strong>Demo Preview Mode:</strong> Displaying clearly marked sample garments because no
          live products have been published to Firestore yet.
        </div>
      )}

      <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Filters */}
        <aside className="hidden lg:block lg:col-span-3">{FiltersPanel}</aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between text-xs text-[#737B80] mb-6 font-mono tabular-nums">
            <span>{filteredProducts.length} silhouettes found</span>
          </div>

          {productsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] bg-[#E5E0D7] mb-3" />
                  <div className="h-4 w-3/4 bg-[#E5E0D7] mb-2" />
                  <div className="h-3 w-1/3 bg-[#E5E0D7]" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="border border-[#17191B]/10 bg-white p-12 text-center">
              <h2 className="font-serif text-2xl mb-2">No matching silhouettes found</h2>
              <p className="text-sm text-[#737B80] mb-6">
                Try adjusting your category, size, or keyword filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3.5 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:gap-x-7">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#17191B]/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-[#F5F3EE] h-full p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#17191B]/10">
              <h2 className="font-serif text-2xl">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-2 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FiltersPanel}
          </aside>
        </div>
      )}
    </div>
  );
}
