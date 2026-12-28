import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, LayoutGrid, List, Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type FlowerCategory,
  type FlowerListing,
  formatCurrency,
  formatRelativeTime,
  PHOTO_ASSETS,
  REFERENCE_VARIETIES,
  UNIT_LABELS,
} from '../types';
import { SafeImage } from './SafeImage';

interface FlowerMarketSectionProps {
  flowers: FlowerListing[];
  loading: boolean;
  defaultDisplayMode?: 'grid' | 'table';
  selectedSellerFilter: string | null;
  selectedSellerName: string | null;
  onClearSellerFilter: () => void;
  onSelectFlower: (flower: FlowerListing) => void;
  onQuickAdd: (flower: FlowerListing) => void;
  onGoToSellerRegister: () => void;
  onOpenCart: () => void;
  cartCount: number;
  title?: string;
  subtitle?: string;
}

type SortOption = 'updated' | 'price_asc' | 'price_desc' | 'stock_desc';

const CATEGORIES: Array<{ id: 'all' | FlowerCategory; label: string }> = [
  { id: 'all', label: 'All Flowers' },
  { id: 'roses', label: 'Roses' },
  { id: 'marigolds', label: 'Marigolds' },
  { id: 'lilies_jasmine', label: 'Lilies & Jasmine' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'bouquets', label: 'Bouquets' },
  { id: 'greens', label: 'Greens' },
];

