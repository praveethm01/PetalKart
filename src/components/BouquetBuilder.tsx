import { useMemo, useState } from 'react';
import { Gift, Minus, Plus, Sparkles, Wand2 } from 'lucide-react';
import {
  CATEGORY_ACCENTS,
  CATEGORY_LABELS,
  type FlowerListing,
  formatCurrency,
  UNIT_LABELS,
} from '../types';
import { PHOTO_ASSETS } from '../lib/assets';
import { SafeImage } from './SafeImage';

interface BouquetBuilderProps {
  flowers: FlowerListing[];
  onAddBundleToCart: (entries: Array<{ flower: FlowerListing; qty: number }>, note: string) => void;
}

interface WrapStyle {
  id: string;
  label: string;
  desc: string;
  swatch: string;
}

const WRAP_STYLES: WrapStyle[] = [
  { id: 'kraft', label: 'Raw Kraft Paper', desc: 'Zero-plastic twine tie', swatch: '#c9a67a' },
  { id: 'linen', label: 'Ivory Linen Ribbon', desc: 'Soft boutique drape', swatch: '#ede6d9' },
  { id: 'sage', label: 'Sage Tissue & Jute', desc: 'Earthy garden finish', swatch: '#9db3a5' },
  { id: 'basket', label: 'Woven Bamboo Basket', desc: 'Ideal for pooja & gifting', swatch: '#b8844c' },
];

const OCCASION_PRESETS: Array<{
  id: string;
  label: string;
  desc: string;
  categories: FlowerListing['category'][];
}> = [
  {
    id: 'romance',
    label: 'Romantic Classic',
    desc: 'Roses + airy foliage',
    categories: ['roses', 'greens'],
  },
  {
    id: 'festive',
    label: 'Festive & Pooja',
    desc: 'Marigolds + jasmine',
    categories: ['marigolds', 'lilies_jasmine'],
  },
  {
    id: 'sunshine',
    label: 'Bright Celebration',
    desc: 'Seasonal blooms & bouquets',
    categories: ['seasonal', 'bouquets'],
  },
  {
    id: 'minimal',
    label: 'Calm Table Vase',
    desc: 'Lilies & eucalyptus greens',
    categories: ['lilies_jasmine', 'greens'],
  },
];

