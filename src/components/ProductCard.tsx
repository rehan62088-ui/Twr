import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatINR, type Product } from '../lib/types';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { localWishlist, toggleWishlist } = useAuth();
  const { addToCart } = useStore();
  const isWishlisted = localWishlist.includes(product.id);
  const primaryImage = product.images[0];
  const secondaryImage = product.images[1];
  const hasDiscount = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const inStock = product.stock > 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;
    addToCart({
      productId: product.id,
      title: product.title,
      slug: product.slug,
      price: product.price,
      image: primaryImage || '',
      size: product.sizes[0] || 'M',
      color: product.colors[0] || 'Graphite Black',
      quantity: 1,
      codAvailable: product.codAvailable,
      fulfilmentMode: product.fulfilmentMode,
      sku: product.sku,
      isDemo: product.isDemo,
    });
  };

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#EAE6DE] mb-4">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ResilientImage
            src={primaryImage}
            alt={product.title}
            fallbackTitle={product.title}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="w-full h-full object-cover object-[50%_18%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
          {secondaryImage && (
            <ResilientImage
              src={secondaryImage}
              alt={`${product.title} alternate view`}
              fallbackTitle={product.title}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="absolute inset-0 w-full h-full object-cover object-[50%_18%] opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Quiet top-left editorial marker (zero pill clutter) */}
        {(product.isDemo || !inStock || product.isNewArrival) && (
          <div className="absolute top-3 left-3 pointer-events-none">
            <span className="inline-block bg-[#F5F3EE]/92 px-2 py-0.5 text-[11px] tracking-wider uppercase text-[#17191B]">
              {product.isDemo ? 'Demo Item' : !inStock ? 'Sold Out' : 'New'}
            </span>
          </div>
        )}

        {/* Wishlist toggle (40px+ mobile touch target) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
          className="absolute top-2.5 right-2.5 w-10 h-10 flex items-center justify-center bg-[#F5F3EE]/92 text-[#17191B] hover:bg-[#17191B] hover:text-[#F5F3EE] transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current text-[#294C45]' : ''}`} />
        </button>

        {/* Quick-add bar: visible on touch screens, reveal on hover on desktop */}
        {inStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="lg:opacity-0 lg:translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0 absolute inset-x-2.5 bottom-2.5 py-2.5 px-3 bg-[#17191B]/92 text-[#F5F3EE] text-[11px] sm:text-xs font-medium tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all duration-200 hover:bg-[#294C45] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add · {product.sizes[0] || 'M'}
          </button>
        )}
      </div>

      {/* Uniform field order & aligned price baseline */}
      <div className="flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#737B80] mb-1">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{product.gender}</span>
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="block text-[15px] font-medium text-[#17191B] hover:text-[#294C45] transition-colors line-clamp-1 mb-1.5"
          >
            {product.title}
          </Link>
        </div>

        <div className="flex items-baseline gap-2.5 font-mono text-sm tabular-nums">
          <span className="text-[#17191B] font-medium">{formatINR(product.price)}</span>
          {hasDiscount && product.compareAtPrice && (
            <span className="text-[#737B80] line-through text-xs">
              {formatINR(product.compareAtPrice)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
