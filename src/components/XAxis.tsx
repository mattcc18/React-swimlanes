import type * as d3 from 'd3';

interface XAxisProps {
  xScale: d3.ScaleTime<number, number>;
  width: number;
  marginLeft: number;
  marginRight: number;
  height?: number;
}

const TICK_COLOR = '#9CA3AF';

export function XAxis({ xScale, width, marginLeft, marginRight, height = 24 }: XAxisProps) {
  const ticks = xScale.ticks(d3Ticks(xScale, width - marginLeft - marginRight));

  return (
    <svg width={width} height={height} style={{ display: 'block', overflow: 'visible' }}>
      {/* baseline */}
      <line
        x1={marginLeft} y1={0}
        x2={width - marginRight} y2={0}
        stroke="rgba(0,0,0,0.08)" strokeWidth={1}
      />
      {ticks.map((tick, i) => {
        const x = xScale(tick);
        if (x < marginLeft || x > width - marginRight) return null;
        return (
          <g key={i} transform={`translate(${x},0)`}>
            <line y1={0} y2={5} stroke={TICK_COLOR} strokeWidth={1} />
            <text
              y={17}
              textAnchor="middle"
              fontSize={10}
              fill={TICK_COLOR}
              fontFamily="'DM Sans', sans-serif"
            >
              {formatTick(tick)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatTick(date: Date): string {
  const d = date.getDate();
  const month = date.toLocaleString('en-GB', { month: 'short' });
  const year = date.getFullYear();
  // Show "Jan 2025" for first-of-month, else just "15 Jan"
  if (d === 1) return `${month} ${year}`;
  return `${d} ${month}`;
}

function d3Ticks(scale: d3.ScaleTime<number, number>, innerWidth: number): number {
  // Aim for roughly one tick per 80px
  return Math.max(2, Math.floor(innerWidth / 80));
}
