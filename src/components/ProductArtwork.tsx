import React, { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

interface ProductArtworkProps {
  image: string;
  alt: string;
  category: 'Gadget' | 'Clothing';
  className?: string;
  compact?: boolean;
}

function CustomSvgIllustration({ type }: { type: string }) {
  if (type === 'svg:keyboard') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-zinc-100 via-stone-100 to-orange-50 flex items-center justify-center p-6">
        <svg viewBox="0 0 320 220" className="w-full h-full max-w-[260px]" fill="none" aria-hidden="true">
          <rect x="24" y="56" width="272" height="118" rx="14" fill="#ffffff" stroke="#e4e4e7" strokeWidth="2.5" />
          <rect x="32" y="64" width="256" height="102" rx="9" fill="#f4f4f5" />
          <rect x="42" y="74" width="20" height="18" rx="4" fill="#ea580c" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <rect key={`r1-${i}`} x={66 + i * 24} y="74" width="20" height="18" rx="4" fill="#ffffff" stroke="#d4d4d8" />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <rect key={`r2-${i}`} x={42 + i * 24} y="96" width="20" height="18" rx="4" fill="#ffffff" stroke="#d4d4d8" />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect key={`r3-${i}`} x={42 + i * 24} y="118" width="20" height="18" rx="4" fill="#ffffff" stroke="#d4d4d8" />
          ))}
          <rect x="234" y="118" width="44" height="18" rx="4" fill="#fb923c" />
          <rect x="42" y="140" width="28" height="18" rx="4" fill="#27272a" />
          <rect x="74" y="140" width="28" height="18" rx="4" fill="#27272a" />
          <rect x="106" y="140" width="108" height="18" rx="4" fill="#ffffff" stroke="#d4d4d8" />
          <rect x="218" y="140" width="28" height="18" rx="4" fill="#27272a" />
          <rect x="250" y="140" width="28" height="18" rx="4" fill="#ea580c" />
          <path d="M160 56 C160 36, 200 38, 210 22" stroke="#ea580c" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (type === 'svg:sling') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-stone-100 via-zinc-50 to-orange-50 flex items-center justify-center p-6">
        <svg viewBox="0 0 320 220" className="w-full h-full max-w-[250px]" fill="none" aria-hidden="true">
          <path d="M72 68 C108 26, 212 26, 248 68" stroke="#27272a" strokeWidth="14" strokeLinecap="round" />
          <rect x="148" y="29" width="24" height="16" rx="4" fill="#ea580c" />
          <rect x="64" y="64" width="192" height="118" rx="26" fill="#27272a" />
          <rect x="76" y="76" width="168" height="94" rx="18" fill="#3f3f46" />
          <rect x="86" y="108" width="148" height="4" rx="2" fill="#ea580c" />
          <rect x="182" y="96" width="38" height="14" rx="4" fill="#ffffff" />
          <circle cx="102" cy="138" r="10" fill="#ea580c" />
        </svg>
      </div>
    );
  }

  // Default polo / apparel illustration
  return (
    <div className="w-full h-full bg-gradient-to-br from-orange-50/70 via-white to-stone-100 flex items-center justify-center p-6">
      <svg viewBox="0 0 320 220" className="w-full h-full max-w-[250px]" fill="none" aria-hidden="true">
        <path
          d="M112 36 L160 52 L208 36 L258 64 L240 104 L216 94 L216 190 L104 190 L104 94 L80 104 L62 64 Z"
          fill="#ffffff"
          stroke="#e4e4e7"
          strokeWidth="2.5"
        />
        <path d="M112 36 L142 62 L160 52 L178 62 L208 36" fill="#ea580c" />
        <rect x="155" y="52" width="10" height="44" rx="3" fill="#fed7aa" />
        <circle cx="160" cy="64" r="2.2" fill="#ea580c" />
        <circle cx="160" cy="78" r="2.2" fill="#ea580c" />
        <rect x="182" y="88" width="14" height="6" rx="2" fill="#ea580c" />
      </svg>
    </div>
  );
}

export const ProductArtwork: React.FC<ProductArtworkProps> = ({
  image,
  alt,
  category,
  className = '',
  compact = false,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image]);

  if (image.startsWith('svg:')) {
    return (
      <div className={`w-full h-full overflow-hidden ${className}`}>
        <CustomSvgIllustration type={image} />
      </div>
    );
  }

  if (failed || !image) {
    if (compact) {
      return (
        <div
          className={`w-full h-full bg-orange-50 flex items-center justify-center text-orange-600 ${className}`}
        >
          <Package className="w-5 h-5" />
        </div>
      );
    }

    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-orange-50 via-stone-50 to-zinc-100 flex flex-col items-center justify-center p-4 text-center overflow-hidden ${className}`}
      >
        <div className="w-12 h-12 rounded-xl bg-white border border-orange-200/80 flex items-center justify-center text-orange-600 mb-2 shrink-0">
          <Package className="w-6 h-6" />
        </div>
        <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{category}</span>
        <span className="text-sm font-semibold text-zinc-800 line-clamp-2 mt-0.5 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={image}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
