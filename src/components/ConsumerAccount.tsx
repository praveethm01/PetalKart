import { useEffect, useState } from 'react';
import { Check, Heart, LogOut, RotateCw, Store } from 'lucide-react';
import {
  cleanStr,
  type FlowerListing,
  formatCurrency,
  formatRelativeTime,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STEPS,
  type OrderRecord,
  type OrderStatus,
  UNIT_LABELS,
  type UserProfile,
} from '../types';
import { PHOTO_ASSETS } from '../lib/assets';
import { SafeImage } from './SafeImage';

interface ConsumerAccountProps {
  userProfile: UserProfile;
  buyerOrders: OrderRecord[];
  favoriteFlowers: FlowerListing[];
  busy: boolean;
  errorMsg: string;
  onSignOut: () => void;
  onUpgradeToSeller: () => void;
  onUpdateProfile: (payload: {
    displayName: string;
    phone: string;
    deliveryAddress: string;
    preferredArea: string;
  }) => Promise<void>;
  onCancelOrder: (order: OrderRecord) => Promise<void>;
  onReorder: (order: OrderRecord) => void;
  onQuickAdd: (flower: FlowerListing) => void;
  onToggleFavorite: (flowerId: string) => void;
}

const STATUS_INDEX: Record<OrderStatus, number> = {
  pending: 0,
  confirmed: 1,
  ready: 2,
  completed: 3,
  cancelled: -1,
};

