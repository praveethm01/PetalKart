import {
  buildDefaultPriceHistory,
  createTimestampFromMs,
  type FlowerListing,
  isValidOrderTransition,
  makeSafeId,
  type OrderItem,
  type OrderRecord,
  type OrderStatus,
  type SellerProfile,
  type UserProfile,
} from '../types';
import {
  buildSeedState,
  DEMO_BUYER_UID,
  DEMO_SELLER_UID,
  type StoredFlower,
  type StoredOrder,
  type StoredSeller,
  type StoredUser,
} from './seedData';

const STORAGE_KEY = 'petalkart_db_v2';
const SESSION_KEY = 'petalkart_local_session_v2';
const FAVORITES_KEY = 'petalkart_favorites_v2';
const CHANNEL_NAME = 'petalkart-sync-v2';

export interface LocalDBState {
  users: StoredUser[];
  sellers: StoredSeller[];
  flowers: StoredFlower[];
  orders: StoredOrder[];
  priceHistory: Record<string, number[]>;
}

const listeners = new Set<() => void>();
let broadcast: BroadcastChannel | null = null;

try {
  if (typeof BroadcastChannel !== 'undefined') {
    broadcast = new BroadcastChannel(CHANNEL_NAME);
    broadcast.onmessage = () => emitLocalOnly();
  }
} catch {
  broadcast = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === SESSION_KEY || e.key === FAVORITES_KEY) {
      emitLocalOnly();
    }
  });
}

function emitLocalOnly() {
  for (const fn of listeners) {
    try {
      fn();
    } catch (err) {
      console.warn('Subscriber error:', err);
    }
  }
}

function emitChange() {
  emitLocalOnly();
  try {
    broadcast?.postMessage({ ts: Date.now() });
  } catch {
    // Ignore broadcast failures
  }
}

export function subscribeLocalStore(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function readDB(): LocalDBState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalDBState>;
      if (
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.sellers) &&
        Array.isArray(parsed.flowers) &&
        Array.isArray(parsed.orders)
      ) {
        return {
          users: parsed.users,
          sellers: parsed.sellers,
          flowers: parsed.flowers,
          orders: parsed.orders,
          priceHistory: parsed.priceHistory ?? {},
        };
      }
    }
  } catch {
    // Corrupted storage — re-seed cleanly
  }
  const seeded = buildSeedState();
  writeDB(seeded);
  return seeded;
}

function writeDB(state: LocalDBState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('LocalStorage write warning:', err);
  }
}

export function resetLocalDemoData(): void {
  const seeded = buildSeedState();
  writeDB(seeded);
  emitChange();
}

export function toUserProfile(u: StoredUser): UserProfile {
  const { createdAtMs, updatedAtMs, ...rest } = u;
  return {
    ...rest,
    createdAt: createTimestampFromMs(createdAtMs),
    updatedAt: createTimestampFromMs(updatedAtMs),
  };
}

export function toSellerProfile(s: StoredSeller): SellerProfile {
  const { createdAtMs, updatedAtMs, ...rest } = s;
  return {
    ...rest,
    createdAt: createTimestampFromMs(createdAtMs),
    updatedAt: createTimestampFromMs(updatedAtMs),
  };
}

export function toFlowerListing(f: StoredFlower): FlowerListing {
  const { createdAtMs, updatedAtMs, ...rest } = f;
  return {
    ...rest,
    createdAt: createTimestampFromMs(createdAtMs),
    updatedAt: createTimestampFromMs(updatedAtMs),
  };
}

export function toOrderRecord(o: StoredOrder): OrderRecord {
  const { createdAtMs, updatedAtMs, ...rest } = o;
  return {
    ...rest,
    createdAt: createTimestampFromMs(createdAtMs),
    updatedAt: createTimestampFromMs(updatedAtMs),
  };
}

export function getLocalSnapshot(): {
  users: UserProfile[];
  sellers: SellerProfile[];
  flowers: FlowerListing[];
  orders: OrderRecord[];
  priceHistory: Record<string, number[]>;
} {
  const db = readDB();
  return {
    users: db.users.map(toUserProfile),
    sellers: db.sellers.map(toSellerProfile),
    flowers: db.flowers.map(toFlowerListing),
    orders: db.orders.map(toOrderRecord),
    priceHistory: db.priceHistory,
  };
}

// Local session helpers
export interface LocalSession {
  uid: string;
  email: string;
  displayName: string;
}

