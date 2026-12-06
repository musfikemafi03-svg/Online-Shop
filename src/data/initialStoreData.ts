import { FaqItem, MascotSettings, Product, StoreConfig } from '../types';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_store_showcase_1796525099206.jpg';

export const INITIAL_STORE_CONFIG: StoreConfig = {
  storeNameEn: 'BongoCart',
  storeNameBn: 'বঙ্গকার্ট',
  logoUrl: '',
  taglineEn: 'Curated Gadgets & Everyday Apparel · Bangladesh',
  taglineBn: 'সেরা গ্যাজেট ও আধুনিক পোশাক · বাংলাদেশ',
  heroTitleEn: 'Smart essentials & effortless style, delivered across Bangladesh.',
  heroTitleBn: 'স্মার্ট গ্যাজেট ও স্টাইলিশ পোশাক, পৌঁছে যাবে সারা বাংলাদেশে।',
  heroSubtitleEn:
    'Browse our curated collection, customize your order, and place it directly on WhatsApp with Cash on Delivery.',
  heroSubtitleBn:
    'আমাদের সেরা কালেকশন দেখুন, পছন্দের পণ্য কার্টে যোগ করুন এবং ক্যাশ অন ডেলিভারিতে সরাসরি WhatsApp-এ অর্ডার করুন।',
  announcementEn:
    'Cash on Delivery across 64 districts · Advance delivery charge required before order confirmation',
  announcementBn:
    'সারা দেশের ৬৪ জেলায় ক্যাশ অন ডেলিভারি · অর্ডার কনফার্ম করতে প্রথমে ডেলিভারি চার্জ অগ্রিম প্রযোজ্য',
  whatsappNumber: '8801700000000',
  bkashNumber: '01700000000',
  nagadNumber: '01800000000',
  deliveryDhaka: 70,
  deliveryOutside: 130,
  freeDeliveryThreshold: 0,
  accentColor: '#ea580c',
  adminPin: '1234',
  nextOrderNumber: 1001,
};

export const INITIAL_MASCOT_SETTINGS: MascotSettings = {
  nameEn: 'Mini',
  nameBn: 'মিনি',
  outfitColor: '#ea580c',
  speedMultiplier: 1.0,
  autoRoam: true,
  speechLinesBn: [
    'মিউ! আমি মিনি বিড়াল — আমার গায়ে চাপ দিলেই পুরো স্ক্রিনে দৌড়াব আর কথা বলব!',
    'আপনি পেজ স্ক্রল করলেও আমি আপনার সাথেই থাকব!',
    'ঢাকার ভেতরে মাত্র ২৪–৪৮ ঘণ্টায় ক্যাশ অন ডেলিভারি পাচ্ছেন!',
    'গ্যাজেট ও পোশাক ব্যাগে যোগ করে সহজেই WhatsApp-এ অর্ডার করুন!',
    'অর্ডার কনফার্ম করতে প্রথমে ডেলিভারি চার্জ পাঠান, বাকি টাকা ক্যাশ অন ডেলিভারি!',
  ],
  speechLinesEn: [
    'Meow! I am Mini the Cat — click me to make me dash around the screen!',
    'Scroll anywhere on the store and I will follow right along with you!',
    'Enjoy fast 24–48h Cash on Delivery inside Dhaka!',
    'Add your picks to the bag and send your order straight to WhatsApp!',
    'Pay only the delivery charge first to confirm, and pay the rest Cash on Delivery!',
  ],
};

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    questionEn: 'How do I place an order on BongoCart?',
    questionBn: 'কীভাবে অর্ডার করব?',
    answerEn:
      'Add your desired items to the cart, pay the delivery charge upfront via bKash/Nagad, enter the sender number and full TrxID, fill in your address, and click "Confirm & Send via WhatsApp". Product value is paid Cash on Delivery.',
    answerBn:
      'পছন্দের পণ্য কার্টে যোগ করুন, প্রথমে বিকাশ বা নগদে ডেলিভারি চার্জ পাঠিয়ে কোন নম্বর থেকে টাকা পাঠালেন সেই নম্বর ও সম্পূর্ণ TrxID দিন, তারপর নাম, মোবাইল ও ঠিকানা লিখে "WhatsApp-এ অর্ডার নিশ্চিত করুন" বাটনে চাপ দিন। পণ্যের মূল্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে দেবেন।',
  },
  {
    id: 'faq-2',
    questionEn: 'How long does delivery take across Bangladesh?',
    questionBn: 'ডেলিভারি পেতে কতদিন সময় লাগে?',
    answerEn:
      'Inside Dhaka Metro, orders arrive within 24–48 hours. Outside Dhaka (all 64 districts via Steadfast/Pathao/RedX), delivery takes 2–4 working days.',
    answerBn:
      'ঢাকা সিটির ভেতরে ২৪ থেকে ৪৮ ঘণ্টায় এবং ঢাকার বাইরে সারা দেশের ৬৪ জেলায় ২ থেকে ৪ কর্মদিবসের মধ্যে হোম ডেলিভারি দেওয়া হয়।',
  },
  {
    id: 'faq-3',
    questionEn: 'Do I have to pay the delivery charge in advance?',
    questionBn: 'ক্যাশ অন ডেলিভারিতে কি প্রথমে ডেলিভারি চার্জ দিতে হবে?',
    answerEn:
      'Yes. There is no free delivery on Cash on Delivery orders. You must pay only the delivery charge upfront via bKash or Nagad before your order is accepted; the product price is paid Cash on Delivery.',
    answerBn:
      'হ্যাঁ। ক্যাশ অন ডেলিভারিতে কোনো ফ্রি ডেলিভারি নেই—অর্ডার গ্রহণ করার জন্য সর্বপ্রথম বিকাশ বা নগদে শুধুমাত্র ডেলিভারি চার্জ অগ্রিম দিতে হবে। পণ্যের সম্পূর্ণ মূল্য পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে পরিশোধ করবেন।',
  },
  {
    id: 'faq-4',
    questionEn: 'What is your return or size exchange policy?',
    questionBn: 'পণ্য পরিবর্তন বা রিটার্ন পলিসি কী?',
    answerEn:
      'If a gadget arrives defective or a clothing size does not fit, message us on WhatsApp within 7 days of delivery for a quick replacement.',
    answerBn:
      'ডেলিভারি পাওয়ার ৭ দিনের মধ্যে সাইজ পরিবর্তন বা পণ্যে কোনো ত্রুটি থাকলে সরাসরি আমাদের WhatsApp-এ জানালে দ্রুত রিপ্লেসমেন্ট সুবিধা পাবেন।',
  },
];

