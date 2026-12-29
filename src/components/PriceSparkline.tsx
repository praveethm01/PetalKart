import { useId } from 'react';

interface PriceSparklineProps {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
}

export function PriceSparkline({
  values,
  width = 88,
  height = 28,
  className = '',
}: PriceSparklineProps) {
  const gradId = useId();
  const safeValues = values.length >= 2 ? values : [values[0] ?? 100, values[0] ?? 100];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = Math.max(1, max - min);
  const padX = 3;
  const padY = 4;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const first = safeValues[0];
  const last = safeValues[safeValues.length - 1];
  const stroke =
    last < first ? '#173228' : last > first ? '#c84b5b' : '#7b8780';

  const points = safeValues.map((v, i) => {
    const x = padX + (i / (safeValues.length - 1)) * innerW;
    const y = padY + innerH - ((v - min) / range) * innerH;
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;
  const lastPt = points[points.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastPt.x} cy={lastPt.y} r="2.4" fill={stroke} />
    </svg>
  );
}
