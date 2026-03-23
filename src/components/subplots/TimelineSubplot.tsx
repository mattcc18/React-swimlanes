import type * as d3 from 'd3';
import type { TimelineSubplotConfig } from '../../types';
import { VerticalGrid } from './SwimlaneSubplot';

const BAR_H = 28;
const SVG_H = BAR_H + 4;

interface TimelineSubplotProps {
  config: TimelineSubplotConfig;
  xScale: d3.ScaleTime<number, number>;
  xStart: Date;
  xEnd: Date;
  width: number;
  marginLeft: number;
  marginRight: number;
  clipId: string;
  onHover: (html: string, e: React.MouseEvent<SVGElement>) => void;
  onLeave: () => void;
}

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const diffD = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

export function TimelineSubplot({
  config,
  xScale,
  xStart,
  xEnd,
  width,
  marginLeft,
  marginRight,
  clipId,
  onHover,
  onLeave,
}: TimelineSubplotProps) {
  const { entries, colorMap, textColorMap } = config;

  // Fill gaps with a "none" sentinel so unset periods are visible
  const xStartStr = xStart.toISOString().slice(0, 10);
  const xEndStr   = xEnd.toISOString().slice(0, 10);

  const filled: Array<{ value: string; start: string; end: string; isGap: boolean }> = [];
  let cursor = xStartStr;

  entries.forEach(e => {
    if (e.start > cursor) {
      filled.push({ value: '—', start: cursor, end: e.start, isGap: true });
    }
    filled.push({ ...e, isGap: false });
    cursor = e.end;
  });
  if (cursor < xEndStr) {
    filled.push({ value: '—', start: cursor, end: xEndStr, isGap: true });
  }

  return (
    <svg width={width} height={SVG_H} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x={marginLeft} y={0} width={width - marginLeft - marginRight} height={SVG_H} />
        </clipPath>
      </defs>

      <VerticalGrid xScale={xScale} height={SVG_H} marginLeft={marginLeft} marginRight={marginRight} width={width} />

      <g clipPath={`url(#${clipId})`}>
        {filled.map((seg, i) => {
          const x1 = xScale(new Date(seg.start));
          const x2 = xScale(new Date(seg.end));
          const bw = Math.max(x2 - x1, 2);
          const col = seg.isGap ? '#F3F4F6' : (colorMap[seg.value] ?? '#E5E7EB');
          const textCol = seg.isGap ? '#D1D5DB' : (textColorMap?.[seg.value] ?? '#fff');
          const days = diffD(seg.start, seg.end);
          const tipHtml = seg.isGap
            ? `<b>No value set</b><br/>${fmtDate(seg.start)} → ${fmtDate(seg.end)}<br/>${days} days`
            : `<b>${seg.value}</b><br/>${fmtDate(seg.start)} → ${fmtDate(seg.end)}<br/>${days} days`;

          return (
            <g key={i}>
              <rect
                x={x1} y={2}
                width={bw} height={BAR_H}
                rx={i === 0 ? 3 : 0}
                fill={col}
                stroke={seg.isGap ? '#E5E7EB' : 'none'}
                strokeWidth={seg.isGap ? 1 : 0}
                style={{ cursor: 'default' }}
                onMouseEnter={e => onHover(tipHtml, e)}
                onMouseLeave={onLeave}
              />
              {bw > 32 && !seg.isGap && (
                <text
                  x={x1 + bw / 2} y={2 + BAR_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={10} fill={textCol} fontWeight={600}
                  style={{ pointerEvents: 'none' }}
                  fontFamily="'DM Sans', sans-serif"
                >
                  {seg.value}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}