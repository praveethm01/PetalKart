import { useState } from 'react';
import { Clock, MapPin, Minus, Phone, Plus, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type FlowerListing,
  formatCurrency,
  formatRelativeTime,
  PHOTO_ASSETS,
  type SellerProfile,
  UNIT_LABELS,
} from '../types';
import { SafeImage } from './SafeImage';

interface FlowerDetailModalProps {
  flower: FlowerListing;
  seller: SellerProfile | undefined;
  onClose: () => void;
  onAddToCart: (flower: FlowerListing, qty: number) => void;
  onViewSellerFlowers: (sellerId: string) => void;
}

export function FlowerDetailModal({
  flower,
  seller,
  onClose,
  onAddToCart,
  onViewSellerFlowers,
}: FlowerDetailModalProps) {
  const [qty, setQty] = useState(1);
  const soldOut = !flower.isAvailable || flower.availableQty <= 0;
  const maxQty = Math.max(1, Math.min(100, flower.availableQty));
  const priceDiff = flower.previousPrice > 0 ? flower.pricePerUnit - flower.previousPrice : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={flower.name}
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#e4dfd6] rounded-lg max-w-4xl w-full max-h-[92vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12"
      >
        <div className="md:col-span-6 bg-[#f2efea] relative">
          <SafeImage
            src={PHOTO_ASSETS[flower.imageKey]}
            alt={flower.name}
            fallbackTitle={flower.name}
            className="w-full h-full min-h-[260px] object-cover"
          />
          <button
            type="button"
            aria-label="Close flower details"
            onClick={onClose}
            className="md:hidden absolute top-4 right-4 p-2 rounded-full bg-white/95 text-[#1a201d] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="md:col-span-6 p-6 md:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#56605a]">
                  {CATEGORY_LABELS[flower.category]} · Updated {formatRelativeTime(flower.updatedAt)}
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-[#1a201d]">
                  {flower.name}
                </h2>
                {flower.variety && (
                  <p className="text-sm text-[#56605a] mt-0.5">{flower.variety}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close flower details"
                onClick={onClose}
                className="hidden md:inline-flex p-1.5 text-[#56605a] hover:text-[#1a201d] rounded-md hover:bg-[#f2efea] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-4 border-y border-[#e4dfd6]">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-3xl font-semibold text-[#1a201d] tabular-nums">
                  {formatCurrency(flower.pricePerUnit)}
                </span>
                <span className="text-sm text-[#56605a]">per {UNIT_LABELS[flower.unit]}</span>
              </div>
              <p className="mt-1.5 text-xs text-[#56605a] tabular-nums">
                {priceDiff > 0 && `Up ${formatCurrency(priceDiff)} from ${formatCurrency(flower.previousPrice)}`}
                {priceDiff < 0 && `Down ${formatCurrency(Math.abs(priceDiff))} from ${formatCurrency(flower.previousPrice)}`}
                {priceDiff === 0 && 'Steady daily rate'}
                {' · '}
                {soldOut ? 'Currently sold out' : `${flower.availableQty} ${UNIT_LABELS[flower.unit]} available today`}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#56605a]">Harvest / Arrival</dt>
                <dd className="text-[#1a201d] font-mono text-xs mt-0.5 tabular-nums">
                  {flower.harvestDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#56605a]">Origin Farm</dt>
                <dd className="text-[#1a201d] mt-0.5">{flower.origin || 'Local farm lot'}</dd>
              </div>
              {flower.freshnessNote && (
                <div className="col-span-2">
                  <dt className="text-xs text-[#56605a]">Freshness Note</dt>
                  <dd className="text-[#1a201d] mt-0.5">{flower.freshnessNote}</dd>
                </div>
              )}
            </dl>

            <div className="p-4 bg-[#faf9f7] border border-[#e4dfd6] rounded-md space-y-2 text-xs text-[#56605a]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#1a201d]">{flower.shopName}</span>
                <button
                  type="button"
                  onClick={() => {
                    onViewSellerFlowers(flower.sellerId);
                    onClose();
                  }}
                  className="text-xs font-medium text-[#1e3a2f] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  All seller items
                </button>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{seller ? `${seller.stallAddress}, ${seller.city}` : flower.marketArea}</span>
              </div>
              {seller && (
                <>
                  <div className="flex items-center gap-2 tabular-nums">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span>{seller.businessPhone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>{seller.operatingHours}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#e4dfd6] rounded-md bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={soldOut || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#1a201d] hover:bg-[#f2efea] disabled:opacity-40 cursor-pointer"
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
                  className="p-2.5 text-[#1a201d] hover:bg-[#f2efea] disabled:opacity-40 cursor-pointer"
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
                className="flex-1 py-2.5 px-5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] disabled:bg-[#f2efea] disabled:text-[#56605a] disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
              >
                {soldOut
                  ? 'Sold Out'
                  : `Add to bag · ${formatCurrency(flower.pricePerUnit * qty)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
