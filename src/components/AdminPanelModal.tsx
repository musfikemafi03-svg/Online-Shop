import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Download,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogOut,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatBDT } from '../data/initialStoreData';
import {
  Language,
  MascotSettings,
  OrderRecord,
  Product,
  ProductCategory,
  StoreConfig,
} from '../types';
import { ProductArtwork } from './ProductArtwork';

interface AdminPanelModalProps {
  open: boolean;
  language: Language;
  config: StoreConfig;
  products: Product[];
  mascotSettings: MascotSettings;
  orders: OrderRecord[];
  storageWarning?: string;
  onClose: () => void;
  onUpdateConfig: (next: StoreConfig) => void;
  onUpdateProducts: (next: Product[]) => void;
  onUpdateMascot: (next: MascotSettings) => void;
  onClearOrders: () => void;
  onImportBackup?: (data: {
    config?: StoreConfig;
    products?: Product[];
    mascotSettings?: MascotSettings;
    orders?: OrderRecord[];
  }) => void;
}

type AdminTab = 'settings' | 'products' | 'mascot' | 'orders';

const EMPTY_PRODUCT: Omit<Product, 'id'> = {
  nameEn: '',
  nameBn: '',
  category: 'Gadget',
  price: 1200,
  oldPrice: undefined,
  descriptionEn: '',
  descriptionBn: '',
  image: '',
  gallery: [],
  variants: ['Standard'],
  stock: 20,
  featured: false,
  newArrival: true,
  isDemo: false,
};

