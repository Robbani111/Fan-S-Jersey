export type CollarType = 'round_neck' | 'v_neck' | 'polo' | 'mandarin';
export type SleeveType = 'half' | 'full' | 'sleeveless';
export type FabricType = 'dot_knit_160' | 'mesh_180' | 'pique_poly' | 'interlock_pro';
export type PrintMethod = 'sublimation' | 'dtf' | 'embroidery';
export type PaymentMethod = 'bkash' | 'nagad' | 'dbbl' | 'pay_later';
export type PaymentStatus = 'unpaid' | 'verification_pending' | 'paid';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'in_production'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface ProductItem {
  id: number;
  nameBn: string;
  nameEn: string;
  category: string;
  descriptionBn: string;
  basePrice: number;
  fabricDefault: FabricType;
  collarDefault: CollarType;
  sleeveDefault: SleeveType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
}

export interface StoreSettings {
  id: number;
  brandName: string;
  minOrderQuantity: number;
  deliveryCharge: number;
  bkashNumber: string;
  nagadNumber: string;
  dbblNumber: string;
  supportPhone: string;
  supportEmail: string;
}

export interface RegistrationField {
  id: number;
  fieldKey: string;
  labelBn: string;
  labelEn: string;
  fieldType: 'text' | 'tel' | 'textarea' | 'select' | 'email' | 'url';
  placeholderBn: string;
  options: string[];
  required: boolean;
  enabled: boolean;
  sortOrder: number;
}

export interface CustomerProfile {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  emailVerified: boolean;
  customFields: Record<string, string>;
  hasFirebaseUid?: boolean;
}

export interface PlayerRow {
  name: string;
  number: string;
  size: string;
}

export interface OrderRecord {
  id: number;
  orderCode: string;
  userId: number;
  productId: number | null;
  productName: string;
  isCustomDesign: boolean;
  collarType: CollarType;
  sleeveType: SleeveType;
  fabricType: FabricType;
  printMethod: PrintMethod;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  teamName: string;
  logoDataUrl: string;
  customDesignDataUrl: string;
  sizeBreakdown: Record<string, number>;
  playerRoster: PlayerRow[];
  totalQuantity: number;
  unitPrice: number;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentSenderNumber: string;
  paymentTrxId: string;
  orderStatus: OrderStatus;
  customerNote: string;
  adminNote: string;
  customerSnapshot: {
    fullName: string;
    email: string;
    phone: string;
    customFields: Record<string, string>;
  };
  createdAt: string;
  updatedAt: string;
}

export const JERSEY_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '3XL'] as const;

export const COLLAR_OPTIONS: Array<{
  id: CollarType;
  labelBn: string;
  labelEn: string;
  priceAdd: number;
}> = [
  { id: 'round_neck', labelBn: 'রাউন্ড নেক (গোল গলা)', labelEn: 'Round Neck', priceAdd: 0 },
  { id: 'v_neck', labelBn: 'ভি-নেক গলা', labelEn: 'V-Neck', priceAdd: 20 },
  { id: 'polo', labelBn: 'পোলো কলার', labelEn: 'Polo Collar', priceAdd: 60 },
  { id: 'mandarin', labelBn: 'চাইনিজ / ব্যান্ড কলার', labelEn: 'Mandarin Collar', priceAdd: 45 },
];

export const SLEEVE_OPTIONS: Array<{
  id: SleeveType;
  labelBn: string;
  labelEn: string;
  priceAdd: number;
}> = [
  { id: 'half', labelBn: 'হাফ হাতা', labelEn: 'Half Sleeve', priceAdd: 0 },
  { id: 'full', labelBn: 'ফুল হাতা', labelEn: 'Full Sleeve', priceAdd: 80 },
  { id: 'sleeveless', labelBn: 'স্লিভলেস (হাতা ছাড়া)', labelEn: 'Sleeveless', priceAdd: -20 },
];

