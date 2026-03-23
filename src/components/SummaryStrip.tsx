import { useRef, useState, useEffect } from 'react';
import * as d3 from 'd3';
import { VerticalGrid } from './subplots/SwimlaneSubplot';
import type { IssueData, SteplineSubplotConfig, SwimlaneSubplotConfig } from '../types';

const ML = 100;
const MR = 16;
const SLIP_COLOR = '#EF4444';
const GAIN_COLOR = '#10B981';
const NEUTRAL_COLOR = '#9CA3AF';
const LABEL_COLOR = '#9CA3AF';

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const diffD = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
const msT = (s: string) => new Date(s).getTime();

interface SummaryStripProps {
  data: IssueData;
}

export function SummaryStrip({ data }: SummaryStripProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(e => setWidth(e[0].contentRect.width));
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const xScale = d3.scaleTime()
    .domain([new Date(data.xStart), new Date(data.xEnd)])
    .range([ML, width - MR]);

  // Pull out relevant subplots
  const assigneePlot = data.subplots.find(
    s => s.type === 'swimlane' && s.id === 'assignee'
  ) as SwimlaneSubplotConfig | undefined;

  const fixVersionPlot = data.subplots.find(
    s => s.type === 'swimlane' && s.id === 'fix-version'
  ) as SwimlaneSubplotConfig | undefined;

  const steplines = data.subplots.filter(
    s => s.type === 'stepline' && s.linkedTo?.subplotId === 'fix-version'
  ) as SteplineSubplotConfig[];

  // Layout constants
  const ASSIGNEE_H = 18;
  const TRACK_Y_BASE = ASSIGNEE_H + 14; // y of the main horizontal track
  const TRAIL_SPACING = 22;             // vertical space per trail lane
  const VERSION_COUNT = steplines.length;
  // Lanes: 0 = above track, 1 = on track, 2 = below, 3 = further below...
  // Centre lane on the track
  const laneY = (laneIdx: number) =>
    TRACK_Y_BASE + (laneIdx - Math.floor(VERSION_COUNT / 2)) * TRAIL_SPACING;

  const totalH = TRACK_Y_BASE + Math.ceil(VERSION_COUNT / 2) * TRAIL_SPACING + 20;

  // Assignee colour bands — collapse overlapping assignees into time-sorted segments
  const assigneeEntries = assigneePlot?.entries ?? [];
  // Get unique time points
  const assigneeColors = assigneePlot?.colorMap ?? {};
  const assigneeDefault = assigneePlot?.defaultColor ?? '#6366F1';

  // Build unique row labels for legend
  const assigneeRows: Record<string, string> = {};
  assigneeEntries.forEach(e => { assigneeRows[e.rowId] = e.label; });

  return (
    <div ref={containerRef} style={{ marginBottom: 24 }}>
      <p style={{
        fontSize: 10, fontWeight: 600, letterSpacing: '0.07em',
        textTransform: 'uppercase', color: LABEL_COLOR,
        marginBottom: 6, fontFamily: "'DM Sans', sans-serif",
      }}>
        Issue timeline
      </p>
      <svg width={width} height={totalH} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <clipPath id="summary-clip">
            <rect x={ML} y={0} width={width - ML - MR} height={totalH} />
          </clipPath>
          {/* Arrowheads */}
          {[
            { id: 'sa-slip',    color: SLIP_COLOR },
            { id: 'sa-gain',    color: GAIN_COLOR },
            { id: 'sa-neutral', color: NEUTRAL_COLOR },
          ].map(({ id, color }) => (
            <marker key={id} id={id} viewBox="0 0 8 8" refX="7" refY="4"
              markerWidth="4" markerHeight="4" orient="auto">
              <path d="M1 1L7 4L1 7" fill="none" stroke={color}
                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          ))}
        </defs>

        <VerticalGrid xScale={xScale} height={totalH} marginLeft={ML} marginRight={MR} width={width} />

        {/* ── Assignee colour bands ── */}
        <g clipPath="url(#summary-clip)">
          {assigneeEntries.map((entry, i) => {
            const x1 = xScale(new Date(entry.start));
            const x2 = xScale(new Date(entry.end));
            const col = assigneeColors[entry.rowId] ?? assigneeDefault;
            return (
              <rect key={i}
                x={x1} y={0} width={Math.max(x2 - x1, 1)} height={ASSIGNEE_H}
                fill={col} opacity={0.18}
              />
            );
          })}
          {/* Assignee label at transition points */}
          {(() => {
            // Show label for first appearance of each assignee
            const seen = new Set<string>();
            return assigneeEntries.map((entry, i) => {
              const x1 = xScale(new Date(entry.start));
              const x2 = xScale(new Date(entry.end));
              const bw = x2 - x1;
              const key = `${entry.rowId}-${entry.start}`;
              if (seen.has(key) || bw < 30) return null;
              seen.add(key);
              const col = assigneeColors[entry.rowId] ?? assigneeDefault;
              return (
                <text key={i}
                  x={x1 + 5} y={ASSIGNEE_H / 2 + 4}
                  fontSize={9} fill={col} fontWeight={600}
                  fontFamily="'DM Sans', sans-serif"
                  style={{ pointerEvents: 'none' }}
                >
                  {entry.label}
                </text>
              );
            });
          })()}
        </g>

        {/* ── Main horizontal track line ── */}
        <line
          x1={ML} y1={TRACK_Y_BASE}
          x2={width - MR} y2={TRACK_Y_BASE}
          stroke="rgba(0,0,0,0.12)" strokeWidth={1.5}
        />
        <text
          x={ML - 8} y={TRACK_Y_BASE + 4}
          textAnchor="end" fontSize={10} fill={LABEL_COLOR}
          fontFamily="'DM Sans', sans-serif"
        >
          timeline
        </text>

        {/* ── Slippage trails per fix version ── */}
        <g clipPath="url(#summary-clip)">
          {steplines.map((step, laneIdx) => {
            const rowId = step.linkedTo!.rowId;
            const versionEntry = fixVersionPlot?.entries.find(e => e.rowId === rowId);
            const col = fixVersionPlot?.colorMap?.[rowId] ?? '#6366F1';
            const trackY = laneY(laneIdx);

            const allReal = step.revisions.filter(r => r.target !== null) as Array<{ changed: string; target: string }>;
            const cleared = step.revisions.filter(r => r.target === null);
            const totalSlip = allReal.length > 1
              ? diffD(allReal[0].target, allReal[allReal.length - 1].target)
              : 0;
            const slipColor = totalSlip > 0 ? SLIP_COLOR : totalSlip < 0 ? GAIN_COLOR : NEUTRAL_COLOR;
            const markerId = totalSlip > 0 ? 'sa-slip' : totalSlip < 0 ? 'sa-gain' : 'sa-neutral';

            return (
              <g key={step.id}>
                {/* Version label on left */}
                <text
                  x={ML - 8} y={trackY + 4}
                  textAnchor="end" fontSize={10} fill={col} fontWeight={600}
                  fontFamily="'DM Mono', monospace"
                >
                  {rowId}
                </text>

                {/* Dotted trail between consecutive target dates */}
                {allReal.map((r, i) => {
                  if (i === 0) return null;
                  const prev = allReal[i - 1];
                  const x1 = xScale(new Date(prev.target));
                  const x2 = xScale(new Date(r.target));
                  if (Math.abs(x2 - x1) < 2) return null;
                  const stepSlip = diffD(prev.target, r.target);
                  const segColor = stepSlip > 0 ? SLIP_COLOR : GAIN_COLOR;
                  const mid = (x1 + x2) / 2;
                  return (
                    <g key={i}>
                      <line
                        x1={x1} y1={trackY} x2={x2} y2={trackY}
                        stroke={segColor} strokeWidth={1.5}
                        strokeDasharray="3 3"
                        markerEnd={i === allReal.length - 1 ? `url(#${markerId})` : undefined}
                      />
                      {/* Delta label above trail */}
                      <text
                        x={mid} y={trackY - 5}
                        textAnchor="middle" fontSize={9} fill={segColor} fontWeight={600}
                        fontFamily="'DM Sans', sans-serif"
                        style={{ pointerEvents: 'none' }}
                      >
                        {stepSlip > 0 ? `+${stepSlip}d` : `${stepSlip}d`}
                      </text>
                    </g>
                  );
                })}

                {/* Dots at each target revision */}
                {allReal.map((r, i) => {
                  const cx = xScale(new Date(r.target));
                  const isFirst = i === 0;
                  const isLast = i === allReal.length - 1;
                  const prevTarget = i > 0 ? allReal[i - 1].target : null;
                  const stepSlip = prevTarget ? diffD(prevTarget, r.target) : 0;
                  const dotColor = isFirst ? col
                    : stepSlip > 0 ? SLIP_COLOR
                    : stepSlip < 0 ? GAIN_COLOR : NEUTRAL_COLOR;
                  const dotR = isFirst ? 4 : isLast ? 4
                    : Math.min(8, Math.max(3, Math.round(Math.sqrt(Math.abs(stepSlip)) * 1.4)));

                  return (
                    <circle key={i}
                      cx={cx} cy={trackY} r={dotR}
                      fill={isFirst ? '#fff' : dotColor}
                      stroke={dotColor} strokeWidth={1.5}
                    />
                  );
                })}

                {/* Cleared X markers */}
                {cleared.map((r, i) => {
                  const lastReal = step.revisions.slice(0, step.revisions.indexOf(r)).reverse().find(p => p.target !== null);
                  if (!lastReal?.target) return null;
                  const cx = xScale(new Date(r.changed));
                  const s = 4;
                  return (
                    <g key={i}>
                      <circle cx={cx} cy={trackY} r={7} fill={SLIP_COLOR} opacity={0.12} />
                      <line x1={cx - s} y1={trackY - s} x2={cx + s} y2={trackY + s}
                        stroke={SLIP_COLOR} strokeWidth={1.5} strokeLinecap="round" />
                      <line x1={cx + s} y1={trackY - s} x2={cx - s} y2={trackY + s}
                        stroke={SLIP_COLOR} strokeWidth={1.5} strokeLinecap="round" />
                    </g>
                  );
                })}

                {/* Total slip badge at end */}
                {totalSlip !== 0 && allReal.length > 0 && (
                  <text
                    x={xScale(new Date(allReal[allReal.length - 1].target)) + 10}
                    y={trackY + 4}
                    fontSize={9} fill={slipColor} fontWeight={700}
                    fontFamily="'DM Sans', sans-serif"
                  >
                    {totalSlip > 0 ? `+${totalSlip}d` : `${totalSlip}d`}
                  </text>
                )}

                {/* Connector from track line down/up to this lane */}
                {trackY !== TRACK_Y_BASE && versionEntry && (
                  <line
                    x1={xScale(new Date(versionEntry.start))}
                    y1={TRACK_Y_BASE}
                    x2={xScale(new Date(versionEntry.start))}
                    y2={trackY}
                    stroke={col} strokeWidth={1} strokeDasharray="2 2" opacity={0.4}
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* ── Assignee transition markers on main track ── */}
        <g clipPath="url(#summary-clip)">
          {assigneeEntries.map((entry, i) => {
            const x = xScale(new Date(entry.start));
            const col = assigneeColors[entry.rowId] ?? assigneeDefault;
            return (
              <line key={i}
                x1={x} y1={ASSIGNEE_H} x2={x} y2={TRACK_Y_BASE}
                stroke={col} strokeWidth={1} opacity={0.35}
                strokeDasharray="2 2"
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}