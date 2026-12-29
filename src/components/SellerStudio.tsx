import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Minus,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  buildDefaultPriceHistory,
  CATEGORY_LABELS,
  clampNum,
  cleanStr,
  DATE_PATTERN,
  type FlowerCategory,
  type FlowerListing,
  type FlowerUnit,
  formatCurrency,
  formatRelativeTime,
  makeSafeId,
  ORDER_STATUS_LABELS,
  type OrderRecord,
  type OrderStatus,
  PHOTO_KEY_LABELS,
  type PhotoKey,
  type SellerProfile,
  todayIsoDate,
  UNIT_LABELS,
} from '../types';
import { PriceSparkline } from './PriceSparkline';
import { type SellerFormPayload, SellerShopForm } from './SellerShopForm';

export interface FlowerWritePayload {
  flowerId: string;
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
  isEdit: boolean;
}

interface SellerStudioProps {
  sellerProfile: SellerProfile;
  myFlowers: FlowerListing[];
  sellerOrders: OrderRecord[];
  priceHistory: Record<string, number[]>;
  busy: boolean;
  errorMsg: string;
  onSignOut: () => void;
  onToggleOpen: () => Promise<void>;
  onSaveSeller: (payload: SellerFormPayload) => Promise<void>;
  onSaveFlower: (payload: FlowerWritePayload) => Promise<void>;
  onQuickPrice: (flower: FlowerListing, nextPrice: number) => Promise<void>;
  onUpdateStock: (flower: FlowerListing, nextQty: number, nextAvailable: boolean) => Promise<void>;
  onDeleteFlower: (flower: FlowerListing) => Promise<void>;
  onPublishStarters: () => Promise<void>;
  onOrderStatus: (order: OrderRecord, nextStatus: OrderStatus) => Promise<void>;
}

interface FlowerFormState {
  editingId: string | null;
  name: string;
  variety: string;
  category: FlowerCategory;
  unit: FlowerUnit;
  pricePerUnit: string;
  previousPrice: string;
  availableQty: string;
  isAvailable: boolean;
  freshnessNote: string;
  harvestDate: string;
  origin: string;
  imageKey: PhotoKey;
}

const EMPTY_FLOWER_FORM = (): FlowerFormState => ({
  editingId: null,
  name: '',
  variety: '',
  category: 'roses',
  unit: 'bunch',
  pricePerUnit: '',
  previousPrice: '0',
  availableQty: '25',
  isAvailable: true,
  freshnessNote: 'Fresh morning harvest',
  harvestDate: todayIsoDate(),
  origin: '',
  imageKey: 'roses',
});