export function getLocalSession(): LocalSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalSession;
    return parsed?.uid ? parsed : null;
  } catch {
    return null;
  }
}

export function setLocalSession(session: LocalSession | null): void {
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage quota issues
  }
  emitChange();
}

export function signInDemoBuyer(): LocalSession {
  const db = readDB();
  const buyer = db.users.find((u) => u.uid === DEMO_BUYER_UID);
  const session: LocalSession = {
    uid: buyer?.uid ?? DEMO_BUYER_UID,
    email: buyer?.email ?? 'priya.sharma@petalkart.local',
    displayName: buyer?.displayName ?? 'Priya Sharma',
  };
  setLocalSession(session);
  return session;
}

export function signInDemoSeller(): LocalSession {
  const db = readDB();
  const seller = db.users.find((u) => u.uid === DEMO_SELLER_UID);
  const session: LocalSession = {
    uid: seller?.uid ?? DEMO_SELLER_UID,
    email: seller?.email ?? 'lakshmi@petalkart.local',
    displayName: seller?.displayName ?? 'Lakshmi Devi',
  };
  setLocalSession(session);
  return session;
}

export function createLocalAccountSession(name: string, email: string): LocalSession {
  const uid = makeSafeId('usr');
  const session: LocalSession = {
    uid,
    email: email.trim().toLowerCase(),
    displayName: name.trim(),
  };
  setLocalSession(session);
  return session;
}

// Favorites helpers
export function getFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteId(flowerId: string): string[] {
  const current = new Set(getFavorites());
  if (current.has(flowerId)) {
    current.delete(flowerId);
  } else {
    current.add(flowerId);
  }
  const next = Array.from(current);
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  emitChange();
  return next;
}

// CRUD Operations
export function localUpsertUser(
  data: Omit<StoredUser, 'createdAtMs' | 'updatedAtMs'>
): UserProfile {
  const db = readDB();
  const now = Date.now();
  const idx = db.users.findIndex((u) => u.uid === data.uid);
  const record: StoredUser =
    idx >= 0
      ? { ...db.users[idx], ...data, updatedAtMs: now }
      : { ...data, createdAtMs: now, updatedAtMs: now };
  if (idx >= 0) {
    db.users[idx] = record;
  } else {
    db.users.push(record);
  }
  writeDB(db);
  emitChange();
  return toUserProfile(record);
}

export function localUpsertSeller(
  data: Omit<StoredSeller, 'createdAtMs' | 'updatedAtMs'>
): SellerProfile {
  const db = readDB();
  const now = Date.now();
  const idx = db.sellers.findIndex((s) => s.sellerId === data.sellerId);
  const record: StoredSeller =
    idx >= 0
      ? { ...db.sellers[idx], ...data, updatedAtMs: now }
      : { ...data, createdAtMs: now, updatedAtMs: now };

  if (idx >= 0) {
    db.sellers[idx] = record;
  } else {
    db.sellers.push(record);
  }

  // Keep denormalized shopName and marketArea in sync across seller's flowers
  db.flowers = db.flowers.map((f) =>
    f.sellerId === data.sellerId
      ? { ...f, shopName: data.shopName, marketArea: data.marketArea, updatedAtMs: now }
      : f
  );

  // Also ensure owning user has role='seller'
  db.users = db.users.map((u) =>
    u.uid === data.sellerId ? { ...u, role: 'seller', updatedAtMs: now } : u
  );

  writeDB(db);
  emitChange();
  return toSellerProfile(record);
}

export function localToggleSellerOpen(sellerId: string, isOpenToday: boolean): void {
  const db = readDB();
  const now = Date.now();
  db.sellers = db.sellers.map((s) =>
    s.sellerId === sellerId ? { ...s, isOpenToday, updatedAtMs: now } : s
  );
  writeDB(db);
  emitChange();
}

export function localUpsertFlower(
  data: Omit<StoredFlower, 'createdAtMs' | 'updatedAtMs'>
): FlowerListing {
  const db = readDB();
  const now = Date.now();
  const idx = db.flowers.findIndex((f) => f.flowerId === data.flowerId);
  const record: StoredFlower =
    idx >= 0
      ? { ...db.flowers[idx], ...data, updatedAtMs: now }
      : { ...data, createdAtMs: now, updatedAtMs: now };

  if (idx >= 0) {
    db.flowers[idx] = record;
  } else {
    db.flowers.unshift(record);
  }

  const existingHist =
    db.priceHistory[data.flowerId] ??
    buildDefaultPriceHistory(data.pricePerUnit, data.previousPrice);
  const lastPrice = existingHist[existingHist.length - 1];
  db.priceHistory[data.flowerId] =
    lastPrice !== data.pricePerUnit
      ? [...existingHist.slice(-6), data.pricePerUnit]
      : existingHist;

  writeDB(db);
  emitChange();
  return toFlowerListing(record);
}

