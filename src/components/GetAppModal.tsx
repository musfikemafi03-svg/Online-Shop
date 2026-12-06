import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { Language, Product, StoreConfig } from '../types';

interface GetAppModalProps {
  open: boolean;
  language: Language;
  config: StoreConfig;
  products: Product[];
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallPWA: () => Promise<boolean>;
  onClose: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPortableOfflineHtml(config: StoreConfig, products: Product[]): string {
  const safeStore = escapeHtml(config.storeNameEn);
  const safeWa = config.whatsappNumber.replace(/[^\d]/g, '');
  const cardsHtml = products
    .map(
      (p) => `
      <div class="card">
        <div class="cat">${escapeHtml(p.category)}</div>
        <h3>${escapeHtml(p.nameBn)} / ${escapeHtml(p.nameEn)}</h3>
        <p>${escapeHtml(p.descriptionBn)}</p>
        <div class="row">
          <strong>৳${p.price.toLocaleString('en-IN')}</strong>
          <a class="btn" href="https://wa.me/${safeWa}?text=${encodeURIComponent(
        `Order: ${p.nameEn} (৳${p.price})`
      )}" target="_blank" rel="noopener noreferrer">WhatsApp Order</a>
        </div>
      </div>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeStore} — Mobile Store</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;margin:0;background:#fafaf9;color:#18181b}
    header{background:#ea580c;color:#fff;padding:16px 20px;font-weight:700;font-size:18px}
    main{max-width:720px;margin:0 auto;padding:16px;display:grid;gap:14px}
    .card{background:#fff;border:1px solid #e4e4e7;border-radius:14px;padding:16px}
    .cat{font-size:11px;font-weight:700;color:#ea580c;text-transform:uppercase}
    h3{margin:6px 0;font-size:16px}
    p{margin:0 0 12px;font-size:13px;color:#52525b;line-height:1.5}
    .row{display:flex;align-items:center;justify-content:space-between}
    .btn{background:#ea580c;color:#fff;text-decoration:none;padding:8px 14px;border-radius:10px;font-size:13px;font-weight:600}
  </style>
</head>
<body>
  <header>${safeStore} · WhatsApp Mobile Store</header>
  <main>${cardsHtml}</main>
</body>
</html>`;
}

export const GetAppModal: React.FC<GetAppModalProps> = ({
  open,
  language,
  config,
  products,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallPWA,
  onClose,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  if (!open) return null;

  const bn = language === 'bn';
  const liveUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleInstallClick = async () => {
    const ok = await onInstallPWA();
    if (ok) setInstallSuccess(true);
  };

  const handleDownloadPortableHtml = () => {
    const html = buildPortableOfflineHtml(config, products);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.storeNameEn.toLowerCase().replace(/\s+/g, '-')}-mobile-app.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60"
      role="dialog"
      aria-modal="true"
      aria-label="গেট অ্যাপ"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 bg-stone-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                {bn ? 'গেট অ্যাপ (মোবাইল অ্যাপ)' : 'Get App (Mobile Install & APK)'}
              </h2>
              <p className="text-xs text-zinc-500">
                {bn
                  ? 'ফোনে অ্যাপ হিসেবে ইনস্টল করুন অথবা Android APK তৈরি করুন'
                  : 'Install directly on Android/iOS or package an Android APK'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Get App dialog"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Option 1: Direct Install (Android WebAPK / PWA) */}
          <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 space-y-3">
            <div className="text-sm font-bold text-zinc-900">
              {bn
                ? '১. এক ক্লিকে ফোনে অ্যাপ ইনস্টল করুন (Android WebAPK)'
                : '1. Install Directly on Phone (Android WebAPK / PWA)'}
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              {bn
                ? 'Chrome ব্রাউজার থেকে এই অ্যাপটি ইনস্টল করলে আপনার ফোনের হোম স্ক্রিনে আসল অ্যাপের মতো আইকন তৈরি হবে এবং অফলাইনেও চলবে।'
                : 'Installing via Chrome creates a real standalone Android WebAPK app icon on your phone with offline support.'}
            </p>

            {isInstalled || installSuccess ? (
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-orange-200 text-xs font-semibold text-orange-700">
                <Check className="w-4 h-4" />
                <span>
                  {bn ? 'অ্যাপটি ইতিমধ্যেই ইনস্টল করা আছে!' : 'App is installed in standalone mode!'}
                </span>
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={handleInstallClick}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{bn ? 'ফোনে এখনই ইনস্টল করুন' : 'Install App on Phone'}</span>
              </button>
            ) : isIOS ? (
              <div className="p-3 rounded-xl bg-white border border-orange-200 text-xs text-zinc-700 space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-orange-700">
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{bn ? 'iPhone / iPad Safari নির্দেশিকা:' : 'iPhone / iPad Safari Guide:'}</span>
                </div>
                <div>
                  {bn
                    ? '১. নিচের Share বাটনে চাপ দিন -> ২. "Add to Home Screen" সিলেক্ট করুন।'
                    : '1. Tap Safari Share button -> 2. Tap "Add to Home Screen".'}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-white border border-orange-200 text-xs text-zinc-700">
                {bn
                  ? 'Android Chrome মেনু (⋮) থেকে "Install app" অথবা "Add to Home screen" চাপুন।'
                  : 'Open Chrome menu (⋮) and tap "Install app" or "Add to Home screen".'}
              </div>
            )}
          </div>

          {/* Option 2: Real Android APK Builder + Portable File */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-zinc-200 space-y-3">
            <div className="text-sm font-bold text-zinc-900">
              {bn
                ? '২. Android APK ফাইল ডাউনলোড ও অফলাইন মোবাইল প্যাকেজ'
                : '2. Android APK Package & Portable Offline App'}
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              {bn
                ? 'সাইন করা আসল Android (.apk) ফাইল তৈরি করতে আপনার লাইভ সাইট লিংকটি PWABuilder-এ দিন অথবা ফোনে সরাসরি চালানোর জন্য পোর্টেবল অ্যাপ ফাইল ডাউনলোড করুন:'
                : 'Compile a signed Android (.apk) installer from your live store URL via PWABuilder, or download a portable offline HTML app file for any phone:'}
            </p>

            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={liveUrl}
                className="flex-1 px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-mono text-zinc-700"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-semibold text-zinc-800 shrink-0 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-orange-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? (bn ? 'কপি হয়েছে' : 'Copied') : bn ? 'লিংক কপি' : 'Copy URL'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href={`https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(liveUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
              >
                <span>{bn ? 'APK তৈরি করুন (PWABuilder)' : 'Build .APK (PWABuilder)'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handleDownloadPortableHtml}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-200 bg-white hover:border-orange-400 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-orange-600" />
                <span>{bn ? 'অফলাইন মোবাইল ফাইল' : 'Offline Mobile HTML'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