export function SellerStudio({
  sellerProfile,
  myFlowers,
  sellerOrders,
  priceHistory,
  busy,
  errorMsg,
  onSignOut,
  onToggleOpen,
  onSaveSeller,
  onSaveFlower,
  onQuickPrice,
  onUpdateStock,
  onDeleteFlower,
  onPublishStarters,
  onOrderStatus,
}: SellerStudioProps) {
  const [sellerTab, setSellerTab] = useState<'inventory' | 'orders' | 'shop'>('inventory');
  const [showFlowerModal, setShowFlowerModal] = useState(false);
  const [flowerForm, setFlowerForm] = useState<FlowerFormState>(EMPTY_FLOWER_FORM);
  const [inlinePriceDrafts, setInlinePriceDrafts] = useState<Record<string, string>>({});
  const [localFormErr, setLocalFormErr] = useState('');

  const metrics = useMemo(() => {
    const activeLots = myFlowers.filter((f) => f.isAvailable && f.availableQty > 0).length;
    const pendingOrders = sellerOrders.filter((o) => o.status === 'pending').length;
    const totalRevenue = sellerOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const totalStock = myFlowers.reduce((sum, f) => sum + f.availableQty, 0);
    return { activeLots, pendingOrders, totalRevenue, totalStock };
  }, [myFlowers, sellerOrders]);

  const openNewFlowerForm = () => {
    setLocalFormErr('');
    setFlowerForm(EMPTY_FLOWER_FORM());
    setShowFlowerModal(true);
  };

  const openEditFlowerForm = (f: FlowerListing) => {
    setLocalFormErr('');
    setFlowerForm({
      editingId: f.flowerId,
      name: f.name,
      variety: f.variety,
      category: f.category,
      unit: f.unit,
      pricePerUnit: String(f.pricePerUnit),
      previousPrice: String(f.previousPrice),
      availableQty: String(f.availableQty),
      isAvailable: f.isAvailable,
      freshnessNote: f.freshnessNote,
      harvestDate: f.harvestDate,
      origin: f.origin,
      imageKey: f.imageKey,
    });
    setShowFlowerModal(true);
  };

  const submitFlowerModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalFormErr('');

    const cleanedName = cleanStr(flowerForm.name, 80);
    const price = clampNum(Number(flowerForm.pricePerUnit), 1, 100000);
    const prevPrice = clampNum(Number(flowerForm.previousPrice), 0, 100000);
    const qty = Math.round(clampNum(Number(flowerForm.availableQty), 0, 100000));
    const harvestDate = DATE_PATTERN.test(flowerForm.harvestDate)
      ? flowerForm.harvestDate
      : todayIsoDate();

    if (cleanedName.length < 2) {
      setLocalFormErr('Enter a flower name (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(Number(flowerForm.pricePerUnit)) || Number(flowerForm.pricePerUnit) < 1) {
      setLocalFormErr('Enter a valid price of at least ₹1.');
      return;
    }

    const existing = flowerForm.editingId
      ? myFlowers.find((item) => item.flowerId === flowerForm.editingId)
      : undefined;
    const computedPrev =
      existing && existing.pricePerUnit !== price ? existing.pricePerUnit : prevPrice;

    await onSaveFlower({
      flowerId: flowerForm.editingId ?? makeSafeId('flw'),
      name: cleanedName,
      variety: cleanStr(flowerForm.variety, 60),
      category: flowerForm.category,
      unit: flowerForm.unit,
      pricePerUnit: price,
      previousPrice: computedPrev,
      availableQty: qty,
      isAvailable: qty > 0 ? flowerForm.isAvailable : false,
      freshnessNote: cleanStr(flowerForm.freshnessNote, 120),
      harvestDate,
      origin: cleanStr(flowerForm.origin, 80),
      imageKey: flowerForm.imageKey,
      isEdit: Boolean(existing),
    });

    setShowFlowerModal(false);
  };

  const handleQuickPriceClick = async (flower: FlowerListing) => {
    const raw = inlinePriceDrafts[flower.flowerId];
    if (raw === undefined) return;
    const nextPrice = Number(raw);
    if (!Number.isFinite(nextPrice) || nextPrice < 1 || nextPrice > 100000) {
      setLocalFormErr('Enter a valid price between ₹1 and ₹1,00,000.');
      return;
    }
    if (nextPrice === flower.pricePerUnit) return;
    setLocalFormErr('');
    await onQuickPrice(flower, nextPrice);
    setInlinePriceDrafts((prev) => {
      const next = { ...prev };
      delete next[flower.flowerId];
      return next;
    });
  };

  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-12 space-y-8">
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#e5ddd0]">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#56615b]">
            <span>Seller Studio · {sellerProfile.marketArea}, {sellerProfile.city}</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                sellerProfile.isOpenToday
                  ? 'bg-[#e6efe9] text-[#173228]'
                  : 'bg-[#fceef0] text-[#b63d4f]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  sellerProfile.isOpenToday ? 'bg-emerald-600' : 'bg-[#c84b5b]'
                }`}
              />
              {sellerProfile.isOpenToday ? 'Open today' : 'Closed today'}
            </span>
          </div>
          <h1 className="mt-1.5 font-display text-3xl md:text-4xl font-semibold text-[#171d1a]">
            {sellerProfile.shopName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void onToggleOpen()}
            className="px-4 py-2 text-xs font-semibold border border-[#e5ddd0] bg-white rounded-full hover:border-[#173228] cursor-pointer whitespace-nowrap"
          >
            {sellerProfile.isOpenToday ? 'Mark closed' : 'Mark open today'}
          </button>
          <button
            type="button"
            onClick={openNewFlowerForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> Add daily flower
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#56615b] hover:text-[#171d1a] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#e5ddd0]">
          <div className="flex items-center justify-between text-xs text-[#56615b]">
            <span>Active Lots</span>
            <Sparkles className="h-4 w-4 text-[#4b7a63]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#171d1a] tabular-nums">
            {metrics.activeLots}{' '}
            <span className="text-xs font-sans font-normal text-[#56615b]">
              / {myFlowers.length}
            </span>
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#e5ddd0]">
          <div className="flex items-center justify-between text-xs text-[#56615b]">
            <span>Pending Orders</span>
            <ShoppingBag className="h-4 w-4 text-[#c84b5b]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#171d1a] tabular-nums">
            {metrics.pendingOrders}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#e5ddd0]">
          <div className="flex items-center justify-between text-xs text-[#56615b]">
            <span>Gross Order Value</span>
            <TrendingUp className="h-4 w-4 text-[#173228]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#171d1a] tabular-nums">
            {formatCurrency(metrics.totalRevenue)}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#e5ddd0]">
          <div className="flex items-center justify-between text-xs text-[#56615b]">
            <span>Total Units in Stock</span>
            <Package className="h-4 w-4 text-[#d48b22]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#171d1a] tabular-nums">
            {metrics.totalStock}
          </p>
        </div>
      </div>

      {/* Studio tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f2ece2] rounded-full w-fit">
        <button
          type="button"
          onClick={() => setSellerTab('inventory')}
          className={`px-4 py-2 text-xs font-semibold rounded-full cursor-pointer transition-all whitespace-nowrap ${
            sellerTab === 'inventory'
              ? 'bg-white text-[#171d1a] shadow-xs'
              : 'text-[#56615b] hover:text-[#171d1a]'
          }`}
        >
          Live Prices &amp; Stock ({myFlowers.length})
        </button>
        <button
          type="button"
          onClick={() => setSellerTab('orders')}
          className={`px-4 py-2 text-xs font-semibold rounded-full cursor-pointer transition-all whitespace-nowrap ${
            sellerTab === 'orders'
              ? 'bg-white text-[#171d1a] shadow-xs'
              : 'text-[#56615b] hover:text-[#171d1a]'
          }`}
        >
          Orders ({sellerOrders.length}
          {metrics.pendingOrders > 0 ? ` · ${metrics.pendingOrders} new` : ''})
        </button>
        <button
          type="button"
          onClick={() => setSellerTab('shop')}
          className={`px-4 py-2 text-xs font-semibold rounded-full cursor-pointer transition-all whitespace-nowrap ${
            sellerTab === 'shop'
              ? 'bg-white text-[#171d1a] shadow-xs'
              : 'text-[#56615b] hover:text-[#171d1a]'
          }`}
        >
          Shop Profile
        </button>
      </div>

      {(errorMsg || localFormErr) && (
        <p className="text-xs text-[#b63d4f] bg-[#fceef0] border border-[#f5d0d4] rounded-xl p-3">
          {localFormErr || errorMsg}
        </p>
      )}

      {sellerTab === 'inventory' && (
        <div className="space-y-4">
          {myFlowers.length === 0 ? (
            <div className="bg-white border border-[#e5ddd0] rounded-2xl p-10 text-center space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#171d1a]">
                Publish your first daily flower rates
              </h2>
              <p className="text-sm text-[#56615b] max-w-md mx-auto">
                Add flowers individually with your morning prices, or publish a starter set of 4
                common market flowers and tweak rates anytime.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={openNewFlowerForm}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] cursor-pointer"
                >
                  Add flower listing
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onPublishStarters()}
                  className="px-5 py-2.5 text-sm font-semibold border border-[#e5ddd0] bg-white text-[#171d1a] rounded-full hover:border-[#173228] disabled:opacity-50 cursor-pointer"
                >
                  Publish 4 starter flowers
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#e5ddd0] rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#e5ddd0] bg-[#f7f3ec] text-xs font-semibold text-[#56615b]">
                      <th className="py-3 px-4">Flower</th>
                      <th className="py-3 px-4 text-center">Trend</th>
                      <th className="py-3 px-4">Live Price (₹)</th>
                      <th className="py-3 px-4">Stock Qty</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Updated</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eee7da] text-sm">
                    {myFlowers.map((flower) => {
                      const draftVal =
                        inlinePriceDrafts[flower.flowerId] ?? String(flower.pricePerUnit);
                      const dirty =
                        inlinePriceDrafts[flower.flowerId] !== undefined &&
                        Number(draftVal) !== flower.pricePerUnit;
                      const hist =
                        priceHistory[flower.flowerId] ??
                        buildDefaultPriceHistory(flower.pricePerUnit, flower.previousPrice);
                      const isInStock = flower.isAvailable && flower.availableQty > 0;

                      return (
                        <tr key={flower.flowerId} className="hover:bg-[#faf7f2]">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#171d1a]">{flower.name}</div>
                            <div className="text-xs text-[#56615b]">
                              {CATEGORY_LABELS[flower.category]} · per {UNIT_LABELS[flower.unit]}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="inline-flex justify-center">
                              <PriceSparkline values={hist} width={68} height={24} />
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={1}
                                max={100000}
                                aria-label={`Price for ${flower.name}`}
                                value={draftVal}
                                onChange={(e) =>
                                  setInlinePriceDrafts((prev) => ({
                                    ...prev,
                                    [flower.flowerId]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && dirty) {
                                    void handleQuickPriceClick(flower);
                                  }
                                }}
                                className="w-24 px-2.5 py-1.5 text-sm font-mono border border-[#e5ddd0] rounded-lg bg-white tabular-nums"
                              />
                              {dirty && (
                                <button
                                  type="button"
                                  onClick={() => void handleQuickPriceClick(flower)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-[#173228] text-white rounded-full cursor-pointer whitespace-nowrap"
                                >
                                  Save
                                </button>
                              )}
                            </div>
                            {flower.previousPrice > 0 && (
                              <p className="text-[11px] text-[#56615b] mt-0.5 tabular-nums">
                                Prev: {formatCurrency(flower.previousPrice)}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="inline-flex items-center border border-[#e5ddd0] rounded-full bg-white">
                              <button
                                type="button"
                                aria-label="Decrease stock by 5"
                                onClick={() => {
                                  const nextQty = Math.max(0, flower.availableQty - 5);
                                  void onUpdateStock(flower, nextQty, nextQty > 0);
                                }}
                                className="px-2 py-1 hover:bg-[#f2ece2] rounded-l-full cursor-pointer"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2.5 font-mono text-xs font-semibold tabular-nums">
                                {flower.availableQty}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase stock by 5"
                                onClick={() => {
                                  const nextQty = Math.min(100000, flower.availableQty + 5);
                                  void onUpdateStock(flower, nextQty, true);
                                }}
                                className="px-2 py-1 hover:bg-[#f2ece2] rounded-r-full cursor-pointer"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isInStock) {
                                  // Smart restock: if qty was 0, automatically restore 10 units
                                  const restoredQty = flower.availableQty > 0 ? flower.availableQty : 10;
                                  void onUpdateStock(flower, restoredQty, true);
                                } else {
                                  void onUpdateStock(flower, flower.availableQty, false);
                                }
                              }}
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                                isInStock
                                  ? 'bg-[#e6efe9] text-[#173228]'
                                  : 'bg-[#fceef0] text-[#b63d4f]'
                              }`}
                            >
                              {isInStock ? 'Available' : 'Sold out (Restock)'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#56615b] whitespace-nowrap">
                            {formatRelativeTime(flower.updatedAt)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`Edit ${flower.name}`}
                                onClick={() => openEditFlowerForm(flower)}
                                className="p-1.5 text-[#56615b] hover:text-[#171d1a] rounded-full hover:bg-[#f2ece2] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${flower.name}`}
                                onClick={() => void onDeleteFlower(flower)}
                                className="p-1.5 text-[#56615b] hover:text-[#c84b5b] rounded-full hover:bg-[#fceef0] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {sellerTab === 'orders' && (
        <div className="space-y-4">
          {sellerOrders.length === 0 ? (
            <div className="bg-white border border-[#e5ddd0] rounded-2xl p-12 text-center">
              <p className="font-display text-xl text-[#171d1a]">No orders received yet</p>
              <p className="text-sm text-[#56615b] mt-1">
                Orders placed for {sellerProfile.shopName} appear here instantly.
              </p>
            </div>
          ) : (
            sellerOrders.map((order) => (
              <article
                key={order.orderId}
                className="bg-white border border-[#e5ddd0] rounded-2xl p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#eee7da]">
                  <div>
                    <p className="font-mono text-xs text-[#56615b]">
                      {order.orderId} · {formatRelativeTime(order.createdAt)}
                    </p>
                    <h3 className="text-base font-semibold text-[#171d1a] mt-0.5">
                      {order.buyerName} · {order.buyerPhone}
                    </h3>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-lg font-semibold text-[#171d1a] tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        order.status === 'cancelled'
                          ? 'text-[#b63d4f]'
                          : order.status === 'completed'
                            ? 'text-emerald-700'
                            : 'text-[#173228]'
                      }`}
                    >
                      {order.status === 'completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>
                </div>
                <div className="text-sm text-[#171d1a] space-y-1">
                  <p className="font-medium">{order.itemsSummary}</p>
                  <p className="text-xs text-[#56615b]">
                    {order.fulfillmentType === 'delivery'
                      ? `Delivery: ${order.deliveryAddress}`
                      : 'Stall pickup'}{' '}
                    · {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Pay at Stall'}
                  </p>
                  {order.notes && (
                    <p className="text-xs text-[#4b7a63] bg-[#faf7f2] rounded-lg px-3 py-1.5 inline-block mt-1">
                      Note: {order.notes}
                    </p>
                  )}
                </div>
                {order.status !== 'completed' && order.status !== 'cancelled' && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void onOrderStatus(order, 'confirmed')}
                        className="px-4 py-1.5 text-xs font-semibold bg-[#173228] text-white rounded-full cursor-pointer"
                      >
                        Confirm order
                      </button>
                    )}
                    {order.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => void onOrderStatus(order, 'ready')}
                        className="px-4 py-1.5 text-xs font-semibold bg-[#173228] text-white rounded-full cursor-pointer"
                      >
                        Mark ready
                      </button>
                    )}
                    {order.status === 'ready' && (
                      <button
                        type="button"
                        onClick={() => void onOrderStatus(order, 'completed')}
                        className="px-4 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-full cursor-pointer"
                      >
                        Mark completed
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onOrderStatus(order, 'cancelled')}
                      className="px-4 py-1.5 text-xs font-semibold border border-[#e5ddd0] text-[#b63d4f] rounded-full hover:bg-[#fceef0] cursor-pointer"
                    >
                      Cancel &amp; restore stock
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {sellerTab === 'shop' && (
        <SellerShopForm
          isEdit
          initialSeller={sellerProfile}
          defaultOwnerName={sellerProfile.ownerName}
          defaultEmail={sellerProfile.businessEmail}
          busy={busy}
          onSubmit={async (payload) => {
            await onSaveSeller(payload);
            setSellerTab('inventory');
          }}
        />
      )}

      {/* Add/Edit Flower Modal */}
      {showFlowerModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowFlowerModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={flowerForm.editingId ? 'Edit Flower Listing' : 'Add Daily Flower'}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#e5ddd0] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 shadow-2xl"
          >
            <h2 className="font-display text-2xl font-semibold text-[#171d1a] mb-5">
              {flowerForm.editingId ? 'Edit Flower Lot' : 'Add Daily Flower Lot'}
            </h2>
            <form onSubmit={submitFlowerModal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#56615b] mb-1">
                    Flower Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={flowerForm.name}
                    onChange={(e) => setFlowerForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Fresh Jasmine Garland"
                    className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">
                    Variety / Grade
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={flowerForm.variety}
                    onChange={(e) => setFlowerForm((p) => ({ ...p, variety: e.target.value }))}
                    placeholder="e.g., Grade A, 20 stems"
                    className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">Category</label>
                  <select
                    value={flowerForm.category}
                    onChange={(e) =>
                      setFlowerForm((p) => ({ ...p, category: e.target.value as FlowerCategory }))
                    }
                    className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl bg-white"
                  >
                    {(Object.keys(CATEGORY_LABELS) as FlowerCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">
                    Today&apos;s Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000}
                    value={flowerForm.pricePerUnit}
                    onChange={(e) => setFlowerForm((p) => ({ ...p, pricePerUnit: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-[#e5ddd0] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">Unit</label>
                  <select
                    value={flowerForm.unit}
                    onChange={(e) =>
                      setFlowerForm((p) => ({ ...p, unit: e.target.value as FlowerUnit }))
                    }
                    className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl bg-white"
                  >
                    {(Object.keys(UNIT_LABELS) as FlowerUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {UNIT_LABELS[u]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">
                    Available Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={100000}
                    value={flowerForm.availableQty}
                    onChange={(e) => setFlowerForm((p) => ({ ...p, availableQty: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-[#e5ddd0] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">
                    Harvest Date
                  </label>
                  <input
                    type="date"
                    value={flowerForm.harvestDate}
                    onChange={(e) => setFlowerForm((p) => ({ ...p, harvestDate: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-[#e5ddd0] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">
                    Farm Origin
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={flowerForm.origin}
                    onChange={(e) => setFlowerForm((p) => ({ ...p, origin: e.target.value }))}
                    placeholder="e.g., Hosur / Pune"
                    className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#56615b] mb-1">Photo</label>
                  <select
                    value={flowerForm.imageKey}
                    onChange={(e) =>
                      setFlowerForm((p) => ({ ...p, imageKey: e.target.value as PhotoKey }))
                    }
                    className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl bg-white"
                  >
                    {(Object.keys(PHOTO_KEY_LABELS) as PhotoKey[]).map((key) => (
                      <option key={key} value={key}>
                        {PHOTO_KEY_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#56615b] mb-1">
                    Freshness Note
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={flowerForm.freshnessNote}
                    onChange={(e) =>
                      setFlowerForm((p) => ({ ...p, freshnessNote: e.target.value }))
                    }
                    placeholder="Cut early morning, chilled transit"
                    className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl"
                  />
                </div>
              </div>

              {localFormErr && (
                <p className="text-xs text-[#b63d4f] bg-[#fceef0] border border-[#f5d0d4] rounded-xl p-3">
                  {localFormErr}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFlowerModal(false)}
                  className="px-4 py-2 text-sm border border-[#e5ddd0] rounded-full cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Saving...' : flowerForm.editingId ? 'Save changes' : 'Publish flower'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
