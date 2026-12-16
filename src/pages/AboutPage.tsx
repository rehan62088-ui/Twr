import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { useStore } from '../context/StoreContext';
import { STORE_MEDIA_ASSETS } from '../lib/assets';

export function AboutPage() {
  const { settings } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-16 sm:space-y-20">
      {/* Brand Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5 sm:space-y-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#294C45] font-medium">
            About TWRSTOREE
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal leading-[1.08] text-[#17191B]">
            Everyday Tailoring &amp; Streetwear Built for India.
          </h1>
          <p className="text-[15px] text-[#737B80] leading-relaxed">
            {settings.brandStoryBody}
          </p>
          <p className="text-[15px] text-[#737B80] leading-relaxed">
            From high-waist pleated trousers and Korean old-money co-ord sets to baggy vintage denim,
            jackets, and Chelsea boots, every item is curated for clean silhouettes and comfortable
            all-day wear.
          </p>
          <div className="pt-2">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 min-h-[44px] bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-[0.16em] hover:bg-[#294C45] transition-colors"
            >
              Shop All Products
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/5] max-w-lg mx-auto lg:max-w-none bg-[#EAE6DE] overflow-hidden">
            <ResilientImage
              src={STORE_MEDIA_ASSETS.brandStory}
              alt="TWRSTOREE Old Money Textured White Resort Shirt"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="w-full h-full object-cover object-[50%_15%]"
            />
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section className="pt-12 border-t border-[#17191B]/10 grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10">
        {[
          {
            num: '01',
            title: 'Wearable Fabrics',
            body: 'Comfortable cottons, textured linens, washed denim, and fleece selected for Indian climate and everyday wear.',
          },
          {
            num: '02',
            title: 'Relaxed & Tailored Fits',
            body: 'Wide-leg pleated trousers, boxy drop-shoulder hoodies, and clean button-down shirts across waist and standard sizes.',
          },
          {
            num: '03',
            title: 'Simple Pan-India Delivery',
            body: 'Direct UPI QR checkout, Cash on Delivery options, live order tracking, and straightforward 7-day exchanges.',
          },
        ].map((pillar) => (
          <div key={pillar.num} className="space-y-3">
            <p className="font-mono text-xs text-[#B5A58C]">{pillar.num}.</p>
            <h2 className="font-serif text-2xl font-normal text-[#17191B]">{pillar.title}</h2>
            <p className="text-sm text-[#737B80] leading-relaxed">{pillar.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
