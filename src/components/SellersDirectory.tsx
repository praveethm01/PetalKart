import { useMemo, useState } from 'react';
import { Clock, Mail, MapPin, PackageCheck, Phone, Search, Truck, X } from 'lucide-react';
import {
  type FlowerListing,
  formatCurrency,
  type SellerProfile,
  UNIT_LABELS,
} from '../types';
import { PHOTO_ASSETS } from '../lib/assets';
import { SafeImage } from './SafeImage';

interface SellersDirectoryProps {
  sellers: SellerProfile[];
  flowers: FlowerListing[];
  loading: boolean;
  onViewSellerFlowers: (seller: SellerProfile) => void;
  onSelectFlower: (flower: FlowerListing) => void;
  onGoToSellerRegister: () => void;
  compact?: boolean;
}

export function SellersDirectory({
  sellers,
  flowers,
  loading,
  onViewSellerFlowers,
  onSelectFlower,
  onGoToSellerRegister,
  compact = false,
}: SellersDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [deliveryOnly, setDeliveryOnly] = useState(false);
  const [wholesaleOnly, setWholesaleOnly] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState<SellerProfile | null>(null);

  const flowerCountBySeller = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of flowers) {
      counts.set(f.sellerId, (counts.get(f.sellerId) ?? 0) + 1);
    }
    return counts;
  }, [flowers]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sellers.filter((s) => {
      if (openOnly && !s.isOpenToday) return false;
      if (deliveryOnly && !s.deliveryAvailable) return false;
      if (wholesaleOnly && !s.acceptsWholesale) return false;
      if (!q) return true;
      return (
        s.shopName.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q) ||
        s.marketArea.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.specialties.some((sp) => sp.toLowerCase().includes(q))
      );
    });
  }, [sellers, searchQuery, openOnly, deliveryOnly, wholesaleOnly]);

  const visibleSellers = compact ? filtered.slice(0, 6) : filtered;
  const activeSellerFlowers = useMemo(
    () =>
      selectedSeller ? flowers.filter((f) => f.sellerId === selectedSeller.sellerId) : [],
    [selectedSeller, flowers]
  );

  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#e5ddd0]">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#171d1a] tracking-tight text-balance">
            Verified Local Flower Sellers
          </h2>
          <p className="mt-2 text-base text-[#56615b] leading-relaxed">
            Direct stall addresses, phone numbers, operating hours, wholesale terms, and local
            delivery ranges — zero middlemen.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToSellerRegister}
          className="px-4 py-2.5 text-sm font-medium border border-[#e5ddd0] bg-white text-[#171d1a] rounded-full hover:border-[#173228] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Register your shop
        </button>
      </div>

      {!compact && (
        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#56615b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shop name, city, market, or specialty..."
              aria-label="Search flower sellers"
              className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-[#e5ddd0] rounded-full text-[#171d1a] placeholder:text-[#56615b]/75 focus:outline-none focus:border-[#173228]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { active: openOnly, toggle: () => setOpenOnly((v) => !v), label: 'Open today' },
              {
                active: deliveryOnly,
                toggle: () => setDeliveryOnly((v) => !v),
                label: 'Offers delivery',
              },
              {
                active: wholesaleOnly,
                toggle: () => setWholesaleOnly((v) => !v),
                label: 'Wholesale',
              },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.toggle}
                className={`px-3.5 py-2 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                  chip.active
                    ? 'bg-[#173228] border-[#173228] text-white'
                    : 'bg-white border-[#e5ddd0] text-[#56615b] hover:text-[#171d1a]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 pt-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border border-[#e5ddd0] rounded-2xl p-6 space-y-3 animate-pulse">
              <div className="h-5 w-40 bg-[#f2ece2] rounded" />
              <div className="h-4 w-28 bg-[#f2ece2] rounded" />
              <div className="h-16 w-full bg-[#f2ece2] rounded" />
            </div>
          ))}
        </div>
      ) : sellers.length === 0 ? (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#e5ddd0] rounded-2xl overflow-hidden">
          <div className="lg:col-span-5 bg-[#f2ece2]">
            <SafeImage
              src={PHOTO_ASSETS.studio}
              alt="Local flower seller arranging fresh blooms"
              fallbackTitle="Seller Directory"
              className="w-full h-full min-h-[260px] object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 md:p-10 flex flex-col justify-center">
            <h3 className="font-display text-2xl md:text-3xl font-semibold text-[#171d1a] text-balance">
              Open your digital flower stall in minutes
            </h3>
            <p className="mt-3 text-sm md:text-base text-[#56615b] leading-relaxed max-w-xl">
              List your full stall address, contact number, opening hours, wholesale terms, and
              daily flower pricing so buyers in your city can find you and order directly.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onGoToSellerRegister}
                className="px-5 py-2.5 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] transition-colors cursor-pointer"
              >
                Create seller account
              </button>
            </div>
          </div>
        </div>
      ) : visibleSellers.length === 0 ? (
        <div className="mt-6 py-12 text-center bg-white border border-[#e5ddd0] rounded-2xl">
          <p className="font-display text-xl text-[#171d1a]">No sellers match your filters</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setOpenOnly(false);
              setDeliveryOnly(false);
              setWholesaleOnly(false);
            }}
            className="mt-4 px-5 py-2 text-sm font-medium border border-[#e5ddd0] rounded-full text-[#171d1a] hover:border-[#173228] cursor-pointer"
          >
            Show all sellers
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 pt-6">
          {visibleSellers.map((seller) => {
            const count = flowerCountBySeller.get(seller.sellerId) ?? 0;
            return (
              <article
                key={seller.sellerId}
                className="group bg-white border border-[#e5ddd0] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#173228]/8"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full bg-[#f2ece2] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedSeller(seller)}
                      className="w-full h-full block cursor-pointer"
                    >
                      <SafeImage
                        src={PHOTO_ASSETS[seller.photoKey]}
                        alt={`${seller.shopName} storefront`}
                        fallbackTitle={seller.shopName}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>
                    <span
                      className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-xs ${
                        seller.isOpenToday
                          ? 'bg-[#173228]/90 text-white'
                          : 'bg-[#171d1a]/80 text-white/90'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          seller.isOpenToday ? 'bg-emerald-300 animate-live-dot' : 'bg-[#f3a6af]'
                        }`}
                      />
                      {seller.isOpenToday ? 'Open today' : 'Closed today'}
                    </span>
                    <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-white/92 text-[#171d1a] tabular-nums shadow-xs">
                      Min {formatCurrency(seller.minimumOrderAmount)}
                    </span>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-medium text-[#4b7a63]">
                      {seller.marketArea}, {seller.city}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#171d1a]">
                      {seller.shopName}
                    </h3>
                    <p className="text-xs text-[#56615b] mt-0.5">Florist: {seller.ownerName}</p>

                    <div className="mt-4 pt-4 border-t border-[#eee7da] space-y-2 text-xs text-[#56615b]">
                      <div className="flex items-start gap-2">
                        <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span className="leading-snug">{seller.stallAddress}</span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{seller.businessPhone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{seller.operatingHours}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Truck className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {seller.deliveryAvailable
                            ? `Delivery within ${seller.deliveryRadiusKm} km`
                            : 'Stall pickup only'}
                          {seller.acceptsWholesale ? ' · Wholesale' : ''}
                        </span>
                      </div>
                    </div>

                    {seller.specialties.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {seller.specialties.slice(0, 4).map((sp) => (
                          <span
                            key={sp}
                            className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#faf7f2] border border-[#e5ddd0] text-[#56615b]"
                          >
                            {sp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-[#eee7da] bg-[#faf7f2] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedSeller(seller)}
                    className="text-xs font-semibold text-[#171d1a] underline underline-offset-4 hover:text-[#173228] cursor-pointer whitespace-nowrap"
                  >
                    Shop details
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewSellerFlowers(seller)}
                    className="px-3.5 py-2 text-xs font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                  >
                    View {count} {count === 1 ? 'flower' : 'flowers'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Seller Profile Modal */}
      {selectedSeller && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedSeller(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedSeller.shopName} details`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#e5ddd0] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="aspect-[16/9] bg-[#f2ece2] relative">
              <SafeImage
                src={PHOTO_ASSETS[selectedSeller.photoKey]}
                alt={selectedSeller.shopName}
                fallbackTitle={selectedSeller.shopName}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                aria-label="Close shop details"
                onClick={() => setSelectedSeller(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/95 text-[#171d1a] hover:bg-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#4b7a63]">
                  {selectedSeller.marketArea}, {selectedSeller.city} ·{' '}
                  {selectedSeller.isOpenToday ? 'Open today' : 'Closed today'}
                </p>
                <h3 className="mt-1 font-display text-3xl font-semibold text-[#171d1a]">
                  {selectedSeller.shopName}
                </h3>
                <p className="text-sm text-[#56615b] mt-1">
                  Managed by {selectedSeller.ownerName}
                </p>
                {selectedSeller.bio && (
                  <p className="mt-3 text-sm text-[#171d1a] leading-relaxed">{selectedSeller.bio}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#e5ddd0] text-sm">
                <div>
                  <span className="text-xs text-[#56615b] block">Stall Address</span>
                  <span className="text-[#171d1a] mt-0.5 block">{selectedSeller.stallAddress}</span>
                </div>
                <div>
                  <span className="text-xs text-[#56615b] block">Operating Hours</span>
                  <span className="text-[#171d1a] mt-0.5 block">{selectedSeller.operatingHours}</span>
                </div>
                <div>
                  <span className="text-xs text-[#56615b] block">Business Phone</span>
                  <a
                    href={`tel:${selectedSeller.businessPhone}`}
                    className="text-[#171d1a] mt-0.5 font-mono tabular-nums inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#56615b]" />
                    {selectedSeller.businessPhone}
                  </a>
                </div>
                <div>
                  <span className="text-xs text-[#56615b] block">Business Email</span>
                  <span className="text-[#171d1a] mt-0.5 inline-flex items-center gap-1.5 break-all">
                    <Mail className="h-3.5 w-3.5 text-[#56615b] shrink-0" />
                    {selectedSeller.businessEmail || 'Not listed'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#56615b] block">Delivery &amp; Pickup</span>
                  <span className="text-[#171d1a] mt-0.5 block">
                    {selectedSeller.deliveryAvailable
                      ? `Local delivery up to ${selectedSeller.deliveryRadiusKm} km + pickup`
                      : 'Stall pickup only'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#56615b] block">Orders &amp; Wholesale</span>
                  <span className="text-[#171d1a] mt-0.5 inline-flex items-center gap-1.5 tabular-nums">
                    <PackageCheck className="h-3.5 w-3.5 text-[#4b7a63]" />
                    Min {formatCurrency(selectedSeller.minimumOrderAmount)} ·{' '}
                    {selectedSeller.acceptsWholesale ? 'Wholesale accepted' : 'Retail only'}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-[#171d1a] mb-3">
                  Today&apos;s Listed Flowers ({activeSellerFlowers.length})
                </h4>
                {activeSellerFlowers.length === 0 ? (
                  <p className="text-sm text-[#56615b]">
                    This seller has not listed daily stock yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#eee7da] border border-[#e5ddd0] rounded-xl overflow-hidden">
                    {activeSellerFlowers.map((flower) => (
                      <button
                        key={flower.flowerId}
                        type="button"
                        onClick={() => {
                          setSelectedSeller(null);
                          onSelectFlower(flower);
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-[#faf7f2] transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#171d1a]">{flower.name}</div>
                          <div className="text-xs text-[#56615b]">
                            {flower.isAvailable && flower.availableQty > 0
                              ? `${flower.availableQty} ${UNIT_LABELS[flower.unit]} available`
                              : 'Sold out'}
                          </div>
                        </div>
                        <span className="font-mono text-sm font-semibold text-[#171d1a] tabular-nums">
                          {formatCurrency(flower.pricePerUnit)}/{UNIT_LABELS[flower.unit]}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedSeller(null)}
                  className="px-4 py-2 text-sm font-medium border border-[#e5ddd0] rounded-full text-[#171d1a] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onViewSellerFlowers(selectedSeller);
                    setSelectedSeller(null);
                  }}
                  className="px-5 py-2 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] cursor-pointer"
                >
                  Browse shop&apos;s live rates
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
