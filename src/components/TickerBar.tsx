import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import {
  type FlowerListing,
  formatCurrency,
  formatPercentDelta,
  UNIT_LABELS,
} from '../types';

interface TickerBarProps {
  flowers: FlowerListing[];
  onSelectFlower: (flower: FlowerListing) => void;
}

export function TickerBar({ flowers, onSelectFlower }: TickerBarProps) {
  const items = flowers.filter((f) => f.isAvailable && f.availableQty > 0).slice(0, 12);
  if (items.length === 0) return null;

  const doubled = [...items, ...items];

  return (
    <div
      className="w-full border-y border-[#e5ddd0] bg-[#173228] text-[#faf7f2] overflow-hidden marquee-wrapper"
      aria-label="Live daily flower rates ticker"
    >
      <div className="animate-marquee py-2.5">
        {doubled.map((flower, idx) => {
          const diff = flower.previousPrice > 0 ? flower.pricePerUnit - flower.previousPrice : 0;
          const pct = formatPercentDelta(flower.pricePerUnit, flower.previousPrice);
          return (
            <button
              key={`${flower.flowerId}-${idx}`}
              type="button"
              onClick={() => onSelectFlower(flower)}
              className="inline-flex items-center gap-2.5 px-5 border-r border-white/15 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="text-xs font-medium tracking-wide text-white/95">
                {flower.name}
              </span>
              <span className="font-mono text-xs font-semibold text-[#f8d79b] tabular-nums">
                {formatCurrency(flower.pricePerUnit)}/{UNIT_LABELS[flower.unit]}
              </span>
              {diff < 0 ? (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-[#8ee0b4] tabular-nums">
                  <ArrowDownRight className="h-3 w-3" />
                  {pct ?? 'down'}
                </span>
              ) : diff > 0 ? (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-[#ffa6b0] tabular-nums">
                  <ArrowUpRight className="h-3 w-3" />
                  {pct ?? 'up'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-white/55">
                  <Minus className="h-3 w-3" />
                  steady
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
