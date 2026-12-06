import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { CartDrawer } from './components/CartDrawer';
import { GetAppModal } from './components/GetAppModal';
import { ProductArtwork } from './components/ProductArtwork';
import { ProductModal } from './components/ProductModal';
import { RoamingCat3D, RoamingCatController } from './components/RoamingCat3D';
import {
  COPY,
  formatBDT,
  INITIAL_FAQS,
  INITIAL_MASCOT_SETTINGS,
  INITIAL_PRODUCTS,
  INITIAL_STORE_CONFIG,
} from './data/initialStoreData';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import {
  CartItem,
  CategoryFilter,
  Language,
  MascotSettings,
  OrderRecord,
  Product,
  StoreConfig,
} from './types';

const STORAGE_KEYS = {
  lang: 'bongocart_lang_v1',
  config: 'bongocart_config_v1',
  products: 'bongocart_products_v1',
  mascot: 'bongocart_mascot_v2',
  cart: 'bongocart_cart_v1',
  orders: 'bongocart_orders_v1',
  demoPurged: 'bongocart_demo_purged_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

type CollectionView = 'all' | 'featured' | 'new';

export default function App() {
  const [language, setLanguage] = useState<Language>(() =>
    loadFromStorage<Language>(STORAGE_KEYS.lang, 'bn')
  );
  const [config, setConfig] = useState<StoreConfig>(() => {
    const saved = loadFromStorage<StoreConfig>(STORAGE_KEYS.config, INITIAL_STORE_CONFIG);
    const savedOrders = loadFromStorage<OrderRecord[]>(STORAGE_KEYS.orders, []);
    const maxExistingOrderNum = savedOrders.reduce((max, o) => {
      const parsed = Number(String(o.id).replace(/^#/, ''));
      return Number.isFinite(parsed) && parsed >= 1001 ? Math.max(max, parsed) : max;
    }, 1000);
    return {
      ...INITIAL_STORE_CONFIG,
      ...saved,
      freeDeliveryThreshold: 0,
      nextOrderNumber: Math.max(
        1001,
        saved.nextOrderNumber ?? 1001,
        maxExistingOrderNum + 1
      ),
      announcementBn:
        saved.announcementBn && !saved.announcementBn.includes('ফ্রি ডেলিভারি')
          ? saved.announcementBn
          : INITIAL_STORE_CONFIG.announcementBn,
      announcementEn:
        saved.announcementEn && !saved.announcementEn.toLowerCase().includes('free shipping')
          ? saved.announcementEn
          : INITIAL_STORE_CONFIG.announcementEn,
    };
  });
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = loadFromStorage<Product[]>(STORAGE_KEYS.products, INITIAL_PRODUCTS);
    try {
      if (!localStorage.getItem(STORAGE_KEYS.demoPurged)) {
        const cleaned = saved.filter((p) => !p.isDemo);
        localStorage.setItem(STORAGE_KEYS.demoPurged, '1');
        return cleaned;
      }
    } catch {
      // ignore
    }
    return saved;
  });
  const [mascotSettings, setMascotSettings] = useState<MascotSettings>(() => {
    const saved = loadFromStorage<MascotSettings>(STORAGE_KEYS.mascot, INITIAL_MASCOT_SETTINGS);
    return {
      ...INITIAL_MASCOT_SETTINGS,
      ...saved,
      speechLinesBn: saved.speechLinesBn?.some((l) => l.includes('ফ্রি'))
        ? INITIAL_MASCOT_SETTINGS.speechLinesBn
        : saved.speechLinesBn || INITIAL_MASCOT_SETTINGS.speechLinesBn,
      speechLinesEn: saved.speechLinesEn?.some((l) => l.toLowerCase().includes('free'))
        ? INITIAL_MASCOT_SETTINGS.speechLinesEn
        : saved.speechLinesEn || INITIAL_MASCOT_SETTINGS.speechLinesEn,
    };
  });
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadFromStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadFromStorage<OrderRecord[]>(STORAGE_KEYS.orders, [])
  );

  // Storefront UI state
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [collectionView, setCollectionView] = useState<CollectionView>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [getAppOpen, setGetAppOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string>(INITIAL_FAQS[0].id);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState('');
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [config.logoUrl]);

  const catControllerRef = useRef<RoamingCatController | null>(null);
  const secretTapRef = useRef<{ count: number; lastTime: number }>({ count: 0, lastTime: 0 });

  // PWA install & offline hooks
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  // Sync localStorage persistence
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.lang, language);
  }, [language]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.config, config);
  }, [config]);

  useEffect(() => {
    const ok = saveToStorage(STORAGE_KEYS.products, products);
    if (!ok) {
      setStorageWarning(
        language === 'bn'
          ? 'ব্রাউজার স্টোরেজ পূর্ণ! বেশি বড় ছবির বদলে ছবির লিংক বা কম সংখ্যক ছবি ব্যবহার করুন, নাহলে রিফ্রেশে শেষ পরিবর্তন সেভ থাকবে না।'
          : 'Browser storage is full! Use image URLs or fewer uploaded photos so changes persist after refresh.'
      );
    } else {
      setStorageWarning('');
    }
  }, [products, language]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.mascot, mascotSettings);
  }, [mascotSettings]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.cart, cart);
  }, [cart]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.orders, orders);
  }, [orders]);

  // Stealth owner-only Admin access (Alt+A / Ctrl+Shift+A / #admin / ?admin=1)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (window.location.hash === '#admin' || params.get('admin') === '1') {
      setAdminOpen(true);
    }
    const onHashChange = () => {
      if (window.location.hash === '#admin') {
        setAdminOpen(true);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.altKey && e.key.toLowerCase() === 'a') ||
        (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a')
      ) {
        e.preventDefault();
        setAdminOpen(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSecretOwnerTap = (e?: React.MouseEvent) => {
    const now = Date.now();
    if (now - secretTapRef.current.lastTime < 1500) {
      e?.preventDefault();
      secretTapRef.current.count += 1;
    } else {
      secretTapRef.current.count = 1;
    }
    secretTapRef.current.lastTime = now;
    if (secretTapRef.current.count >= 5) {
      secretTapRef.current.count = 0;
      setAdminOpen(true);
    }
  };

  const t = COPY[language];
  const bn = language === 'bn';
  const storeName = bn ? config.storeNameBn : config.storeNameEn;
  const announcementText = bn ? config.announcementBn : config.announcementEn;

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (collectionView === 'featured' && !p.featured) return false;
      if (collectionView === 'new' && !p.newArrival) return false;
      if (!q) return true;
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.nameBn.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q) ||
        p.descriptionBn.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, categoryFilter, collectionView, searchQuery]);

  const handleAddToCart = (product: Product, variant?: string, quantity = 1) => {
    const chosenVariant = variant || product.variants[0] || 'Standard';
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && item.variant === chosenVariant
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId: product.id, variant: chosenVariant, quantity }];
    });
    setRecentlyAddedId(product.id);
    setTimeout(() => setRecentlyAddedId(null), 1200);
  };

  const handleQuickCheckout = (product: Product, variant: string, quantity: number) => {
    handleAddToCart(product, variant, quantity);
    setSelectedProduct(null);
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant))
    );
  };

  const cleanWaNumber = config.whatsappNumber.replace(/[^\d]/g, '');

  return (
    <div className="min-h-screen bg-white text-zinc-900 flex flex-col">
      {/* Slim Rotating / Marquee Top Announcement Bar (Right to Left) + Bilingual Toggle */}
      <div className="bg-orange-600 text-white text-xs overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-3">
          <div className="flex-1 overflow-hidden whitespace-nowrap">
            <div className="animate-marquee-rtl font-medium">
              <span className="pr-12">{announcementText}</span>
              <span className="pr-12" aria-hidden="true">
                {announcementText}
              </span>
              <span className="pr-12" aria-hidden="true">
                {announcementText}
              </span>
              <span className="pr-12" aria-hidden="true">
                {announcementText}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-orange-700/80 rounded-md p-0.5 shrink-0 z-10">
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'bn' ? 'bg-white text-orange-700' : 'text-orange-100 hover:text-white'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'en' ? 'bg-white text-orange-700' : 'text-orange-100 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Store Logo + Single-line Brand Wordmark (5 taps opens hidden Owner Admin) */}
          <a
            href="#catalog"
            onClick={handleSecretOwnerTap}
            className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-zinc-950 whitespace-nowrap shrink-0"
          >
            {config.logoUrl?.trim() && !logoFailed && (
              <img
                src={config.logoUrl}
                alt={storeName}
                onError={() => setLogoFailed(true)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain shrink-0"
              />
            )}
            <span>{storeName}</span>
          </a>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
            <a
              href="#catalog"
              onClick={() => setCollectionView('all')}
              className="hover:text-orange-600 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navCatalog}
            </a>
            <a
              href="#catalog"
              onClick={() => setCollectionView('featured')}
              className="hover:text-orange-600 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navFeatured}
            </a>
            <a
              href="#catalog"
              onClick={() => setCollectionView('new')}
              className="hover:text-orange-600 transition-colors whitespace-nowrap shrink-0"
            >
              {t.newArrivals}
            </a>
            <a
              href="#delivery"
              className="hover:text-orange-600 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navDelivery}
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action (Cart Bag) + Mobile Menu Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-950 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t.cart}</span>
              <span className="tabular-nums text-orange-300">({totalBagCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-10 h-10 rounded-xl border border-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 flex flex-col gap-2 text-sm font-medium text-zinc-700">
            <a
              href="#catalog"
              onClick={() => {
                setCollectionView('all');
                setMobileMenuOpen(false);
              }}
              className="py-2 hover:text-orange-600"
            >
              {t.navCatalog}
            </a>
            <a
              href="#catalog"
              onClick={() => {
                setCollectionView('featured');
                setMobileMenuOpen(false);
              }}
              className="py-2 hover:text-orange-600"
            >
              {t.navFeatured}
            </a>
            <a
              href="#catalog"
              onClick={() => {
                setCollectionView('new');
                setMobileMenuOpen(false);
              }}
              className="py-2 hover:text-orange-600"
            >
              {t.newArrivals}
            </a>
            <a
              href="#delivery"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 hover:text-orange-600"
            >
              {t.navDelivery}
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setGetAppOpen(true);
              }}
              className="py-2 text-left text-orange-600 font-semibold"
            >
              গেট অ্যাপ / Get App
            </button>
          </div>
        )}
      </header>

      {/* MAIN STOREFRONT: OPENS DIRECTLY AT SEARCH BAR & PRODUCT CATALOG */}
      <main id="top" className="flex-1">
        <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950">
                {collectionView === 'featured'
                  ? t.featuredOnly
                  : collectionView === 'new'
                  ? t.newArrivals
                  : bn
                  ? 'জনপ্রিয় পণ্যসমূহ'
                  : 'Curated Collection'}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                {bn
                  ? 'আমাদের দোকানে আপনাকে স্বাগতম! আপনার পছন্দের সেরা মানের পণ্যগুলো বেছে নিন এবং সহজেই অর্ডার করুন।'
                  : 'Welcome to our store! Explore handpicked quality essentials and order effortlessly.'}
              </p>
            </div>

            {/* Search & Category Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.trim().toLowerCase() === '#admin') {
                      setSearchQuery('');
                      setAdminOpen(true);
                      return;
                    }
                    setSearchQuery(val);
                  }}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="inline-flex items-center p-1 rounded-xl bg-stone-100 border border-zinc-200/80">
                {(['All', 'Gadget', 'Clothing'] as CategoryFilter[]).map((cat) => {
                  const active = categoryFilter === cat;
                  const label =
                    cat === 'All' ? t.allCategories : cat === 'Gadget' ? t.gadget : t.clothing;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-orange-600 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sub-filter: All / Featured / New Arrivals + Count */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(
                [
                  { id: 'all', label: t.allCategories },
                  { id: 'featured', label: t.featuredOnly },
                  { id: 'new', label: t.newArrivals },
                ] as { id: CollectionView; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCollectionView(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    collectionView === tab.id
                      ? 'bg-orange-50 border-orange-300 text-orange-700'
                      : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="text-xs font-medium text-zinc-500 tabular-nums">
              {t.productsFound.replace('{count}', String(filteredProducts.length))}
            </span>
          </div>

          {/* Product Grid: Always 2 columns minimum side-by-side (grid-cols-2), 3 on desktop */}
          {filteredProducts.length === 0 ? (
            <div className="mt-8 p-12 rounded-2xl border border-zinc-200 bg-stone-50 text-center space-y-3">
              <p className="text-sm text-zinc-600">
                {products.length === 0
                  ? bn
                    ? 'স্বাগতম! আমাদের দোকানে খুব শীঘ্রই নতুন নতুন পণ্য যুক্ত হচ্ছে।'
                    : 'Welcome! Fresh products are coming soon to our store.'
                  : t.noProductsFound}
              </p>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('All');
                    setCollectionView('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  {t.resetFilters}
                </button>
              )}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {filteredProducts.map((product) => {
                const title = bn ? product.nameBn : product.nameEn;
                const desc = bn ? product.descriptionBn : product.descriptionEn;
                const catLabel = product.category === 'Gadget' ? t.gadget : t.clothing;
                const isAdded = recentlyAddedId === product.id;

                return (
                  <article
                    key={product.id}
                    className="group bg-white rounded-2xl border border-zinc-200 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {/* Product Cover Image (~68% visual prominence) */}
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="relative aspect-[4/3] w-full bg-stone-50 overflow-hidden border-b border-zinc-100 text-left cursor-pointer"
                    >
                      <ProductArtwork
                        image={product.image}
                        alt={title}
                        category={product.category}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {(product.gallery?.length || 0) > 0 && (
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950/75 text-white text-[10px] font-semibold tabular-nums">
                          <ImageIcon className="w-3 h-3" />
                          <span>
                            {bn
                              ? `+${product.gallery!.length} ছবি`
                              : `+${product.gallery!.length} photos`}
                          </span>
                        </span>
                      )}
                    </button>

                    {/* Content */}
                    <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-3 sm:gap-4">
                      <div>
                        {/* Unboxed Clean Metadata */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-zinc-500 mb-1">
                          <span className="font-semibold text-orange-600 uppercase tracking-wider">
                            {catLabel}
                          </span>
                          {product.newArrival && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="hidden sm:inline">{t.newArrivals}</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="text-left w-full cursor-pointer"
                        >
                          <h3 className="text-sm sm:text-base font-bold text-zinc-900 group-hover:text-orange-600 transition-colors line-clamp-1">
                            {title}
                          </h3>
                        </button>

                        <p className="mt-1 text-xs sm:text-sm text-zinc-500 line-clamp-2 leading-relaxed">
                          {desc}
                        </p>
                      </div>

                      <div>
                        {/* Price */}
                        <div className="flex items-baseline gap-2 tabular-nums mb-2.5 sm:mb-3.5">
                          <span className="text-base sm:text-lg font-bold text-zinc-950">
                            {formatBDT(product.price)}
                          </span>
                          {product.oldPrice && product.oldPrice > product.price && (
                            <span className="text-[11px] sm:text-xs text-zinc-400 line-through">
                              {formatBDT(product.oldPrice)}
                            </span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            disabled={product.stock <= 0}
                            onClick={() => handleAddToCart(product)}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isAdded
                                ? 'bg-zinc-900 text-white'
                                : 'bg-orange-600 hover:bg-orange-700 text-white disabled:bg-zinc-300'
                            }`}
                          >
                            {isAdded ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <ShoppingBag className="w-3.5 h-3.5" />
                            )}
                            <span>{isAdded ? t.added : t.addToCart}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl border border-zinc-200 hover:border-zinc-300 bg-white text-zinc-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t.viewDetails}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* DELIVERY INFORMATION & FAQ */}
        <section id="delivery" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-zinc-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Delivery Card */}
            <div className="lg:col-span-5 bg-stone-50 border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-950">
                  {t.deliveryTitle}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 mt-1.5 leading-relaxed">
                  {bn
                    ? 'সারা বাংলাদেশে নিরাপদ হোম ডেলিভারি। অর্ডার কনফার্ম করতে প্রথমে ডেলিভারি চার্জ অগ্রিম পরিশোধ করুন; বাকি মূল্য পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে দেবেন।'
                    : 'Reliable doorstep delivery across all 64 districts. Pay only the delivery charge upfront to confirm your order, and pay the product price via Cash on Delivery.'}
                </p>
              </div>

              <div className="divide-y divide-zinc-200 border-y border-zinc-200 text-sm">
                <div className="py-3 flex justify-between items-center">
                  <span className="text-zinc-700 font-medium">{t.dhakaZone} (24–48h)</span>
                  <span className="font-bold text-zinc-950 tabular-nums">
                    {formatBDT(config.deliveryDhaka)}
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center">
                  <span className="text-zinc-700 font-medium">{t.outsideZone} (2–4 Days)</span>
                  <span className="font-bold text-zinc-950 tabular-nums">
                    {formatBDT(config.deliveryOutside)}
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center gap-3">
                  <span className="text-zinc-700 font-medium">
                    {bn ? 'অর্ডার গ্রহণ নিয়ম' : 'Order Policy'}
                  </span>
                  <span className="font-bold text-orange-600 text-right">
                    {t.advanceRuleLabel}
                  </span>
                </div>
                {config.bkashNumber?.trim() && (
                  <div className="py-3 flex justify-between items-center">
                    <span className="text-zinc-700 font-medium">
                      {bn ? 'বিকাশ (bKash)' : 'bKash'}
                    </span>
                    <span className="font-bold font-mono text-zinc-950 tabular-nums">
                      {config.bkashNumber.trim()}
                    </span>
                  </div>
                )}
                {config.nagadNumber?.trim() && (
                  <div className="py-3 flex justify-between items-center">
                    <span className="text-zinc-700 font-medium">
                      {bn ? 'নগদ (Nagad)' : 'Nagad'}
                    </span>
                    <span className="font-bold font-mono text-zinc-950 tabular-nums">
                      {config.nagadNumber.trim()}
                    </span>
                  </div>
                )}
              </div>

              <a
                href={`https://wa.me/${cleanWaNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-zinc-950 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {bn ? 'সরাসরি সাপোর্টে মেসেজ দিন' : 'Message Seller on WhatsApp'}
                </span>
              </a>
            </div>

            {/* FAQ Accordion */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-950">
                {t.faqTitle}
              </h2>

              <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-2xl bg-white overflow-hidden">
                {INITIAL_FAQS.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-stone-50 transition-colors cursor-pointer"
                      >
                        <span className="text-sm font-semibold text-zinc-900">
                          {bn ? faq.questionBn : faq.questionEn}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-orange-600' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                          {bn ? faq.answerBn : faq.answerEn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* CLEAN FOOTER (Admin/Moderator button completely hidden from public view!) */}
      <footer className="border-t border-zinc-200 bg-stone-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={handleSecretOwnerTap}
              className="inline-flex items-center gap-2 font-display text-base font-bold text-zinc-900 text-left cursor-default select-none"
            >
              {config.logoUrl?.trim() && !logoFailed && (
                <img
                  src={config.logoUrl}
                  alt={storeName}
                  onError={() => setLogoFailed(true)}
                  className="w-6 h-6 rounded-md object-contain shrink-0"
                />
              )}
              <span>{storeName}</span>
            </button>
            <p className="text-xs text-zinc-500 mt-0.5">
              {bn ? config.taglineBn : config.taglineEn} ·{' '}
              {bn ? 'বিশ্বস্ত অনলাইন শপ · WhatsApp অর্ডারিং' : 'Trusted Online Store · WhatsApp Ordering'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setGetAppOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>গেট অ্যাপ</span>
            </button>

            <button
              type="button"
              onClick={() => setLanguage((l) => (l === 'bn' ? 'en' : 'bn'))}
              className="px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:border-zinc-300 cursor-pointer"
            >
              {bn ? 'Switch to English' : 'বাংলায় দেখুন'}
            </button>
          </div>
        </div>
      </footer>

      {/* Offline Status Toast */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-zinc-900 text-white px-3.5 py-2 text-xs font-semibold shadow-lg">
          <WifiOff className="w-4 h-4 text-orange-400" />
          <span>{bn ? 'অফলাইন মোড — ক্যাশড ডেটা দেখানো হচ্ছে' : 'Offline Mode — Cached store active'}</span>
        </div>
      )}

      {/* Storage Quota Warning Toast */}
      {storageWarning && !adminOpen && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm flex items-start gap-2 rounded-xl bg-red-600 text-white px-3.5 py-2.5 text-xs font-medium shadow-lg">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{storageWarning}</span>
          <button
            type="button"
            onClick={() => setStorageWarning('')}
            aria-label="Dismiss warning"
            className="text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Full-Viewport Roaming & Scroll-Following 3D Cartoon Cat */}
      <RoamingCat3D
        language={language}
        settings={mascotSettings}
        visible={true}
        muted={false}
        controllerRef={catControllerRef}
      />

      {/* Modals & Drawers */}
      <ProductModal
        product={selectedProduct}
        language={language}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onQuickCheckout={handleQuickCheckout}
      />

      <CartDrawer
        open={cartOpen}
        language={language}
        cart={cart}
        products={products}
        config={config}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderLogged={(record, nextOrderNum) => {
          setOrders((prev) => [record, ...prev]);
          setConfig((prev) => ({
            ...prev,
            nextOrderNumber: Math.max(prev.nextOrderNumber ?? 1001, nextOrderNum),
          }));
        }}
      />

      <GetAppModal
        open={getAppOpen}
        language={language}
        config={config}
        products={products}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallPWA={install}
        onClose={() => setGetAppOpen(false)}
      />

      <AdminPanelModal
        open={adminOpen}
        language={language}
        config={config}
        products={products}
        mascotSettings={mascotSettings}
        orders={orders}
        storageWarning={storageWarning}
        onClose={() => setAdminOpen(false)}
        onUpdateConfig={setConfig}
        onUpdateProducts={setProducts}
        onUpdateMascot={setMascotSettings}
        onClearOrders={() => setOrders([])}
        onImportBackup={(data) => {
          if (data.config) {
            setConfig({ ...INITIAL_STORE_CONFIG, ...data.config, freeDeliveryThreshold: 0 });
          }
          if (Array.isArray(data.products)) {
            setProducts(data.products);
          }
          if (data.mascotSettings) {
            setMascotSettings({ ...INITIAL_MASCOT_SETTINGS, ...data.mascotSettings });
          }
          if (Array.isArray(data.orders)) {
            setOrders(data.orders);
          }
        }}
      />
    </div>
  );
}
