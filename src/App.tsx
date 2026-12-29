import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDownRight,
  ArrowRight,
  Leaf,
  Sparkles,
  Store,
  TrendingDown,
} from 'lucide-react';
import {
  type AppView,
  type AuthSession,
  type BackendMode,
  type CartItem,
  cleanStr,
  type FlowerListing,
  formatCurrency,
  formatPercentDelta,
  isUpdatedToday,
  makeSafeId,
  ORDER_STATUS_LABELS,
  type OrderRecord,
  type OrderStatus,
  type SellerProfile,
  todayIsoDate,
  UNIT_LABELS,
  type UserProfile,
  type UserRole,
} from './types';
import { PHOTO_ASSETS } from './lib/assets';
import {
  auth,
  db,
  formatFriendlyError,
  googleProvider,
  isFirebaseConfigured,
  logFirestoreIssue,
  OperationType,
} from './lib/firebase';
import {
  createLocalAccountSession,
  getFavorites,
  getLocalSellerById,
  getLocalSession,
  getLocalSnapshot,
  getLocalUserById,
  localCreateOrders,
  localDeleteFlower,
  localQuickUpdatePrice,
  localToggleSellerOpen,
  localUpdateFlowerStock,
  localUpdateOrderStatus,
  localUpsertFlower,
  localUpsertSeller,
  localUpsertUser,
  resetLocalDemoData,
  setLocalSession,
  signInDemoBuyer,
  signInDemoSeller,
  subscribeLocalStore,
  toggleFavoriteId,
} from './lib/localBackend';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { SafeImage } from './components/SafeImage';
import { TickerBar } from './components/TickerBar';
import { FlowerMarketSection } from './components/FlowerMarketSection';
import { BouquetBuilder } from './components/BouquetBuilder';
import { SellersDirectory } from './components/SellersDirectory';
import { FlowerDetailModal } from './components/FlowerDetailModal';
import { CartDrawer, type OrderDraftInput } from './components/CartDrawer';
import { AccountPanel } from './components/AccountPanel';
import type { SellerFormPayload } from './components/SellerShopForm';
import type { FlowerWritePayload } from './components/SellerStudio';

