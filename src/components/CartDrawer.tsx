import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { BD_DISTRICTS, COPY, formatBDT } from '../data/initialStoreData';
import { CartItem, Language, OrderRecord, Product, StoreConfig } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface CartDrawerProps {
  open: boolean;
  language: Language;
  cart: CartItem[];
  products: Product[];
  config: StoreConfig;
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onClearCart: () => void;
  onOrderLogged: (order: OrderRecord, nextOrderNumber: number) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  language,
  cart,
  products,
  config,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderLogged,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<'dhaka' | 'outside'>('dhaka');
  const [advanceMethod, setAdvanceMethod] = useState<'bkash' | 'nagad'>(() =>
    config.bkashNumber?.trim() ? 'bkash' : 'nagad'
  );
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [copiedNum, setCopiedNum] = useState(false);
  const [formError, setFormError] = useState('');
  const [readyOrder, setReadyOrder] = useState<{
    orderId: string;
    messageText: string;
    waUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const t = COPY[language];
  const hasBkash = Boolean(config.bkashNumber?.trim());
  const hasNagad = Boolean(config.nagadNumber?.trim());
  const activeAdvanceMethod: 'bkash' | 'nagad' =
    advanceMethod === 'bkash' && !hasBkash && hasNagad
      ? 'nagad'
      : advanceMethod === 'nagad' && !hasNagad && hasBkash
      ? 'bkash'
      : advanceMethod;

  const detailedItems = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return { ...item, product };
      })
      .filter((x): x is CartItem & { product: Product } => x !== null);
  }, [cart, products]);

  const subtotal = detailedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const rawDelivery = deliveryZone === 'dhaka' ? config.deliveryDhaka : config.deliveryOutside;
  const deliveryFee = detailedItems.length === 0 ? 0 : rawDelivery;
  const grandTotal = subtotal + deliveryFee;

  if (!open) return null;

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    setDeliveryZone(nextDistrict === 'Dhaka' ? 'dhaka' : 'outside');
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (detailedItems.length === 0) return;

    if (!customerName.trim() || !customerPhone.trim() || !address.trim()) {
      setFormError(
        language === 'bn'
          ? 'অনুগ্রহ করে আপনার নাম, মোবাইল নম্বর এবং সম্পূর্ণ ঠিকানা লিখুন।'
          : 'Please enter your full name, mobile number, and delivery address.'
      );
      return;
    }

    if ((hasBkash || hasNagad) && deliveryFee > 0 && (!senderNumber.trim() || !trxId.trim())) {
      setFormError(
        language === 'bn'
          ? `অর্ডার গ্রহণ করার জন্য প্রথমে ${formatBDT(
              deliveryFee
            )} ডেলিভারি চার্জ পাঠিয়ে যে নম্বর থেকে টাকা পাঠিয়েছেন সেই নম্বর এবং সম্পূর্ণ TrxID দিন।`
          : `Please send the ${formatBDT(
              deliveryFee
            )} advance delivery charge first and enter both the sender number and full TrxID.`
      );
      return;
    }

    setFormError('');
    const currentOrderNum = Math.max(1001, config.nextOrderNumber ?? 1001);
    const orderId = String(currentOrderNum);
    const displayOrderRef = `#${orderId}`;
    const storeName = language === 'bn' ? config.storeNameBn : config.storeNameEn;

    const activePayNumber =
      activeAdvanceMethod === 'bkash' ? config.bkashNumber?.trim() : config.nagadNumber?.trim();
    const advanceLabel =
      hasBkash || hasNagad
        ? activeAdvanceMethod === 'bkash'
          ? `bKash (${activePayNumber})`
          : `Nagad (${activePayNumber})`
        : 'Pay Seller Before Order Acceptance';

    const lines = [
      `*${storeName} — New Order (${displayOrderRef})*`,
      `------------------------`,
      ...detailedItems.map((item, idx) => {
        const name = language === 'bn' ? item.product.nameBn : item.product.nameEn;
        return `${idx + 1}. ${name} (${item.variant}) × ${item.quantity} = ${formatBDT(
          item.product.price * item.quantity
        )}`;
      }),
      `------------------------`,
      `Products Subtotal: ${formatBDT(subtotal)}`,
      `Delivery (${deliveryZone === 'dhaka' ? 'Inside Dhaka' : district}): ${formatBDT(deliveryFee)}`,
      `*1. Advance Delivery Charge (Pay First): ${formatBDT(deliveryFee)}* (${advanceLabel})`,
      ...(senderNumber.trim() ? [`Sender Number: ${senderNumber.trim()}`] : []),
      ...(trxId.trim() ? [`Full TrxID: ${trxId.trim()}`] : []),
      `*2. Remaining Cash on Delivery (COD): ${formatBDT(subtotal)}*`,
      `Total Order Value: ${formatBDT(grandTotal)}`,
      ``,
      `*Customer Details:*`,
      `Name: ${customerName.trim()}`,
      `Phone: ${customerPhone.trim()}`,
      `District: ${district}`,
      `Address: ${address.trim()}`,
      ...(note.trim() ? [`Note: ${note.trim()}`] : []),
    ];

    const messageText = lines.join('\n');
    const cleanNumber = config.whatsappNumber.replace(/[^\d]/g, '');
    const waUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(messageText)}`;

    const record: OrderRecord = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      district,
      address: address.trim(),
      deliveryZone,
      paymentMethod: hasBkash || hasNagad ? activeAdvanceMethod : 'cod',
      senderNumber: senderNumber.trim() || undefined,
      trxId: trxId.trim() || undefined,
      items: detailedItems.map((item) => ({
        nameEn: item.product.nameEn,
        nameBn: item.product.nameBn,
        variant: item.variant,
        quantity: item.quantity,
        unitPrice: item.product.price,
      })),
      subtotal,
      deliveryFee,
      total: grandTotal,
      note: note.trim() || undefined,
    };

    onOrderLogged(record, currentOrderNum + 1);
    setReadyOrder({ orderId: displayOrderRef, messageText, waUrl });
  };

  const handleCopy = async () => {
    if (!readyOrder) return;
    try {
      await navigator.clipboard.writeText(readyOrder.messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleStartFresh = () => {
    setReadyOrder(null);
    setSenderNumber('');
    setTrxId('');
    onClearCart();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50"
      role="dialog"
      aria-modal="true"
      aria-label={t.yourBag}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col border-l border-zinc-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-orange-600" />
            <h2 className="text-lg font-bold text-zinc-900">{t.yourBag}</h2>
            <span className="text-xs text-zinc-500 tabular-nums">
              ({detailedItems.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {readyOrder ? (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-orange-50 border border-orange-200">
                <div className="flex items-center gap-2 text-orange-700 font-bold text-base">
                  <Check className="w-5 h-5" />
                  <span>{t.orderReadyTitle}</span>
                </div>
                <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">{t.orderReadyDesc}</p>
                <div className="mt-3 text-xs font-mono text-zinc-700">
                  Order Ref: <span className="font-semibold">{readyOrder.orderId}</span>
                </div>
              </div>

              <pre className="p-4 rounded-xl bg-stone-50 border border-zinc-200 text-xs font-mono text-zinc-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {readyOrder.messageText}
              </pre>

              <div className="flex flex-col gap-2.5">
                <a
                  href={readyOrder.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.openWhatsappNow}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-sm font-semibold transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-orange-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? t.copiedOrder : t.copyOrderBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleStartFresh}
                  className="w-full py-2.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  {language === 'bn' ? 'কার্ট খালি করে দোকানে ফিরুন' : 'Clear bag & return to store'}
                </button>
              </div>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-zinc-900">{t.emptyBagTitle}</h3>
              <p className="text-sm text-zinc-500 max-w-xs mx-auto">{t.emptyBagDesc}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {t.browseStore}
              </button>
            </div>
          ) : (
            <>
              {/* Advance Delivery Notice */}
              <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 text-xs text-zinc-800 leading-relaxed">
                <span className="font-bold text-orange-700">
                  {language === 'bn' ? 'অর্ডার নিয়ম: ' : 'Order Policy: '}
                </span>
                {t.advanceNotice}
              </div>

              {/* Cart Items */}
              <div className="divide-y divide-zinc-100">
                {detailedItems.map((item) => {
                  const title = language === 'bn' ? item.product.nameBn : item.product.nameEn;
                  return (
                    <div
                      key={`${item.productId}-${item.variant}`}
                      className="py-4 flex items-start gap-3.5"
                    >
                      <div className="w-18 h-16 rounded-xl overflow-hidden border border-zinc-200 shrink-0 bg-stone-50">
                        <ProductArtwork
                          image={item.product.image}
                          alt={title}
                          category={item.product.category}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-zinc-900 truncate">{title}</h4>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId, item.variant)}
                            aria-label={`Remove ${title}`}
                            className="text-zinc-400 hover:text-red-600 transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="text-xs text-zinc-500 mt-0.5">{item.variant}</div>

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-stone-50">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.variant, -1)}
                              aria-label="Decrease quantity"
                              className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-950 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.variant, 1)}
                              aria-label="Increase quantity"
                              className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-950 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-zinc-900 tabular-nums">
                            {formatBDT(item.product.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Delivery Zone & Summary */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-zinc-200 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('dhaka')}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      deliveryZone === 'dhaka'
                        ? 'bg-white border-orange-500 text-orange-700'
                        : 'bg-transparent border-zinc-200 text-zinc-600 hover:border-zinc-300'
                    }`}
                  >
                    {t.dhakaZone} · {formatBDT(config.deliveryDhaka)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('outside')}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      deliveryZone === 'outside'
                        ? 'bg-white border-orange-500 text-orange-700'
                        : 'bg-transparent border-zinc-200 text-zinc-600 hover:border-zinc-300'
                    }`}
                  >
                    {t.outsideZone} · {formatBDT(config.deliveryOutside)}
                  </button>
                </div>

                <div className="space-y-1.5 text-sm pt-1 tabular-nums">
                  <div className="flex justify-between text-zinc-600">
                    <span>
                      {language === 'bn' ? '১. অগ্রিম ডেলিভারি চার্জ' : '1. Advance Delivery Charge'}
                    </span>
                    <span className="font-semibold text-orange-600">
                      {formatBDT(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600">
                    <span>
                      {language === 'bn'
                        ? '২. পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারি'
                        : '2. Cash on Delivery (Remaining)'}
                    </span>
                    <span className="font-semibold text-zinc-900">{formatBDT(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-zinc-900 pt-2 border-t border-zinc-200">
                    <span>{t.total}</span>
                    <span>{formatBDT(grandTotal)}</span>
                  </div>
                </div>
              </div>

              {/* Step 1: Advance Delivery Charge via bKash / Nagad -> Step 2: Cash on Delivery */}
              <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-3">
                <div>
                  <div className="text-xs font-bold text-zinc-900">
                    {language === 'bn'
                      ? `সর্বপ্রথম ডেলিভারি চার্জ (${formatBDT(deliveryFee)}) অগ্রিম দিন`
                      : `Step 1: Pay Advance Delivery Charge (${formatBDT(deliveryFee)})`}
                  </div>
                  <p className="text-[11px] text-zinc-600 mt-0.5 leading-relaxed">
                    {language === 'bn'
                      ? `অর্ডারটি গ্রহণ করার আগে প্রথমে ${formatBDT(
                          deliveryFee
                        )} ডেলিভারি চার্জ অগ্রিম পরিশোধ করুন; বাকি ${formatBDT(
                          subtotal
                        )} পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে দেবেন।`
                      : `Your order is accepted only after paying the ${formatBDT(
                          deliveryFee
                        )} delivery charge upfront; pay the remaining ${formatBDT(
                          subtotal
                        )} via Cash on Delivery.`}
                  </p>
                </div>

                {(hasBkash || hasNagad) && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {hasBkash && (
                        <button
                          type="button"
                          onClick={() => setAdvanceMethod('bkash')}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            activeAdvanceMethod === 'bkash'
                              ? 'bg-white border-orange-500 text-orange-700'
                              : 'bg-transparent border-zinc-200 text-zinc-600'
                          }`}
                        >
                          {language === 'bn' ? 'বিকাশ (bKash)' : 'bKash'}
                        </button>
                      )}

                      {hasNagad && (
                        <button
                          type="button"
                          onClick={() => setAdvanceMethod('nagad')}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            activeAdvanceMethod === 'nagad'
                              ? 'bg-white border-orange-500 text-orange-700'
                              : 'bg-transparent border-zinc-200 text-zinc-600'
                          }`}
                        >
                          {language === 'bn' ? 'নগদ (Nagad)' : 'Nagad'}
                        </button>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-orange-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <span className="text-zinc-500">
                            {activeAdvanceMethod === 'bkash'
                              ? language === 'bn'
                                ? 'বিকাশ নম্বর:'
                                : 'bKash Number:'
                              : language === 'bn'
                              ? 'নগদ নম্বর:'
                              : 'Nagad Number:'}
                          </span>{' '}
                          <span className="font-mono font-bold text-zinc-900">
                            {activeAdvanceMethod === 'bkash'
                              ? config.bkashNumber
                              : config.nagadNumber}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const num =
                              (activeAdvanceMethod === 'bkash'
                                ? config.bkashNumber
                                : config.nagadNumber) || '';
                            navigator.clipboard?.writeText(num).catch(() => {});
                            setCopiedNum(true);
                            setTimeout(() => setCopiedNum(false), 1800);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-zinc-200 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                        >
                          {copiedNum
                            ? language === 'bn'
                              ? 'কপি হয়েছে'
                              : 'Copied'
                            : language === 'bn'
                            ? 'কপি'
                            : 'Copy'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-zinc-700">
                            {language === 'bn'
                              ? 'যে নম্বর থেকে টাকা পাঠিয়েছেন (আবশ্যক)'
                              : 'Sender Number (Money Sent From)'}
                          </label>
                          <input
                            type="tel"
                            value={senderNumber}
                            onChange={(e) => {
                              setSenderNumber(e.target.value);
                              if (formError) setFormError('');
                            }}
                            placeholder="01XXXXXXXXX"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 text-xs font-mono focus:outline-none focus:border-orange-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-zinc-700">
                            {language === 'bn'
                              ? 'সম্পূর্ণ TrxID (আবশ্যক)'
                              : 'Full TrxID (Required)'}
                          </label>
                          <input
                            type="text"
                            value={trxId}
                            onChange={(e) => {
                              setTrxId(e.target.value);
                              if (formError) setFormError('');
                            }}
                            placeholder={
                              language === 'bn' ? 'যেমন: BGD7X92K4P' : 'e.g. BGD7X92K4P'
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-200 text-xs font-mono focus:outline-none focus:border-orange-500"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Customer Delivery Form */}
              <form id="whatsapp-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {language === 'bn' ? 'ডেলিভারি ঠিকানা ও তথ্য' : 'Delivery Address & Details'}
                </div>

                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.customerName}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-orange-500"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={t.customerPhone}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-orange-500"
                  />
                  <select
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    aria-label={t.customerDistrict}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:border-orange-500"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.customerAddress}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-orange-500"
                />

                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.customerNote}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-orange-500"
                />

                {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}
              </form>
            </>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {!readyOrder && detailedItems.length > 0 && (
          <div className="px-6 py-4 border-t border-zinc-200 bg-white">
            <button
              type="submit"
              form="whatsapp-checkout-form"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {t.sendOrderBtn} · {formatBDT(grandTotal)}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
