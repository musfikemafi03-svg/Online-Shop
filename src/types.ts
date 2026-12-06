export type Language = 'bn' | 'en';

export type ProductCategory = 'Gadget' | 'Clothing';
export type CategoryFilter = 'All' | ProductCategory;

export interface Product {
  id: string;
  nameEn: string;
  nameBn: string;
  category: ProductCategory;
  price: number;
  oldPrice?: number;
  descriptionEn: string;
  descriptionBn: string;
  image: string; // Cover photo: path, external URL, data URL, or 'svg:<key>'
  gallery?: string[]; // Additional real photos shown inside product detail view
  variants: string[];
  stock: number;
  featured: boolean;
  newArrival: boolean;
  isDemo: boolean;
}

export interface CartItem {
  productId: string;
  variant: string;
  quantity: number;
}

export interface StoreConfig {
  storeNameEn: string;
  storeNameBn: string;
  logoUrl?: string;
  taglineEn: string;
  taglineBn: string;
  heroTitleEn: string;
  heroTitleBn: string;
  heroSubtitleEn: string;
  heroSubtitleBn: string;
  announcementEn: string;
  announcementBn: string;
  whatsappNumber: string; // e.g. '8801700000000'
  bkashNumber?: string;
  nagadNumber?: string;
  deliveryDhaka: number;
  deliveryOutside: number;
  freeDeliveryThreshold: number;
  accentColor: string;
  adminPin: string;
  nextOrderNumber?: number;
}

export interface MascotSettings {
  nameEn: string;
  nameBn: string;
  outfitColor: string;
  speedMultiplier: number; // 0.6 to 1.8
  autoRoam: boolean;
  speechLinesBn: string[];
  speechLinesEn: string[];
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  district: string;
  address: string;
  deliveryZone: 'dhaka' | 'outside';
  paymentMethod?: 'cod' | 'bkash' | 'nagad';
  senderNumber?: string;
  trxId?: string;
  items: {
    nameEn: string;
    nameBn: string;
    variant: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  note?: string;
}

export interface FaqItem {
  id: string;
  questionEn: string;
  questionBn: string;
  answerEn: string;
  answerBn: string;
}
