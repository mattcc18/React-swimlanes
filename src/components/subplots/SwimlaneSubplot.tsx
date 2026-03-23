import type * as d3 from 'd3';
import type { SwimlaneSubplotConfig, SteplineSubplotConfig } from '../../types';

const ROW_H = 24;
const SUB_H = 16;
const ARROW_H = 28;   // height reserved for the arrow track
const ROW_GAP = 16;
const LABEL_COLOR = '#9CA3AF';
const GRID_COLOR = 'rgba(0,0,0,0.05)';
const SLIP_COLOR = '#EF4444';
const GAIN_COLOR = '#10B981';
const NEUTRAL_COLOR = '#9CA3AF';

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const diffD = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
const msT = (s: string) => new Date(s).getTime();

interface SwimlaneSubplotProps {
  config: SwimlaneSubplotConfig;
  linkedSteplines?: Record<string, SteplineSubplotConfig>;
  showSubEntries?: boolean;
  xScale: d3.ScaleTime<number, number>;
  xEnd: Date;
  width: number;
  marginLeft: number;
  marginRight: number;
  clipId: string;
  onHover: (html: string, e: React.MouseEvent<SVGElement>) => void;
  onLeave: () => void;
}

export function SwimlaneSubplot({
  config,
  linkedSteplines = {},
  showSubEntries = true,
  xScale,
  xEnd,
  width,
  marginLeft,
  marginRight,
  clipId,
  onHover,
  onLeave,
}: SwimlaneSubplotProps) {
  const { entries, colorMap, defaultColor = '#6366F1' } = config;

  const rowIds: string[] = [];
  const rowLabels: Record<string, string> = {};
  entries.forEach(e => {
    if (!rowIds.includes(e.rowId)) {
      rowIds.push(e.rowId);
      rowLabels[e.rowId] = e.label;
    }
  });

  const rowMap: Record<string, typeof entries> = {};
  rowIds.forEach(id => (rowMap[id] = []));
  entries.forEach(e => rowMap[e.rowId].push(e));

  const hasSubEntries = (rowId: string) =>
    rowMap[rowId].some(e => e.subEntries && e.subEntries.length > 0);

  const hasArrow = (rowId: string) => {
    const step = linkedSteplines[rowId];
    if (!step) return false;
    const real = step.revisions.filter(r => r.target !== null);
    return real.length > 0;
  };

  const rowHeight = (rowId: string) => {
    let h = ROW_H;
    if (hasSubEntries(rowId)) h += SUB_H + 3;
    if (hasArrow(rowId)) h += ARROW_H;
    return h;
  };

  const totalH = rowIds.reduce((acc, id) => acc + rowHeight(id), 0)
    + (rowIds.length - 1) * ROW_GAP + 4;

  return (
    <svg width={width} height={totalH} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x={marginLeft} y={0} width={width - marginLeft - marginRight} height={totalH} />
        </clipPath>
        {/* Arrowhead markers */}
        <marker id="arr-slip" viewBox="0 0 8 8" refX="7" refY="4"
          markerWidth="5" markerHeight="5" orient="auto">
          <path d="M1 1L7 4L1 7" fill="none" stroke={SLIP_COLOR} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </marker>
        <marker id="arr-gain" viewBox="0 0 8 8" refX="7" refY="4"
          markerWidth="5" markerHeight="5" orient="auto">
          <path d="M1 1L7 4L1 7" fill="none" stroke={GAIN_COLOR} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </marker>
        <marker id="arr-neutral" viewBox="0 0 8 8" refX="7" refY="4"
          markerWidth="5" markerHeight="5" orient="auto">
          <path d="M1 1L7 4L1 7" fill="none" stroke={NEUTRAL_COLOR} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </marker>
      </defs>

      <VerticalGrid xScale={xScale} height={totalH} marginLeft={marginLeft} marginRight={marginRight} width={width} />

      {(() => {
        let yOffset = 2;
        return rowIds.map(rowId => {
          const y = yOffset;
          yOffset += rowHeight(rowId) + ROW_GAP;

          const col = colorMap?.[rowId] ?? defaultColor;
          const hasSub = hasSubEntries(rowId);
          const stepConfig = linkedSteplines[rowId];
          const arrowY = y + ROW_H + (hasSub ? SUB_H + 3 : 0) + ARROW_H / 2;

          // Compute arrow data
          const allReal = stepConfig
            ? stepConfig.revisions.filter(r => r.target !== null) as Array<{ changed: string; target: string }>
            : [];
          const slip = allReal.length > 1 ? diffD(allReal[0].target, allReal[allReal.length - 1].target) : 0;
          const arrowColor = slip > 0 ? SLIP_COLOR : slip < 0 ? GAIN_COLOR : NEUTRAL_COLOR;
          const markerId = slip > 0 ? 'arr-slip' : slip < 0 ? 'arr-gain' : 'arr-neutral';

          return (
            <g key={rowId}>
              <text
                x={marginLeft - 8} y={y + ROW_H / 2 + 4}
                textAnchor="end" fontSize={11} fill={LABEL_COLOR}
                fontFamily="'DM Sans', sans-serif"
              >
                {rowLabels[rowId]}
              </text>

              <g clipPath={`url(#${clipId})`}>
                {/* Main version bars */}
                {rowMap[rowId].map((seg, si) => {
                  const x1 = xScale(new Date(seg.start));
                  const x2 = xScale(new Date(seg.end));
                  const bw = Math.max(x2 - x1, 2);
                  const days = diffD(seg.start, seg.end);
                  const tip = `<b>${seg.label}</b><br/>${fmtDate(seg.start)} → ${fmtDate(seg.end)}<br/>${days} days`;

                  return (
                    <g key={si}>
                      <rect
                        x={x1} y={y} width={bw} height={ROW_H}
                        rx={3} fill={col}
                        style={{ cursor: 'default' }}
                        onMouseEnter={e => onHover(tip, e)}
                        onMouseLeave={onLeave}
                      />
                      {bw > 36 && (
                        <text
                          x={x1 + 8} y={y + ROW_H / 2 + 4}
                          fontSize={11} fill="#fff" fontWeight={600}
                          style={{ pointerEvents: 'none' }}
                          fontFamily="'DM Sans', sans-serif"
                        >
                          {seg.label}
                        </text>
                      )}

                      {/* Fix status sub-bar */}
                      {hasSub && showSubEntries && seg.subEntries?.map((sub, subi) => {
                        const sx1 = xScale(new Date(sub.start));
                        const sx2 = xScale(new Date(sub.end));
                        const sbw = Math.max(sx2 - sx1, 2);
                        const scol = seg.subColorMap?.[sub.value] ?? '#94A3B8';
                        const sdays = diffD(sub.start, sub.end);
                        const sTip = `<b>${sub.value}</b><br/>${fmtDate(sub.start)} → ${fmtDate(sub.end)}<br/>${sdays} days`;
                        return (
                          <g key={subi}>
                            <rect
                              x={sx1} y={y + ROW_H + 3}
                              width={sbw} height={SUB_H}
                              rx={2} fill={scol} opacity={0.85}
                              style={{ cursor: 'default' }}
                              onMouseEnter={e => onHover(sTip, e)}
                              onMouseLeave={onLeave}
                            />
                            {sbw > 44 && (
                              <text
                                x={sx1 + 5} y={y + ROW_H + 3 + SUB_H / 2 + 4}
                                fontSize={9} fill="#fff" fontWeight={600}
                                style={{ pointerEvents: 'none' }}
                                fontFamily="'DM Mono', monospace"
                              >
                                {sub.value}
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Release date — dots at CHANGED date, target in tooltip */}
                      {allReal.length > 0 && (
                        <g>
                          {allReal.length > 1 && (
                            <line
                              x1={xScale(new Date(allReal[0].changed))} y1={arrowY}
                              x2={xScale(new Date(allReal[allReal.length-1].changed))} y2={arrowY}
                              stroke="rgba(0,0,0,0.08)" strokeWidth={1}
                            />
                          )}
                          {allReal.map((r, i) => {
                            const cx = xScale(new Date(r.changed));
                            const isFirst = i === 0;
                            const prevTarget = i > 0 ? allReal[i-1].target : null;
                            const stepSlip = prevTarget ? diffD(prevTarget, r.target) : 0;
                            const dotColor = isFirst ? arrowColor : stepSlip > 0 ? SLIP_COLOR : stepSlip < 0 ? GAIN_COLOR : NEUTRAL_COLOR;
                            const cumSlip = isFirst ? 0 : diffD(allReal[0].target, r.target);
                            const slipStr = cumSlip === 0 ? 'Original target' : cumSlip > 0 ? `+${cumSlip}d total slip` : `${Math.abs(cumSlip)}d brought forward`;
                            const tip = `<b>${isFirst ? 'Target set' : stepSlip > 0 ? 'Slipped' : stepSlip < 0 ? 'Brought forward' : 'Unchanged'}</b><br/>Changed: ${fmtDate(r.changed)}<br/>New target: ${fmtDate(r.target)}${!isFirst ? `<br/>${stepSlip > 0 ? '+' : ''}${stepSlip}d (${slipStr})` : ''}`;
                            const dotR = isFirst ? 4 : Math.min(10, Math.max(3, Math.round(Math.sqrt(Math.abs(stepSlip)) * 1.6)));
                            return (
                              <g key={i}>
                                {!isFirst && stepSlip !== 0 && (
                                  <text x={cx} y={arrowY - dotR - 4} textAnchor="middle"
                                    fontSize={9} fill={dotColor} fontWeight={600}
                                    fontFamily="'DM Sans', sans-serif" style={{ pointerEvents: 'none' }}>
                                    {stepSlip > 0 ? `+${stepSlip}d` : `${stepSlip}d`}
                                  </text>
                                )}
                                <circle cx={cx} cy={arrowY} r={dotR}
                                  fill={isFirst ? '#fff' : dotColor} stroke={dotColor} strokeWidth={1.5}
                                  style={{ cursor: 'default' }}
                                  onMouseEnter={e => onHover(tip, e)} onMouseLeave={onLeave} />
                              </g>
                            );
                          })}
                          {stepConfig?.revisions.map((r, i) => {
                            if (r.target !== null) return null;
                            const lastReal2 = stepConfig.revisions.slice(0,i).reverse().find(p => p.target !== null);
                            if (!lastReal2?.target) return null;
                            const cx = xScale(new Date(r.changed)); const s = 5;
                            const tip = `<b>Target cleared</b><br/>${fmtDate(r.changed)}<br/>Was: ${fmtDate(lastReal2.target)}`;
                            return (
                              <g key={i} style={{ cursor: 'default' }} onMouseEnter={e => onHover(tip, e)} onMouseLeave={onLeave}>
                                <circle cx={cx} cy={arrowY} r={7} fill={SLIP_COLOR} opacity={0.12} />
                                <line x1={cx-s} y1={arrowY-s} x2={cx+s} y2={arrowY+s} stroke={SLIP_COLOR} strokeWidth={2} strokeLinecap="round" />
                                <line x1={cx+s} y1={arrowY-s} x2={cx-s} y2={arrowY+s} stroke={SLIP_COLOR} strokeWidth={2} strokeLinecap="round" />
                              </g>
                            );
                          })}
                          {slip !== 0 && allReal.length > 1 && (
                            <text x={xScale(new Date(allReal[allReal.length-1].changed)) + 8} y={arrowY + 4}
                              fontSize={9} fill={arrowColor} fontWeight={700} fontFamily="'DM Sans', sans-serif">
                              {slip > 0 ? `+${slip}d` : `${slip}d`}
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </g>
          );
        });
      })()}
    </svg>
  );
}

// ── Shared vertical grid ──────────────────────────────────────────────────────

export function VerticalGrid({
  xScale, height, marginLeft, marginRight, width,
}: {
  xScale: d3.ScaleTime<number, number>;
  height: number;
  marginLeft: number;
  marginRight: number;
  width: number;
}) {
  const ticks = xScale.ticks(10);
  return (
    <>
      {ticks.map((tick, i) => {
        const x = xScale(tick);
        if (x < marginLeft || x > width - marginRight) return null;
        return (
          <line key={i} x1={x} y1={0} x2={x} y2={height}
            stroke={GRID_COLOR} strokeWidth={1} />
        );
      })}
    </>
  );
}