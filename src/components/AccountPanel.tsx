import { useEffect, useState } from 'react';
import { LogOut, RotateCcw, Sparkles, Store, User as UserIcon } from 'lucide-react';
import {
  type AuthSession,
  cleanStr,
  EMAIL_PATTERN,
  type FlowerListing,
  type OrderRecord,
  type OrderStatus,
  type SellerProfile,
  type UserProfile,
  type UserRole,
} from '../types';
import { PHOTO_ASSETS } from '../lib/assets';
import { isFirebaseConfigured } from '../lib/firebase';
import { SafeImage } from './SafeImage';
import { type SellerFormPayload, SellerShopForm } from './SellerShopForm';
import { type FlowerWritePayload, SellerStudio } from './SellerStudio';
import { ConsumerAccount } from './ConsumerAccount';

interface AccountPanelProps {
  session: AuthSession | null;
  userProfile: UserProfile | null;
  sellerProfile: SellerProfile | null;
  myFlowers: FlowerListing[];
  favoriteFlowers: FlowerListing[];
  buyerOrders: OrderRecord[];
  sellerOrders: OrderRecord[];
  priceHistory: Record<string, number[]>;
  busy: boolean;
  errorMsg: string;
  preferSellerSetup?: boolean;
  onSignInGoogle: () => void;
  onSignInDemoBuyer: () => void;
  onSignInDemoSeller: () => void;
  onCreateLocalAccount: (name: string, email: string) => void;
  onSignOut: () => void;
  onCompleteOnboarding: (payload: {
    role: UserRole;
    displayName: string;
    phone: string;
    deliveryAddress: string;
    preferredArea: string;
  }) => Promise<void>;
  onUpdateProfile: (payload: {
    displayName: string;
    phone: string;
    deliveryAddress: string;
    preferredArea: string;
  }) => Promise<void>;
  onSaveSeller: (payload: SellerFormPayload) => Promise<void>;
  onToggleShopOpen: () => Promise<void>;
  onSaveFlower: (payload: FlowerWritePayload) => Promise<void>;
  onQuickPrice: (flower: FlowerListing, nextPrice: number) => Promise<void>;
  onUpdateStock: (flower: FlowerListing, nextQty: number, nextAvailable: boolean) => Promise<void>;
  onDeleteFlower: (flower: FlowerListing) => Promise<void>;
  onPublishStarters: () => Promise<void>;
  onOrderStatus: (order: OrderRecord, nextStatus: OrderStatus) => Promise<void>;
  onReorder: (order: OrderRecord) => void;
  onQuickAdd: (flower: FlowerListing) => void;
  onToggleFavorite: (flowerId: string) => void;
  onResetDemoData: () => void;
}