export const BD_DISTRICTS = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Gazipur',
  'Narayanganj',
  'Cumilla',
  'Bogura',
  'Cox’s Bazar',
  'Jessore',
];

export const COPY = {
  en: {
    navCatalog: 'Catalog',
    navFeatured: 'Featured',
    navDelivery: 'Delivery & FAQ',
    navMascot: '3D Mascot',
    cart: 'Bag',
    searchPlaceholder: 'Search gadgets, hoodies, shirts...',
    allCategories: 'All',
    gadget: 'Gadget',
    clothing: 'Clothing',
    featuredOnly: 'Featured',
    newArrivals: 'New Arrivals',
    demoBadge: 'Demo Item',
    outOfStock: 'Out of Stock',
    inStock: 'In Stock',
    addToCart: 'Add to Bag',
    added: 'Added',
    viewDetails: 'Quick View',
    orderWhatsapp: 'Order via WhatsApp',
    selectVariant: 'Select Option',
    quantity: 'Quantity',
    description: 'Product Details',
    yourBag: 'Your Shopping Bag',
    emptyBagTitle: 'Your bag is empty',
    emptyBagDesc: 'Add gadgets or clothing from the catalog to build your WhatsApp order.',
    browseStore: 'Browse Catalog',
    subtotal: 'Subtotal',
    deliveryCharge: 'Advance Delivery Charge',
    advanceRuleLabel: 'Advance Delivery + COD',
    total: 'Grand Total',
    dhakaZone: 'Inside Dhaka',
    outsideZone: 'Outside Dhaka',
    customerName: 'Full Name',
    customerPhone: 'Mobile Number (01XXXXXXXXX)',
    customerDistrict: 'District',
    customerAddress: 'Full Delivery Address (House, Road, Area)',
    customerNote: 'Order Note (Optional)',
    sendOrderBtn: 'Confirm & Send via WhatsApp',
    copyOrderBtn: 'Copy Order Text',
    copiedOrder: 'Copied!',
    orderReadyTitle: 'Order Ready for WhatsApp',
    orderReadyDesc: 'If WhatsApp did not open automatically, tap the button below or copy your order text.',
    openWhatsappNow: 'Open WhatsApp Chat',
    deliveryTitle: 'Nationwide Delivery & Buyer Protection',
    faqTitle: 'Frequently Asked Questions',
    adminAccess: 'Owner Admin',
    heroCta: 'Shop Collection',
    heroMascotCta: 'Meet 3D Mascot',
    advanceNotice: 'Pay the delivery charge upfront to confirm; pay product subtotal via Cash on Delivery.',
    productsFound: '{count} items',
    noProductsFound: 'No products match your search or category filter.',
    resetFilters: 'Reset Filters',
  },
  bn: {
    navCatalog: 'পণ্য তালিকা',
    navFeatured: 'জনপ্রিয়',
    navDelivery: 'ডেলিভারি ও প্রশ্ন',
    navMascot: 'থ্রিডি মাস্কট',
    cart: 'ব্যাগ',
    searchPlaceholder: 'গ্যাজেট, হুডি, শার্ট খুঁজুন...',
    allCategories: 'সবগুলো',
    gadget: 'গ্যাজেট',
    clothing: 'পোশাক',
    featuredOnly: 'ফিচার্ড',
    newArrivals: 'নতুন কালেকশন',
    demoBadge: 'ডেমো পণ্য',
    outOfStock: 'স্টক শেষ',
    inStock: 'স্টকে আছে',
    addToCart: 'ব্যাগে যোগ করুন',
    added: 'যোগ হয়েছে',
    viewDetails: 'বিস্তারিত দেখুন',
    orderWhatsapp: 'WhatsApp-এ অর্ডার করুন',
    selectVariant: 'অপশন নির্বাচন করুন',
    quantity: 'পরিমাণ',
    description: 'পণ্যের বিবরণ',
    yourBag: 'আপনার শপিং ব্যাগ',
    emptyBagTitle: 'আপনার ব্যাগটি খালি',
    emptyBagDesc: 'WhatsApp-এ অর্ডার করতে ক্যাটালগ থেকে পছন্দের গ্যাজেট বা পোশাক যোগ করুন।',
    browseStore: 'পণ্য দেখুন',
    subtotal: 'উপমোট (Subtotal)',
    deliveryCharge: 'অগ্রিম ডেলিভারি চার্জ',
    advanceRuleLabel: 'অগ্রিম ডেলিভারি + ক্যাশ অন ডেলিভারি',
    total: 'সর্বমোট মূল্য',
    dhakaZone: 'ঢাকার ভেতরে',
    outsideZone: 'ঢাকার বাইরে',
    customerName: 'আপনার সম্পূর্ণ নাম',
    customerPhone: 'মোবাইল নম্বর (01XXXXXXXXX)',
    customerDistrict: 'জেলা',
    customerAddress: 'সম্পূর্ণ ঠিকানা (বাসা, রোড, এলাকা)',
    customerNote: 'বিশেষ নির্দেশনা (ঐচ্ছিক)',
    sendOrderBtn: 'WhatsApp-এ অর্ডার নিশ্চিত করুন',
    copyOrderBtn: 'অর্ডার টেক্সট কপি করুন',
    copiedOrder: 'কপি হয়েছে!',
    orderReadyTitle: 'আপনার অর্ডারটি WhatsApp-এর জন্য প্রস্তুত',
    orderReadyDesc: 'সরাসরি WhatsApp খুলতে নিচের বাটনে চাপ দিন অথবা অর্ডার মেসেজ কপি করুন।',
    openWhatsappNow: 'WhatsApp চ্যাট খুলুন',
    deliveryTitle: 'সারা দেশে ডেলিভারি ও ক্রেতা সুরক্ষা',
    faqTitle: 'সচরাচর জিজ্ঞাসিত প্রশ্ন (FAQ)',
    adminAccess: 'অ্যাডমিন প্যানেল',
    heroCta: 'কালেকশন দেখুন',
    heroMascotCta: 'থ্রিডি কার্টুনের সাথে কথা বলুন',
    advanceNotice: 'অর্ডার গ্রহণ করার জন্য প্রথমে ডেলিভারি চার্জ পাঠান; পণ্যের মূল্য ক্যাশ অন ডেলিভারি।',
    productsFound: '{count}টি পণ্য',
    noProductsFound: 'আপনার খোঁজা তথ্য অনুযায়ী কোনো পণ্য পাওয়া যায়নি।',
    resetFilters: 'ফিল্টার রিসেট করুন',
  },
} as const;

export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString('en-IN')}`;
}
