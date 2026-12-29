import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Heart,
  LayoutGrid,
  List,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  buildDefaultPriceHistory,
  CATEGORY_LABELS,
  type FlowerCategory,
  type FlowerListing,
  formatCurrency,
  formatPercentDelta,
  formatRelativeTime,
  REFERENCE_VARIETIES,
  type SellerProfile,
  UNIT_LABELS,
} from '../types';
import { PHOTO_ASSETS } from '../lib/assets';
import { SafeImage } from './SafeImage';
import { PriceSparkline } from './PriceSparkline';

interface FlowerMarketSectionProps {
  flowers: FlowerListing[];
  sellers: SellerProfile[];
  priceHistory: Record<string, number[]>;
  favorites: string[];
  loading: boolean;
  defaultDisplayMode?: 'grid' | 'table';
  selectedSellerFilter: string | null;
  selectedSellerName: string | null;
  onClearSellerFilter: () => void;
  onSelectFlower: (flower: FlowerListing) => void;
  onQuickAdd: (flower: FlowerListing) => void;
  onToggleFavorite: (flowerId: string) => void;
  onGoToSellerRegister: () => void;
  onOpenCart: () => void;
  onOpenBouquetStudio: () => void;
  cartCount: number;
  title?: string;
  subtitle?: string;
}

type SortOption = 'updated' | 'biggest_drop' | 'price_asc' | 'price_desc' | 'stock_desc';

const CATEGORIES: Array<{ id: 'all' | FlowerCategory; label: string }> = [
  { id: 'all', label: 'All Blooms' },
  { id: 'roses', label: 'Roses' },
  { id: 'marigolds', label: 'Marigolds' },
  { id: 'lilies_jasmine', label: 'Lilies & Jasmine' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'bouquets', label: 'Bouquets' },
  { id: 'greens', label: 'Greens' },
];