export function BouquetBuilder({ flowers, onAddBundleToCart }: BouquetBuilderProps) {
  const availableFlowers = useMemo(
    () => flowers.filter((f) => f.isAvailable && f.availableQty > 0),
    [flowers]
  );

  const [selectedWrap, setSelectedWrap] = useState<string>('kraft');
  const [giftNote, setGiftNote] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    if (availableFlowers[0]) initial[availableFlowers[0].flowerId] = 1;
    if (availableFlowers[4]) initial[availableFlowers[4].flowerId] = 1;
    return initial;
  });

  const selectedEntries = useMemo(
    () =>
      availableFlowers
        .filter((f) => (counts[f.flowerId] ?? 0) > 0)
        .map((flower) => ({
          flower,
          qty: Math.min(flower.availableQty, counts[flower.flowerId] ?? 0),
        })),
    [availableFlowers, counts]
  );

  const totalPrice = useMemo(
    () => selectedEntries.reduce((sum, e) => sum + e.flower.pricePerUnit * e.qty, 0),
    [selectedEntries]
  );

  const totalUnits = useMemo(
    () => selectedEntries.reduce((sum, e) => sum + e.qty, 0),
    [selectedEntries]
  );

  const uniqueSellers = useMemo(
    () => new Set(selectedEntries.map((e) => e.flower.sellerId)).size,
    [selectedEntries]
  );

  // Build radial petal nodes for visual SVG preview
  const petalNodes = useMemo(() => {
    const nodes: Array<{ x: number; y: number; r: number; color: string; angle: number }> = [];
    const palette: string[] = [];
    for (const entry of selectedEntries) {
      const color = CATEGORY_ACCENTS[entry.flower.category];
      const repeat = Math.min(5, entry.qty * 2);
      for (let i = 0; i < repeat; i++) {
        palette.push(color);
      }
    }
    const maxNodes = Math.min(18, palette.length);
    for (let i = 0; i < maxNodes; i++) {
      const ring = i < 6 ? 26 : i < 12 ? 48 : 66;
      const countInRing = i < 6 ? Math.min(6, maxNodes) : i < 12 ? Math.min(6, maxNodes - 6) : maxNodes - 12;
      const idxInRing = i < 6 ? i : i < 12 ? i - 6 : i - 12;
      const angle = (idxInRing / Math.max(1, countInRing)) * Math.PI * 2 + (ring === 48 ? 0.45 : 0);
      nodes.push({
        x: 110 + Math.cos(angle) * ring,
        y: 110 + Math.sin(angle) * ring,
        r: ring === 26 ? 15 : ring === 48 ? 13 : 11,
        color: palette[i],
        angle,
      });
    }
    return nodes;
  }, [selectedEntries]);

  const applyPreset = (categories: FlowerListing['category'][]) => {
    const next: Record<string, number> = {};
    for (const cat of categories) {
      const match = availableFlowers.find((f) => f.category === cat);
      if (match) next[match.flowerId] = 1;
    }
    setCounts(next);
  };

  const adjust = (flower: FlowerListing, delta: number) => {
    setCounts((prev) => {
      const nextVal = Math.max(0, Math.min(flower.availableQty, (prev[flower.flowerId] ?? 0) + delta));
      const next = { ...prev };
      if (nextVal === 0) {
        delete next[flower.flowerId];
      } else {
        next[flower.flowerId] = nextVal;
      }
      return next;
    });
  };

  const wrapObj = WRAP_STYLES.find((w) => w.id === selectedWrap) ?? WRAP_STYLES[0];

  const handleAddAll = () => {
    if (selectedEntries.length === 0) return;
    const summaryNote = `Custom Bouquet (${wrapObj.label})${giftNote.trim() ? ` · Card: "${giftNote.trim()}"` : ''}`;
    onAddBundleToCart(selectedEntries, summaryNote);
  };

  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#e5ddd0]">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fceef0] text-[#b63d4f] text-xs font-medium mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Bouquet Studio
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-[#171d1a] text-balance">
            Compose your own market bundle
          </h1>
          <p className="mt-3 text-base text-[#56615b] leading-relaxed">
            Mix today&apos;s live stems from local stalls, pick your wrap, and add the whole
            arrangement directly to your bag at live market prices.
          </p>
        </div>
      </div>

      {/* Occasion quick presets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {OCCASION_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.categories)}
            className="p-4 rounded-xl bg-white border border-[#e5ddd0] hover:border-[#173228] hover:bg-[#faf7f2] text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#171d1a] group-hover:text-[#173228]">
                {preset.label}
              </span>
              <Wand2 className="h-4 w-4 text-[#4b7a63] shrink-0" />
            </div>
            <p className="text-xs text-[#56615b] mt-1">{preset.desc}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live flower picker */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#171d1a]">
              1. Pick your fresh stems
            </h2>
            {totalUnits > 0 && (
              <button
                type="button"
                onClick={() => setCounts({})}
                className="text-xs font-medium text-[#56615b] hover:text-[#c84b5b] underline underline-offset-4 cursor-pointer"
              >
                Clear bundle
              </button>
            )}
          </div>

          {availableFlowers.length === 0 ? (
            <div className="p-10 bg-white border border-[#e5ddd0] rounded-2xl text-center">
              <p className="font-display text-xl text-[#171d1a]">No stems available right now</p>
              <p className="text-sm text-[#56615b] mt-1">
                Once sellers mark daily lots in stock, they&apos;ll appear here for mixing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableFlowers.map((flower) => {
                const qty = counts[flower.flowerId] ?? 0;
                const accent = CATEGORY_ACCENTS[flower.category];
                return (
                  <div
                    key={flower.flowerId}
                    className={`rounded-xl border bg-white p-3.5 flex gap-3.5 transition-all ${
                      qty > 0
                        ? 'border-[#173228] ring-1 ring-[#173228]/15 shadow-xs'
                        : 'border-[#e5ddd0] hover:border-[#173228]/40'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#f2ece2] shrink-0 relative">
                      <SafeImage
                        src={PHOTO_ASSETS[flower.imageKey]}
                        alt={flower.name}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className="absolute bottom-1 right-1 w-3 h-3 rounded-full border-2 border-white"
                        style={{ backgroundColor: accent }}
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#171d1a] truncate">
                          {flower.name}
                        </p>
                        <p className="text-[11px] text-[#56615b] truncate">
                          {CATEGORY_LABELS[flower.category]} · {flower.shopName}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#171d1a] tabular-nums">
                          {formatCurrency(flower.pricePerUnit)}/{UNIT_LABELS[flower.unit]}
                        </span>
                        <div className="inline-flex items-center border border-[#e5ddd0] rounded-lg bg-[#faf7f2]">
                          <button
                            type="button"
                            aria-label={`Remove one ${flower.name}`}
                            disabled={qty === 0}
                            onClick={() => adjust(flower, -1)}
                            className="p-1.5 hover:bg-white rounded-l-lg disabled:opacity-35 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Add one ${flower.name}`}
                            disabled={qty >= flower.availableQty}
                            onClick={() => adjust(flower, 1)}
                            className="p-1.5 hover:bg-white rounded-r-lg disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Wrap selector */}
          <div className="pt-4 space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#171d1a]">
              2. Choose your wrap style
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {WRAP_STYLES.map((wrap) => {
                const active = selectedWrap === wrap.id;
                return (
                  <button
                    key={wrap.id}
                    type="button"
                    onClick={() => setSelectedWrap(wrap.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#173228] bg-[#e6efe9]/60'
                        : 'border-[#e5ddd0] bg-white hover:border-[#173228]/40'
                    }`}
                  >
                    <span
                      className="block w-8 h-8 rounded-full border border-black/10 mb-2.5 shadow-inner"
                      style={{ backgroundColor: wrap.swatch }}
                    />
                    <p className="text-xs font-semibold text-[#171d1a]">{wrap.label}</p>
                    <p className="text-[11px] text-[#56615b] mt-0.5">{wrap.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gift Note */}
          <div className="pt-2 space-y-2">
            <label
              htmlFor="bouquet-note"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#171d1a]"
            >
              <Gift className="h-4 w-4 text-[#c84b5b]" />
              3. Optional handwritten note
            </label>
            <input
              id="bouquet-note"
              type="text"
              maxLength={140}
              value={giftNote}
              onChange={(e) => setGiftNote(e.target.value)}
              placeholder="e.g., Wishing you a bright week ahead!"
              className="w-full px-4 py-2.5 text-sm bg-white border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
            />
          </div>
        </div>

        {/* Right: Sticky Live Preview Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-[#e5ddd0] p-6 md:p-7 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#4b7a63] uppercase tracking-wider">
                  Live Arrangement Preview
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#171d1a] mt-0.5">
                  {totalUnits === 0
                    ? 'Empty Bouquet'
                    : `${totalUnits} ${totalUnits === 1 ? 'Bundle' : 'Bundles'} Selected`}
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#f2ece2] text-[#171d1a]">
                {wrapObj.label}
              </span>
            </div>

            {/* Interactive SVG Bouquet Ring */}
            <div className="relative rounded-2xl bg-gradient-to-br from-[#faf7f2] to-[#f1ebe1] border border-[#e5ddd0] p-6 flex items-center justify-center">
              <svg
                viewBox="0 0 220 220"
                className="w-56 h-56 drop-shadow-xs"
                role="img"
                aria-label="Visual arrangement preview of selected flower colors"
              >
                {/* Wrap halo */}
                <circle
                  cx="110"
                  cy="110"
                  r="90"
                  fill={wrapObj.swatch}
                  fillOpacity="0.28"
                  stroke={wrapObj.swatch}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <circle cx="110" cy="110" r="76" fill="#faf7f2" fillOpacity="0.65" />

                {/* Greenery leaves */}
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="110"
                    cy="34"
                    rx="11"
                    ry="20"
                    fill="#4b7a63"
                    fillOpacity="0.3"
                    transform={`rotate(${deg} 110 110)`}
                  />
                ))}

                {petalNodes.length === 0 ? (
                  <text
                    x="110"
                    y="114"
                    textAnchor="middle"
                    className="fill-[#56615b] text-xs font-medium"
                  >
                    Tap + to add blooms
                  </text>
                ) : (
                  petalNodes.map((n, i) => (
                    <g key={i}>
                      <circle cx={n.x} cy={n.y} r={n.r} fill={n.color} fillOpacity="0.88" />
                      <circle cx={n.x} cy={n.y} r={n.r * 0.34} fill="#fdf4e3" fillOpacity="0.85" />
                    </g>
                  ))
                )}
              </svg>
            </div>

            {/* Breakdown */}
            <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
              {selectedEntries.length === 0 ? (
                <p className="text-sm text-[#56615b] text-center py-2">
                  Choose any preset or add individual stems to calculate your live total.
                </p>
              ) : (
                selectedEntries.map(({ flower, qty }) => (
                  <div
                    key={flower.flowerId}
                    className="flex items-center justify-between gap-2 text-sm py-1.5 border-b border-[#f2ece2] last:border-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_ACCENTS[flower.category] }}
                      />
                      <span className="text-[#171d1a] truncate">
                        {qty}× {flower.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#171d1a] tabular-nums shrink-0">
                      {formatCurrency(flower.pricePerUnit * qty)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-4 border-t border-[#e5ddd0] space-y-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-sm text-[#56615b] block">Live market total</span>
                  {uniqueSellers > 1 && (
                    <span className="text-[11px] text-[#56615b]">
                      Split cleanly across {uniqueSellers} sellers at checkout
                    </span>
                  )}
                </div>
                <span className="font-mono text-2xl font-semibold text-[#171d1a] tabular-nums">
                  {formatCurrency(totalPrice)}
                </span>
              </div>

              <button
                type="button"
                disabled={selectedEntries.length === 0}
                onClick={handleAddAll}
                className="w-full py-3 px-5 text-sm font-semibold bg-[#173228] text-white rounded-xl hover:bg-[#0f241c] disabled:bg-[#f2ece2] disabled:text-[#56615b] disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {selectedEntries.length === 0
                  ? 'Select stems to continue'
                  : `Add custom bundle to bag · ${formatCurrency(totalPrice)}`}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