export function AccountPanel({
  session,
  userProfile,
  sellerProfile,
  myFlowers,
  favoriteFlowers,
  buyerOrders,
  sellerOrders,
  priceHistory,
  busy,
  errorMsg,
  preferSellerSetup = false,
  onSignInGoogle,
  onSignInDemoBuyer,
  onSignInDemoSeller,
  onCreateLocalAccount,
  onSignOut,
  onCompleteOnboarding,
  onUpdateProfile,
  onSaveSeller,
  onToggleShopOpen,
  onSaveFlower,
  onQuickPrice,
  onUpdateStock,
  onDeleteFlower,
  onPublishStarters,
  onOrderStatus,
  onReorder,
  onQuickAdd,
  onToggleFavorite,
  onResetDemoData,
}: AccountPanelProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    preferSellerSetup ? 'seller' : 'consumer'
  );
  const [upgradeMode, setUpgradeMode] = useState(false);

  // Quick local account form when signed out
  const [localName, setLocalName] = useState('');
  const [localEmail, setLocalEmail] = useState('');
  const [localErr, setLocalErr] = useState('');

  // Onboarding form
  const [onbName, setOnbName] = useState(session?.displayName || '');
  const [onbPhone, setOnbPhone] = useState('');
  const [onbArea, setOnbArea] = useState('');
  const [onbAddress, setOnbAddress] = useState('');

  useEffect(() => {
    if (preferSellerSetup) setSelectedRole('seller');
  }, [preferSellerSetup]);

  useEffect(() => {
    if (session?.displayName) {
      setOnbName((prev) => prev || session.displayName);
    }
  }, [session]);

  // 1. Signed-out view: instant demo options + custom local account + optional Google Sign-In
  if (!session) {
    const handleLocalCreate = (e: React.FormEvent) => {
      e.preventDefault();
      setLocalErr('');
      const n = cleanStr(localName, 80);
      const em = cleanStr(localEmail, 120);
      if (n.length < 2) return setLocalErr('Enter your full name.');
      if (!EMAIL_PATTERN.test(em)) return setLocalErr('Enter a valid email address.');
      onCreateLocalAccount(n, em);
    };

    return (
      <section className="max-w-5xl mx-auto px-5 md:px-8 py-14 space-y-6">
        <div className="bg-white border border-[#e5ddd0] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm">
          <div className="lg:col-span-5 bg-[#f2ece2] relative min-h-[260px]">
            <SafeImage
              src={PHOTO_ASSETS.studio}
              alt="Florist preparing fresh bouquets"
              fallbackTitle="PetalKart Accounts"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#171d1a]/80 to-transparent text-white">
              <p className="text-xs font-medium text-[#f8d79b]">Zero setup required</p>
              <p className="font-display text-xl font-semibold mt-0.5">
                Explore live buying &amp; selling right away
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-7 md:p-10 space-y-6">
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#171d1a] text-balance">
                Sign in to PetalKart
              </h1>
              <p className="mt-2 text-sm text-[#56615b] leading-relaxed">
                Jump straight in with an instant local account — everything saves across refreshes
                and syncs live across tabs — or sign in with Google if Cloud Sync is enabled.
              </p>
            </div>

            {/* Instant 1-click workspaces */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onSignInDemoBuyer}
                className="p-4 rounded-2xl bg-[#e6efe9]/70 border border-[#173228]/20 hover:border-[#173228] text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <UserIcon className="h-5 w-5 text-[#173228]" />
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#173228]">
                    1-click
                  </span>
                </div>
                <p className="font-semibold text-[#171d1a] mt-2">Try Buyer Account</p>
                <p className="text-xs text-[#56615b] mt-0.5">
                  Priya Sharma · 3 sample orders ready to track
                </p>
              </button>

              <button
                type="button"
                onClick={onSignInDemoSeller}
                className="p-4 rounded-2xl bg-[#fdf4e3] border border-[#d48b22]/30 hover:border-[#d48b22] text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <Store className="h-5 w-5 text-[#9a6312]" />
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#9a6312]">
                    1-click
                  </span>
                </div>
                <p className="font-semibold text-[#171d1a] mt-2">Open Seller Studio</p>
                <p className="text-xs text-[#56615b] mt-0.5">
                  Lakshmi Fresh Blooms · Edit live prices &amp; orders
                </p>
              </button>
            </div>

            {/* Custom local account */}
            <form
              onSubmit={handleLocalCreate}
              className="p-4 rounded-2xl bg-[#faf7f2] border border-[#e5ddd0] space-y-3"
            >
              <p className="text-xs font-semibold text-[#171d1a] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#c84b5b]" />
                Or create your own fresh account
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  placeholder="Your full name"
                  className="px-3.5 py-2 text-sm bg-white border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
                />
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={localEmail}
                  onChange={(e) => setLocalEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="px-3.5 py-2 text-sm bg-white border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
                />
              </div>
              {localErr && <p className="text-xs text-[#b63d4f]">{localErr}</p>}
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] cursor-pointer"
              >
                Continue locally
              </button>
            </form>

            {/* Optional Google Sign-In */}
            {isFirebaseConfigured && (
              <div className="pt-2 border-t border-[#eee7da] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#56615b]">Have a verified Google account?</span>
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="px-4 py-2 text-xs font-semibold border border-[#e5ddd0] bg-white text-[#171d1a] rounded-full hover:border-[#173228] cursor-pointer"
                >
                  Continue with Google (Cloud)
                </button>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-[#b63d4f] bg-[#fceef0] border border-[#f5d0d4] rounded-xl p-3">
                {errorMsg}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 text-xs text-[#56615b] hover:text-[#171d1a] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset local sample data
          </button>
        </div>
      </section>
    );
  }

  // 2. Role & User Onboarding
  if (!userProfile) {
    const handleOnb = async (e: React.FormEvent) => {
      e.preventDefault();
      await onCompleteOnboarding({
        role: selectedRole,
        displayName: cleanStr(onbName || session.displayName || 'PetalKart User', 80),
        phone: cleanStr(onbPhone, 24),
        deliveryAddress: cleanStr(onbAddress, 240),
        preferredArea: cleanStr(onbArea, 80),
      });
    };

    return (
      <section className="max-w-2xl mx-auto px-5 md:px-8 py-14">
        <div className="bg-white border border-[#e5ddd0] rounded-2xl p-8 space-y-6 shadow-xs">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#171d1a]">
              Set up your PetalKart account
            </h1>
            <p className="text-sm text-[#56615b] mt-1">
              Signed in as {session.email}. Choose how you&apos;d like to start.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSelectedRole('consumer')}
              className={`p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedRole === 'consumer'
                  ? 'border-[#173228] bg-[#e6efe9]/70'
                  : 'border-[#e5ddd0] bg-white hover:border-[#173228]/40'
              }`}
            >
              <UserIcon className="h-5 w-5 text-[#173228] mb-2" />
              <div className="font-semibold text-[#171d1a]">Join as Buyer</div>
              <p className="text-xs text-[#56615b] mt-1 leading-relaxed">
                Track daily rates, mix custom bouquets, and place orders.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('seller')}
              className={`p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedRole === 'seller'
                  ? 'border-[#173228] bg-[#e6efe9]/70'
                  : 'border-[#e5ddd0] bg-white hover:border-[#173228]/40'
              }`}
            >
              <Store className="h-5 w-5 text-[#173228] mb-2" />
              <div className="font-semibold text-[#171d1a]">Register as Seller</div>
              <p className="text-xs text-[#56615b] mt-1 leading-relaxed">
                Publish your shop details, post live prices, and manage orders.
              </p>
            </button>
          </div>

          <form onSubmit={handleOnb} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#56615b] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={onbName}
                  onChange={(e) => setOnbName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#56615b] mb-1">Phone Number</label>
                <input
                  type="tel"
                  maxLength={24}
                  value={onbPhone}
                  onChange={(e) => setOnbPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#56615b] mb-1">
                Preferred Market Area
              </label>
              <input
                type="text"
                maxLength={80}
                value={onbArea}
                onChange={(e) => setOnbArea(e.target.value)}
                placeholder="e.g., Dadar Flower Market, KR Market"
                className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
              />
            </div>
            {selectedRole === 'consumer' && (
              <div>
                <label className="block text-xs font-medium text-[#56615b] mb-1">
                  Default Delivery Address
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={onbAddress}
                  onChange={(e) => setOnbAddress(e.target.value)}
                  placeholder="Optional — speeds up checkout"
                  className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
                />
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-[#b63d4f] bg-[#fceef0] border border-[#f5d0d4] rounded-xl p-3">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={onSignOut}
                className="text-xs text-[#56615b] hover:text-[#171d1a] cursor-pointer"
              >
                Sign out
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] disabled:opacity-60 cursor-pointer"
              >
                {busy
                  ? 'Saving...'
                  : selectedRole === 'seller'
                    ? 'Continue to shop setup'
                    : 'Complete buyer profile'}
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  // 3. Seller shop registration (or consumer upgrading to seller)
  if ((userProfile.role === 'seller' && !sellerProfile) || upgradeMode) {
    return (
      <section className="max-w-4xl mx-auto px-5 md:px-8 py-12 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-[#56615b]">{userProfile.email}</p>
            <h1 className="font-display text-3xl font-semibold text-[#171d1a]">
              Seller Onboarding
            </h1>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-sm text-[#56615b] hover:text-[#171d1a] cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
        <SellerShopForm
          isEdit={false}
          initialSeller={sellerProfile}
          defaultOwnerName={userProfile.displayName}
          defaultEmail={userProfile.email}
          busy={busy}
          onCancel={upgradeMode ? () => setUpgradeMode(false) : undefined}
          onSubmit={async (payload) => {
            await onSaveSeller(payload);
            setUpgradeMode(false);
          }}
        />
      </section>
    );
  }

  // 4. Seller Studio
  if (userProfile.role === 'seller' && sellerProfile) {
    return (
      <SellerStudio
        sellerProfile={sellerProfile}
        myFlowers={myFlowers}
        sellerOrders={sellerOrders}
        priceHistory={priceHistory}
        busy={busy}
        errorMsg={errorMsg}
        onSignOut={onSignOut}
        onToggleOpen={onToggleShopOpen}
        onSaveSeller={onSaveSeller}
        onSaveFlower={onSaveFlower}
        onQuickPrice={onQuickPrice}
        onUpdateStock={onUpdateStock}
        onDeleteFlower={onDeleteFlower}
        onPublishStarters={onPublishStarters}
        onOrderStatus={onOrderStatus}
      />
    );
  }

  // 5. Buyer Account
  return (
    <ConsumerAccount
      userProfile={userProfile}
      buyerOrders={buyerOrders}
      favoriteFlowers={favoriteFlowers}
      busy={busy}
      errorMsg={errorMsg}
      onSignOut={onSignOut}
      onUpgradeToSeller={() => setUpgradeMode(true)}
      onUpdateProfile={onUpdateProfile}
      onCancelOrder={(order) => onOrderStatus(order, 'cancelled')}
      onReorder={onReorder}
      onQuickAdd={onQuickAdd}
      onToggleFavorite={onToggleFavorite}
    />
  );
}