function compressImageFile(
  file: File,
  maxDim = 900,
  quality = 0.78,
  preservePng = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data'));
        return;
      }
      if (file.type === 'image/svg+xml') {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (!width || !height) {
            resolve(rawDataUrl);
            return;
          }
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          const keepAlpha = preservePng && (file.type === 'image/png' || file.type === 'image/webp');
          if (!keepAlpha) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = keepAlpha
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality);
          resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  language,
  config,
  products,
  mascotSettings,
  orders,
  storageWarning,
  onClose,
  onUpdateConfig,
  onUpdateProducts,
  onUpdateMascot,
  onClearOrders,
  onImportBackup,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('products');

  // Product editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [draftProduct, setDraftProduct] = useState<Omit<Product, 'id'>>(EMPTY_PRODUCT);
  const [variantsText, setVariantsText] = useState('Standard');
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [productFormError, setProductFormError] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);

  // Mascot speech line editor
  const [newSpeechBn, setNewSpeechBn] = useState('');
  const [newSpeechEn, setNewSpeechEn] = useState('');

  // Security PIN change
  const [newPin, setNewPin] = useState('');
  const [saveToast, setSaveToast] = useState('');

  if (!open) return null;

  const bn = language === 'bn';

  const notifySaved = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(''), 2200);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === config.adminPin) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError(bn ? 'ভুল পিন! অনুগ্রহ করে আবার চেষ্টা করুন।' : 'Incorrect PIN. Please try again.');
    }
  };

  const openAddProduct = () => {
    setEditingProductId(null);
    setDraftProduct({ ...EMPTY_PRODUCT, gallery: [] });
    setVariantsText('Standard');
    setGalleryUrlInput('');
    setProductFormError('');
    setShowProductForm(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setDraftProduct({
      nameEn: p.nameEn,
      nameBn: p.nameBn,
      category: p.category,
      price: p.price,
      oldPrice: p.oldPrice,
      descriptionEn: p.descriptionEn,
      descriptionBn: p.descriptionBn,
      image: p.image,
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
      variants: p.variants,
      stock: p.stock,
      featured: p.featured,
      newArrival: p.newArrival,
      isDemo: p.isDemo,
    });
    setVariantsText(p.variants.join(', '));
    setGalleryUrlInput('');
    setProductFormError('');
    setShowProductForm(true);
  };

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhotos(true);
    try {
      const compressed = await compressImageFile(file);
      setDraftProduct((prev) => ({ ...prev, image: compressed }));
    } catch {
      setProductFormError(bn ? 'কভার ছবি আপলোড করা যায়নি।' : 'Failed to process cover image.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const compressedList = await Promise.all(files.map((file) => compressImageFile(file)));
      setDraftProduct((prev) => {
        const existing = prev.gallery || [];
        const merged = [...existing];
        compressedList.forEach((src) => {
          if (src && !merged.includes(src) && src !== prev.image.trim()) {
            merged.push(src);
          }
        });
        return { ...prev, gallery: merged };
      });
    } catch {
      setProductFormError(bn ? 'আসল ফটো আপলোড করা যায়নি।' : 'Failed to process gallery photos.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleAddGalleryUrl = () => {
    const url = galleryUrlInput.trim();
    if (!url) return;
    setDraftProduct((prev) => {
      const existing = prev.gallery || [];
      if (existing.includes(url) || url === prev.image.trim()) return prev;
      return { ...prev, gallery: [...existing, url] };
    });
    setGalleryUrlInput('');
  };

  const handleRemoveGalleryPhoto = (idx: number) => {
    setDraftProduct((prev) => ({
      ...prev,
      gallery: (prev.gallery || []).filter((_, i) => i !== idx),
    }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 320, 0.88, true);
      onUpdateConfig({ ...config, logoUrl: compressed });
      notifySaved(bn ? 'শপের লোগো আপডেট হয়েছে' : 'Store logo updated');
    } catch {
      notifySaved(bn ? 'লোগো আপলোড করা যায়নি' : 'Failed to upload logo');
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftProduct.nameEn.trim() && !draftProduct.nameBn.trim()) {
      setProductFormError(
        bn ? 'অন্তত বাংলা বা ইংরেজি নাম দিন।' : 'Please enter at least a Bengali or English name.'
      );
      return;
    }
    setProductFormError('');

    const cleanVariants = variantsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const coverTrimmed = draftProduct.image.trim();
    const cleanGallery = Array.from(
      new Set((draftProduct.gallery || []).map((g) => g.trim()).filter(Boolean))
    ).filter((g) => g !== coverTrimmed);

    const payload: Product = {
      id: editingProductId || `prod-${Date.now()}`,
      ...draftProduct,
      image: coverTrimmed,
      gallery: cleanGallery,
      nameEn: draftProduct.nameEn.trim() || draftProduct.nameBn.trim(),
      nameBn: draftProduct.nameBn.trim() || draftProduct.nameEn.trim(),
      descriptionEn: draftProduct.descriptionEn.trim() || draftProduct.descriptionBn.trim(),
      descriptionBn: draftProduct.descriptionBn.trim() || draftProduct.descriptionEn.trim(),
      variants: cleanVariants.length > 0 ? cleanVariants : ['Standard'],
    };

    if (editingProductId) {
      onUpdateProducts(products.map((p) => (p.id === editingProductId ? payload : p)));
      notifySaved(bn ? 'পণ্য আপডেট হয়েছে' : 'Product updated');
    } else {
      onUpdateProducts([payload, ...products]);
      notifySaved(bn ? 'নতুন পণ্য যোগ হয়েছে' : 'New product added');
    }
    setShowProductForm(false);
  };



  const handleDeleteProduct = (id: string) => {
    onUpdateProducts(products.filter((p) => p.id !== id));
    notifySaved(bn ? 'পণ্য মুছে ফেলা হয়েছে' : 'Product deleted');
  };

  const handleAddSpeech = () => {
    if (!newSpeechBn.trim() && !newSpeechEn.trim()) return;
    onUpdateMascot({
      ...mascotSettings,
      speechLinesBn: [...mascotSettings.speechLinesBn, newSpeechBn.trim() || newSpeechEn.trim()],
      speechLinesEn: [...mascotSettings.speechLinesEn, newSpeechEn.trim() || newSpeechBn.trim()],
    });
    setNewSpeechBn('');
    setNewSpeechEn('');
    notifySaved(bn ? 'মাস্কটের নতুন কথা যোগ হয়েছে' : 'Mascot dialogue added');
  };

  const handleRemoveSpeech = (idx: number) => {
    onUpdateMascot({
      ...mascotSettings,
      speechLinesBn: mascotSettings.speechLinesBn.filter((_, i) => i !== idx),
      speechLinesEn: mascotSettings.speechLinesEn.filter((_, i) => i !== idx),
    });
  };

  const handleExportBackup = () => {
    const data = JSON.stringify({ config, products, mascotSettings, orders }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `store-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePinUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) return;
    onUpdateConfig({ ...config, adminPin: newPin.trim() });
    setNewPin('');
    notifySaved(bn ? 'নতুন পিন সেট হয়েছে' : 'Admin PIN updated');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-zinc-950/60"
      role="dialog"
      aria-modal="true"
      aria-label="Store Admin Panel"
    >
      <div className="w-full max-w-5xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                {bn ? 'স্টোর অ্যাডমিন কন্ট্রোল প্যানেল' : 'Owner Admin Control Panel'}
              </h2>
              <p className="text-xs text-zinc-500">
                {bn
                  ? 'সহজভাবে স্টোর, পণ্য, WhatsApp ও থ্রিডি মাস্কট নিয়ন্ত্রণ করুন'
                  : 'Manage store branding, catalog, WhatsApp checkout & 3D mascot'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {saveToast && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 text-xs font-semibold">
                <Check className="w-3.5 h-3.5" />
                {saveToast}
              </span>
            )}
            {unlocked && (
              <button
                type="button"
                onClick={() => setUnlocked(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:text-zinc-950 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{bn ? 'লক করুন' : 'Lock'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin panel"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {storageWarning && (
          <div className="px-6 py-2.5 bg-red-50 border-b border-red-200 flex items-center gap-2 text-xs font-medium text-red-700">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{storageWarning}</span>
          </div>
        )}

        {/* PIN Gate or Dashboard */}
        {!unlocked ? (
          <div className="p-8 sm:p-12 flex items-center justify-center">
            <form onSubmit={handleUnlock} className="w-full max-w-sm space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-900">
                  {bn ? 'অ্যাডমিন পিন দিন' : 'Enter Owner PIN'}
                </h3>
                <p className="text-xs text-zinc-500 mt-1">
                  {bn
                    ? 'শুধুমাত্র স্টোর মালিক এই প্যানেলে প্রবেশ করতে পারবেন। (ডিফল্ট পিন: 1234)'
                    : 'Only the store owner can edit products & settings. (Default PIN: 1234)'}
                </p>
              </div>

              <input
                type="password"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                className="w-full text-center tracking-[0.4em] text-lg font-mono px-4 py-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-orange-500"
              />

              {pinError && <p className="text-xs font-medium text-red-600">{pinError}</p>}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {bn ? 'প্যানেল খুলুন' : 'Unlock Admin Panel'}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
            {/* Sidebar Navigation */}
            <aside className="md:w-56 border-b md:border-b-0 md:border-r border-zinc-200 bg-stone-50/70 p-3 flex md:flex-col gap-1.5 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('products')}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'products'
                    ? 'bg-orange-600 text-white'
                    : 'text-zinc-700 hover:bg-white'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>{bn ? `পণ্যসমূহ (${products.length})` : `Products (${products.length})`}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-orange-600 text-white'
                    : 'text-zinc-700 hover:bg-white'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>{bn ? 'স্টোর, বিকাশ ও নগদ' : 'Store, bKash & Nagad'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('mascot')}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'mascot'
                    ? 'bg-orange-600 text-white'
                    : 'text-zinc-700 hover:bg-white'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>{bn ? 'থ্রিডি বিড়াল' : '3D Cat'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'orders'
                    ? 'bg-orange-600 text-white'
                    : 'text-zinc-700 hover:bg-white'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{bn ? `অর্ডার ও পিন (${orders.length})` : `Orders & PIN (${orders.length})`}</span>
              </button>
            </aside>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
              {/* TAB 1: PRODUCTS */}
              {activeTab === 'products' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-zinc-900">
                        {bn ? 'পণ্য তালিকা পরিচালনা' : 'Product Catalog Manager'}
                      </h3>
                      <p className="text-xs text-zinc-500">
                        {bn
                          ? 'সহজেই নতুন পণ্য যোগ করুন, ছবি আপলোড করুন বা দাম পরিবর্তন করুন।'
                          : 'Add new products, upload images, toggle Featured/New Arrivals, or edit prices.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={openAddProduct}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{bn ? 'নতুন পণ্য যোগ' : 'Add Product'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Product Add/Edit Form */}
                  {showProductForm && (
                    <form
                      onSubmit={handleSaveProduct}
                      className="p-5 rounded-2xl bg-stone-50 border border-orange-200 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-zinc-900">
                          {editingProductId
                            ? bn
                              ? 'পণ্য এডিট করুন'
                              : 'Edit Product'
                            : bn
                            ? 'নতুন পণ্য যোগ করুন'
                            : 'Add New Product'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setShowProductForm(false)}
                          className="text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
                        >
                          {bn ? 'বাতিল' : 'Cancel'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'পণ্যের নাম (বাংলা)' : 'Product Name (Bengali)'}
                          </label>
                          <input
                            type="text"
                            value={draftProduct.nameBn}
                            onChange={(e) => setDraftProduct({ ...draftProduct, nameBn: e.target.value })}
                            placeholder="উদা: স্মার্টওয়াচ প্রো"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'পণ্যের নাম (English)' : 'Product Name (English)'}
                          </label>
                          <input
                            type="text"
                            value={draftProduct.nameEn}
                            onChange={(e) => setDraftProduct({ ...draftProduct, nameEn: e.target.value })}
                            placeholder="e.g. Smartwatch Pro"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'ক্যাটাগরি' : 'Category'}
                          </label>
                          <select
                            value={draftProduct.category}
                            onChange={(e) =>
                              setDraftProduct({
                                ...draftProduct,
                                category: e.target.value as ProductCategory,
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
                          >
                            <option value="Gadget">Gadget</option>
                            <option value="Clothing">Clothing</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'স্টক সংখ্যা' : 'Stock Qty'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draftProduct.stock}
                            onChange={(e) =>
                              setDraftProduct({ ...draftProduct, stock: Number(e.target.value) || 0 })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'বিক্রয় মূল্য (৳)' : 'Sale Price (BDT)'}
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draftProduct.price}
                            onChange={(e) =>
                              setDraftProduct({ ...draftProduct, price: Number(e.target.value) || 0 })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'পূর্বের মূল্য (ঐচ্ছিক)' : 'Old Price (Optional)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draftProduct.oldPrice ?? ''}
                            onChange={(e) =>
                              setDraftProduct({
                                ...draftProduct,
                                oldPrice: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          {bn ? 'ভ্যারিয়েন্ট / সাইজ (কমা দিয়ে)' : 'Variants / Sizes (comma separated)'}
                        </label>
                        <input
                          type="text"
                          value={variantsText}
                          onChange={(e) => setVariantsText(e.target.value)}
                          placeholder="M, L, XL or Black, Orange"
                          className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
                        />
                      </div>

                      {/* Two Separate Photo Sections: Cover Photo + Real Photos Gallery */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* 1. Cover Photo */}
                        <div className="p-3.5 rounded-xl bg-white border border-zinc-200 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-zinc-900">
                                {bn ? '১. কভার ফটো (বাইরে দেখাবে)' : '1. Cover Photo (Shown Outside)'}
                              </div>
                              <p className="text-[11px] text-zinc-500">
                                {bn
                                  ? 'দোকানের কার্ডে প্রোডাক্টের মূল ছবি হিসেবে দেখাবে।'
                                  : 'Main image shown on the storefront product card.'}
                              </p>
                            </div>
                            {draftProduct.image && (
                              <button
                                type="button"
                                onClick={() => setDraftProduct({ ...draftProduct, image: '' })}
                                className="text-[11px] font-medium text-red-600 hover:underline cursor-pointer"
                              >
                                {bn ? 'মুছুন' : 'Clear'}
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="w-20 h-16 rounded-lg overflow-hidden border border-zinc-200 bg-stone-50 shrink-0">
                              <ProductArtwork
                                image={draftProduct.image}
                                alt={draftProduct.nameEn || 'Cover preview'}
                                category={draftProduct.category}
                                compact
                              />
                            </div>
                            <div className="flex-1 space-y-2 min-w-0">
                              <input
                                type="text"
                                value={draftProduct.image}
                                onChange={(e) =>
                                  setDraftProduct({ ...draftProduct, image: e.target.value })
                                }
                                placeholder={bn ? 'কভার ছবির লিংক বা আপলোড...' : 'Cover image URL or upload...'}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs"
                              />
                              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-xs font-semibold text-orange-700 cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>
                                  {uploadingPhotos
                                    ? bn
                                      ? 'প্রসেস হচ্ছে...'
                                      : 'Processing...'
                                    : bn
                                    ? 'কভার ফটো আপলোড'
                                    : 'Upload Cover'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleCoverImageUpload}
                                  className="hidden"
                                />
                              </label>
                            </div>
                          </div>
                        </div>

                        {/* 2. Additional Real Photos Gallery */}
                        <div className="p-3.5 rounded-xl bg-white border border-zinc-200 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-zinc-900">
                                {bn
                                  ? `২. আসল ফটো গ্যালারি (${(draftProduct.gallery || []).length}টি)`
                                  : `2. Real Photos Gallery (${(draftProduct.gallery || []).length})`}
                              </div>
                              <p className="text-[11px] text-zinc-500">
                                {bn
                                  ? 'প্রোডাক্টের ভিতরে ঢুকলে কভারসহ এই সব ফটো দেখা যাবে।'
                                  : 'Shown inside the product details popup alongside cover.'}
                              </p>
                            </div>
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer shrink-0">
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>{bn ? 'একাধিক ফটো যোগ' : 'Add Real Photos'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleGalleryUpload}
                                className="hidden"
                              />
                            </label>
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={galleryUrlInput}
                              onChange={(e) => setGalleryUrlInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddGalleryUrl();
                                }
                              }}
                              placeholder={
                                bn ? 'আসল ছবির লিংক দিয়ে যোগ চাপুন...' : 'Paste real photo URL & click Add...'
                              }
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs"
                            />
                            <button
                              type="button"
                              onClick={handleAddGalleryUrl}
                              className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-stone-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-700 cursor-pointer shrink-0"
                            >
                              {bn ? 'যোগ' : 'Add'}
                            </button>
                          </div>

                          {(draftProduct.gallery || []).length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {(draftProduct.gallery || []).map((photoSrc, idx) => (
                                <div
                                  key={`${idx}-${photoSrc.slice(0, 20)}`}
                                  className="relative w-14 h-14 rounded-lg overflow-hidden border border-zinc-200 bg-stone-50 group"
                                >
                                  <ProductArtwork
                                    image={photoSrc}
                                    alt={`Real photo ${idx + 1}`}
                                    category={draftProduct.category}
                                    compact
                                  />
                                  <span className="absolute bottom-0 left-0 px-1 py-0.5 bg-zinc-950/70 text-white text-[9px] font-semibold leading-none">
                                    #{idx + 1}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveGalleryPhoto(idx)}
                                    aria-label={`Remove photo ${idx + 1}`}
                                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                                  >
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'বিবরণ (বাংলা)' : 'Description (Bengali)'}
                          </label>
                          <textarea
                            rows={2}
                            value={draftProduct.descriptionBn}
                            onChange={(e) =>
                              setDraftProduct({ ...draftProduct, descriptionBn: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {bn ? 'বিবরণ (English)' : 'Description (English)'}
                          </label>
                          <textarea
                            rows={2}
                            value={draftProduct.descriptionEn}
                            onChange={(e) =>
                              setDraftProduct({ ...draftProduct, descriptionEn: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-zinc-700">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftProduct.featured}
                              onChange={(e) =>
                                setDraftProduct({ ...draftProduct, featured: e.target.checked })
                              }
                              className="accent-orange-600"
                            />
                            <span>{bn ? 'ফিচার্ড পণ্য' : 'Featured'}</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftProduct.newArrival}
                              onChange={(e) =>
                                setDraftProduct({ ...draftProduct, newArrival: e.target.checked })
                              }
                              className="accent-orange-600"
                            />
                            <span>{bn ? 'নতুন কালেকশন' : 'New Arrival'}</span>
                          </label>
                        </div>

                        {productFormError && (
                          <p className="text-xs font-medium text-red-600">{productFormError}</p>
                        )}

                        <button
                          type="submit"
                          disabled={uploadingPhotos}
                          className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-orange-300 text-white text-xs font-semibold cursor-pointer"
                        >
                          {bn ? 'সেভ করুন' : 'Save Product'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Product List */}
                  <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-2xl overflow-hidden">
                    {products.map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 bg-white flex items-center justify-between gap-3 hover:bg-stone-50/70"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-14 h-12 rounded-lg overflow-hidden border border-zinc-200 shrink-0 bg-stone-50">
                            <ProductArtwork
                              image={p.image}
                              alt={p.nameEn}
                              category={p.category}
                              compact
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-zinc-900 truncate">
                              {bn ? p.nameBn : p.nameEn}
                            </div>
                            <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums mt-0.5">
                              <span>{p.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-zinc-900">{formatBDT(p.price)}</span>
                              {p.oldPrice && p.oldPrice > p.price && (
                                <span className="line-through text-zinc-400">{formatBDT(p.oldPrice)}</span>
                              )}
                              <span aria-hidden="true">·</span>
                              <span>{bn ? `স্টক: ${p.stock}` : `Stock: ${p.stock}`}</span>
                              {(p.gallery?.length || 0) > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-orange-600 font-medium">
                                    {bn ? `+${p.gallery!.length} আসল ফটো` : `+${p.gallery!.length} real photos`}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                          >
                            {bn ? 'এডিট' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            aria-label={`Delete ${p.nameEn}`}
                            className="p-1.5 rounded-lg border border-zinc-200 text-zinc-400 hover:text-red-600 hover:border-red-200 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: STORE & WHATSAPP */}
              {activeTab === 'settings' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-zinc-900">
                      {bn ? 'দোকানের তথ্য ও WhatsApp নম্বর' : 'Store Identity & WhatsApp Settings'}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {bn
                        ? 'এখানে পরিবর্তন করলে সাথে সাথে পুরো ওয়েবসাইটে আপডেট হয়ে যাবে।'
                        : 'Updates apply immediately across your live storefront.'}
                    </p>
                  </div>

                  {/* Store Logo Upload / URL (Displayed in front of Shop Name) */}
                  <div className="p-4 rounded-2xl bg-stone-50 border border-zinc-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-zinc-900">
                          {bn ? 'শপের লোগো (নামের সামনে/পাশে দেখাবে)' : 'Store Logo (Shown Next to Shop Name)'}
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {bn
                            ? 'লোগো আপলোড বা লিংক দিলে হেডার ও ফুটারে আপনার দোকানের নামের ঠিক সামনে দেখাবে।'
                            : 'Appears right in front of your store name in the header and footer.'}
                        </p>
                      </div>
                      {config.logoUrl?.trim() && (
                        <button
                          type="button"
                          onClick={() => onUpdateConfig({ ...config, logoUrl: '' })}
                          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          {bn ? 'লোগো মুছুন' : 'Remove Logo'}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white border border-zinc-200 shrink-0">
                        {config.logoUrl?.trim() ? (
                          <img
                            src={config.logoUrl}
                            alt="Logo preview"
                            className="w-8 h-8 rounded-lg object-contain bg-stone-50"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}
                        <span className="font-display text-sm font-extrabold text-zinc-900 whitespace-nowrap">
                          {bn ? config.storeNameBn : config.storeNameEn}
                        </span>
                      </div>

                      <div className="flex-1 flex gap-2">
                        <input
                          type="text"
                          value={config.logoUrl ?? ''}
                          onChange={(e) => onUpdateConfig({ ...config, logoUrl: e.target.value })}
                          placeholder={bn ? 'লোগো ছবির লিংক বা আপলোড...' : 'Logo image URL or upload...'}
                          className="flex-1 px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{bn ? 'লোগো আপলোড' : 'Upload Logo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'দোকানের নাম (English)' : 'Store Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={config.storeNameEn}
                        onChange={(e) => onUpdateConfig({ ...config, storeNameEn: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'দোকানের নাম (বাংলা)' : 'Store Name (Bengali)'}
                      </label>
                      <input
                        type="text"
                        value={config.storeNameBn}
                        onChange={(e) => onUpdateConfig({ ...config, storeNameBn: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn
                          ? 'WhatsApp নম্বর (দেশের কোডসহ, যেমন: 88017XXXXXXXX)'
                          : 'WhatsApp Number (with country code, e.g. 88017XXXXXXXX)'}
                      </label>
                      <input
                        type="text"
                        value={config.whatsappNumber}
                        onChange={(e) =>
                          onUpdateConfig({ ...config, whatsappNumber: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'পরবর্তী অটো অর্ডার নম্বর (১০০১ থেকে শুরু)' : 'Next Auto Order Number (Starts at 1001)'}
                      </label>
                      <input
                        type="number"
                        min={1001}
                        value={Math.max(1001, config.nextOrderNumber ?? 1001)}
                        onChange={(e) =>
                          onUpdateConfig({
                            ...config,
                            nextOrderNumber: Math.max(1001, Number(e.target.value) || 1001),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  {/* bKash & Nagad Moderator Fields */}
                  <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-3">
                    <div>
                      <div className="text-xs font-bold text-zinc-900">
                        {bn ? 'বিকাশ ও নগদ পেমেন্ট নম্বর (bKash & Nagad)' : 'bKash & Nagad Mobile Banking Numbers'}
                      </div>
                      <p className="text-[11px] text-zinc-600 mt-0.5">
                        {bn
                          ? 'এখানে নম্বর সেট করলে কাস্টমার চেকআউটে বিকাশ/নগদ নম্বর দেখতে ও সিলেক্ট করতে পারবেন। খালি রাখলে হাইড থাকবে।'
                          : 'Customers can view and choose bKash/Nagad at WhatsApp checkout when set here. Leave blank to hide.'}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          {bn ? 'বিকাশ নম্বর (bKash)' : 'bKash Number'}
                        </label>
                        <input
                          type="text"
                          value={config.bkashNumber ?? ''}
                          onChange={(e) =>
                            onUpdateConfig({ ...config, bkashNumber: e.target.value })
                          }
                          placeholder="017XXXXXXXX"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          {bn ? 'নগদ নম্বর (Nagad)' : 'Nagad Number'}
                        </label>
                        <input
                          type="text"
                          value={config.nagadNumber ?? ''}
                          onChange={(e) =>
                            onUpdateConfig({ ...config, nagadNumber: e.target.value })
                          }
                          placeholder="018XXXXXXXX"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'ঢাকার ভেতরে ডেলিভারি চার্জ (৳)' : 'Inside Dhaka Delivery Fee (BDT)'}
                      </label>
                      <input
                        type="number"
                        value={config.deliveryDhaka}
                        onChange={(e) =>
                          onUpdateConfig({ ...config, deliveryDhaka: Number(e.target.value) || 0 })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'ঢাকার বাইরে ডেলিভারি চার্জ (৳)' : 'Outside Dhaka Delivery Fee (BDT)'}
                      </label>
                      <input
                        type="number"
                        value={config.deliveryOutside}
                        onChange={(e) =>
                          onUpdateConfig({
                            ...config,
                            deliveryOutside: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'হিরো শিরোনাম (বাংলা)' : 'Hero Headline (Bengali)'}
                      </label>
                      <textarea
                        rows={2}
                        value={config.heroTitleBn}
                        onChange={(e) => onUpdateConfig({ ...config, heroTitleBn: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'হিরো শিরোনাম (English)' : 'Hero Headline (English)'}
                      </label>
                      <textarea
                        rows={2}
                        value={config.heroTitleEn}
                        onChange={(e) => onUpdateConfig({ ...config, heroTitleEn: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: 3D CAT MASCOT */}
              {activeTab === 'mascot' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-zinc-900">
                      {bn ? 'থ্রিডি কার্টুন বিড়াল নিয়ন্ত্রণ' : '3D Roaming Cat Controls'}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {bn
                        ? 'বিড়ালের নাম, গায়ের রঙ, ঘোরাঘুরির গতি এবং গায়ে চাপ দিলে মাথার ওপরে কী বলবে তা সেট করুন।'
                        : 'Customize the 3D cat name, fur color, roaming speed, and click speech bubbles.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'বিড়ালের নাম (বাংলা)' : 'Cat Name (Bengali)'}
                      </label>
                      <input
                        type="text"
                        value={mascotSettings.nameBn}
                        onChange={(e) =>
                          onUpdateMascot({ ...mascotSettings, nameBn: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'বিড়ালের নাম (English)' : 'Cat Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={mascotSettings.nameEn}
                        onChange={(e) =>
                          onUpdateMascot({ ...mascotSettings, nameEn: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'বিড়ালের গায়ের রঙ' : 'Cat Fur Color'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={mascotSettings.outfitColor}
                          onChange={(e) =>
                            onUpdateMascot({ ...mascotSettings, outfitColor: e.target.value })
                          }
                          className="w-10 h-9 rounded-lg border border-zinc-200 cursor-pointer"
                        />
                        <span className="text-xs font-mono text-zinc-600">
                          {mascotSettings.outfitColor}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-stone-50 border border-zinc-200 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <div className="flex justify-between text-xs font-semibold text-zinc-700 mb-1.5">
                        <span>{bn ? 'হাঁটা ও দৌড়ানোর গতি' : 'Walk & Dash Speed'}</span>
                        <span className="tabular-nums">{mascotSettings.speedMultiplier.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0.6}
                        max={1.8}
                        step={0.1}
                        value={mascotSettings.speedMultiplier}
                        onChange={(e) =>
                          onUpdateMascot({
                            ...mascotSettings,
                            speedMultiplier: Number(e.target.value),
                          })
                        }
                        className="w-full accent-orange-600"
                      />
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mascotSettings.autoRoam}
                        onChange={(e) =>
                          onUpdateMascot({ ...mascotSettings, autoRoam: e.target.checked })
                        }
                        className="accent-orange-600"
                      />
                      <span>{bn ? 'পুরো স্ক্রিনে নিজে থেকেই ঘুরে বেড়াবে' : 'Auto Roam Across Screen'}</span>
                    </label>
                  </div>

                  {/* Speech Lines Editor */}
                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-zinc-700">
                      {bn ? 'বিড়ালের গায়ে চাপ দিলে যে কথাগুলো উঠবে:' : 'Cat Speech Lines (shown when clicked):'}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newSpeechBn}
                        onChange={(e) => setNewSpeechBn(e.target.value)}
                        placeholder={bn ? 'নতুন বাংলা ডায়ালগ লিখুন...' : 'New Bengali line...'}
                        className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newSpeechEn}
                          onChange={(e) => setNewSpeechEn(e.target.value)}
                          placeholder={bn ? 'English ডায়ালগ...' : 'New English line...'}
                          className="flex-1 px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                        />
                        <button
                          type="button"
                          onClick={handleAddSpeech}
                          className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          {bn ? 'যোগ' : 'Add'}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {mascotSettings.speechLinesBn.map((lineBn, idx) => (
                        <div
                          key={`${idx}-${lineBn.slice(0, 10)}`}
                          className="p-3 rounded-xl border border-zinc-200 bg-white flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-medium text-zinc-900 truncate">{lineBn}</div>
                            <div className="text-zinc-500 truncate">
                              {mascotSettings.speechLinesEn[idx] || ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveSpeech(idx)}
                            className="text-zinc-400 hover:text-red-600 shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: ORDERS & SECURITY */}
              {activeTab === 'orders' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-zinc-900">
                        {bn ? 'সাম্প্রতিক WhatsApp অর্ডার ও ব্যাকআপ' : 'Recent WhatsApp Orders & Security'}
                      </h3>
                      <p className="text-xs text-zinc-500">
                        {bn
                          ? 'এই ব্রাউজারে তৈরি হওয়া সব অর্ডারের হিসাব ও নিরাপত্তা সেটিংস।'
                          : 'Browser-saved WhatsApp checkout inquiries, backup export, and owner PIN.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href="/all-website-code.txt"
                        download="BongoCart-All-Code.txt"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-orange-200 bg-orange-50 text-xs font-semibold text-orange-700 hover:bg-orange-100 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{bn ? 'সব কোড ডাউনলোড (.txt)' : 'Download All Code (.txt)'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleExportBackup}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{bn ? 'ব্যাকআপ ডাউনলোড' : 'Export JSON'}</span>
                      </button>
                      {onImportBackup && (
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{bn ? 'ব্যাকআপ রিস্টোর' : 'Import JSON'}</span>
                          <input
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                try {
                                  const parsed = JSON.parse(String(reader.result || '{}'));
                                  if (parsed && typeof parsed === 'object') {
                                    onImportBackup(parsed);
                                    notifySaved(bn ? 'ব্যাকআপ রিস্টোর হয়েছে' : 'Backup restored');
                                  }
                                } catch {
                                  notifySaved(bn ? 'সঠিক JSON ফাইল নয়' : 'Invalid backup file');
                                }
                              };
                              reader.readAsText(file);
                            }}
                          />
                        </label>
                      )}
                      {orders.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearOrders}
                          className="px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          {bn ? 'তালিকা মুছুন' : 'Clear Orders'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Change Admin PIN */}
                  <form
                    onSubmit={handlePinUpdate}
                    className="p-4 rounded-2xl bg-stone-50 border border-zinc-200 flex flex-wrap items-end gap-3"
                  >
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {bn ? 'নতুন অ্যাডমিন পিন সেট করুন (কমপক্ষে ৪ সংখ্যা)' : 'Change Owner PIN (min 4 characters)'}
                      </label>
                      <input
                        type="password"
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value)}
                        placeholder="••••"
                        className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-mono"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      {bn ? 'পিন পরিবর্তন করুন' : 'Update PIN'}
                    </button>
                  </form>

                  {/* Orders Table */}
                  {orders.length === 0 ? (
                    <div className="p-8 rounded-2xl border border-dashed border-zinc-200 text-center text-sm text-zinc-500">
                      {bn
                        ? 'এখনো কোনো অর্ডার লগ হয়নি। কাস্টমার WhatsApp চেকআউট করলে এখানে দেখা যাবে।'
                        : 'No orders recorded yet. Orders submitted via WhatsApp checkout will appear here.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orders.map((o) => {
                        const payBadge =
                          o.paymentMethod === 'bkash'
                            ? 'bKash'
                            : o.paymentMethod === 'nagad'
                            ? 'Nagad'
                            : 'COD';
                        return (
                          <div
                            key={o.id}
                            className="p-4 rounded-2xl border border-zinc-200 bg-white space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-sm font-bold text-zinc-900 flex flex-wrap items-center gap-2">
                                <span className="font-mono text-orange-600">
                                  {o.id.startsWith('#') || o.id.startsWith('BC-') ? o.id : `#${o.id}`}
                                </span>
                                <span>·</span>
                                <span>{o.customerName}</span>
                                <span className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[11px] font-semibold text-orange-700">
                                  {payBadge} · {bn ? 'অগ্রিম ডেলিভারি' : 'Adv.'} {formatBDT(o.deliveryFee)}
                                </span>
                                {o.senderNumber && (
                                  <span className="px-2 py-0.5 rounded-md bg-stone-100 border border-zinc-200 text-[11px] font-mono font-semibold text-zinc-800">
                                    {bn ? 'সেন্ডার:' : 'From:'} {o.senderNumber}
                                  </span>
                                )}
                                {o.trxId && (
                                  <span className="px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 text-[11px] font-mono font-semibold text-zinc-800">
                                    TrxID: {o.trxId}
                                  </span>
                                )}
                              </div>
                              <div className="text-sm font-bold text-zinc-900 tabular-nums">
                                {formatBDT(o.total)}
                              </div>
                            </div>
                            <div className="text-xs text-zinc-500">
                              {o.customerPhone} · {o.district} · {o.address}
                              {o.createdAt && (
                                <> · {new Date(o.createdAt).toLocaleString(bn ? 'bn-BD' : 'en-US')}</>
                              )}
                            </div>
                            <div className="text-xs text-zinc-700 pt-1">
                              {o.items
                                .map((it) => `${bn ? it.nameBn : it.nameEn} (${it.variant}) × ${it.quantity}`)
                                .join(' , ')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