export function FlowerMarketSection({
  flowers,
  loading,
  defaultDisplayMode = 'grid',
  selectedSellerFilter,
  selectedSellerName,
  onClearSellerFilter,
  onSelectFlower,
  onQuickAdd,
  onGoToSellerRegister,
  onOpenCart,
  cartCount,
  title = "Today's Live Flower Market",
  subtitle = 'Day-to-day rates and morning stock updated directly by local flower sellers.',
}: FlowerMarketSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<'all' | FlowerCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [displayMode, setDisplayMode] = useState<'grid' | 'table'>(defaultDisplayMode);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return flowers
      .filter((item) => {
        if (selectedSellerFilter && item.sellerId !== selectedSellerFilter) return false;
        if (category !== 'all' && item.category !== category) return false;
        if (onlyAvailable && (!item.isAvailable || item.availableQty <= 0)) return false;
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
        const ta = a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  }, [flowers, selectedSellerFilter, category, onlyAvailable, searchQuery, sortBy]);

  const renderPriceDelta = (flower: FlowerListing) => {
    if (!flower.previousPrice || flower.previousPrice <= 0) {
      return <span className="text-xs text-[#56605a] tabular-nums">Base rate</span>;
    }
    const diff = flower.pricePerUnit - flower.previousPrice;
    if (Math.abs(diff) < 0.5) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-[#56605a] tabular-nums">
          <Minus className="h-3 w-3" /> Flat
        </span>
      );
    }
    if (diff > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#9f2d3c] tabular-nums">
          <ArrowUpRight className="h-3.5 w-3.5" /> +{formatCurrency(diff)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#1e3a2f] tabular-nums">
        <ArrowDownRight className="h-3.5 w-3.5" /> -{formatCurrency(Math.abs(diff))}
      </span>
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#e4dfd6]">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#1a201d] tracking-tight text-balance">
            {title}
          </h2>
          <p className="mt-2 text-base text-[#56605a] leading-relaxed">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {cartCount > 0 && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium border border-[#e4dfd6] bg-white text-[#1a201d] rounded-md hover:border-[#1e3a2f] transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="h-4 w-4" />
              Bag ({cartCount})
            </button>
          )}
          <div className="inline-flex items-center p-1 bg-[#f2efea] rounded-md">
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              aria-label="Card grid view"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                displayMode === 'grid'
                  ? 'bg-white text-[#1a201d] shadow-xs'
                  : 'text-[#56605a] hover:text-[#1a201d]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('table')}
              aria-label="Live price table view"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                displayMode === 'table'
                  ? 'bg-white text-[#1a201d] shadow-xs'
                  : 'text-[#56605a] hover:text-[#1a201d]'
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
            <Search className="h-4 w-4 text-[#56605a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flower, seller, or market area..."
              aria-label="Search flowers"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#e4dfd6] rounded-md text-[#1a201d] placeholder:text-[#56605a]/75 focus:outline-none focus:border-[#1e3a2f] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-[#56605a] cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-4 w-4 accent-[#1e3a2f] rounded"
              />
              In stock only
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort flower listings"
              className="px-3 py-2 text-sm bg-white border border-[#e4dfd6] rounded-md text-[#1a201d] focus:outline-none focus:border-[#1e3a2f] cursor-pointer"
            >
              <option value="updated">Recently updated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="stock_desc">Highest stock</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-[#1e3a2f] text-white'
                  : 'bg-[#f2efea] text-[#56605a] hover:text-[#1a201d]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {selectedSellerFilter && (
          <div className="flex items-center justify-between gap-3 py-3 px-4 bg-[#eaf0ec] rounded-md text-sm text-[#1e3a2f]">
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
            <div key={n} className="bg-white border border-[#e4dfd6] rounded-lg overflow-hidden">
              <div className="aspect-[4/3] bg-[#f2efea]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-28 bg-[#f2efea] rounded" />
                <div className="h-5 w-44 bg-[#f2efea] rounded" />
                <div className="h-4 w-24 bg-[#f2efea] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : flowers.length === 0 ? (
        <div className="space-y-8 pt-2">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-5 px-6 bg-white border border-[#e4dfd6] rounded-lg">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#1a201d]">
                Live daily lots are ready for sellers
              </h3>
              <p className="text-sm text-[#56605a] mt-1">
                No flower sellers have posted today&apos;s rate yet. Below is our seasonal reference
                guide showing typical market varieties.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToSellerRegister}
              className="px-4 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Post first live rate
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {REFERENCE_VARIETIES.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#e4dfd6] rounded-lg overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#f2efea] overflow-hidden">
                  <SafeImage
                    src={PHOTO_ASSETS[item.imageKey]}
                    alt={item.name}
                    fallbackTitle={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#56605a]">
                      {CATEGORY_LABELS[item.category]} · Reference guide
                    </p>
                    <h4 className="mt-1 text-base font-semibold text-[#1a201d]">{item.name}</h4>
                    <p className="mt-1 text-xs text-[#56605a] leading-relaxed">{item.note}</p>
                  </div>
                  <div className="pt-3 border-t border-[#e4dfd6] flex items-baseline justify-between">
                    <span className="font-mono text-sm font-semibold text-[#1a201d] tabular-nums">
                      {item.typicalRange}
                    </span>
                    <span className="text-xs text-[#56605a]">per {UNIT_LABELS[item.unit]}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center bg-white border border-[#e4dfd6] rounded-lg">
          <p className="font-display text-xl text-[#1a201d]">No matching flowers found</p>
          <p className="text-sm text-[#56605a] mt-2">
            Try clearing your search term or switching back to all flower categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategory('all');
              setOnlyAvailable(false);
              onClearSellerFilter();
            }}
            className="mt-5 px-4 py-2 text-sm font-medium border border-[#e4dfd6] rounded-md text-[#1a201d] hover:border-[#1e3a2f] transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : displayMode === 'table' ? (
        <div className="bg-white border border-[#e4dfd6] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e4dfd6] bg-[#f2efea]/60 text-xs font-medium text-[#56605a]">
                  <th className="py-3.5 px-4">Flower &amp; Variety</th>
                  <th className="py-3.5 px-4">Seller &amp; Market</th>
                  <th className="py-3.5 px-4 text-right">Today&apos;s Price</th>
                  <th className="py-3.5 px-4 text-right">Change</th>
                  <th className="py-3.5 px-4 text-right">Available</th>
                  <th className="py-3.5 px-4">Updated</th>
                  <th className="py-3.5 px-4 text-right">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4dfd6] text-sm">
                {filtered.map((flower) => {
                  const soldOut = !flower.isAvailable || flower.availableQty <= 0;
                  return (
                    <tr
                      key={flower.flowerId}
                      className="hover:bg-[#faf9f7] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectFlower(flower)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="font-semibold text-[#1a201d] group-hover:text-[#1e3a2f] transition-colors">
                            {flower.name}
                          </div>
                          <div className="text-xs text-[#56605a]">
                            {CATEGORY_LABELS[flower.category]}
                            {flower.variety ? ` · ${flower.variety}` : ''}
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[#1a201d]">{flower.shopName}</div>
                        <div className="text-xs text-[#56605a]">{flower.marketArea}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#1a201d] tabular-nums whitespace-nowrap">
                        {formatCurrency(flower.pricePerUnit)}
                        <span className="font-sans font-normal text-xs text-[#56605a]">
                          /{UNIT_LABELS[flower.unit]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {renderPriceDelta(flower)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {soldOut ? (
                          <span className="text-[#9f2d3c] font-medium">Sold out</span>
                        ) : (
                          <span className="text-[#1a201d]">
                            {flower.availableQty} {UNIT_LABELS[flower.unit]}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#56605a] whitespace-nowrap">
                        {formatRelativeTime(flower.updatedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() => onQuickAdd(flower)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-[#e4dfd6] bg-white text-[#1a201d] hover:border-[#1e3a2f] hover:bg-[#eaf0ec] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </button>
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
            return (
              <article
                key={flower.flowerId}
                className="group bg-white border border-[#e4dfd6] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 ease-settle hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectFlower(flower)}
                  className="aspect-[4/3] w-full bg-[#f2efea] overflow-hidden cursor-pointer block text-left"
                >
                  <SafeImage
                    src={PHOTO_ASSETS[flower.imageKey]}
                    alt={`${flower.name} from ${flower.shopName}`}
                    fallbackTitle={flower.name}
                    className="w-full h-full object-cover transition-transform duration-300 ease-settle group-hover:scale-[1.02]"
                  />
                </button>

                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#56605a] truncate">
                      {flower.shopName} · {flower.marketArea}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectFlower(flower)}
                      className="mt-1 text-left cursor-pointer"
                    >
                      <h3 className="text-base font-semibold text-[#1a201d] group-hover:text-[#1e3a2f] transition-colors">
                        {flower.name}
                      </h3>
                    </button>
                    <p className="mt-1 text-xs text-[#56605a] truncate">
                      {CATEGORY_LABELS[flower.category]}
                      {flower.variety ? ` · ${flower.variety}` : ''} · Updated{' '}
                      {formatRelativeTime(flower.updatedAt)}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-[#e4dfd6] flex items-end justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono text-lg font-semibold text-[#1a201d] tabular-nums">
                          {formatCurrency(flower.pricePerUnit)}
                        </span>
                        <span className="text-xs text-[#56605a]">
                          / {UNIT_LABELS[flower.unit]}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        {renderPriceDelta(flower)}
                        <span aria-hidden="true" className="text-[#e4dfd6]">
                          ·
                        </span>
                        <span
                          className={`text-xs tabular-nums ${
                            soldOut ? 'text-[#9f2d3c] font-medium' : 'text-[#56605a]'
                          }`}
                        >
                          {soldOut ? 'Sold out' : `${flower.availableQty} left`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => onQuickAdd(flower)}
                      className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#1e3a2f] text-white hover:bg-[#152b22] disabled:bg-[#f2efea] disabled:text-[#56605a] disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {soldOut ? 'Unavailable' : 'Add to bag'}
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
