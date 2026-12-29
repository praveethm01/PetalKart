import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  type CartItem,
  cleanStr,
  type FlowerListing,
  formatCurrency,
  type FulfillmentType,
  makeSafeId,
  type OrderItem,
  type PaymentMethod,
  type SellerProfile,
  UNIT_LABELS,
  type UserProfile,
} from '../types';
import { PHOTO_ASSETS } from '../lib/assets';
import { formatFriendlyError } from '../lib/firebase';
import { SafeImage } from './SafeImage';

export interface OrderDraftInput {
  orderId: string;
  sellerId: string;
  shopName: string;
  buyerName: string;
  buyerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  itemsSummary: string;
  items: OrderItem[];
  totalAmount: number;
  notes: string;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  liveFlowers: FlowerListing[];
  sellers: SellerProfile[];
  initialNote: string;
  onClearInitialNote: () => void;
  onUpdateQty: (flowerId: string, qty: number) => void;
  onRemoveItem: (flowerId: string) => void;
  onClearSellerItems: (sellerId: string) => void;
  onPlaceOrders: (drafts: OrderDraftInput[]) => Promise<{
    succeeded: string[];
    failedSellerIds: string[];
    error?: string;
  }>;
  isSignedIn: boolean;
  userProfile: UserProfile | null;
  onSignInGoogle: () => void;
  onSignInDemoBuyer: () => void;
  onGoToOrders: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  liveFlowers,
  sellers,
  initialNote,
  onClearInitialNote,
  onUpdateQty,
  onRemoveItem,
  onClearSellerItems,
  onPlaceOrders,
  isSignedIn,
  userProfile,
  onSignInGoogle,
  onSignInDemoBuyer,
  onGoToOrders,
}: CartDrawerProps) {
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedIds, setConfirmedIds] = useState<string[] | null>(null);

  const wasOpenRef = useRef(false);

  // Hydrate inputs cleanly once when drawer transitions from closed -> open (no snap-back bug!)
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setBuyerName((prev) => prev || userProfile?.displayName || '');
      setBuyerPhone((prev) => prev || userProfile?.phone || '');
      setDeliveryAddress((prev) => prev || userProfile?.deliveryAddress || '');
    }
    if (open && initialNote) {
      setNotes(initialNote);
      onClearInitialNote();
    }
    wasOpenRef.current = open;
  }, [open, userProfile, initialNote, onClearInitialNote]);

  const liveFlowerMap = useMemo(() => {
    const map = new Map<string, FlowerListing>();
    for (const f of liveFlowers) map.set(f.flowerId, f);
    return map;
  }, [liveFlowers]);

  const sellerMap = useMemo(() => {
    const map = new Map<string, SellerProfile>();
    for (const s of sellers) map.set(s.sellerId, s);
    return map;
  }, [sellers]);

  const syncedItems = useMemo(
    () =>
      items.map((item) => {
        const live = liveFlowerMap.get(item.flower.flowerId) ?? item.flower;
        return {
          flower: live,
          qty: Math.max(1, Math.min(Math.max(1, live.availableQty), item.qty)),
        };
      }),
    [items, liveFlowerMap]
  );

  const groupedBySeller = useMemo(() => {
    const map = new Map<
      string,
      { shopName: string; minOrder: number; items: CartItem[]; subtotal: number }
    >();
    for (const item of syncedItems) {
      const existing = map.get(item.flower.sellerId);
      const lineTotal = item.flower.pricePerUnit * item.qty;
      const sellerMin = sellerMap.get(item.flower.sellerId)?.minimumOrderAmount ?? 0;
      if (existing) {
        existing.items.push(item);
        existing.subtotal += lineTotal;
      } else {
        map.set(item.flower.sellerId, {
          shopName: item.flower.shopName,
          minOrder: sellerMin,
          items: [item],
          subtotal: lineTotal,
        });
      }
    }
    return Array.from(map.entries());
  }, [syncedItems, sellerMap]);

  const grandTotal = useMemo(
    () => syncedItems.reduce((sum, item) => sum + item.flower.pricePerUnit * item.qty, 0),
    [syncedItems]
  );

  if (!open) return null;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isSignedIn) {
      setErrorMsg('Sign in with Instant Demo Account or Google to send your order.');
      return;
    }

    const name = cleanStr(buyerName, 80);
    const phone = cleanStr(buyerPhone, 24);
    const address = fulfillmentType === 'delivery' ? cleanStr(deliveryAddress, 240) : '';
    const orderNotes = cleanStr(notes, 240);

    if (name.length < 1) {
      setErrorMsg('Please enter your name for the order.');
      return;
    }
    if (phone.length < 6) {
      setErrorMsg('Please enter a valid phone number (at least 6 digits).');
      return;
    }
    if (fulfillmentType === 'delivery' && address.length < 4) {
      setErrorMsg('Please enter a delivery address or switch to stall pickup.');
      return;
    }

    setSubmitting(true);
    try {
      const drafts: OrderDraftInput[] = groupedBySeller.map(([sellerId, group]) => {
        const orderItems: OrderItem[] = group.items.slice(0, 15).map((ci) => ({
          flowerId: ci.flower.flowerId,
          name: cleanStr(ci.flower.name, 80),
          unit: ci.flower.unit,
          qty: Math.max(1, Math.min(1000, Math.round(ci.qty))),
          pricePerUnit: Math.max(1, Math.min(100000, ci.flower.pricePerUnit)),
        }));
        const itemsSummary = cleanStr(
          orderItems.map((oi) => `${oi.qty} ${UNIT_LABELS[oi.unit]} ${oi.name}`).join(', '),
          400
        );
        return {
          orderId: makeSafeId('ord'),
          sellerId,
          shopName: cleanStr(group.shopName, 80),
          buyerName: name,
          buyerPhone: phone,
          fulfillmentType,
          deliveryAddress: address,
          paymentMethod,
          itemsSummary,
          items: orderItems,
          totalAmount: Math.max(1, Math.min(1000000, group.subtotal)),
          notes: orderNotes,
        };
      });

      const result = await onPlaceOrders(drafts);

      // Remove only sellers whose order actually succeeded (prevents duplicate retry orders)
      const failedSet = new Set(result.failedSellerIds);
      for (const d of drafts) {
        if (!failedSet.has(d.sellerId)) {
          onClearSellerItems(d.sellerId);
        }
      }

      if (result.succeeded.length > 0 && result.failedSellerIds.length === 0) {
        setConfirmedIds(result.succeeded);
        setNotes('');
      } else if (result.error) {
        setErrorMsg(result.error);
      }
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setConfirmedIds(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
      onClick={resetAndClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your Flower Bag"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#e5ddd0] shadow-2xl"
      >
        <div className="px-6 py-5 border-b border-[#e5ddd0] flex items-center justify-between bg-[#faf7f2]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#171d1a]">Your Bag</h2>
            <p className="text-xs text-[#56615b] tabular-nums">
              {syncedItems.length} {syncedItems.length === 1 ? 'lot' : 'lots'}
              {groupedBySeller.length > 1 ? ` across ${groupedBySeller.length} sellers` : ''}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close bag"
            onClick={resetAndClose}
            className="p-2 text-[#56615b] hover:text-[#171d1a] rounded-full hover:bg-[#f2ece2] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {confirmedIds ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#e6efe9] text-[#173228] flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-9 w-9" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#171d1a]">
                Order sent to {confirmedIds.length === 1 ? 'seller' : 'sellers'}
              </h3>
              <p className="text-sm text-[#56615b] leading-relaxed">
                Stock has been reserved and your order is awaiting seller confirmation. Track live
                progress from your account anytime.
              </p>
              <div className="bg-[#faf7f2] border border-[#e5ddd0] rounded-xl p-4 text-left space-y-1">
                <p className="text-xs font-medium text-[#56615b]">Order Reference</p>
                {confirmedIds.map((id) => (
                  <p key={id} className="font-mono text-xs text-[#171d1a]">
                    {id}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onGoToOrders();
                  }}
                  className="w-full py-3 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] cursor-pointer"
                >
                  Track my orders
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full py-2.5 text-sm font-medium border border-[#e5ddd0] rounded-full text-[#171d1a] cursor-pointer"
                >
                  Continue browsing
                </button>
              </div>
            </div>
          ) : syncedItems.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-display text-2xl text-[#171d1a]">Your bag is empty</p>
              <p className="text-sm text-[#56615b]">
                Browse live flower prices or compose a custom bundle in the Bouquet Studio.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-5">
                {groupedBySeller.map(([sellerId, group]) => {
                  const belowMin = group.minOrder > 0 && group.subtotal < group.minOrder;
                  return (
                    <div key={sellerId} className="space-y-3">
                      <div className="flex items-center justify-between text-xs border-b border-[#e5ddd0] pb-1.5">
                        <span className="font-semibold text-[#171d1a]">{group.shopName}</span>
                        <span className="font-mono text-[#56615b] tabular-nums">
                          {formatCurrency(group.subtotal)}
                        </span>
                      </div>

                      {belowMin && (
                        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-[#fdf4e3] text-[#8a5a14] text-[11px]">
                          <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span>
                            Seller minimum is {formatCurrency(group.minOrder)}. Add{' '}
                            {formatCurrency(group.minOrder - group.subtotal)} more from this shop if
                            requesting delivery.
                          </span>
                        </div>
                      )}

                      {group.items.map(({ flower, qty }) => (
                        <div key={flower.flowerId} className="flex gap-3">
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#f2ece2] shrink-0">
                            <SafeImage
                              src={PHOTO_ASSETS[flower.imageKey]}
                              alt={flower.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-[#171d1a] truncate">
                                {flower.name}
                              </p>
                              <button
                                type="button"
                                aria-label={`Remove ${flower.name}`}
                                onClick={() => onRemoveItem(flower.flowerId)}
                                className="text-[#56615b] hover:text-[#c84b5b] cursor-pointer p-0.5"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="text-xs text-[#56615b] font-mono tabular-nums">
                              {formatCurrency(flower.pricePerUnit)} / {UNIT_LABELS[flower.unit]}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <div className="inline-flex items-center border border-[#e5ddd0] rounded-full bg-[#faf7f2]">
                                <button
                                  type="button"
                                  aria-label="Decrease quantity"
                                  onClick={() => onUpdateQty(flower.flowerId, Math.max(1, qty - 1))}
                                  className="px-2 py-1 hover:bg-white rounded-l-full cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="px-2.5 text-xs font-mono font-semibold tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase quantity"
                                  onClick={() =>
                                    onUpdateQty(
                                      flower.flowerId,
                                      Math.min(Math.max(1, flower.availableQty), qty + 1)
                                    )
                                  }
                                  className="px-2 py-1 hover:bg-white rounded-r-full cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="font-mono text-sm font-semibold text-[#171d1a] tabular-nums">
                                {formatCurrency(flower.pricePerUnit * qty)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              <form
                id="petalkart-checkout-form"
                onSubmit={handleCheckout}
                className="space-y-4 pt-4 border-t border-[#e5ddd0]"
              >
                <h3 className="text-sm font-semibold text-[#171d1a]">Order &amp; Contact Details</h3>

                {!isSignedIn && (
                  <div className="p-3.5 bg-[#e6efe9] rounded-xl text-xs text-[#173228] space-y-2">
                    <p className="font-medium">Sign in once to place &amp; track your order:</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={onSignInDemoBuyer}
                        className="px-3 py-1.5 rounded-full bg-[#173228] text-white font-semibold cursor-pointer"
                      >
                        Instant Buyer Demo
                      </button>
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        className="px-3 py-1.5 rounded-full bg-white border border-[#173228]/25 text-[#173228] font-semibold cursor-pointer"
                      >
                        Google Sign-In
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#f2ece2] rounded-full">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('delivery')}
                    className={`py-1.5 text-xs font-semibold rounded-full cursor-pointer transition-all ${
                      fulfillmentType === 'delivery'
                        ? 'bg-white text-[#171d1a] shadow-xs'
                        : 'text-[#56615b]'
                    }`}
                  >
                    Home Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFulfillmentType('pickup');
                      setPaymentMethod('pay_at_stall');
                    }}
                    className={`py-1.5 text-xs font-semibold rounded-full cursor-pointer transition-all ${
                      fulfillmentType === 'pickup'
                        ? 'bg-white text-[#171d1a] shadow-xs'
                        : 'text-[#56615b]'
                    }`}
                  >
                    Stall Pickup
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#56615b] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56615b] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      maxLength={24}
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
                    />
                  </div>
                  {fulfillmentType === 'delivery' && (
                    <div>
                      <label className="block text-xs text-[#56615b] mb-1">Delivery Address</label>
                      <textarea
                        required
                        rows={2}
                        maxLength={240}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="House/flat, street, landmark, area"
                        className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs text-[#56615b] mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl bg-white focus:outline-none focus:border-[#173228]"
                    >
                      <option value="cod">Cash on Delivery</option>
                      <option value="pay_at_stall">Pay at Seller Stall</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#56615b] mb-1">Notes (optional)</label>
                    <input
                      type="text"
                      maxLength={240}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Garland length, morning delivery time, gift card..."
                      className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs text-[#b63d4f] bg-[#fceef0] border border-[#f5d0d4] rounded-xl p-3">
                    {errorMsg}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {!confirmedIds && syncedItems.length > 0 && (
          <div className="px-6 py-4 border-t border-[#e5ddd0] bg-[#faf7f2] space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#56615b]">Live market total</span>
              <span className="font-mono text-2xl font-semibold text-[#171d1a] tabular-nums">
                {formatCurrency(grandTotal)}
              </span>
            </div>
            <button
              type="submit"
              form="petalkart-checkout-form"
              disabled={submitting || !isSignedIn}
              className="w-full py-3 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] disabled:opacity-55 transition-colors cursor-pointer"
            >
              {!isSignedIn
                ? 'Sign in above to place order'
                : submitting
                  ? 'Sending order...'
                  : 'Confirm order'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
