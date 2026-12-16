import { useEffect, useRef, useState } from 'react';
import { Shirt } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  sizes?: string;
  priority?: boolean;
}

const SHOPIFY_WIDTHS = [480, 800, 1200, 1600] as const;

export function getShopifyImageVariant(rawUrl: string, width: number): string {
  if (!rawUrl || !rawUrl.includes('cdn.shopify.com/')) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set('width', String(width));
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function buildShopifySrcSet(rawUrl: string): string | undefined {
  if (!rawUrl || !rawUrl.includes('cdn.shopify.com/')) {
    return undefined;
  }
  return SHOPIFY_WIDTHS.map((w) => `${getShopifyImageVariant(rawUrl, w)} ${w}w`).join(', ');
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 480px',
  priority = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#E8E4DC] text-[#737B80] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shirt className="w-7 h-7 stroke-[1.25] mb-2 text-[#17191B]/40" />
        <span className="font-serif text-sm text-[#17191B]/70 line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  const resolvedSrc = src.includes('cdn.shopify.com/')
    ? getShopifyImageVariant(src, priority ? 1200 : 800)
    : src;
  const srcSet = buildShopifySrcSet(src);

  return (
    <img
      ref={imgRef}
      src={resolvedSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${className} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