export function ConsumerAccount({
  userProfile,
  buyerOrders,
  favoriteFlowers,
  busy,
  errorMsg,
  onSignOut,
  onUpgradeToSeller,
  onUpdateProfile,
  onCancelOrder,
  onReorder,
  onQuickAdd,
  onToggleFavorite,
}: ConsumerAccountProps) {
  const [consumerTab, setConsumerTab] = useState<'orders' | 'favorites' | 'profile'>('orders');
  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [phone, setPhone] = useState(userProfile.phone);
  const [deliveryAddress, setDeliveryAddress] = useState(userProfile.deliveryAddress);
  const [preferredArea, setPreferredArea] = useState(userProfile.preferredArea);

  useEffect(() => {
    setDisplayName(userProfile.displayName);
    setPhone(userProfile.phone);
    setDeliveryAddress(userProfile.deliveryAddress);
    setPreferredArea(userProfile.preferredArea);
  }, [userProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanStr(displayName, 80);
    if (!cleaned) return;
    await onUpdateProfile({
      displayName: cleaned,
      phone: cleanStr(phone, 24),
      deliveryAddress: cleanStr(deliveryAddress, 240),
      preferredArea: cleanStr(preferredArea, 80),
    });
  };

  return (
    <section className="max-w-5xl mx-auto px-5 md:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e5ddd0]">
        <div>
          <p className="text-xs font-medium text-[#4b7a63]">
            Buyer Account · {userProfile.email}
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold text-[#171d1a]">
            {userProfile.displayName}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onUpgradeToSeller}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#e5ddd0] bg-white text-[#171d1a] rounded-full hover:border-[#173228] cursor-pointer whitespace-nowrap"
          >
            <Store className="h-3.5 w-3.5" />
            Become a seller
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-xs text-[#56615b] hover:text-[#171d1a] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f2ece2] rounded-full w-fit">
        <button
          type="button"
          onClick={() => setConsumerTab('orders')}
          className={`px-4 py-2 text-xs font-semibold rounded-full cursor-pointer transition-all ${
            consumerTab === 'orders'
              ? 'bg-white text-[#171d1a] shadow-xs'
              : 'text-[#56615b] hover:text-[#171d1a]'
          }`}
        >
          My Orders ({buyerOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setConsumerTab('favorites')}
          className={`px-4 py-2 text-xs font-semibold rounded-full cursor-pointer transition-all ${
            consumerTab === 'favorites'
              ? 'bg-white text-[#171d1a] shadow-xs'
              : 'text-[#56615b] hover:text-[#171d1a]'
          }`}
        >
          Saved Blooms ({favoriteFlowers.length})
        </button>
        <button
          type="button"
          onClick={() => setConsumerTab('profile')}
          className={`px-4 py-2 text-xs font-semibold rounded-full cursor-pointer transition-all ${
            consumerTab === 'profile'
              ? 'bg-white text-[#171d1a] shadow-xs'
              : 'text-[#56615b] hover:text-[#171d1a]'
          }`}
        >
          Delivery Profile
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs text-[#b63d4f] bg-[#fceef0] border border-[#f5d0d4] rounded-xl p-3">
          {errorMsg}
        </p>
      )}

      {consumerTab === 'orders' && (
        <div className="space-y-5">
          {buyerOrders.length === 0 ? (
            <div className="bg-white border border-[#e5ddd0] rounded-2xl p-12 text-center">
              <p className="font-display text-2xl text-[#171d1a]">No orders placed yet</p>
              <p className="text-sm text-[#56615b] mt-1">
                When you order flowers from a seller, live progress steps appear here.
              </p>
            </div>
          ) : (
            buyerOrders.map((order) => {
              const stepIdx = STATUS_INDEX[order.status];
              return (
                <article
                  key={order.orderId}
                  className="bg-white border border-[#e5ddd0] rounded-2xl p-6 space-y-4 shadow-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#eee7da]">
                    <div>
                      <p className="font-mono text-xs text-[#56615b]">
                        {order.orderId} · {formatRelativeTime(order.createdAt)}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#171d1a] mt-0.5">
                        {order.shopName}
                      </h3>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-lg font-semibold text-[#171d1a] tabular-nums">
                        {formatCurrency(order.totalAmount)}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          order.status === 'cancelled' ? 'text-[#b63d4f]' : 'text-[#173228]'
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </p>
                    </div>
                  </div>

                  {/* Visual Order Progress Stepper */}
                  {order.status !== 'cancelled' && (
                    <div className="grid grid-cols-4 gap-2 py-2">
                      {ORDER_STATUS_STEPS.map((step, i) => {
                        const done = i <= stepIdx;
                        return (
                          <div key={step.status} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                done ? 'bg-[#173228]' : 'bg-[#e5ddd0]'
                              }`}
                            />
                            <div className="flex items-center gap-1 text-[11px] font-medium">
                              {done && <Check className="h-3 w-3 text-[#173228]" />}
                              <span className={done ? 'text-[#171d1a]' : 'text-[#56615b]'}>
                                {step.label}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-sm text-[#171d1a]">{order.itemsSummary}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#56615b] pt-1">
                    <span>
                      {order.fulfillmentType === 'delivery'
                        ? `Delivery to: ${order.deliveryAddress}`
                        : 'Stall pickup'}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="inline-flex items-center gap-1 font-semibold text-[#173228] hover:underline underline-offset-4 cursor-pointer"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Reorder
                      </button>
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void onCancelOrder(order)}
                          className="text-[#b63d4f] font-semibold underline underline-offset-4 cursor-pointer"
                        >
                          Cancel order
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {consumerTab === 'favorites' && (
        <div className="space-y-4">
          {favoriteFlowers.length === 0 ? (
            <div className="bg-white border border-[#e5ddd0] rounded-2xl p-12 text-center">
              <p className="font-display text-2xl text-[#171d1a]">No saved blooms yet</p>
              <p className="text-sm text-[#56615b] mt-1">
                Tap the heart icon on any flower card to track its daily price changes here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {favoriteFlowers.map((flower) => {
                const soldOut = !flower.isAvailable || flower.availableQty <= 0;
                return (
                  <div
                    key={flower.flowerId}
                    className="bg-white border border-[#e5ddd0] rounded-2xl p-4 flex items-center gap-4"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#f2ece2] shrink-0">
                      <SafeImage
                        src={PHOTO_ASSETS[flower.imageKey]}
                        alt={flower.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-[#171d1a] truncate">
                        {flower.name}
                      </h3>
                      <p className="text-xs text-[#56615b] truncate">{flower.shopName}</p>
                      <p className="font-mono text-sm font-semibold text-[#171d1a] mt-1 tabular-nums">
                        {formatCurrency(flower.pricePerUnit)}/{UNIT_LABELS[flower.unit]}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label="Remove favorite"
                        onClick={() => onToggleFavorite(flower.flowerId)}
                        className="p-1.5 rounded-full hover:bg-[#fceef0] cursor-pointer"
                      >
                        <Heart className="h-4 w-4 fill-[#c84b5b] text-[#c84b5b]" />
                      </button>
                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={() => onQuickAdd(flower)}
                        className="px-3 py-1 text-xs font-semibold rounded-full bg-[#173228] text-white disabled:bg-[#f2ece2] disabled:text-[#56615b] cursor-pointer"
                      >
                        {soldOut ? 'Sold out' : '+ Bag'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {consumerTab === 'profile' && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#e5ddd0] rounded-2xl p-6 md:p-8 space-y-4 max-w-2xl shadow-xs"
        >
          <h2 className="font-display text-2xl font-semibold text-[#171d1a]">
            Saved Contact &amp; Delivery Details
          </h2>
          <div>
            <label className="block text-xs font-medium text-[#56615b] mb-1">Full Name</label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#56615b] mb-1">Phone Number</label>
            <input
              type="tel"
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#56615b] mb-1">
              Preferred Market Area
            </label>
            <input
              type="text"
              maxLength={80}
              value={preferredArea}
              onChange={(e) => setPreferredArea(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#56615b] mb-1">
              Default Delivery Address
            </label>
            <textarea
              rows={3}
              maxLength={240}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-6 py-2.5 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      )}
    </section>
  );
}
