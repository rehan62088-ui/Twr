import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export function WishlistPage() {
  const { localWishlist } = useAuth();
  const { products } = useStore();

  const savedProducts = products.filter((p) => localWishlist.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="pb-8 border-b border-[#17191B]/10 mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">Saved Edit</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">
          Wishlist ({savedProducts.length})
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="border border-[#17191B]/10 bg-white p-14 text-center max-w-xl mx-auto">
          <Heart className="w-8 h-8 stroke-[1.25] text-[#737B80] mx-auto mb-4" />
          <h2 className="font-serif text-2xl text-[#17191B] mb-2">Your wishlist is empty</h2>
          <p className="text-sm text-[#737B80] mb-7">
            Save garments you love to revisit them anytime or move them seamlessly to your bag.
          </p>
          <Link
            to="/shop"
            className="inline-block px-7 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 lg:gap-8">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
