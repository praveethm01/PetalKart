import { useMemo, useState } from 'react';
import { Clock, Mail, MapPin, Phone, Search, Truck, X } from 'lucide-react';
import {
  type FlowerListing,
  formatCurrency,
  PHOTO_ASSETS,
  type SellerProfile,
  UNIT_LABELS,
} from '../types';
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
      if (!q) return true;
      return (
        s.shopName.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q) ||
        s.marketArea.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.specialties.some((sp) => sp.toLowerCase().includes(q))
      );
    });
  }, [sellers, searchQuery, openOnly]);

  const visibleSellers = compact ? filtered.slice(0, 6) : filtered;
  const activeSellerFlowers = useMemo(
    () =>
      selectedSeller
        ? flowers.filter((f) => f.sellerId === selectedSeller.sellerId)
        : [],
    [selectedSeller, flowers]
  );

  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#e4dfd6]">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#1a201d] tracking-tight text-balance">
            Local Flower Sellers &amp; Shops
          </h2>
          <p className="mt-2 text-base text-[#56605a] leading-relaxed">
            Browse verified stall addresses, phone numbers, operating hours, wholesale terms, and
            delivery availability for every seller on PetalKart.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToSellerRegister}
          className="px-4 py-2.5 text-sm font-medium border border-[#e4dfd6] bg-white text-[#1a201d] rounded-md hover:border-[#1e3a2f] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Register your shop
        </button>
      </div>

      {!compact && (
        <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#56605a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by shop name, city, market, or specialty..."
              aria-label="Search flower sellers"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#e4dfd6] rounded-md text-[#1a201d] placeholder:text-[#56605a]/75 focus:outline-none focus:border-[#1e3a2f]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#56605a] cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="h-4 w-4 accent-[#1e3a2f] rounded"
            />
            Open today only
          </label>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 pt-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border border-[#e4dfd6] rounded-lg p-6 space-y-3">
              <div className="h-5 w-40 bg-[#f2efea] rounded" />
              <div className="h-4 w-28 bg-[#f2efea] rounded" />
              <div className="h-16 w-full bg-[#f2efea] rounded" />
            </div>
          ))}
        </div>
      ) : sellers.length === 0 ? (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#e4dfd6] rounded-lg overflow-hidden">
          <div className="lg:col-span-5 bg-[#f2efea]">
            <SafeImage
              src={PHOTO_ASSETS.studio}
              alt="Local flower seller arranging fresh blooms"
              fallbackTitle="Seller Directory"
              className="w-full h-full min-h-[260px] object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 md:p-10 flex flex-col justify-center">
            <h3 className="font-display text-2xl md:text-3xl font-semibold text-[#1a201d] text-balance">
              Open your digital flower stall in minutes
            </h3>
            <p className="mt-3 text-sm md:text-base text-[#56605a] leading-relaxed max-w-xl">
              List your full stall address, contact number, opening hours, wholesale terms, and
              daily flower pricing so buyers in your city can find you and order directly.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onGoToSellerRegister}
                className="px-5 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors cursor-pointer"
              >
                Create seller account
              </button>
            </div>
          </div>
        </div>
      ) : visibleSellers.length === 0 ? (
        <div className="mt-6 py-12 text-center bg-white border border-[#e4dfd6] rounded-lg">
          <p className="font-display text-xl text-[#1a201d]">No sellers match your search</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setOpenOnly(false);
            }}
            className="mt-4 px-4 py-2 text-sm font-medium border border-[#e4dfd6] rounded-md text-[#1a201d] hover:border-[#1e3a2f] cursor-pointer"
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
                className="bg-white border border-[#e4dfd6] rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedSeller(seller)}
                    className="aspect-[16/10] w-full bg-[#f2efea] overflow-hidden block cursor-pointer"
                  >
                    <SafeImage
                      src={PHOTO_ASSETS[seller.photoKey]}
                      alt={`${seller.shopName} storefront`}
                      fallbackTitle={seller.shopName}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="p-5">
                    <p className="text-xs text-[#56605a]">
                      {seller.marketArea}, {seller.city} ·{' '}
                      <span className={seller.isOpenToday ? 'text-[#1e3a2f] font-medium' : 'text-[#9f2d3c]'}>
                        {seller.isOpenToday ? 'Open today' : 'Closed today'}
                      </span>
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#1a201d]">
                      {seller.shopName}
                    </h3>
                    <p className="text-sm text-[#56605a] mt-0.5">Owner: {seller.ownerName}</p>

                    <div className="mt-4 pt-4 border-t border-[#e4dfd6] space-y-2 text-xs text-[#56605a]">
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
                          {seller.acceptsWholesale ? ' · Wholesale available' : ''}
                        </span>
                      </div>
                    </div>

                    {seller.specialties.length > 0 && (
                      <p className="mt-4 text-xs text-[#56605a]">
                        Specialties: <span className="text-[#1a201d]">{seller.specialties.join(' · ')}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-[#e4dfd6] bg-[#faf9f7] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedSeller(seller)}
                    className="text-xs font-medium text-[#1a201d] underline underline-offset-4 hover:text-[#1e3a2f] cursor-pointer whitespace-nowrap"
                  >
                    Full shop details
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewSellerFlowers(seller)}
                    className="px-3.5 py-2 text-xs font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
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
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setSelectedSeller(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedSeller.shopName} details`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#e4dfd6] rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="aspect-[16/9] bg-[#f2efea] relative">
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
                className="absolute top-4 right-4 p-2 rounded-full bg-white/95 text-[#1a201d] hover:bg-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <div>
                <p className="text-xs text-[#56605a]">
                  {selectedSeller.marketArea}, {selectedSeller.city} ·{' '}
                  {selectedSeller.isOpenToday ? 'Open today' : 'Closed today'}
                </p>
                <h3 className="mt-1 font-display text-3xl font-semibold text-[#1a201d]">
                  {selectedSeller.shopName}
                </h3>
                <p className="text-sm text-[#56605a] mt-1">
                  Managed by {selectedSeller.ownerName}
                </p>
                {selectedSeller.bio && (
                  <p className="mt-3 text-sm text-[#1a201d] leading-relaxed">{selectedSeller.bio}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#e4dfd6] text-sm">
                <div>
                  <span className="text-xs text-[#56605a] block">Stall Address</span>
                  <span className="text-[#1a201d] mt-0.5 block">{selectedSeller.stallAddress}</span>
                </div>
                <div>
                  <span className="text-xs text-[#56605a] block">Operating Hours</span>
                  <span className="text-[#1a201d] mt-0.5 block">{selectedSeller.operatingHours}</span>
                </div>
                <div>
                  <span className="text-xs text-[#56605a] block">Business Phone</span>
                  <span className="text-[#1a201d] mt-0.5 font-mono tabular-nums inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#56605a]" />
                    {selectedSeller.businessPhone}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#56605a] block">Business Email</span>
                  <span className="text-[#1a201d] mt-0.5 inline-flex items-center gap-1.5 break-all">
                    <Mail className="h-3.5 w-3.5 text-[#56605a] shrink-0" />
                    {selectedSeller.businessEmail || 'Not listed'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#56605a] block">Delivery &amp; Pickup</span>
                  <span className="text-[#1a201d] mt-0.5 block">
                    {selectedSeller.deliveryAvailable
                      ? `Local delivery up to ${selectedSeller.deliveryRadiusKm} km + pickup`
                      : 'Stall pickup only'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#56605a] block">Orders &amp; Wholesale</span>
                  <span className="text-[#1a201d] mt-0.5 block tabular-nums">
                    Min. order {formatCurrency(selectedSeller.minimumOrderAmount)} ·{' '}
                    {selectedSeller.acceptsWholesale ? 'Wholesale accepted' : 'Retail only'}
                  </span>
                </div>
              </div>

              {selectedSeller.specialties.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-[#1a201d] mb-2">Shop Specialties</h4>
                  <p className="text-sm text-[#56605a]">{selectedSeller.specialties.join(' · ')}</p>
                </div>
              )}

              <div>
                <h4 className="text-sm font-semibold text-[#1a201d] mb-3">
                  Today&apos;s Available Flowers ({activeSellerFlowers.length})
                </h4>
                {activeSellerFlowers.length === 0 ? (
                  <p className="text-sm text-[#56605a]">
                    This seller has not listed daily stock yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#e4dfd6] border border-[#e4dfd6] rounded-md">
                    {activeSellerFlowers.map((flower) => (
                      <button
                        key={flower.flowerId}
                        type="button"
                        onClick={() => {
                          setSelectedSeller(null);
                          onSelectFlower(flower);
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-[#faf9f7] transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#1a201d]">{flower.name}</div>
                          <div className="text-xs text-[#56605a]">
                            {flower.isAvailable && flower.availableQty > 0
                              ? `${flower.availableQty} ${UNIT_LABELS[flower.unit]} available`
                              : 'Sold out'}
                          </div>
                        </div>
                        <span className="font-mono text-sm font-semibold text-[#1a201d] tabular-nums">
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
                  className="px-4 py-2 text-sm font-medium border border-[#e4dfd6] rounded-md text-[#1a201d] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onViewSellerFlowers(selectedSeller);
                    setSelectedSeller(null);
                  }}
                  className="px-4 py-2 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] cursor-pointer"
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