export const FABRIC_OPTIONS: Array<{
  id: FabricType;
  labelBn: string;
  labelEn: string;
  priceAdd: number;
}> = [
  { id: 'dot_knit_160', labelBn: 'ডট নিট ১৬০ GSM', labelEn: 'Dot Knit 160 GSM', priceAdd: 0 },
  { id: 'mesh_180', labelBn: 'প্রো মেশ ১৮০ GSM', labelEn: 'Pro Mesh 180 GSM', priceAdd: 40 },
  { id: 'pique_poly', labelBn: 'পিকে পলিয়েস্টার ১৯০ GSM', labelEn: 'Pique Poly 190 GSM', priceAdd: 70 },
  { id: 'interlock_pro', labelBn: 'ইন্টারলক প্রিমিয়াম ২২০ GSM', labelEn: 'Interlock 220 GSM', priceAdd: 110 },
];

export const PRINT_OPTIONS: Array<{
  id: PrintMethod;
  labelBn: string;
  labelEn: string;
  priceAdd: number;
}> = [
  { id: 'sublimation', labelBn: 'ফুল সাবলিমেশন প্রিন্ট', labelEn: 'Full Sublimation', priceAdd: 0 },
  { id: 'dtf', labelBn: 'DTF হাই-ডেনসিটি প্রিন্ট', labelEn: 'DTF Print', priceAdd: 45 },
  { id: 'embroidery', labelBn: 'থ্রেড এমব্রয়ডারি লোগো', labelEn: 'Embroidery', priceAdd: 85 },
];

export const CATEGORY_LABELS: Record<string, { bn: string; en: string }> = {
  all: { bn: 'সব ডিজাইন', en: 'All Designs' },
  football: { bn: 'ফুটবল', en: 'Football' },
  cricket: { bn: 'ক্রিকেট', en: 'Cricket' },
  esports: { bn: 'ই-স্পোর্টস', en: 'Esports' },
  training: { bn: 'ট্রেনিং / ম্যারাথন', en: 'Training' },
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, { bn: string; en: string; colorClass: string }> = {
  pending: { bn: 'অপেক্ষমাণ', en: 'Pending', colorClass: 'text-amber-700 bg-amber-50' },
  confirmed: { bn: 'নিশ্চিত', en: 'Confirmed', colorClass: 'text-sky-700 bg-sky-50' },
  in_production: { bn: 'তৈরি হচ্ছে', en: 'In Production', colorClass: 'text-indigo-700 bg-indigo-50' },
  shipped: { bn: 'পাঠানো হয়েছে', en: 'Shipped', colorClass: 'text-teal-700 bg-teal-50' },
  delivered: { bn: 'ডেলিভারি সম্পন্ন', en: 'Delivered', colorClass: 'text-emerald-700 bg-emerald-50' },
  cancelled: { bn: 'বাতিল', en: 'Cancelled', colorClass: 'text-rose-700 bg-rose-50' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, { bn: string; en: string }> = {
  bkash: { bn: 'বিকাশ (bKash)', en: 'bKash' },
  nagad: { bn: 'নগদ (Nagad)', en: 'Nagad' },
  dbbl: { bn: 'ডাচ-বাংলা (Rocket / DBBL)', en: 'Dutch-Bangla / Rocket' },
  pay_later: { bn: 'পেমেন্ট ছাড়া অর্ডার (পরে পরিশোধ)', en: 'Order Without Payment' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, { bn: string; en: string; colorClass: string }> = {
  unpaid: { bn: 'বাকি আছে', en: 'Unpaid', colorClass: 'text-rose-700 bg-rose-50' },
  verification_pending: { bn: 'যাচাই চলছে', en: 'Verifying', colorClass: 'text-amber-700 bg-amber-50' },
  paid: { bn: 'পরিশোধিত', en: 'Paid', colorClass: 'text-emerald-700 bg-emerald-50' },
};

export function calculateUnitPrice(
  basePrice: number,
  collar: CollarType,
  sleeve: SleeveType,
  fabric: FabricType,
  print: PrintMethod
): number {
  const c = COLLAR_OPTIONS.find((x) => x.id === collar)?.priceAdd ?? 0;
  const s = SLEEVE_OPTIONS.find((x) => x.id === sleeve)?.priceAdd ?? 0;
  const f = FABRIC_OPTIONS.find((x) => x.id === fabric)?.priceAdd ?? 0;
  const p = PRINT_OPTIONS.find((x) => x.id === print)?.priceAdd ?? 0;
  return Math.max(150, basePrice + c + s + f + p);
}

export function formatBdt(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString('en-US')}`;
}
