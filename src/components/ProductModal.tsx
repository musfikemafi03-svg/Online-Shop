import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import { COPY, formatBDT } from '../data/initialStoreData';
import { Language, Product } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface ProductModalProps {
  product: Product | null;
  language: Language;
  onClose: () => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onQuickCheckout: (product: Product, variant: string, quantity: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  language,
  onClose,
  onAddToCart,
  onQuickCheckout,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [justAdded, setJustAdded] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const photos = useMemo(() => {
    if (!product) return [];
    const list = [product.image, ...(product.gallery || [])]
      .map((src) => src.trim())
      .filter(Boolean);
    return Array.from(new Set(list));
  }, [product]);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] || 'Standard');
      setQuantity(1);
      setJustAdded(false);
      setActivePhotoIdx(0);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (photos.length > 1 && e.key === 'ArrowLeft') {
        setActivePhotoIdx((idx) => (idx - 1 + photos.length) % photos.length);
      }
      if (photos.length > 1 && e.key === 'ArrowRight') {
        setActivePhotoIdx((idx) => (idx + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, photos.length, onClose]);

  if (!product) return null;

  const t = COPY[language];
  const bn = language === 'bn';
  const title = bn ? product.nameBn : product.nameEn;
  const desc = bn ? product.descriptionBn : product.descriptionEn;
  const catLabel = product.category === 'Gadget' ? t.gadget : t.clothing;
  const activeImage = photos[activePhotoIdx] || product.image;

  const handleAdd = () => {
    onAddToCart(product, selectedVariant, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-zinc-950/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3.5 right-3.5 z-10 w-10 h-10 rounded-xl bg-white/95 border border-zinc-200 flex items-center justify-center text-zinc-700 hover:text-zinc-950 hover:border-zinc-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Cover + Real Photo Gallery */}
        <div className="md:w-1/2 bg-stone-50 border-b md:border-b-0 md:border-r border-zinc-200 flex flex-col shrink-0">
          <div className="relative w-full aspect-[4/3] md:flex-1 md:min-h-[300px] overflow-hidden bg-stone-100">
            <ProductArtwork image={activeImage} alt={title} category={product.category} />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhotoIdx((idx) => (idx - 1 + photos.length) % photos.length)
                  }
                  aria-label="Previous photo"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-zinc-200 flex items-center justify-center text-zinc-800 shadow-sm cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePhotoIdx((idx) => (idx + 1) % photos.length)}
                  aria-label="Next photo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-zinc-200 flex items-center justify-center text-zinc-800 shadow-sm cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-zinc-950/75 text-white text-[11px] font-semibold tabular-nums">
                  {activePhotoIdx + 1} / {photos.length}
                </div>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="p-3 bg-white border-t border-zinc-200 flex items-center gap-2 overflow-x-auto">
              {photos.map((photoSrc, idx) => {
                const isSelected = idx === activePhotoIdx;
                return (
                  <button
                    key={`${idx}-${photoSrc.slice(0, 24)}`}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    aria-label={`Photo ${idx + 1}`}
                    className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-orange-600 ring-2 ring-orange-200'
                        : 'border-zinc-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <ProductArtwork
                      image={photoSrc}
                      alt={`${title} ${idx + 1}`}
                      category={product.category}
                      compact
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-0 inset-x-0 bg-zinc-950/70 text-white text-[9px] font-semibold text-center py-0.5 leading-none">
                        {bn ? 'কভার' : 'Cover'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="md:w-1/2 p-6 sm:p-8 overflow-y-auto flex flex-col justify-between gap-6">
          <div>
            {/* Clean unboxed metadata */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-2">
              <span className="font-semibold text-orange-600 uppercase tracking-wider">{catLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{product.stock > 0 ? `${t.inStock} (${product.stock})` : t.outOfStock}</span>
            </div>

            <h2
              id="pdp-modal-title"
              className="text-xl sm:text-2xl font-bold text-zinc-900 leading-tight text-balance"
            >
              {title}
            </h2>

            <div className="mt-3 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-bold text-zinc-900">{formatBDT(product.price)}</span>
              {product.oldPrice && product.oldPrice > product.price && (
                <span className="text-sm text-zinc-400 line-through">{formatBDT(product.oldPrice)}</span>
              )}
            </div>

            <p className="mt-4 text-sm sm:text-base text-zinc-600 leading-relaxed">{desc}</p>

            {/* Variant Selector */}
            {product.variants.length > 0 && (
              <div className="mt-6">
                <div className="text-xs font-semibold text-zinc-700 mb-2">{t.selectVariant}</div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = selectedVariant === variant;
                    return (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-orange-600 text-white border-orange-600'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-orange-300'
                        }`}
                      >
                        {variant}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Stepper */}
            <div className="mt-5">
              <div className="text-xs font-semibold text-zinc-700 mb-2">{t.quantity}</div>
              <div className="inline-flex items-center border border-zinc-200 rounded-xl bg-stone-50 p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-700 hover:bg-white transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-700 hover:bg-white transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="pt-4 border-t border-zinc-100 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-300 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              <span>{justAdded ? t.added : t.addToCart}</span>
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onQuickCheckout(product, selectedVariant, quantity)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-orange-300 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.orderWhatsapp}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
