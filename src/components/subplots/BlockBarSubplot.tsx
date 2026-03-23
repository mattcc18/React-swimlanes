import type * as d3 from 'd3';
import type { BlockBarSubplotConfig } from '../../types';
import { VerticalGrid } from './SwimlaneSubplot';

const BAR_H = 22;
const BAR_Y = 7;
const SVG_H = 36;

interface BlockBarSubplotProps {
  config: BlockBarSubplotConfig;
  xScale: d3.ScaleTime<number, number>;
  width: number;
  marginLeft: number;
  marginRight: number;
  clipId: string;
  onHover: (html: string, e: React.MouseEvent<SVGElement>) => void;
  onLeave: () => void;
}

export function BlockBarSubplot({
  config,
  xScale,
  width,
  marginLeft,
  marginRight,
  clipId,
  onHover,
  onLeave,
}: BlockBarSubplotProps) {
  const { entries, endDate, colorFn } = config;

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const diffD = (a: string, b: string) =>
    Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

  const defaultColorFn = (v: string | null) => (v ? '#059669' : '#E5E7EB');
  const getColor = colorFn ?? defaultColorFn;
  const getTextColor = (v: string | null) => (v ? '#fff' : '#6B7280');

  return (
    <svg width={width} height={SVG_H} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x={marginLeft} y={0} width={width - marginLeft - marginRight} height={SVG_H} />
        </clipPath>
      </defs>
      <VerticalGrid xScale={xScale} height={SVG_H} marginLeft={marginLeft} marginRight={marginRight} width={width} />
      <g clipPath={`url(#${clipId})`}>
        {entries.map((entry, i) => {
          const end = i + 1 < entries.length ? entries[i + 1].changed : endDate;
          const x1 = xScale(new Date(entry.changed));
          const x2 = xScale(new Date(end));
          const bw = Math.max(x2 - x1, 2);
          const label = entry.version ?? 'Unset';
          const col = getColor(entry.version);
          const tc = getTextColor(entry.version);
          const days = diffD(entry.changed, end);
          const tipHtml = `<b>${label}</b><br/>${fmtDate(entry.changed)} → ${fmtDate(end)}<br/>${days} days`;

          return (
            <g key={i}>
              <rect
                x={x1} y={BAR_Y}
                width={bw} height={BAR_H}
                rx={3} fill={col}
                style={{ cursor: 'default' }}
                onMouseEnter={e => onHover(tipHtml, e)}
                onMouseLeave={onLeave}
              />
              {bw > 28 && (
                <text
                  x={x1 + 7}
                  y={BAR_Y + BAR_H / 2 + 4}
                  fontSize={10}
                  fill={tc}
                  opacity={0.92}
                  style={{ pointerEvents: 'none' }}
                  fontFamily="'DM Sans', sans-serif"
                >
                  {label}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}