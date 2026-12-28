import { Timestamp } from 'firebase/firestore';

export type UserRole = 'consumer' | 'seller';
export type FlowerCategory =
  | 'roses'
  | 'marigolds'
  | 'lilies_jasmine'
  | 'seasonal'
  | 'bouquets'
  | 'greens';
export type FlowerUnit = 'bunch' | 'kg' | 'garland' | 'stem' | 'basket' | 'bouquet';
export type PhotoKey = 'roses' | 'marigolds' | 'lilies' | 'sunflowers' | 'market' | 'studio';
export type OrderStatus = 'pending' | 'confirmed' | 'ready' | 'completed' | 'cancelled';
export type FulfillmentType = 'delivery' | 'pickup';
export type PaymentMethod = 'cod' | 'pay_at_stall';
export type AppView = 'market' | 'prices' | 'sellers' | 'account';

export interface UserProfile {
  uid: string;
  role: UserRole;
  displayName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  preferredArea: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SellerProfile {
  sellerId: string;
  shopName: string;
  ownerName: string;
  marketArea: string;
  city: string;
  stallAddress: string;
  businessPhone: string;
  businessEmail: string;
  operatingHours: string;
  specialties: string[];
  deliveryAvailable: boolean;
  deliveryRadiusKm: number;
  acceptsWholesale: boolean;
  minimumOrderAmount: number;
  bio: string;
  photoKey: PhotoKey;
  isOpenToday: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FlowerListing {
  flowerId: string;
  sellerId: string;
  shopName: string;
  marketArea: string;
  name: string;
  variety: string;
  category: FlowerCategory;
  unit: FlowerUnit;
  pricePerUnit: number;
  previousPrice: number;
  availableQty: number;
  isAvailable: boolean;
  freshnessNote: string;
  harvestDate: string;
  origin: string;
  imageKey: PhotoKey;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface OrderItem {
  flowerId: string;
  name: string;
  unit: FlowerUnit;
  qty: number;
  pricePerUnit: number;
}

export interface OrderRecord {
  orderId: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  sellerId: string;
  shopName: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  itemsSummary: string;
  items: OrderItem[];
  totalAmount: number;
  notes: string;
  status: OrderStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CartItem {
  flower: FlowerListing;
  qty: number;
}

export const CATEGORY_LABELS: Record<FlowerCategory, string> = {
  roses: 'Roses',
  marigolds: 'Marigolds',
  lilies_jasmine: 'Lilies & Jasmine',
  seasonal: 'Seasonal',
  bouquets: 'Bouquets',
  greens: 'Greens & Foliage',
};

export const UNIT_LABELS: Record<FlowerUnit, string> = {
  bunch: 'Bunch',
  kg: 'kg',
  garland: 'Garland',
  stem: 'Stem',
  basket: 'Basket',
  bouquet: 'Bouquet',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending Confirmation',
  confirmed: 'Confirmed by Seller',
  ready: 'Ready for Pickup / Dispatch',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const PHOTO_ASSETS: Record<PhotoKey, string> = {
  market: '/src/assets/images/hero_flower_market_1798466680492.jpg',
  roses: '/src/assets/images/flower_red_roses_1798466679952.jpg',
  marigolds: '/src/assets/images/flower_marigold_garland_1798466680651.jpg',
  lilies: '/src/assets/images/flower_white_lilies_1798466680653.jpg',
  sunflowers: '/src/assets/images/flower_sunflowers_seasonal_1798466680656.jpg',
  studio: '/src/assets/images/flower_seller_studio_1798466680452.jpg',
};

export const PHOTO_KEY_LABELS: Record<PhotoKey, string> = {
  roses: 'Crimson Roses',
  marigolds: 'Golden Marigolds',
  lilies: 'White Lilies & Jasmine',
  sunflowers: 'Sunflowers & Chamomile',
  market: 'Morning Flower Market',
  studio: 'Florist Workbench',
};

export const REFERENCE_VARIETIES: Array<{
  id: string;
  name: string;
  category: FlowerCategory;
  unit: FlowerUnit;
  typicalRange: string;
  note: string;
  imageKey: PhotoKey;
}> = [
  {
    id: 'ref-roses',
    name: 'Long-Stem Red Roses',
    category: 'roses',
    unit: 'bunch',
    typicalRange: '₹120 – ₹180',
    note: '20 stems per bunch, peak morning demand',
    imageKey: 'roses',
  },
  {
    id: 'ref-marigolds',
    name: 'Saffron & Yellow Marigolds',
    category: 'marigolds',
    unit: 'kg',
    typicalRange: '₹60 – ₹110',
    note: 'Loose blooms & garland weaving grade',
    imageKey: 'marigolds',
  },
  {
    id: 'ref-lilies',
    name: 'White Oriental Lilies & Jasmine',
    category: 'lilies_jasmine',
    unit: 'bunch',
    typicalRange: '₹220 – ₹340',
    note: 'Fragrant bridal & altar selection',
    imageKey: 'lilies',
  },
  {
    id: 'ref-sunflowers',
    name: 'Sunflowers with Chamomile',
    category: 'seasonal',
    unit: 'bouquet',
    typicalRange: '₹180 – ₹260',
    note: 'Hand-tied seasonal market bundle',
    imageKey: 'sunflowers',
  },
];

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function cleanStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function clampNum(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  const ts = Date.now().toString(36);
  const raw = `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
  return raw.slice(0, 64);
}

export function formatCurrency(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatRelativeTime(ts: Timestamp | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  const date = ts.toDate();
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function isUpdatedToday(ts: Timestamp | null | undefined): boolean {
  if (!ts || typeof ts.toDate !== 'function') return false;
  const d = ts.toDate();
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}