function PetalKartApp() {
  const [activeView, setActiveView] = useState<AppView>('market');
  const [backendMode, setBackendMode] = useState<BackendMode>('local');
  const [cloudHealthy, setCloudHealthy] = useState<boolean>(false);

  const [session, setSession] = useState<AuthSession | null>(() => {
    const local = getLocalSession();
    return local ? { ...local, provider: 'local' } : null;
  });

  const [localVersion, setLocalVersion] = useState(0);
  const [cloudFlowers, setCloudFlowers] = useState<FlowerListing[]>([]);
  const [cloudSellers, setCloudSellers] = useState<SellerProfile[]>([]);
  const [cloudBuyerOrders, setCloudBuyerOrders] = useState<OrderRecord[]>([]);
  const [cloudSellerOrders, setCloudSellerOrders] = useState<OrderRecord[]>([]);
  const [cloudUserProfile, setCloudUserProfile] = useState<UserProfile | null>(null);
  const [cloudSellerProfile, setCloudSellerProfile] = useState<SellerProfile | null>(null);

  const [preferSellerSetup, setPreferSellerSetup] = useState(false);
  const [selectedSellerFilter, setSelectedSellerFilter] = useState<string | null>(null);
  const [selectedFlower, setSelectedFlower] = useState<FlowerListing | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutInitialNote, setCheckoutInitialNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [accountError, setAccountError] = useState('');

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Subscribe to local backend & BroadcastChannel cross-tab sync
  useEffect(() => {
    return subscribeLocalStore(() => {
      setLocalVersion((v) => v + 1);
    });
  }, []);

  // Refresh local snapshot whenever localVersion ticks
  const localSnap = useMemo(() => {
    void localVersion;
    return getLocalSnapshot();
  }, [localVersion]);

  const favorites = useMemo(() => {
    void localVersion;
    return getFavorites();
  }, [localVersion]);

  // Optional Firebase Auth listener (never crashes if unauthorized/offline)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) return;
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCloudUserProfile(null);
        setCloudSellerProfile(null);
        setSession((prev) => {
          if (prev?.provider === 'firebase') {
            const local = getLocalSession();
            return local ? { ...local, provider: 'local' } : null;
          }
          return prev;
        });
        return;
      }

      setSession({
        uid: fbUser.uid,
        email: fbUser.email ?? '',
        displayName: fbUser.displayName ?? 'PetalKart User',
        provider: 'firebase',
      });

      try {
        const userSnap = await getDoc(doc(db!, 'users', fbUser.uid));
        if (userSnap.exists()) {
          const prof = userSnap.data() as UserProfile;
          setCloudUserProfile(prof);
          if (prof.role === 'seller') {
            const sellerSnap = await getDoc(doc(db!, 'sellers', fbUser.uid));
            setCloudSellerProfile(
              sellerSnap.exists() ? (sellerSnap.data() as SellerProfile) : null
            );
          } else {
            setCloudSellerProfile(null);
          }
        } else {
          setCloudUserProfile(null);
          setCloudSellerProfile(null);
        }
      } catch (err) {
        logFirestoreIssue(err, OperationType.GET, `users/${fbUser.uid}`);
      }
    });
    return unsub;
  }, []);

  // Optional Firestore live listeners (graceful fallback to local seeded market!)
  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    const flowersQuery = query(collection(db, 'flowers'), where('pricePerUnit', '>=', 1), limit(100));
    const unsubFlowers = onSnapshot(
      flowersQuery,
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as FlowerListing);
        setCloudFlowers(rows);
        if (rows.length > 0) {
          setCloudHealthy(true);
          setBackendMode('cloud');
        }
      },
      (err) => {
        logFirestoreIssue(err, OperationType.LIST, 'flowers');
        setCloudHealthy(false);
        setBackendMode('local');
      }
    );

    const sellersQuery = query(
      collection(db, 'sellers'),
      where('minimumOrderAmount', '>=', 0),
      limit(60)
    );
    const unsubSellers = onSnapshot(
      sellersQuery,
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as SellerProfile);
        setCloudSellers(rows);
      },
      (err) => {
        logFirestoreIssue(err, OperationType.LIST, 'sellers');
      }
    );

    return () => {
      unsubFlowers();
      unsubSellers();
    };
  }, []);

  // Cloud order listeners when signed in via Firebase
  const firebaseUid = session?.provider === 'firebase' ? session.uid : null;
  const isCloudSeller = cloudUserProfile?.role === 'seller';
  useEffect(() => {
    if (!firebaseUid || !db) {
      setCloudBuyerOrders([]);
      setCloudSellerOrders([]);
      return;
    }

    const buyerQ = query(collection(db, 'orders'), where('buyerId', '==', firebaseUid), limit(50));
    const unsubBuyer = onSnapshot(
      buyerQ,
      (snap) => {
        setCloudBuyerOrders(
          snap.docs
            .map((d) => d.data() as OrderRecord)
            .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
        );
      },
      (err) => logFirestoreIssue(err, OperationType.LIST, 'orders')
    );

    let unsubSeller: (() => void) | undefined;
    if (isCloudSeller) {
      const sellerQ = query(
        collection(db, 'orders'),
        where('sellerId', '==', firebaseUid),
        limit(50)
      );
      unsubSeller = onSnapshot(
        sellerQ,
        (snap) => {
          setCloudSellerOrders(
            snap.docs
              .map((d) => d.data() as OrderRecord)
              .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
          );
        },
        (err) => logFirestoreIssue(err, OperationType.LIST, 'orders')
      );
    }

    return () => {
      unsubBuyer();
      unsubSeller?.();
    };
  }, [firebaseUid, isCloudSeller]);

  // Unified data selectors (seamless switch between Firebase Cloud and Local Live backend)
  const useCloudData = session?.provider === 'firebase' && cloudHealthy && Boolean(db);
  const flowers = useMemo(
    () => (useCloudData ? cloudFlowers : localSnap.flowers),
    [useCloudData, cloudFlowers, localSnap.flowers]
  );
  const sellers = useMemo(
    () => (useCloudData ? cloudSellers : localSnap.sellers),
    [useCloudData, cloudSellers, localSnap.sellers]
  );
  const userProfile = useMemo(() => {
    if (!session) return null;
    if (session.provider === 'firebase') return cloudUserProfile;
    void localVersion;
    return getLocalUserById(session.uid);
  }, [session, cloudUserProfile, localVersion]);

  const sellerProfile = useMemo(() => {
    if (!session) return null;
    if (session.provider === 'firebase') return cloudSellerProfile;
    void localVersion;
    return getLocalSellerById(session.uid);
  }, [session, cloudSellerProfile, localVersion]);

  const buyerOrders = useMemo(() => {
    if (!session) return [];
    if (session.provider === 'firebase' && cloudHealthy) return cloudBuyerOrders;
    return localSnap.orders
      .filter((o) => o.buyerId === session.uid)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  }, [session, cloudHealthy, cloudBuyerOrders, localSnap.orders]);

  const sellerOrders = useMemo(() => {
    if (!session) return [];
    if (session.provider === 'firebase' && cloudHealthy) return cloudSellerOrders;
    return localSnap.orders
      .filter((o) => o.sellerId === session.uid)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  }, [session, cloudHealthy, cloudSellerOrders, localSnap.orders]);

  const sellerMap = useMemo(() => {
    const map = new Map<string, SellerProfile>();
    for (const s of sellers) map.set(s.sellerId, s);
    return map;
  }, [sellers]);

  const myFlowers = useMemo(
    () => (session ? flowers.filter((f) => f.sellerId === session.uid) : []),
    [flowers, session]
  );

  const favoriteFlowers = useMemo(() => {
    const favSet = new Set(favorites);
    return flowers.filter((f) => favSet.has(f.flowerId));
  }, [flowers, favorites]);

  const selectedSellerName = selectedSellerFilter
    ? sellerMap.get(selectedSellerFilter)?.shopName ?? null
    : null;

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  const liveStats = useMemo(() => {
    const availableCount = flowers.filter((f) => f.isAvailable && f.availableQty > 0).length;
    const updatedTodayCount = flowers.filter((f) => isUpdatedToday(f.updatedAt)).length;
    const openSellersCount = sellers.filter((s) => s.isOpenToday).length;
    return {
      availableCount,
      updatedTodayCount,
      totalSellers: sellers.length,
      openSellersCount,
    };
  }, [flowers, sellers]);

  // Spotlight best morning price drop for the Hero card
  const spotlightDeal = useMemo(() => {
    const inStock = flowers.filter((f) => f.isAvailable && f.availableQty > 0 && f.previousPrice > f.pricePerUnit);
    if (inStock.length === 0) return flowers.find((f) => f.isAvailable && f.availableQty > 0) ?? null;
    return inStock.sort(
      (a, b) =>
        (a.pricePerUnit - a.previousPrice) / a.previousPrice -
        (b.pricePerUnit - b.previousPrice) / b.previousPrice
    )[0];
  }, [flowers]);

  // Auth handlers
  const handleSignInGoogle = async () => {
    setAccountError('');
    if (!auth) {
      setAccountError('Firebase is not configured. Use Instant Buyer or Seller Demo instead.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      setActiveView('account');
      notify('Signed in with Google.');
    } catch (err) {
      const msg = formatFriendlyError(err);
      setAccountError(msg);
      notify(msg);
    }
  };

  const handleSignInDemoBuyer = () => {
    setAccountError('');
    const s = signInDemoBuyer();
    setSession({ ...s, provider: 'local' });
    setBackendMode('local');
    notify('Signed in as Priya Sharma (Buyer Demo).');
  };

  const handleSignInDemoSeller = () => {
    setAccountError('');
    const s = signInDemoSeller();
    setSession({ ...s, provider: 'local' });
    setBackendMode('local');
    setActiveView('account');
    notify('Opened Lakshmi Fresh Blooms Seller Studio.');
  };

  const handleCreateLocalAccount = (name: string, email: string) => {
    setAccountError('');
    const s = createLocalAccountSession(name, email);
    setSession({ ...s, provider: 'local' });
    setBackendMode('local');
    notify(`Welcome, ${name}! Choose Buyer or Seller to continue.`);
  };

  const handleSignOut = async () => {
    setAccountError('');
    if (session?.provider === 'firebase' && auth) {
      try {
        await firebaseSignOut(auth);
      } catch (err) {
        console.warn('Sign out warning:', err);
      }
    }
    setLocalSession(null);
    setSession(null);
    setCloudUserProfile(null);
    setCloudSellerProfile(null);
    setActiveView('market');
    notify('Signed out of PetalKart.');
  };

  // Profile & Onboarding
  const handleCompleteOnboarding = async (payload: {
    role: UserRole;
    displayName: string;
    phone: string;
    deliveryAddress: string;
    preferredArea: string;
  }) => {
    if (!session) return;
    setBusy(true);
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        await setDoc(doc(db, 'users', session.uid), {
          uid: session.uid,
          role: payload.role,
          displayName: payload.displayName,
          email: cleanStr(session.email, 120),
          phone: payload.phone,
          deliveryAddress: payload.deliveryAddress,
          preferredArea: payload.preferredArea,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setCloudUserProfile({
          uid: session.uid,
          role: payload.role,
          displayName: payload.displayName,
          email: cleanStr(session.email, 120),
          phone: payload.phone,
          deliveryAddress: payload.deliveryAddress,
          preferredArea: payload.preferredArea,
          createdAt: null,
          updatedAt: null,
        });
      } else {
        localUpsertUser({
          uid: session.uid,
          role: payload.role,
          displayName: payload.displayName,
          email: cleanStr(session.email, 120),
          phone: payload.phone,
          deliveryAddress: payload.deliveryAddress,
          preferredArea: payload.preferredArea,
        });
      }
      notify(
        payload.role === 'seller'
          ? 'Account ready! Now publish your flower shop details.'
          : 'Welcome to PetalKart! Your buyer account is ready.'
      );
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateProfile = async (payload: {
    displayName: string;
    phone: string;
    deliveryAddress: string;
    preferredArea: string;
  }) => {
    if (!session || !userProfile) return;
    setBusy(true);
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        await updateDoc(doc(db, 'users', session.uid), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        setCloudUserProfile({ ...userProfile, ...payload });
      } else {
        localUpsertUser({
          uid: session.uid,
          role: userProfile.role,
          email: userProfile.email,
          ...payload,
        });
      }
      notify('Delivery profile saved.');
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // Seller Operations
  const handleSaveSeller = async (payload: SellerFormPayload) => {
    if (!session) return;
    setBusy(true);
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        if (userProfile && userProfile.role !== 'seller') {
          await updateDoc(doc(db, 'users', session.uid), {
            role: 'seller',
            updatedAt: serverTimestamp(),
          });
          setCloudUserProfile({ ...userProfile, role: 'seller' });
        }

        const commonData = { sellerId: session.uid, ...payload };
        if (cloudSellerProfile) {
          await updateDoc(doc(db, 'sellers', session.uid), {
            ...commonData,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'sellers', session.uid), {
            ...commonData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setCloudSellerProfile({
          ...commonData,
          createdAt: cloudSellerProfile?.createdAt ?? null,
          updatedAt: null,
        });
      } else {
        localUpsertSeller({ sellerId: session.uid, ...payload });
      }
      notify(sellerProfile ? 'Shop details updated & synced.' : 'Your flower shop is now live!');
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleShopOpen = async () => {
    if (!sellerProfile || !session) return;
    const next = !sellerProfile.isOpenToday;
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        await updateDoc(doc(db, 'sellers', sellerProfile.sellerId), {
          isOpenToday: next,
          updatedAt: serverTimestamp(),
        });
        setCloudSellerProfile({ ...sellerProfile, isOpenToday: next });
      } else {
        localToggleSellerOpen(sellerProfile.sellerId, next);
      }
      notify(next ? 'Shop marked Open Today.' : 'Shop marked Closed Today.');
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    }
  };

  const handleSaveFlower = async (payload: FlowerWritePayload) => {
    if (!sellerProfile || !session) return;
    setBusy(true);
    setAccountError('');
    try {
      const common = {
        flowerId: payload.flowerId,
        sellerId: session.uid,
        shopName: cleanStr(sellerProfile.shopName, 80),
        marketArea: cleanStr(sellerProfile.marketArea, 60),
        name: payload.name,
        variety: payload.variety,
        category: payload.category,
        unit: payload.unit,
        pricePerUnit: payload.pricePerUnit,
        previousPrice: payload.previousPrice,
        availableQty: payload.availableQty,
        isAvailable: payload.isAvailable,
        freshnessNote: payload.freshnessNote,
        harvestDate: payload.harvestDate,
        origin: payload.origin,
        imageKey: payload.imageKey,
      };
      if (session.provider === 'firebase' && db) {
        if (payload.isEdit) {
          const { flowerId: _id, sellerId: _sid, ...updates } = common;
          await updateDoc(doc(db, 'flowers', payload.flowerId), {
            ...updates,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'flowers', payload.flowerId), {
            ...common,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        localUpsertFlower(common);
      }
      notify(
        payload.isEdit
          ? `${payload.name} updated at ${formatCurrency(payload.pricePerUnit)}.`
          : `${payload.name} published live!`
      );
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleQuickPrice = async (flower: FlowerListing, nextPrice: number) => {
    if (!session) return;
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        await updateDoc(doc(db, 'flowers', flower.flowerId), {
          previousPrice: flower.pricePerUnit,
          pricePerUnit: nextPrice,
          updatedAt: serverTimestamp(),
        });
      } else {
        localQuickUpdatePrice(flower.flowerId, nextPrice);
      }
      notify(`${flower.name} rate updated to ${formatCurrency(nextPrice)}.`);
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    }
  };

  const handleUpdateStock = async (
    flower: FlowerListing,
    nextQty: number,
    nextAvailable: boolean
  ) => {
    if (!session) return;
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        await updateDoc(doc(db, 'flowers', flower.flowerId), {
          availableQty: nextQty,
          isAvailable: nextAvailable,
          updatedAt: serverTimestamp(),
        });
      } else {
        localUpdateFlowerStock(flower.flowerId, nextQty, nextAvailable);
      }
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    }
  };

  const handleDeleteFlower = async (flower: FlowerListing) => {
    if (!session) return;
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        await deleteDoc(doc(db, 'flowers', flower.flowerId));
      } else {
        localDeleteFlower(flower.flowerId);
      }
      notify(`Removed ${flower.name}.`);
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    }
  };

  const handlePublishStarters = async () => {
    if (!sellerProfile || !session || busy) return;
    setBusy(true);
    setAccountError('');
    const today = todayIsoDate();
    const starters: Array<Omit<FlowerWritePayload, 'flowerId' | 'isEdit'>> = [
      {
        name: 'Long-Stem Red Roses',
        variety: 'Dutch Grade A (20 stems)',
        category: 'roses',
        unit: 'bunch',
        pricePerUnit: 160,
        previousPrice: 175,
        availableQty: 40,
        isAvailable: true,
        freshnessNote: 'Cut at dawn, cold-packed',
        harvestDate: today,
        origin: 'Hosur Farms',
        imageKey: 'roses',
      },
      {
        name: 'Saffron Marigolds',
        variety: 'Fresh Loose & Garland Grade',
        category: 'marigolds',
        unit: 'kg',
        pricePerUnit: 90,
        previousPrice: 80,
        availableQty: 65,
        isAvailable: true,
        freshnessNote: 'Firm buds ready for weaving',
        harvestDate: today,
        origin: 'Local Growers Collective',
        imageKey: 'marigolds',
      },
      {
        name: 'White Oriental Lilies',
        variety: 'Fragrant Double Bloom',
        category: 'lilies_jasmine',
        unit: 'bunch',
        pricePerUnit: 280,
        previousPrice: 280,
        availableQty: 18,
        isAvailable: true,
        freshnessNote: '3–4 buds per stem',
        harvestDate: today,
        origin: 'Highland Greenhouse',
        imageKey: 'lilies',
      },
      {
        name: 'Sunflower & Chamomile Bundle',
        variety: 'Hand-tied with Eucalyptus',
        category: 'bouquets',
        unit: 'bouquet',
        pricePerUnit: 220,
        previousPrice: 200,
        availableQty: 22,
        isAvailable: true,
        freshnessNote: 'Kraft paper wrapped to order',
        harvestDate: today,
        origin: 'City Market Studio',
        imageKey: 'sunflowers',
      },
    ];

    try {
      if (session.provider === 'firebase' && db) {
        const batch = writeBatch(db);
        for (const s of starters) {
          const id = makeSafeId('flw');
          batch.set(doc(db, 'flowers', id), {
            flowerId: id,
            sellerId: session.uid,
            shopName: cleanStr(sellerProfile.shopName, 80),
            marketArea: cleanStr(sellerProfile.marketArea, 60),
            ...s,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } else {
        for (const s of starters) {
          localUpsertFlower({
            flowerId: makeSafeId('flw'),
            sellerId: session.uid,
            shopName: cleanStr(sellerProfile.shopName, 80),
            marketArea: cleanStr(sellerProfile.marketArea, 60),
            ...s,
          });
        }
      }
      notify('Published 4 starter daily flower listings.');
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // Order operations
  const handlePlaceOrders = async (drafts: OrderDraftInput[]) => {
    if (!session) {
      return { succeeded: [], failedSellerIds: drafts.map((d) => d.sellerId), error: 'Please sign in first.' };
    }

    if (session.provider === 'firebase' && db) {
      const succeeded: string[] = [];
      const failedSellerIds: string[] = [];
      let lastError = '';
      for (const d of drafts) {
        try {
          await setDoc(doc(db, 'orders', d.orderId), {
            ...d,
            buyerId: session.uid,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          succeeded.push(d.orderId);
        } catch (err) {
          failedSellerIds.push(d.sellerId);
          lastError = formatFriendlyError(err);
          logFirestoreIssue(err, OperationType.CREATE, `orders/${d.orderId}`);
        }
      }
      return { succeeded, failedSellerIds, error: lastError || undefined };
    }

    const created = localCreateOrders(drafts.map((d) => ({ ...d, buyerId: session.uid })));
    notify(`Order sent (${created.length} ${created.length === 1 ? 'stall' : 'stalls'})!`);
    return { succeeded: created.map((c) => c.orderId), failedSellerIds: [] };
  };

  const handleOrderStatus = async (order: OrderRecord, nextStatus: OrderStatus) => {
    if (!session) return;
    setAccountError('');
    try {
      if (session.provider === 'firebase' && db) {
        await updateDoc(doc(db, 'orders', order.orderId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } else {
        localUpdateOrderStatus(order.orderId, nextStatus);
      }
      notify(`Order marked ${ORDER_STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      setAccountError(formatFriendlyError(err));
    }
  };

  // Cart & Favorites
  const handleAddToCart = (flower: FlowerListing, qty = 1) => {
    if (!flower.isAvailable || flower.availableQty <= 0) {
      notify(`${flower.name} is currently sold out.`);
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((item) => item.flower.flowerId === flower.flowerId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          flower,
          qty: Math.min(flower.availableQty, next[idx].qty + qty),
        };
        return next;
      }
      return [...prev, { flower, qty: Math.min(flower.availableQty, qty) }];
    });
    notify(`Added ${qty}× ${flower.name} to bag.`);
  };

  const handleAddBundleToCart = (
    entries: Array<{ flower: FlowerListing; qty: number }>,
    note: string
  ) => {
    for (const e of entries) {
      setCart((prev) => {
        const idx = prev.findIndex((item) => item.flower.flowerId === e.flower.flowerId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            flower: e.flower,
            qty: Math.min(e.flower.availableQty, next[idx].qty + e.qty),
          };
          return next;
        }
        return [...prev, { flower: e.flower, qty: Math.min(e.flower.availableQty, e.qty) }];
      });
    }
    setCheckoutInitialNote(note);
    setCartOpen(true);
    notify('Custom bouquet added to your bag!');
  };

  const handleReorder = (order: OrderRecord) => {
    let added = 0;
    for (const item of order.items) {
      const live = flowers.find((f) => f.flowerId === item.flowerId);
      if (live && live.isAvailable && live.availableQty > 0) {
        handleAddToCart(live, Math.min(live.availableQty, item.qty));
        added += 1;
      }
    }
    if (added > 0) {
      setCartOpen(true);
    } else {
      notify('Those blooms are currently out of stock. Check live market rates!');
    }
  };

  const handleUpdateCartQty = (flowerId: string, qty: number) => {
    setCart((prev) =>
      prev.map((item) => (item.flower.flowerId === flowerId ? { ...item, qty } : item))
    );
  };

  const handleRemoveCartItem = (flowerId: string) => {
    setCart((prev) => prev.filter((item) => item.flower.flowerId !== flowerId));
  };

  const handleClearSellerItems = (sellerId: string) => {
    setCart((prev) => prev.filter((item) => item.flower.sellerId !== sellerId));
  };

  const clearInitialNote = useCallback(() => {
    setCheckoutInitialNote('');
  }, []);

  const handleToggleFavorite = (flowerId: string) => {
    const next = toggleFavoriteId(flowerId);
    const saved = next.includes(flowerId);
    notify(saved ? 'Saved to your tracked blooms.' : 'Removed from saved blooms.');
  };

  const handleViewSellerFlowers = (seller: SellerProfile) => {
    setSelectedSellerFilter(seller.sellerId);
    setActiveView('prices');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToSellerRegister = () => {
    setPreferSellerSetup(true);
    setActiveView('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetDemo = () => {
    resetLocalDemoData();
    setCart([]);
    notify('Sample flower market data restored.');
  };

  const navigate = (view: AppView) => {
    if (view !== 'prices') setSelectedSellerFilter(null);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col text-[#171d1a]">
      <Header
        activeView={activeView}
        onNavigate={navigate}
        userProfile={userProfile}
        isSignedIn={Boolean(session)}
        cartCount={cartCount}
        backendMode={backendMode}
        onOpenCart={() => setCartOpen(true)}
        onSignInClick={() => navigate('account')}
      />

      <main className="flex-1">
        {activeView === 'market' && (
          <>
            {/* Editorial Botanical Hero */}
            <section className="max-w-7xl mx-auto px-5 md:px-8 pt-10 pb-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#e5ddd0] text-xs font-medium text-[#173228] shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-live-dot" />
                    Direct dawn flower mandi · Live daily rates
                  </div>

                  <h1 className="font-display text-[clamp(2.5rem,4.6vw,4.1rem)] font-semibold leading-[1.06] tracking-tight text-[#171d1a] text-balance">
                    Morning blooms, priced transparently from{' '}
                    <span className="italic text-[#173228]">local stalls.</span>
                  </h1>

                  <p className="text-base md:text-lg text-[#56615b] leading-relaxed max-w-xl">
                    Track real-time flower prices with 7-day trends, mix custom bouquets in our
                    interactive studio, or open your own digital stall in seconds.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('prices')}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] transition-all cursor-pointer shadow-sm"
                    >
                      Explore price board
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('bouquet')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#fceef0] text-[#b63d4f] rounded-full hover:bg-[#f9dde1] transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" />
                      Build custom bouquet
                    </button>
                    <button
                      type="button"
                      onClick={handleSignInDemoSeller}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#173228] underline underline-offset-4 hover:opacity-75 cursor-pointer px-2"
                    >
                      <Store className="h-4 w-4" />
                      Try Seller Studio
                    </button>
                  </div>

                  {/* Compact glass metric strip */}
                  <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Live Lots', value: liveStats.availableCount },
                      { label: 'Active Stalls', value: liveStats.totalSellers },
                      { label: 'Updated Today', value: liveStats.updatedTodayCount },
                      { label: 'Open Now', value: liveStats.openSellersCount },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl bg-white/85 backdrop-blur-xs border border-[#e5ddd0] px-4 py-3"
                      >
                        <p className="text-[11px] font-medium text-[#56615b]">{stat.label}</p>
                        <p className="mt-0.5 font-mono text-2xl font-semibold text-[#171d1a] tabular-nums">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Asymmetric Photo Collage + Floating Live Deal Card */}
                <div className="lg:col-span-6 relative">
                  <div className="grid grid-cols-12 gap-3.5 items-stretch">
                    <div className="col-span-8 aspect-[4/5] rounded-3xl overflow-hidden border border-[#e5ddd0] shadow-md bg-[#f2ece2]">
                      <SafeImage
                        src={PHOTO_ASSETS.market}
                        alt="Morning artisan flower market filled with fresh cut blooms"
                        fallbackTitle="PetalKart Morning Market"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="col-span-4 flex flex-col gap-3.5">
                      <div className="flex-1 rounded-3xl overflow-hidden border border-[#e5ddd0] bg-[#f2ece2] shadow-xs">
                        <SafeImage
                          src={PHOTO_ASSETS.roses}
                          alt="Fresh crimson roses"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 rounded-3xl overflow-hidden border border-[#e5ddd0] bg-[#f2ece2] shadow-xs">
                        <SafeImage
                          src={PHOTO_ASSETS.sunflowers}
                          alt="Seasonal sunflowers bundle"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Floating Morning Deal Spotlight */}
                  {spotlightDeal && (
                    <button
                      type="button"
                      onClick={() => setSelectedFlower(spotlightDeal)}
                      className="mt-4 sm:mt-0 sm:absolute sm:-bottom-4 sm:-left-6 max-w-xs w-full sm:w-auto text-left bg-white/95 backdrop-blur-md border border-[#e5ddd0] rounded-2xl p-4 shadow-xl shadow-[#173228]/10 hover:-translate-y-0.5 transition-transform cursor-pointer flex items-center gap-3.5"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#f2ece2] shrink-0">
                        <SafeImage
                          src={PHOTO_ASSETS[spotlightDeal.imageKey]}
                          alt={spotlightDeal.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1e6a4a]">
                          <TrendingDown className="h-3.5 w-3.5" />
                          Best Morning Drop
                        </p>
                        <p className="text-sm font-semibold text-[#171d1a] truncate">
                          {spotlightDeal.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-xs font-semibold text-[#171d1a] tabular-nums">
                            {formatCurrency(spotlightDeal.pricePerUnit)}/{UNIT_LABELS[spotlightDeal.unit]}
                          </span>
                          {formatPercentDelta(
                            spotlightDeal.pricePerUnit,
                            spotlightDeal.previousPrice
                          ) && (
                            <span className="inline-flex items-center text-[11px] font-mono text-[#1e6a4a] font-semibold">
                              <ArrowDownRight className="h-3 w-3" />
                              {formatPercentDelta(
                                spotlightDeal.pricePerUnit,
                                spotlightDeal.previousPrice
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Live Morning Rate Marquee */}
            <TickerBar flowers={flowers} onSelectFlower={setSelectedFlower} />

            {/* Live Flower Catalog */}
            <FlowerMarketSection
              flowers={flowers}
              sellers={sellers}
              priceHistory={localSnap.priceHistory}
              favorites={favorites}
              loading={false}
              defaultDisplayMode="grid"
              selectedSellerFilter={null}
              selectedSellerName={null}
              onClearSellerFilter={() => setSelectedSellerFilter(null)}
              onSelectFlower={setSelectedFlower}
              onQuickAdd={(f) => handleAddToCart(f, 1)}
              onToggleFavorite={handleToggleFavorite}
              onGoToSellerRegister={handleGoToSellerRegister}
              onOpenCart={() => setCartOpen(true)}
              onOpenBouquetStudio={() => navigate('bouquet')}
              cartCount={cartCount}
            />

            {/* Creative Bouquet Studio Feature Banner */}
            <section className="max-w-7xl mx-auto px-5 md:px-8 py-6">
              <div className="rounded-3xl bg-[#173228] text-[#faf7f2] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-center space-y-5">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#f8d79b]">
                    <Leaf className="h-4 w-4" />
                    Interactive Studio · Custom Bundles
                  </div>
                  <h2 className="font-display text-3xl md:text-4xl font-semibold leading-tight text-balance">
                    Design a custom bouquet straight from today&apos;s harvest
                  </h2>
                  <p className="text-sm md:text-base text-white/80 max-w-xl leading-relaxed">
                    Mix roses, marigolds, lilies, sunflowers, and eucalyptus from live local
                    sellers. Preview your bloom palette, pick your zero-plastic wrap, and add the
                    whole bundle in one click.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => navigate('bouquet')}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#f8d79b] text-[#173228] rounded-full hover:bg-[#f2ca7d] transition-colors cursor-pointer"
                    >
                      Open Bouquet Studio
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5 min-h-[240px] relative">
                  <SafeImage
                    src={PHOTO_ASSETS.studio}
                    alt="Florist crafting a custom bouquet"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </section>

            {/* Sellers Highlight */}
            <SellersDirectory
              sellers={sellers}
              flowers={flowers}
              loading={false}
              onViewSellerFlowers={handleViewSellerFlowers}
              onSelectFlower={setSelectedFlower}
              onGoToSellerRegister={handleGoToSellerRegister}
              compact
            />
          </>
        )}

        {activeView === 'prices' && (
          <>
            <TickerBar flowers={flowers} onSelectFlower={setSelectedFlower} />
            <FlowerMarketSection
              flowers={flowers}
              sellers={sellers}
              priceHistory={localSnap.priceHistory}
              favorites={favorites}
              loading={false}
              defaultDisplayMode="table"
              selectedSellerFilter={selectedSellerFilter}
              selectedSellerName={selectedSellerName}
              onClearSellerFilter={() => setSelectedSellerFilter(null)}
              onSelectFlower={setSelectedFlower}
              onQuickAdd={(f) => handleAddToCart(f, 1)}
              onToggleFavorite={handleToggleFavorite}
              onGoToSellerRegister={handleGoToSellerRegister}
              onOpenCart={() => setCartOpen(true)}
              onOpenBouquetStudio={() => navigate('bouquet')}
              cartCount={cartCount}
              title="Live Daily Price Board"
              subtitle="Compare real-time stall rates, 7-day trend sparklines, daily shifts, and available stock."
            />
          </>
        )}

        {activeView === 'bouquet' && (
          <BouquetBuilder flowers={flowers} onAddBundleToCart={handleAddBundleToCart} />
        )}

        {activeView === 'sellers' && (
          <SellersDirectory
            sellers={sellers}
            flowers={flowers}
            loading={false}
            onViewSellerFlowers={handleViewSellerFlowers}
            onSelectFlower={setSelectedFlower}
            onGoToSellerRegister={handleGoToSellerRegister}
          />
        )}

        {activeView === 'account' && (
          <AccountPanel
            session={session}
            userProfile={userProfile}
            sellerProfile={sellerProfile}
            myFlowers={myFlowers}
            favoriteFlowers={favoriteFlowers}
            buyerOrders={buyerOrders}
            sellerOrders={sellerOrders}
            priceHistory={localSnap.priceHistory}
            busy={busy}
            errorMsg={accountError}
            preferSellerSetup={preferSellerSetup}
            onSignInGoogle={handleSignInGoogle}
            onSignInDemoBuyer={handleSignInDemoBuyer}
            onSignInDemoSeller={handleSignInDemoSeller}
            onCreateLocalAccount={handleCreateLocalAccount}
            onSignOut={handleSignOut}
            onCompleteOnboarding={handleCompleteOnboarding}
            onUpdateProfile={handleUpdateProfile}
            onSaveSeller={handleSaveSeller}
            onToggleShopOpen={handleToggleShopOpen}
            onSaveFlower={handleSaveFlower}
            onQuickPrice={handleQuickPrice}
            onUpdateStock={handleUpdateStock}
            onDeleteFlower={handleDeleteFlower}
            onPublishStarters={handlePublishStarters}
            onOrderStatus={handleOrderStatus}
            onReorder={handleReorder}
            onQuickAdd={(f) => handleAddToCart(f, 1)}
            onToggleFavorite={handleToggleFavorite}
            onResetDemoData={handleResetDemo}
          />
        )}
      </main>

      <footer className="mt-14 border-t border-[#e5ddd0] bg-white/85">
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-2xl font-semibold text-[#173228]">PetalKart</p>
            <p className="text-xs text-[#56615b] mt-1">
              Direct flower marketplace · Live daily rates, custom bouquets &amp; local stalls.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#56615b]">
            <button type="button" onClick={() => navigate('market')} className="hover:text-[#171d1a] cursor-pointer">
              Market
            </button>
            <button type="button" onClick={() => navigate('prices')} className="hover:text-[#171d1a] cursor-pointer">
              Price Board
            </button>
            <button type="button" onClick={() => navigate('bouquet')} className="hover:text-[#171d1a] cursor-pointer">
              Bouquet Studio
            </button>
            <button type="button" onClick={() => navigate('sellers')} className="hover:text-[#171d1a] cursor-pointer">
              Sellers
            </button>
            <button type="button" onClick={handleGoToSellerRegister} className="hover:text-[#171d1a] cursor-pointer">
              Sell on PetalKart
            </button>
          </div>
          <p className="text-xs text-[#56615b]">&copy; {new Date().getFullYear()} PetalKart</p>
        </div>
      </footer>

      {selectedFlower && (
        <FlowerDetailModal
          flower={flowers.find((f) => f.flowerId === selectedFlower.flowerId) ?? selectedFlower}
          seller={sellerMap.get(selectedFlower.sellerId)}
          priceHistory={localSnap.priceHistory[selectedFlower.flowerId] ?? []}
          isFavorite={favorites.includes(selectedFlower.flowerId)}
          onToggleFavorite={handleToggleFavorite}
          onClose={() => setSelectedFlower(null)}
          onAddToCart={handleAddToCart}
          onViewSellerFlowers={(sellerId) => {
            setSelectedSellerFilter(sellerId);
            setActiveView('prices');
          }}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        liveFlowers={flowers}
        sellers={sellers}
        initialNote={checkoutInitialNote}
        onClearInitialNote={clearInitialNote}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearSellerItems={handleClearSellerItems}
        onPlaceOrders={handlePlaceOrders}
        isSignedIn={Boolean(session)}
        userProfile={userProfile}
        onSignInGoogle={handleSignInGoogle}
        onSignInDemoBuyer={handleSignInDemoBuyer}
        onGoToOrders={() => navigate('account')}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#173228] text-[#faf7f2] text-sm font-medium rounded-full shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PetalKartApp />
    </ErrorBoundary>
  );
}
