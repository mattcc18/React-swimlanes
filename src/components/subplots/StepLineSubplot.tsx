import type * as d3 from 'd3';
import type { StepLineSubplotConfig } from '../../types';
import { VerticalGrid } from './SwimlaneSubplot';

const LABEL_COLOR = '#9CA3AF';
const LINE_COLOR = '#0EA5E9';
const SLIP_UP = '#EF4444';
const SLIP_DOWN = '#10B981';
const NEUTRAL = '#0EA5E9';

interface StepLineSubplotProps {
  config: StepLineSubplotConfig;
  xScale: d3.ScaleTime<number, number>;
  xEnd: Date;
  width: number;
  marginLeft: number;
  marginRight: number;
  clipId: string;
  height?: number;
  onHover: (html: string, e: React.MouseEvent<SVGElement>) => void;
  onLeave: () => void;
}

export function StepLineSubplot({
  config,
  xScale,
  xEnd,
  width,
  marginLeft,
  marginRight,
  clipId,
  height = 155,
  onHover,
  onLeave,
}: StepLineSubplotProps) {
  const { revisions } = config;
  const PT = 10, PB = 10;
  const chartH = height - PT - PB;

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const diffD = (a: string, b: string) =>
    Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
  const msT = (s: string) => new Date(s).getTime();

  // Compute y-scale domain from non-null targets
  const targets = revisions.filter(r => r.target !== null).map(r => msT(r.target!));
  if (targets.length === 0) return null;

  const yMin = Math.min(...targets);
  const yMax = Math.max(...targets);
  // Add 10% padding
  const pad = (yMax - yMin) * 0.15 || 86400000 * 7;
  const yDMin = yMin - pad;
  const yDMax = yMax + pad;
  const yDS = yDMax - yDMin;

  const yp = (dateStr: string) =>
    PT + chartH - ((msT(dateStr) - yDMin) / yDS) * chartH;

  // Y-axis ticks: monthly
  const yTicks: string[] = [];
  const startDate = new Date(yDMin);
  startDate.setDate(1);
  startDate.setMonth(startDate.getMonth() + 1);
  while (startDate.getTime() < yDMax) {
    yTicks.push(startDate.toISOString().slice(0, 10));
    startDate.setMonth(startDate.getMonth() + 1);
  }

  // Build "runs" — contiguous non-null segments
  type Run = Array<{ changed: string; target: string; isExt?: boolean }>;
  const runs: Run[] = [];
  let curRun: Run | null = null;

  revisions.forEach(r => {
    if (r.target !== null) {
      if (!curRun) { curRun = []; runs.push(curRun); }
      curRun.push({ changed: r.changed, target: r.target });
    } else {
      if (curRun) {
        const last = curRun[curRun.length - 1];
        curRun.push({ changed: r.changed, target: last.target, isExt: true });
      }
      curRun = null;
    }
  });
  // Extend last run to xEnd
  if (curRun) {
    const last = (curRun as Run)[curRun.length - 1];
    if (!last.isExt) {
      (curRun as Run).push({
        changed: xEnd.toISOString().slice(0, 10),
        target: last.target,
        isExt: true,
      });
    }
  }

  const allReal = revisions.filter(r => r.target !== null) as Array<{ changed: string; target: string }>;
  const totalSlip = allReal.length > 1
    ? diffD(allReal[0].target, allReal[allReal.length - 1].target)
    : 0;

  return (
    <svg width={width} height={height} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x={marginLeft} y={0} width={width - marginLeft - marginRight} height={height} />
        </clipPath>
      </defs>

      <VerticalGrid xScale={xScale} height={height} marginLeft={marginLeft} marginRight={marginRight} width={width} />

      {/* Y-axis labels — not clipped */}
      {yTicks.map((d, i) => {
        const y = yp(d);
        if (y < PT || y > height - PB) return null;
        return (
          <g key={i}>
            <line
              x1={marginLeft} y1={y}
              x2={width - marginRight} y2={y}
              stroke="rgba(0,0,0,0.05)" strokeWidth={1}
            />
            <text
              x={marginLeft - 6} y={y + 4}
              textAnchor="end" fontSize={10} fill={LABEL_COLOR}
              fontFamily="'DM Sans', sans-serif"
            >
              {fmtDate(d)}
            </text>
          </g>
        );
      })}

      {/* Clipped chart content */}
      <g clipPath={`url(#${clipId})`}>
        {/* Step lines */}
        {runs.map((run, ri) => {
          const pts = run.map(r => ({
            x: xScale(new Date(r.changed)),
            y: yp(r.target),
          }));
          let d = '';
          pts.forEach((p, i) => {
            d += i === 0 ? `M${p.x},${p.y}` : `H${p.x}V${p.y}`;
          });
          return (
            <path
              key={ri}
              d={d}
              fill="none"
              stroke={LINE_COLOR}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          );
        })}

        {/* Slip indicator lines */}
        {allReal.map((r, i) => {
          if (i === 0) return null;
          const prev = allReal[i - 1];
          if (r.target === prev.target) return null;
          const x = xScale(new Date(r.changed));
          const y1 = yp(prev.target);
          const y2 = yp(r.target);
          const isSlip = msT(r.target) > msT(prev.target);
          return (
            <line
              key={i}
              x1={x} y1={y1} x2={x} y2={y2}
              stroke={isSlip ? SLIP_UP : SLIP_DOWN}
              strokeWidth={3}
              strokeLinecap="round"
            />
          );
        })}

        {/* Dot markers */}
        {allReal.map((r, i) => {
          const prev = i > 0 ? allReal[i - 1] : null;
          const isFirst = i === 0;
          const isSlip = !isFirst && prev ? msT(r.target) > msT(prev.target) : false;
          const col = isFirst ? NEUTRAL : isSlip ? SLIP_UP : SLIP_DOWN;
          const slip = isFirst ? 0 : diffD(allReal[0].target, r.target);
          const slipStr =
            slip === 0 ? 'Original target'
            : slip > 0 ? `+${slip}d slip`
            : `${slip}d brought forward`;
          const tipHtml = `<b>Changed:</b> ${fmtDate(r.changed)}<br/><b>New target:</b> ${fmtDate(r.target)}<br/>${slipStr}`;
          const x = xScale(new Date(r.changed));
          const y = yp(r.target);
          return (
            <circle
              key={i}
              cx={x} cy={y} r={5}
              fill="#E0F2FE"
              stroke={col}
              strokeWidth={1.5}
              style={{ cursor: 'default' }}
              onMouseEnter={e => onHover(tipHtml, e)}
              onMouseLeave={onLeave}
            />
          );
        })}

        {/* Diamond markers — date cleared */}
        {revisions.map((r, i) => {
          if (r.target !== null) return null;
          const lastReal = revisions.slice(0, i).reverse().find(p => p.target !== null);
          if (!lastReal?.target) return null;
          const x = xScale(new Date(r.changed));
          const y = yp(lastReal.target);
          const d2 = 6;
          const tipHtml = `<b>Release date cleared</b><br/>${fmtDate(r.changed)}<br/>Was: ${fmtDate(lastReal.target)}`;
          return (
            <path
              key={i}
              d={`M${x},${y - d2} L${x + d2},${y} L${x},${y + d2} L${x - d2},${y} Z`}
              fill="#fff"
              stroke={SLIP_UP}
              strokeWidth={1.5}
              style={{ cursor: 'default' }}
              onMouseEnter={e => onHover(tipHtml, e)}
              onMouseLeave={onLeave}
            />
          );
        })}
      </g>

      {/* Total slip annotation — not clipped */}
      {totalSlip > 0 && (
        <text
          x={width - marginRight - 4}
          y={PT + 13}
          textAnchor="end"
          fontSize={10}
          fill={SLIP_UP}
          fontWeight={600}
          fontFamily="'DM Sans', sans-serif"
        >
          +{totalSlip}d total slip
        </text>
      )}
    </svg>
  );
}