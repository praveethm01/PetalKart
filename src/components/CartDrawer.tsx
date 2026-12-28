import { useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  type CartItem,
  cleanStr,
  formatCurrency,
  type FulfillmentType,
  makeSafeId,
  type PaymentMethod,
  PHOTO_ASSETS,
  UNIT_LABELS,
  type UserProfile,
} from '../types';
import { db, formatFriendlyError, handleFirestoreError, OperationType } from '../lib/firebase';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (flowerId: string, qty: number) => void;
  onRemoveItem: (flowerId: string) => void;
  onClearCart: () => void;
  isSignedIn: boolean;
  userId: string | null;
  userProfile: UserProfile | null;
  onSignIn: () => void;
  onGoToOrders: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  isSignedIn,
  userId,
  userProfile,
  onSignIn,
  onGoToOrders,
}: CartDrawerProps) {
  const [buyerName, setBuyerName] = useState(userProfile?.displayName ?? '');
  const [buyerPhone, setBuyerPhone] = useState(userProfile?.phone ?? '');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(userProfile?.deliveryAddress ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedIds, setConfirmedIds] = useState<string[] | null>(null);

  // Sync profile defaults when fields are blank
  const effectiveName = buyerName || userProfile?.displayName || '';
  const effectivePhone = buyerPhone || userProfile?.phone || '';
  const effectiveAddress = deliveryAddress || userProfile?.deliveryAddress || '';

  const groupedBySeller = useMemo(() => {
    const map = new Map<string, { shopName: string; items: CartItem[]; subtotal: number }>();
    for (const item of items) {
      const existing = map.get(item.flower.sellerId);
      const lineTotal = item.flower.pricePerUnit * item.qty;
      if (existing) {
        existing.items.push(item);
        existing.subtotal += lineTotal;
      } else {
        map.set(item.flower.sellerId, {
          shopName: item.flower.shopName,
          items: [item],
          subtotal: lineTotal,
        });
      }
    }
    return Array.from(map.entries());
  }, [items]);

  const grandTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.flower.pricePerUnit * item.qty, 0),
    [items]
  );

  if (!open) return null;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isSignedIn || !userId) {
      onSignIn();
      return;
    }

    const name = cleanStr(effectiveName, 80);
    const phone = cleanStr(effectivePhone, 24);
    const address = fulfillmentType === 'delivery' ? cleanStr(effectiveAddress, 240) : '';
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
    const createdOrderIds: string[] = [];

    try {
      for (const [sellerId, group] of groupedBySeller) {
        const orderId = makeSafeId('ord');
        const orderItems = group.items.slice(0, 15).map((ci) => ({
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
        const totalAmount = Math.max(1, Math.min(1000000, group.subtotal));

        const payload = {
          orderId,
          buyerId: userId,
          buyerName: name,
          buyerPhone: phone,
          sellerId,
          shopName: cleanStr(group.shopName, 80),
          fulfillmentType,
          deliveryAddress: address,
          paymentMethod,
          itemsSummary,
          items: orderItems,
          totalAmount,
          notes: orderNotes,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        try {
          await setDoc(doc(db, 'orders', orderId), payload);
          createdOrderIds.push(orderId);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
        }
      }

      setConfirmedIds(createdOrderIds);
      onClearCart();
      setNotes('');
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
    <div className="fixed inset-0 z-50 bg-black/45 flex justify-end" onClick={resetAndClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your Flower Bag"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#e4dfd6]"
      >
        <div className="px-6 py-5 border-b border-[#e4dfd6] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1a201d]">Your Bag</h2>
            <p className="text-xs text-[#56605a] tabular-nums">
              {items.length} {items.length === 1 ? 'item' : 'items'}
              {groupedBySeller.length > 1 ? ` across ${groupedBySeller.length} sellers` : ''}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close bag"
            onClick={resetAndClose}
            className="p-2 text-[#56605a] hover:text-[#1a201d] rounded-md hover:bg-[#f2efea] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {confirmedIds ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="h-12 w-12 text-[#1e3a2f] mx-auto" strokeWidth={1.5} />
              <h3 className="font-display text-2xl font-semibold text-[#1a201d]">
                Order sent to {confirmedIds.length === 1 ? 'seller' : 'sellers'}
              </h3>
              <p className="text-sm text-[#56605a] leading-relaxed">
                Your order is now pending confirmation. You can track live status updates anytime
                from your account.
              </p>
              <div className="bg-[#faf9f7] border border-[#e4dfd6] rounded-md p-4 text-left space-y-1">
                <p className="text-xs text-[#56605a]">Order Reference</p>
                {confirmedIds.map((id) => (
                  <p key={id} className="font-mono text-xs text-[#1a201d]">
                    {id}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onGoToOrders();
                  }}
                  className="w-full py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] cursor-pointer"
                >
                  Track my orders
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full py-2.5 text-sm font-medium border border-[#e4dfd6] rounded-md text-[#1a201d] cursor-pointer"
                >
                  Continue browsing
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-display text-xl text-[#1a201d]">Your bag is empty</p>
              <p className="text-sm text-[#56605a]">
                Browse today&apos;s live flower prices to add fresh lots from local sellers.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-5">
                {groupedBySeller.map(([sellerId, group]) => (
                  <div key={sellerId} className="space-y-3">
                    <div className="flex items-center justify-between text-xs border-b border-[#e4dfd6] pb-1.5">
                      <span className="font-semibold text-[#1a201d]">{group.shopName}</span>
                      <span className="font-mono text-[#56605a] tabular-nums">
                        {formatCurrency(group.subtotal)}
                      </span>
                    </div>
                    {group.items.map(({ flower, qty }) => (
                      <div key={flower.flowerId} className="flex gap-3">
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-[#f2efea] shrink-0">
                          <SafeImage
                            src={PHOTO_ASSETS[flower.imageKey]}
                            alt={flower.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-[#1a201d] truncate">
                              {flower.name}
                            </p>
                            <button
                              type="button"
                              aria-label={`Remove ${flower.name}`}
                              onClick={() => onRemoveItem(flower.flowerId)}
                              className="text-[#56605a] hover:text-[#9f2d3c] cursor-pointer p-0.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-[#56605a] font-mono tabular-nums">
                            {formatCurrency(flower.pricePerUnit)} / {UNIT_LABELS[flower.unit]}
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#e4dfd6] rounded">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => onUpdateQty(flower.flowerId, Math.max(1, qty - 1))}
                                className="px-2 py-1 hover:bg-[#f2efea] cursor-pointer"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2.5 text-xs font-mono tabular-nums">{qty}</span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() =>
                                  onUpdateQty(
                                    flower.flowerId,
                                    Math.min(Math.max(1, flower.availableQty), qty + 1)
                                  )
                                }
                                className="px-2 py-1 hover:bg-[#f2efea] cursor-pointer"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="font-mono text-sm font-semibold text-[#1a201d] tabular-nums">
                              {formatCurrency(flower.pricePerUnit * qty)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <form id="petalkart-checkout-form" onSubmit={handleCheckout} className="space-y-4 pt-4 border-t border-[#e4dfd6]">
                <h3 className="text-sm font-semibold text-[#1a201d]">Order &amp; Contact Details</h3>

                {!isSignedIn && (
                  <div className="p-3 bg-[#eaf0ec] rounded-md text-xs text-[#1e3a2f] flex items-center justify-between gap-2">
                    <span>Sign in to place your order directly with the seller.</span>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="font-semibold underline underline-offset-2 whitespace-nowrap cursor-pointer"
                    >
                      Sign in
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 p-1 bg-[#f2efea] rounded-md">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('delivery')}
                    className={`py-1.5 text-xs font-medium rounded cursor-pointer transition-colors ${
                      fulfillmentType === 'delivery'
                        ? 'bg-white text-[#1a201d] shadow-xs'
                        : 'text-[#56605a]'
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
                    className={`py-1.5 text-xs font-medium rounded cursor-pointer transition-colors ${
                      fulfillmentType === 'pickup'
                        ? 'bg-white text-[#1a201d] shadow-xs'
                        : 'text-[#56605a]'
                    }`}
                  >
                    Stall Pickup
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={effectiveName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      maxLength={24}
                      value={effectivePhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
                    />
                  </div>
                  {fulfillmentType === 'delivery' && (
                    <div>
                      <label className="block text-xs text-[#56605a] mb-1">Delivery Address</label>
                      <textarea
                        required
                        rows={2}
                        maxLength={240}
                        value={effectiveAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="House/flat, street, landmark, area"
                        className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md bg-white focus:outline-none focus:border-[#1e3a2f]"
                    >
                      <option value="cod">Cash on Delivery</option>
                      <option value="pay_at_stall">Pay at Seller Stall</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Notes (optional)</label>
                    <input
                      type="text"
                      maxLength={240}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Garland length, morning delivery time..."
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs text-[#9f2d3c] bg-[#fdf2f3] border border-[#f5d0d4] rounded-md p-3">
                    {errorMsg}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {!confirmedIds && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#e4dfd6] bg-[#faf9f7] space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#56605a]">Estimated total</span>
              <span className="font-mono text-xl font-semibold text-[#1a201d] tabular-nums">
                {formatCurrency(grandTotal)}
              </span>
            </div>
            <button
              type="submit"
              form="petalkart-checkout-form"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {!isSignedIn
                ? 'Sign in to place order'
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
