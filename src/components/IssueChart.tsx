import { useRef, useState, useEffect, useCallback } from 'react';
import * as d3 from 'd3';
import { useChartZoom } from '../hooks/useChartZoom';
import { Tooltip, useTooltip } from './Tooltip';
import { XAxis } from './XAxis';
import { TimelineSubplot } from './subplots/TimelineSubplot';
import { SwimlaneSubplot } from './subplots/SwimlaneSubplot';
import type { IssueData, SteplineSubplotConfig } from '../types';

const MARGIN_LEFT = 100;
const MARGIN_RIGHT = 16;
const SUBPLOT_GAP = 20;
const LABEL_COLOR = '#9CA3AF';

interface IssueChartProps {
  data: IssueData;
}

// Sub-options that live inside the fix-version swimlane
const FIX_VERSION_SUBPLOT_ID = 'fix-version';
const SUB_OPTIONS = [
  { id: 'fix-status',   label: 'Fix status' },
  { id: 'release-date', label: 'Release date' },
] as const;
type SubOptionId = typeof SUB_OPTIONS[number]['id'];

export function IssueChart({ data }: IssueChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef  = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Build top-level subplots (exclude linked steplines)
  const linkedStepMap: Record<string, Record<string, SteplineSubplotConfig>> = {};
  const linkedStepIds = new Set<string>();
  data.subplots.forEach(s => {
    if (s.type === 'stepline' && s.linkedTo) {
      const { subplotId, rowId } = s.linkedTo;
      if (!linkedStepMap[subplotId]) linkedStepMap[subplotId] = {};
      linkedStepMap[subplotId][rowId] = s;
      linkedStepIds.add(s.id);
    }
  });
  const topLevel = data.subplots.filter(s => !linkedStepIds.has(s.id));

  // Top-level visibility
  const [visible, setVisible] = useState<Record<string, boolean>>(
    () => Object.fromEntries(topLevel.map(s => [s.id, true]))
  );

  // Sub-option visibility (fix-status, release-date inside fix-version)
  const [subVisible, setSubVisible] = useState<Record<SubOptionId, boolean>>({
    'fix-status':   true,
    'release-date': true,
  });

  const toggleField    = (id: string) => setVisible(p => ({ ...p, [id]: !p[id] }));
  const toggleSub      = (id: SubOptionId) => setSubVisible(p => ({ ...p, [id]: !p[id] }));

  const hiddenCount =
    Object.values(visible).filter(v => !v).length +
    Object.values(subVisible).filter(v => !v).length;

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => setWidth(entries[0].contentRect.width));
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const xStart = new Date(data.xStart);
  const xEnd   = new Date(data.xEnd);

  const { xScale, resetZoom, zoomLevel } = useChartZoom({
    xStart, xEnd, width,
    marginLeft: MARGIN_LEFT,
    marginRight: MARGIN_RIGHT,
    containerRef,
  });

  const { tooltip, showTooltip, moveTooltip, hideTooltip } = useTooltip();
  const onHover = useCallback(
    (html: string, e: React.MouseEvent<SVGElement>) => showTooltip(html, e),
    [showTooltip]
  );

  const commonProps = {
    xScale, xEnd, width,
    marginLeft: MARGIN_LEFT,
    marginRight: MARGIN_RIGHT,
    onHover,
    onLeave: hideTooltip,
  };

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', userSelect: 'none', cursor: zoomLevel > 1.05 ? 'grab' : 'default' }}
      onMouseMove={e => moveTooltip(e)}
      onMouseLeave={hideTooltip}
    >
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 11, color: LABEL_COLOR, fontFamily: "'DM Sans', sans-serif" }}>
          {zoomLevel > 1.05 ? `${zoomLevel.toFixed(1)}× zoom` : 'Scroll to zoom · drag to pan'}
        </span>
        {zoomLevel > 1.05 && (
          <button onClick={resetZoom} style={{
            fontSize: 11, padding: '2px 8px', borderRadius: 4,
            border: '1px solid rgba(0,0,0,0.14)', background: '#fff',
            cursor: 'pointer', color: '#374151', fontFamily: "'DM Sans', sans-serif",
          }}>
            Reset
          </button>
        )}

        {/* Fields dropdown */}
        <div ref={dropdownRef} style={{ marginLeft: 'auto', position: 'relative' }}>
          <button
            onClick={() => setDropdownOpen(o => !o)}
            style={{
              fontSize: 11, padding: '3px 10px', borderRadius: 4,
              border: '1px solid rgba(0,0,0,0.14)', background: '#fff',
              cursor: 'pointer', color: '#374151', fontFamily: "'DM Sans', sans-serif",
              display: 'flex', alignItems: 'center', gap: 5,
            }}
          >
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
              <rect x="1" y="2" width="9" height="1.4" rx=".7" fill="currentColor"/>
              <rect x="1" y="5" width="6.5" height="1.4" rx=".7" fill="currentColor"/>
              <rect x="1" y="8" width="4" height="1.4" rx=".7" fill="currentColor"/>
            </svg>
            Fields
            {hiddenCount > 0 && (
              <span style={{
                background: '#0EA5E9', color: '#fff',
                borderRadius: 8, fontSize: 10, padding: '0 5px', lineHeight: '16px',
              }}>
                {hiddenCount}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div style={{
              position: 'absolute', top: '100%', right: 0, marginTop: 4,
              background: '#fff', border: '1px solid rgba(0,0,0,0.12)',
              borderRadius: 6, boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              zIndex: 100, minWidth: 200, padding: '4px 0',
            }}>
              {/* All / None */}
              <div style={{
                display: 'flex', gap: 0,
                borderBottom: '1px solid rgba(0,0,0,0.06)', padding: '4px 8px 6px',
              }}>
                <button onClick={() => {
                  setVisible(Object.fromEntries(topLevel.map(s => [s.id, true])));
                  setSubVisible({ 'fix-status': true, 'release-date': true });
                }} style={{ fontSize: 11, color: '#0EA5E9', background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', fontFamily: "'DM Sans', sans-serif" }}>
                  All
                </button>
                <span style={{ color: '#E5E7EB', fontSize: 11 }}>·</span>
                <button onClick={() => {
                  setVisible(Object.fromEntries(topLevel.map(s => [s.id, false])));
                  setSubVisible({ 'fix-status': false, 'release-date': false });
                }} style={{ fontSize: 11, color: '#0EA5E9', background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', fontFamily: "'DM Sans', sans-serif" }}>
                  None
                </button>
              </div>

              {topLevel.map(subplot => (
                <div key={subplot.id}>
                  {/* Top-level field row */}
                  <label style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '6px 12px', cursor: 'pointer',
                    fontSize: 12, color: '#374151', fontFamily: "'DM Sans', sans-serif",
                  }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <input
                      type="checkbox"
                      checked={visible[subplot.id] ?? true}
                      onChange={() => toggleField(subplot.id)}
                      style={{ accentColor: '#0EA5E9', width: 13, height: 13 }}
                    />
                    {subplot.label}
                  </label>

                  {/* Sub-options for fix-version */}
                  {subplot.id === FIX_VERSION_SUBPLOT_ID && visible[subplot.id] && (
                    <div style={{ borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                      {SUB_OPTIONS.map(opt => (
                        <label key={opt.id} style={{
                          display: 'flex', alignItems: 'center', gap: 8,
                          padding: '5px 12px 5px 32px', cursor: 'pointer',
                          fontSize: 11, color: '#6B7280', fontFamily: "'DM Sans', sans-serif",
                        }}
                          onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                        >
                          <input
                            type="checkbox"
                            checked={subVisible[opt.id]}
                            onChange={() => toggleSub(opt.id)}
                            style={{ accentColor: '#0EA5E9', width: 12, height: 12 }}
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subplots */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: SUBPLOT_GAP }}>
        {topLevel.filter(s => visible[s.id]).map(subplot => (
          <div key={subplot.id}>
            <p style={{
              fontSize: 10, fontWeight: 600, letterSpacing: '0.07em',
              textTransform: 'uppercase', color: LABEL_COLOR,
              marginBottom: 5, fontFamily: "'DM Sans', sans-serif",
            }}>
              {subplot.label}
            </p>
            {subplot.type === 'timeline' && (
              <TimelineSubplot config={subplot} xStart={xStart}
                clipId={`clip-${subplot.id}`} {...commonProps} />
            )}
            {subplot.type === 'swimlane' && (
              <SwimlaneSubplot
                config={subplot}
                linkedSteplines={
                  subplot.id === FIX_VERSION_SUBPLOT_ID && subVisible['release-date']
                    ? linkedStepMap[subplot.id] ?? {}
                    : {}
                }
                showSubEntries={
                  subplot.id !== FIX_VERSION_SUBPLOT_ID || subVisible['fix-status']
                }
                clipId={`clip-${subplot.id}`}
                {...commonProps}
              />
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 4 }}>
        <XAxis xScale={xScale} width={width} marginLeft={MARGIN_LEFT} marginRight={MARGIN_RIGHT} />
      </div>

      <Tooltip state={tooltip} />
    </div>
  );
}