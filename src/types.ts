import type { Timestamp } from 'firebase/firestore';

export type ProductCategory = 'potato' | 'onion' | 'tomato' | 'leafy' | 'seasonal' | 'masala';

export type PaymentMethod = 'upi' | 'phonepe' | 'gpay' | 'cod';
export type PaymentStatus = 'paid' | 'pending_cod';
export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type ActiveView = 'home' | 'tracking' | 'admin' | 'delivery';

export interface Product {
  id: string;
  nameBn: string;
  nameEn: string;
  category: ProductCategory;
  unit: string;
  price: number;
  mrp: number;
  stock: number;
  imageUrl: string;
  illustrationKey: string;
  origin: string;
  description: string;
  isAvailable: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CartItem {
  productId: string;
  nameBn: string;
  unit: string;
  price: number;
  quantity: number;
  imageUrl: string;
  illustrationKey: string;
  maxStock: number;
}

export interface OrderItem {
  productId: string;
  nameBn: string;
  unit: string;
  price: number;
  quantity: number;
  imageUrl: string;
  illustrationKey: string;
}

export interface Order {
  id: string;
  trackingCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  landmark: string;
  pincode: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  upiReference: string;
  status: OrderStatus;
  deliveryPartnerId: string;
  deliveryPartnerName: string;
  deliveryNote: string;
  deliveryLat?: number;
  deliveryLng?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserProfile {
  displayName: string;
  email: string;
  phone: string;
  defaultAddress: string;
  defaultPincode: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DeliveryPartner {
  id: string;
  name: string;
  phone: string;
  area: string;
  uid: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION = {
  PHONE_REGEX: /^[0-9+\-\s]{10,15}$/,
  PINCODE_REGEX: /^[0-9]{6}$/,
  TRACKING_REGEX: /^[A-Z0-9-]+$/,
  MAX_NAME_LEN: 80,
  MAX_ADDRESS_LEN: 240,
  MAX_LANDMARK_LEN: 100,
  MAX_NOTE_LEN: 160,
  MAX_UPI_REF_LEN: 80,
  MAX_PRODUCT_IMAGE_URL_LEN: 150000,
  MAX_ORDER_ITEM_IMAGE_URL_LEN: 300,
  MAX_CART_ITEMS: 30,
  FREE_DELIVERY_THRESHOLD: 199,
  STANDARD_DELIVERY_FEE: 20,
} as const;

export const CATEGORY_LABELS: Record<'all' | ProductCategory, string> = {
  all: 'সব পণ্য',
  masala: 'খাঁটি মসলা',
  potato: 'আলু',
  onion: 'পেঁয়াজ',
  tomato: 'টমেটো ও লঙ্কা',
  leafy: 'শাকসবজি',
  seasonal: 'মৌসুমি সবজি',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  placed: 'অর্ডার গৃহীত',
  confirmed: 'কনফার্মড',
  packed: 'প্যাকিং সম্পন্ন',
  out_for_delivery: 'ডেলিভারির পথে',
  delivered: 'ডেলিভারি সম্পন্ন',
  cancelled: 'বাতিল',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  upi: 'UPI পেমেন্ট',
  phonepe: 'PhonePe',
  gpay: 'Google Pay',
  cod: 'ক্যাশ অন ডেলিভারি',
};