export function FlowerMarketSection({
  flowers,
  sellers,
  priceHistory,
  favorites,
  loading,
  defaultDisplayMode = 'grid',
  selectedSellerFilter,
  selectedSellerName,
  onClearSellerFilter,
  onSelectFlower,
  onQuickAdd,
  onToggleFavorite,
  onGoToSellerRegister,
  onOpenCart,
  onOpenBouquetStudio,
  cartCount,
  title = "Today's Live Flower Market",
  subtitle = 'Day-to-day rates, 7-day trends, and morning stock updated directly by local stalls.',
}: FlowerMarketSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<'all' | FlowerCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [displayMode, setDisplayMode] = useState<'grid' | 'table'>(defaultDisplayMode);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const openSellerMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const s of sellers) map.set(s.sellerId, s.isOpenToday);
    return map;
  }, [sellers]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return flowers
      .filter((item) => {
        if (selectedSellerFilter && item.sellerId !== selectedSellerFilter) return false;
        if (category !== 'all' && item.category !== category) return false;
        if (onlyAvailable && (!item.isAvailable || item.availableQty <= 0)) return false;
        if (onlyFavorites && !favoriteSet.has(item.flowerId)) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.variety.toLowerCase().includes(q) ||
          item.shopName.toLowerCase().includes(q) ||
          item.marketArea.toLowerCase().includes(q) ||
          item.origin.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.pricePerUnit - b.pricePerUnit;
        if (sortBy === 'price_desc') return b.pricePerUnit - a.pricePerUnit;
        if (sortBy === 'stock_desc') return b.availableQty - a.availableQty;
        if (sortBy === 'biggest_drop') {
          const dropA = a.previousPrice > 0 ? (a.pricePerUnit - a.previousPrice) / a.previousPrice : 0;
          const dropB = b.previousPrice > 0 ? (b.pricePerUnit - b.previousPrice) / b.previousPrice : 0;
          return dropA - dropB;
        }
        const ta = a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  }, [
    flowers,
    selectedSellerFilter,
    category,
    onlyAvailable,
    onlyFavorites,
    favoriteSet,
    searchQuery,
    sortBy,
  ]);

  const renderPriceDelta = (flower: FlowerListing) => {
    if (!flower.previousPrice || flower.previousPrice <= 0) {
      return <span className="text-xs text-[#56615b] tabular-nums">Base rate</span>;
    }
    const diff = flower.pricePerUnit - flower.previousPrice;
    const pct = formatPercentDelta(flower.pricePerUnit, flower.previousPrice);
    if (Math.abs(diff) < 0.5) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-[#56615b] tabular-nums">
          <Minus className="h-3 w-3" /> Flat
        </span>
      );
    }
    if (diff > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#b63d4f] tabular-nums">
          <ArrowUpRight className="h-3.5 w-3.5" /> {pct ?? `+${formatCurrency(diff)}`}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#1e6a4a] tabular-nums">
        <ArrowDownRight className="h-3.5 w-3.5" /> {pct ?? `-${formatCurrency(Math.abs(diff))}`}
      </span>
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 border-b border-[#e5ddd0]">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#171d1a] tracking-tight text-balance">
            {title}
          </h2>
          <p className="mt-2 text-base text-[#56615b] leading-relaxed">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBouquetStudio}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full bg-[#fceef0] text-[#b63d4f] hover:bg-[#f9dde1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Mix custom bouquet
          </button>

          {cartCount > 0 && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#e5ddd0] bg-white text-[#171d1a] rounded-full hover:border-[#173228] transition-colors cursor-pointer whitespace-nowrap tabular-nums"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Bag ({cartCount})
            </button>
          )}

          <div className="inline-flex items-center p-1 bg-[#f2ece2] rounded-full">
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              aria-label="Card grid view"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer whitespace-nowrap ${
                displayMode === 'grid'
                  ? 'bg-white text-[#171d1a] shadow-xs'
                  : 'text-[#56615b] hover:text-[#171d1a]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('table')}
              aria-label="Live price table view"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer whitespace-nowrap ${
                displayMode === 'table'
                  ? 'bg-white text-[#171d1a] shadow-xs'
                  : 'text-[#56615b] hover:text-[#171d1a]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Price Board
            </button>
          </div>
        </div>
      </div>

      {/* Filter & search toolbar */}
      <div className="py-6 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#56615b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flower, farm origin, seller, or area..."
              aria-label="Search flowers"
              className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-[#e5ddd0] rounded-full text-[#171d1a] placeholder:text-[#56615b]/75 focus:outline-none focus:border-[#173228] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                onlyFavorites
                  ? 'bg-[#fceef0] border-[#c84b5b]/40 text-[#b63d4f]'
                  : 'bg-white border-[#e5ddd0] text-[#56615b] hover:text-[#171d1a]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-[#c84b5b] text-[#c84b5b]' : ''}`} />
              Saved ({favorites.length})
            </button>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#56615b] cursor-pointer select-none whitespace-nowrap px-3.5 py-2 rounded-full border border-[#e5ddd0] bg-white">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#173228] rounded"
              />
              In stock only
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort flower listings"
              className="px-3.5 py-2 text-xs font-medium bg-white border border-[#e5ddd0] rounded-full text-[#171d1a] focus:outline-none focus:border-[#173228] cursor-pointer"
            >
              <option value="updated">Sort: Recently updated</option>
              <option value="biggest_drop">Sort: Biggest price drop</option>
              <option value="price_asc">Sort: Price low to high</option>
              <option value="price_desc">Sort: Price high to low</option>
              <option value="stock_desc">Sort: Highest stock</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-4 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-[#173228] text-white shadow-xs'
                  : 'bg-[#f2ece2] text-[#56615b] hover:text-[#171d1a] hover:bg-[#e8e0d3]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {selectedSellerFilter && (
          <div className="flex items-center justify-between gap-3 py-3 px-4 bg-[#e6efe9] rounded-xl text-sm text-[#173228]">
            <span>
              Showing live flowers from <strong>{selectedSellerName ?? 'selected seller'}</strong>
            </span>
            <button
              type="button"
              onClick={onClearSellerFilter}
              className="text-xs font-semibold underline underline-offset-4 hover:opacity-75 cursor-pointer whitespace-nowrap"
            >
              Show all sellers
            </button>
          </div>
        )}
      </div>

      {/* Content states */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border border-[#e5ddd0] rounded-2xl overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-[#f2ece2]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-28 bg-[#f2ece2] rounded" />
                <div className="h-5 w-44 bg-[#f2ece2] rounded" />
                <div className="h-4 w-24 bg-[#f2ece2] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : flowers.length === 0 ? (
        <div className="space-y-8 pt-2">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-5 px-6 bg-white border border-[#e5ddd0] rounded-2xl">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#171d1a]">
                Live daily lots are ready for sellers
              </h3>
              <p className="text-sm text-[#56615b] mt-1">
                No flower sellers have posted today&apos;s rate yet. Below is our seasonal reference
                guide showing typical market varieties.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToSellerRegister}
              className="px-4 py-2.5 text-sm font-medium bg-[#173228] text-white rounded-full hover:bg-[#0f241c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Post first live rate
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {REFERENCE_VARIETIES.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#e5ddd0] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#f2ece2] overflow-hidden">
                  <SafeImage
                    src={PHOTO_ASSETS[item.imageKey]}
                    alt={item.name}
                    fallbackTitle={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#56615b]">
                      {CATEGORY_LABELS[item.category]} · Reference guide
                    </p>
                    <h4 className="mt-1 text-base font-semibold text-[#171d1a]">{item.name}</h4>
                    <p className="mt-1 text-xs text-[#56615b] leading-relaxed">{item.note}</p>
                  </div>
                  <div className="pt-3 border-t border-[#e5ddd0] flex items-baseline justify-between">
                    <span className="font-mono text-sm font-semibold text-[#171d1a] tabular-nums">
                      {item.typicalRange}
                    </span>
                    <span className="text-xs text-[#56615b]">per {UNIT_LABELS[item.unit]}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center bg-white border border-[#e5ddd0] rounded-2xl">
          <p className="font-display text-2xl text-[#171d1a]">No matching blooms found</p>
          <p className="text-sm text-[#56615b] mt-2">
            Try clearing your search or switching filters to explore all fresh lots.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategory('all');
              setOnlyAvailable(false);
              setOnlyFavorites(false);
              onClearSellerFilter();
            }}
            className="mt-5 px-5 py-2 text-sm font-medium border border-[#e5ddd0] rounded-full text-[#171d1a] hover:border-[#173228] transition-colors cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : displayMode === 'table' ? (
        <div className="bg-white border border-[#e5ddd0] rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e5ddd0] bg-[#f7f3ec] text-xs font-semibold text-[#56615b]">
                  <th className="py-3.5 px-4">Flower &amp; Variety</th>
                  <th className="py-3.5 px-4">Seller &amp; Market</th>
                  <th className="py-3.5 px-4 text-center">7-Day Trend</th>
                  <th className="py-3.5 px-4 text-right">Today&apos;s Rate</th>
                  <th className="py-3.5 px-4 text-right">Daily Shift</th>
                  <th className="py-3.5 px-4 text-right">Stock</th>
                  <th className="py-3.5 px-4">Updated</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eee7da] text-sm">
                {filtered.map((flower) => {
                  const soldOut = !flower.isAvailable || flower.availableQty <= 0;
                  const hist =
                    priceHistory[flower.flowerId] ??
                    buildDefaultPriceHistory(flower.pricePerUnit, flower.previousPrice);
                  const sellerOpen = openSellerMap.get(flower.sellerId) ?? true;
                  const isFav = favoriteSet.has(flower.flowerId);

                  return (
                    <tr
                      key={flower.flowerId}
                      className="hover:bg-[#faf7f2] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onSelectFlower(flower)}
                            className="w-11 h-11 rounded-lg overflow-hidden bg-[#f2ece2] shrink-0 cursor-pointer"
                          >
                            <SafeImage
                              src={PHOTO_ASSETS[flower.imageKey]}
                              alt={flower.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectFlower(flower)}
                              className="text-left group cursor-pointer block"
                            >
                              <div className="font-semibold text-[#171d1a] group-hover:text-[#173228] transition-colors">
                                {flower.name}
                              </div>
                              <div className="text-xs text-[#56615b] truncate">
                                {CATEGORY_LABELS[flower.category]}
                                {flower.variety ? ` · ${flower.variety}` : ''}
                              </div>
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 text-[#171d1a] font-medium">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              sellerOpen ? 'bg-emerald-600' : 'bg-[#c84b5b]'
                            }`}
                          />
                          {flower.shopName}
                        </div>
                        <div className="text-xs text-[#56615b]">{flower.marketArea}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex justify-center">
                          <PriceSparkline values={hist} width={82} height={26} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#171d1a] tabular-nums whitespace-nowrap">
                        {formatCurrency(flower.pricePerUnit)}
                        <span className="font-sans font-normal text-xs text-[#56615b]">
                          /{UNIT_LABELS[flower.unit]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {renderPriceDelta(flower)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {soldOut ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#fceef0] text-[#b63d4f] font-sans font-medium">
                            Sold out
                          </span>
                        ) : (
                          <span className="text-[#171d1a]">
                            {flower.availableQty} {UNIT_LABELS[flower.unit]}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#56615b] whitespace-nowrap">
                        {formatRelativeTime(flower.updatedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={isFav ? 'Remove from saved' : 'Save flower'}
                            onClick={() => onToggleFavorite(flower.flowerId)}
                            className="p-1.5 rounded-full hover:bg-[#fceef0] text-[#56615b] cursor-pointer"
                          >
                            <Heart
                              className={`h-4 w-4 ${isFav ? 'fill-[#c84b5b] text-[#c84b5b]' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            disabled={soldOut}
                            onClick={() => onQuickAdd(flower)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-full bg-[#173228] text-white hover:bg-[#0f241c] disabled:bg-[#f2ece2] disabled:text-[#56615b] disabled:cursor-not-allowed transition-colors cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((flower) => {
            const soldOut = !flower.isAvailable || flower.availableQty <= 0;
            const diff = flower.previousPrice > 0 ? flower.pricePerUnit - flower.previousPrice : 0;
            const pct = formatPercentDelta(flower.pricePerUnit, flower.previousPrice);
            const isFav = favoriteSet.has(flower.flowerId);
            const hist =
              priceHistory[flower.flowerId] ??
              buildDefaultPriceHistory(flower.pricePerUnit, flower.previousPrice);
            const stockPct = Math.min(100, Math.round((flower.availableQty / 60) * 100));

            return (
              <article
                key={flower.flowerId}
                className="group bg-white border border-[#e5ddd0] rounded-2xl overflow-hidden flex flex-col transition-all duration-300 ease-settle hover:-translate-y-1 hover:shadow-lg hover:shadow-[#173228]/8"
              >
                <div className="relative aspect-[4/3] w-full bg-[#f2ece2] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onSelectFlower(flower)}
                    className="w-full h-full cursor-pointer block"
                  >
                    <SafeImage
                      src={PHOTO_ASSETS[flower.imageKey]}
                      alt={`${flower.name} from ${flower.shopName}`}
                      fallbackTitle={flower.name}
                      className="w-full h-full object-cover transition-transform duration-500 ease-settle group-hover:scale-105"
                    />
                  </button>

                  {/* Top overlay badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
                    <div className="flex flex-wrap gap-1.5">
                      {soldOut ? (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#171d1a]/85 text-white backdrop-blur-xs">
                          Restocking tomorrow
                        </span>
                      ) : diff < 0 && pct ? (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#173228]/90 text-[#9df0c2] backdrop-blur-xs tabular-nums">
                          {pct} today
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/90 text-[#171d1a] backdrop-blur-xs">
                          {CATEGORY_LABELS[flower.category]}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={isFav ? `Unsave ${flower.name}` : `Save ${flower.name}`}
                      onClick={() => onToggleFavorite(flower.flowerId)}
                      className="pointer-events-auto w-8 h-8 rounded-full bg-white/92 backdrop-blur-xs flex items-center justify-center text-[#56615b] hover:text-[#c84b5b] transition-colors cursor-pointer shadow-xs"
                    >
                      <Heart className={`h-4 w-4 ${isFav ? 'fill-[#c84b5b] text-[#c84b5b]' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#56615b]">
                      <span className="truncate font-medium">
                        {flower.shopName} · {flower.marketArea}
                      </span>
                      <span className="shrink-0">{formatRelativeTime(flower.updatedAt)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectFlower(flower)}
                      className="text-left cursor-pointer block"
                    >
                      <h3 className="font-display text-xl font-semibold text-[#171d1a] group-hover:text-[#173228] transition-colors leading-snug">
                        {flower.name}
                      </h3>
                    </button>
                    <p className="text-xs text-[#56615b] truncate">
                      {flower.variety || flower.freshnessNote || flower.origin}
                    </p>
                  </div>

                  {/* Mini sparkline & stock bar */}
                  <div className="flex items-center justify-between gap-4 py-2.5 px-3 rounded-xl bg-[#faf7f2] border border-[#efe8dc]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-[#56615b]">
                        <span>{soldOut ? 'Sold out' : `${flower.availableQty} ${UNIT_LABELS[flower.unit]} left`}</span>
                        <span>·</span>
                        {renderPriceDelta(flower)}
                      </div>
                      <div className="mt-1.5 h-1.5 w-28 bg-[#e5ddd0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            soldOut
                              ? 'bg-[#c84b5b]'
                              : flower.availableQty < 15
                                ? 'bg-[#d48b22]'
                                : 'bg-[#4b7a63]'
                          }`}
                          style={{ width: `${soldOut ? 0 : Math.max(12, stockPct)}%` }}
                        />
                      </div>
                    </div>
                    <PriceSparkline values={hist} width={76} height={26} />
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono text-xl font-semibold text-[#171d1a] tabular-nums">
                          {formatCurrency(flower.pricePerUnit)}
                        </span>
                        <span className="text-xs text-[#56615b]">
                          / {UNIT_LABELS[flower.unit]}
                        </span>
                      </div>
                      {flower.previousPrice > 0 && flower.previousPrice !== flower.pricePerUnit && (
                        <span className="text-[11px] font-mono text-[#56615b] line-through tabular-nums">
                          {formatCurrency(flower.previousPrice)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => onQuickAdd(flower)}
                      className="px-4 py-2 text-xs font-semibold rounded-full bg-[#173228] text-white hover:bg-[#0f241c] disabled:bg-[#f2ece2] disabled:text-[#56615b] disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {soldOut ? 'Sold out' : '+ Add to bag'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