export function localQuickUpdatePrice(flowerId: string, nextPrice: number): void {
  const db = readDB();
  const now = Date.now();
  db.flowers = db.flowers.map((f) => {
    if (f.flowerId !== flowerId) return f;
    const prevHist =
      db.priceHistory[flowerId] ?? buildDefaultPriceHistory(f.pricePerUnit, f.previousPrice);
    db.priceHistory[flowerId] = [...prevHist.slice(-6), nextPrice];
    return {
      ...f,
      previousPrice: f.pricePerUnit,
      pricePerUnit: nextPrice,
      updatedAtMs: now,
    };
  });
  writeDB(db);
  emitChange();
}

export function localUpdateFlowerStock(
  flowerId: string,
  availableQty: number,
  isAvailable: boolean
): void {
  const db = readDB();
  const now = Date.now();
  db.flowers = db.flowers.map((f) =>
    f.flowerId === flowerId
      ? { ...f, availableQty: Math.max(0, Math.round(availableQty)), isAvailable, updatedAtMs: now }
      : f
  );
  writeDB(db);
  emitChange();
}

export function localDeleteFlower(flowerId: string): void {
  const db = readDB();
  db.flowers = db.flowers.filter((f) => f.flowerId !== flowerId);
  delete db.priceHistory[flowerId];
  writeDB(db);
  emitChange();
}

export function localCreateOrders(
  drafts: Array<{
    orderId: string;
    buyerId: string;
    buyerName: string;
    buyerPhone: string;
    sellerId: string;
    shopName: string;
    fulfillmentType: 'delivery' | 'pickup';
    deliveryAddress: string;
    paymentMethod: 'cod' | 'pay_at_stall';
    itemsSummary: string;
    items: OrderItem[];
    totalAmount: number;
    notes: string;
  }>
): OrderRecord[] {
  const db = readDB();
  const now = Date.now();
  const created: StoredOrder[] = [];

  for (const d of drafts) {
    const record: StoredOrder = {
      ...d,
      status: 'pending',
      createdAtMs: now,
      updatedAtMs: now,
    };
    db.orders.unshift(record);
    created.push(record);

    // Deduct stock atomically for every line item
    for (const item of d.items) {
      db.flowers = db.flowers.map((f) => {
        if (f.flowerId !== item.flowerId) return f;
        const nextQty = Math.max(0, f.availableQty - item.qty);
        return {
          ...f,
          availableQty: nextQty,
          isAvailable: nextQty > 0 ? f.isAvailable : false,
          updatedAtMs: now,
        };
      });
    }
  }

  writeDB(db);
  emitChange();
  return created.map(toOrderRecord);
}

export function localUpdateOrderStatus(orderId: string, nextStatus: OrderStatus): boolean {
  const db = readDB();
  const target = db.orders.find((o) => o.orderId === orderId);
  if (!target) return false;
  if (!isValidOrderTransition(target.status, nextStatus)) return false;

  const now = Date.now();
  target.status = nextStatus;
  target.updatedAtMs = now;

  // Restore inventory automatically when an order is cancelled
  if (nextStatus === 'cancelled') {
    for (const item of target.items) {
      db.flowers = db.flowers.map((f) => {
        if (f.flowerId !== item.flowerId) return f;
        const restored = f.availableQty + item.qty;
        return {
          ...f,
          availableQty: restored,
          isAvailable: restored > 0,
          updatedAtMs: now,
        };
      });
    }
  }

  writeDB(db);
  emitChange();
  return true;
}

export function getLocalUserById(uid: string): UserProfile | null {
  const db = readDB();
  const found = db.users.find((u) => u.uid === uid);
  return found ? toUserProfile(found) : null;
}

export function getLocalSellerById(sellerId: string): SellerProfile | null {
  const db = readDB();
  const found = db.sellers.find((s) => s.sellerId === sellerId);
  return found ? toSellerProfile(found) : null;
}
