import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { ArrowRight } from 'lucide-react';
import {
  type AppView,
  type CartItem,
  type FlowerListing,
  isUpdatedToday,
  type OrderRecord,
  PHOTO_ASSETS,
  type SellerProfile,
  type UserProfile,
} from './types';
import {
  auth,
  db,
  formatFriendlyError,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { SafeImage } from './components/SafeImage';
import { FlowerMarketSection } from './components/FlowerMarketSection';
import { SellersDirectory } from './components/SellersDirectory';
import { FlowerDetailModal } from './components/FlowerDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { AccountPanel } from './components/AccountPanel';

function PetalKartApp() {
  const [activeView, setActiveView] = useState<AppView>('market');
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(null);
  const [preferSellerSetup, setPreferSellerSetup] = useState(false);

  const [flowers, setFlowers] = useState<FlowerListing[]>([]);
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [flowersLoading, setFlowersLoading] = useState(true);
  const [sellersLoading, setSellersLoading] = useState(true);

  const [buyerOrders, setBuyerOrders] = useState<OrderRecord[]>([]);
  const [sellerOrders, setSellerOrders] = useState<OrderRecord[]>([]);

  const [selectedSellerFilter, setSelectedSellerFilter] = useState<string | null>(null);
  const [selectedFlower, setSelectedFlower] = useState<FlowerListing | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setUserProfile(null);
        setSellerProfile(null);
        setBuyerOrders([]);
        setSellerOrders([]);
        setAuthReady(true);
        return;
      }

      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        if (userSnap.exists()) {
          const profile = userSnap.data() as UserProfile;
          setUserProfile(profile);
          if (profile.role === 'seller') {
            const sellerSnap = await getDoc(doc(db, 'sellers', user.uid));
            setSellerProfile(sellerSnap.exists() ? (sellerSnap.data() as SellerProfile) : null);
          } else {
            setSellerProfile(null);
          }
        } else {
          setUserProfile(null);
          setSellerProfile(null);
        }
      } catch (err) {
        console.error('Failed loading user profile:', err);
        setToast(formatFriendlyError(err));
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Public live flower listings subscription (real-time day-to-day prices)
  useEffect(() => {
    const path = 'flowers';
    const q = query(collection(db, path), where('pricePerUnit', '>=', 1), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next = snap.docs.map((d) => d.data() as FlowerListing);
        setFlowers(next);
        setFlowersLoading(false);
      },
      (error) => {
        setFlowersLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, []);

  // Public flower sellers directory subscription
  useEffect(() => {
    const path = 'sellers';
    const q = query(collection(db, path), where('minimumOrderAmount', '>=', 0), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next = snap.docs.map((d) => d.data() as SellerProfile);
        setSellers(next);
        setSellersLoading(false);
      },
      (error) => {
        setSellersLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, []);

  // Private buyer orders listener (auth-gated)
  const uid = authUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = 'orders';
    const q = query(collection(db, path), where('buyerId', '==', uid), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs
          .map((d) => d.data() as OrderRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setBuyerOrders(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid]);

  // Private seller incoming orders listener (auth-gated & seller-only)
  const isSeller = userProfile?.role === 'seller';
  useEffect(() => {
    if (!authReady || !uid || !isSeller) return;
    const path = 'orders';
    const q = query(collection(db, path), where('sellerId', '==', uid), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs
          .map((d) => d.data() as OrderRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setSellerOrders(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid, isSeller]);

  const sellerMap = useMemo(() => {
    const map = new Map<string, SellerProfile>();
    for (const s of sellers) map.set(s.sellerId, s);
    return map;
  }, [sellers]);

  const myFlowers = useMemo(
    () => (uid ? flowers.filter((f) => f.sellerId === uid) : []),
    [flowers, uid]
  );

  const selectedSellerName = selectedSellerFilter
    ? sellerMap.get(selectedSellerFilter)?.shopName ?? null
    : null;

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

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

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setActiveView('account');
    } catch (err) {
      notify(formatFriendlyError(err));
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveView('market');
      notify('Signed out of PetalKart.');
    } catch (err) {
      notify(formatFriendlyError(err));
    }
  };

  const handleAddToCart = (flower: FlowerListing, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((item) => item.flower.flowerId === flower.flowerId);
      if (idx >= 0) {
        const next = [...prev];
        const maxStock = Math.max(1, flower.availableQty);
        next[idx] = {
          ...next[idx],
          flower,
          qty: Math.min(maxStock, next[idx].qty + qty),
        };
        return next;
      }
      return [...prev, { flower, qty: Math.min(Math.max(1, flower.availableQty), qty) }];
    });
    notify(`Added ${flower.name} to bag.`);
  };

  const handleUpdateCartQty = (flowerId: string, qty: number) => {
    setCart((prev) =>
      prev.map((item) => (item.flower.flowerId === flowerId ? { ...item, qty } : item))
    );
  };

  const handleRemoveCartItem = (flowerId: string) => {
    setCart((prev) => prev.filter((item) => item.flower.flowerId !== flowerId));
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

  const navigate = (view: AppView) => {
    if (view !== 'prices') setSelectedSellerFilter(null);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f7] text-[#1a201d]">
      <Header
        activeView={activeView}
        onNavigate={navigate}
        userProfile={userProfile}
        isSignedIn={Boolean(authUser)}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onSignIn={handleSignIn}
      />

      <main className="flex-1">
        {activeView === 'market' && (
          <>
            {/* Storefront Hero: balanced 2-column split */}
            <section className="max-w-7xl mx-auto px-5 md:px-8 pt-10 pb-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center py-4 lg:py-8">
                  <h1 className="font-display text-[clamp(2.35rem,4.2vw,3.6rem)] font-semibold leading-[1.08] tracking-tight text-[#1a201d] text-balance">
                    Fresh daily blooms, straight from local flower sellers.
                  </h1>
                  <p className="mt-5 text-base text-[#56605a] leading-relaxed max-w-lg">
                    PetalKart connects flower sellers and buyers on one transparent market. Compare
                    day-to-day flower prices, review full stall details, and order directly with
                    zero middlemen.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => navigate('prices')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors cursor-pointer"
                    >
                      Explore live prices
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleGoToSellerRegister}
                      className="text-sm font-medium text-[#1a201d] underline underline-offset-4 hover:text-[#1e3a2f] transition-colors cursor-pointer"
                    >
                      Register as a flower seller
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] lg:min-h-[420px] rounded-lg overflow-hidden border border-[#e4dfd6] bg-[#f2efea]">
                    <SafeImage
                      src={PHOTO_ASSETS.market}
                      alt="Morning artisan flower market filled with fresh cut roses, lilies, marigolds, and eucalyptus"
                      fallbackTitle="PetalKart Morning Market"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Full-width 4-column hairline stat strip */}
              <div className="mt-10 pt-6 border-t border-[#e4dfd6] grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-xs text-[#56605a]">Available Flower Lots</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#1a201d] tabular-nums">
                    {flowersLoading ? '—' : liveStats.availableCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#56605a]">Registered Sellers</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#1a201d] tabular-nums">
                    {sellersLoading ? '—' : liveStats.totalSellers}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#56605a]">Prices Updated Today</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#1a201d] tabular-nums">
                    {flowersLoading ? '—' : liveStats.updatedTodayCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#56605a]">Shops Open Today</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#1a201d] tabular-nums">
                    {sellersLoading ? '—' : liveStats.openSellersCount}
                  </p>
                </div>
              </div>
            </section>

            {/* Featured Today's Flowers & Live Price Board */}
            <FlowerMarketSection
              flowers={flowers}
              loading={flowersLoading}
              defaultDisplayMode="grid"
              selectedSellerFilter={null}
              selectedSellerName={null}
              onClearSellerFilter={() => setSelectedSellerFilter(null)}
              onSelectFlower={setSelectedFlower}
              onQuickAdd={(f) => handleAddToCart(f, 1)}
              onGoToSellerRegister={handleGoToSellerRegister}
              onOpenCart={() => setCartOpen(true)}
              cartCount={cartCount}
            />

            {/* Sellers Highlight */}
            <SellersDirectory
              sellers={sellers}
              flowers={flowers}
              loading={sellersLoading}
              onViewSellerFlowers={handleViewSellerFlowers}
              onSelectFlower={setSelectedFlower}
              onGoToSellerRegister={handleGoToSellerRegister}
              compact
            />
          </>
        )}

        {activeView === 'prices' && (
          <FlowerMarketSection
            flowers={flowers}
            loading={flowersLoading}
            defaultDisplayMode="table"
            selectedSellerFilter={selectedSellerFilter}
            selectedSellerName={selectedSellerName}
            onClearSellerFilter={() => setSelectedSellerFilter(null)}
            onSelectFlower={setSelectedFlower}
            onQuickAdd={(f) => handleAddToCart(f, 1)}
            onGoToSellerRegister={handleGoToSellerRegister}
            onOpenCart={() => setCartOpen(true)}
            cartCount={cartCount}
            title="Live Daily Flower Prices"
            subtitle="Compare real-time rates, daily price movements, and stock across every registered seller."
          />
        )}

        {activeView === 'sellers' && (
          <SellersDirectory
            sellers={sellers}
            flowers={flowers}
            loading={sellersLoading}
            onViewSellerFlowers={handleViewSellerFlowers}
            onSelectFlower={setSelectedFlower}
            onGoToSellerRegister={handleGoToSellerRegister}
          />
        )}

        {activeView === 'account' && (
          <AccountPanel
            authUser={authUser}
            userProfile={userProfile}
            sellerProfile={sellerProfile}
            myFlowers={myFlowers}
            buyerOrders={buyerOrders}
            sellerOrders={sellerOrders}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onProfileSaved={(p) => setUserProfile(p)}
            onSellerSaved={(s) => setSellerProfile(s)}
            onNotify={notify}
            preferSellerSetup={preferSellerSetup}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[#e4dfd6] bg-white">
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-xl font-semibold text-[#1e3a2f]">PetalKart</p>
            <p className="text-xs text-[#56605a] mt-1">
              Direct flower marketplace for daily rates, verified sellers, and local buyers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#56605a]">
            <button
              type="button"
              onClick={() => navigate('market')}
              className="hover:text-[#1a201d] cursor-pointer"
            >
              Market
            </button>
            <button
              type="button"
              onClick={() => navigate('prices')}
              className="hover:text-[#1a201d] cursor-pointer"
            >
              Live Prices
            </button>
            <button
              type="button"
              onClick={() => navigate('sellers')}
              className="hover:text-[#1a201d] cursor-pointer"
            >
              Sellers
            </button>
            <button
              type="button"
              onClick={handleGoToSellerRegister}
              className="hover:text-[#1a201d] cursor-pointer"
            >
              Sell on PetalKart
            </button>
          </div>
          <p className="text-xs text-[#56605a]">
            &copy; {new Date().getFullYear()} PetalKart
          </p>
        </div>
      </footer>

      {selectedFlower && (
        <FlowerDetailModal
          flower={selectedFlower}
          seller={sellerMap.get(selectedFlower.sellerId)}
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
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        isSignedIn={Boolean(authUser)}
        userId={authUser?.uid ?? null}
        userProfile={userProfile}
        onSignIn={handleSignIn}
        onGoToOrders={() => setActiveView('account')}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-[#1a201d] text-white text-sm rounded-md shadow-md whitespace-nowrap"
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
