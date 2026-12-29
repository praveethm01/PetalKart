import { useState } from 'react';
import {
  Clock,
  Heart,
  MapPin,
  Minus,
  Phone,
  Plus,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  buildDefaultPriceHistory,
  CATEGORY_LABELS,
  type FlowerListing,
  formatCurrency,
  formatPercentDelta,
  formatRelativeTime,
  type SellerProfile,
  UNIT_LABELS,
} from '../types';
import { PHOTO_ASSETS } from '../lib/assets';
import { SafeImage } from './SafeImage';
import { PriceSparkline } from './PriceSparkline';

interface FlowerDetailModalProps {
  flower: FlowerListing;
  seller: SellerProfile | undefined;
  priceHistory: number[];
  isFavorite: boolean;
  onToggleFavorite: (flowerId: string) => void;
  onClose: () => void;
  onAddToCart: (flower: FlowerListing, qty: number) => void;
  onViewSellerFlowers: (sellerId: string) => void;
}

export function FlowerDetailModal({
  flower,
  seller,
  priceHistory,
  isFavorite,
  onToggleFavorite,
  onClose,
  onAddToCart,
  onViewSellerFlowers,
}: FlowerDetailModalProps) {
  const [qty, setQty] = useState(1);
  const soldOut = !flower.isAvailable || flower.availableQty <= 0;
  const maxQty = Math.max(1, Math.min(1000, flower.availableQty));
  const priceDiff = flower.previousPrice > 0 ? flower.pricePerUnit - flower.previousPrice : 0;
  const pct = formatPercentDelta(flower.pricePerUnit, flower.previousPrice);
  const history =
    priceHistory.length >= 2
      ? priceHistory
      : buildDefaultPriceHistory(flower.pricePerUnit, flower.previousPrice);
  const minHist = Math.min(...history);
  const maxHist = Math.max(...history);
  const avgHist = history.reduce((a, b) => a + b, 0) / history.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={flower.name}
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#e5ddd0] rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12 shadow-2xl"
      >
        <div className="md:col-span-6 bg-[#f2ece2] relative min-h-[260px]">
          <SafeImage
            src={PHOTO_ASSETS[flower.imageKey]}
            alt={flower.name}
            fallbackTitle={flower.name}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            aria-label={isFavorite ? 'Remove from saved' : 'Save flower'}
            onClick={() => onToggleFavorite(flower.flowerId)}
            className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/95 flex items-center justify-center text-[#56615b] hover:text-[#c84b5b] cursor-pointer shadow-xs"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[#c84b5b] text-[#c84b5b]' : ''}`} />
          </button>
          <button
            type="button"
            aria-label="Close flower details"
            onClick={onClose}
            className="md:hidden absolute top-4 right-4 p-2 rounded-full bg-white/95 text-[#171d1a] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="md:col-span-6 p-6 md:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#4b7a63]">
                  {CATEGORY_LABELS[flower.category]} · Updated {formatRelativeTime(flower.updatedAt)}
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-[#171d1a] leading-tight">
                  {flower.name}
                </h2>
                {flower.variety && (
                  <p className="text-sm text-[#56615b] mt-0.5">{flower.variety}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close flower details"
                onClick={onClose}
                className="hidden md:inline-flex p-1.5 text-[#56615b] hover:text-[#171d1a] rounded-full hover:bg-[#f2ece2] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-4 border-y border-[#e5ddd0] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-semibold text-[#171d1a] tabular-nums">
                    {formatCurrency(flower.pricePerUnit)}
                  </span>
                  <span className="text-sm text-[#56615b]">/ {UNIT_LABELS[flower.unit]}</span>
                </div>
                {priceDiff !== 0 && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums ${
                      priceDiff < 0
                        ? 'bg-[#e6efe9] text-[#1e6a4a]'
                        : 'bg-[#fceef0] text-[#b63d4f]'
                    }`}
                  >
                    {priceDiff < 0 ? (
                      <TrendingDown className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingUp className="h-3.5 w-3.5" />
                    )}
                    {pct ?? formatCurrency(Math.abs(priceDiff))}
                  </span>
                )}
              </div>

              {/* 7-day trend panel */}
              <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#eee7da] flex items-center justify-between gap-4">
                <div className="space-y-1 text-[11px] text-[#56615b]">
                  <p className="font-semibold text-[#171d1a]">7-Day Market Rate</p>
                  <p className="font-mono tabular-nums">
                    Low {formatCurrency(minHist)} · Avg {formatCurrency(avgHist)} · High{' '}
                    {formatCurrency(maxHist)}
                  </p>
                </div>
                <PriceSparkline values={history} width={110} height={36} />
              </div>

              <p className="text-xs text-[#56615b] tabular-nums">
                {soldOut
                  ? 'Currently sold out — check back after morning harvest.'
                  : `${flower.availableQty} ${UNIT_LABELS[flower.unit]} available today`}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#56615b]">Harvest / Arrival</dt>
                <dd className="text-[#171d1a] font-mono text-xs mt-0.5 tabular-nums">
                  {flower.harvestDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#56615b]">Origin Farm</dt>
                <dd className="text-[#171d1a] mt-0.5">{flower.origin || 'Local farm lot'}</dd>
              </div>
              {flower.freshnessNote && (
                <div className="col-span-2">
                  <dt className="text-xs text-[#56615b]">Freshness Note</dt>
                  <dd className="text-[#171d1a] mt-0.5">{flower.freshnessNote}</dd>
                </div>
              )}
            </dl>

            <div className="p-4 bg-[#faf7f2] border border-[#e5ddd0] rounded-xl space-y-2 text-xs text-[#56615b]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#171d1a] flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      seller?.isOpenToday === false ? 'bg-[#c84b5b]' : 'bg-emerald-600'
                    }`}
                  />
                  {flower.shopName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onViewSellerFlowers(flower.sellerId);
                    onClose();
                  }}
                  className="text-xs font-semibold text-[#173228] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  View stall items
                </button>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{seller ? `${seller.stallAddress}, ${seller.city}` : flower.marketArea}</span>
              </div>
              {seller && (
                <>
                  <a
                    href={`tel:${seller.businessPhone}`}
                    className="flex items-center gap-2 tabular-nums hover:text-[#173228] underline-offset-2 hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span>{seller.businessPhone}</span>
                  </a>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>{seller.operatingHours}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#e5ddd0] rounded-full bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={soldOut || qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-2.5 text-[#171d1a] hover:bg-[#f2ece2] rounded-l-full disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-11 text-center font-mono text-sm font-semibold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={soldOut || qty >= maxQty}
                onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                className="p-2.5 text-[#171d1a] hover:bg-[#f2ece2] rounded-r-full disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={soldOut}
              onClick={() => {
                onAddToCart(flower, qty);
                onClose();
              }}
              className="flex-1 py-3 px-5 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] disabled:bg-[#f2ece2] disabled:text-[#56615b] disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
            >
              {soldOut
                ? 'Sold Out'
                : `Add to bag · ${formatCurrency(flower.pricePerUnit * qty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
