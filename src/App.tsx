import { useState, useEffect } from 'react';
import { IssueChart } from './components/IssueChart';
import { SummaryStrip } from './components/SummaryStrip';
import { MOCK_DATA } from './mockData';
import type { IssueData } from './types';

// ── Config: swap this URL for your real API ───────────────────────────────────
const API_URL: string | null = null; // e.g. '/api/issues/ENG-4821'
const USE_MOCK = true;               // set false to fetch from API_URL

export default function App() {
  const [data, setData] = useState<IssueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (USE_MOCK || !API_URL) {
      // Simulate network delay so you can see loading state
      setTimeout(() => { setData(MOCK_DATA); setLoading(false); }, 300);
      return;
    }
    fetch(API_URL)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: IssueData) => { setData(d); setLoading(false); })
      .catch(e => { setError(String(e)); setLoading(false); });
  }, []);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F3F4F6', minHeight: '100vh' }}>
      {/* Top bar */}
      <header style={{
        background: '#fff', borderBottom: '1px solid rgba(0,0,0,0.08)',
        padding: '0 32px', height: 56, display: 'flex', alignItems: 'center',
        gap: 16, position: 'sticky', top: 0, zIndex: 200,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: 13 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#0EA5E9' }} />
          IssueScope
        </div>
        <div style={{ width: 1, height: 20, background: 'rgba(0,0,0,0.14)' }} />
        <span style={{ fontSize: 12, color: '#9CA3AF', fontFamily: "'DM Mono', monospace" }}>
          {data?.meta.key ?? '—'}
        </span>
      </header>

      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '28px 32px 60px' }}>
        {loading && <LoadingState />}
        {error && <ErrorState message={error} />}
        {data && !loading && (
          <>
            <IssueHeader data={data} />
            <div style={{
              background: '#fff', border: '1px solid rgba(0,0,0,0.08)',
              borderRadius: 10, padding: '18px 22px 14px', marginBottom: 16,
            }}>
              <SummaryStrip data={data} />
            </div>
            <div style={{
              background: '#fff', border: '1px solid rgba(0,0,0,0.08)',
              borderRadius: 10, padding: '22px 22px 14px', marginBottom: 16,
            }}>
              <p style={{
                fontSize: 11, fontWeight: 600, letterSpacing: '0.06em',
                textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 18,
              }}>
                Field history
              </p>
              <IssueChart data={data} />
              <Legend data={data} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

// ── Issue header ──────────────────────────────────────────────────────────────

function IssueHeader({ data }: { data: IssueData }) {
  const { meta } = data;
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start',
      justifyContent: 'space-between', gap: 20, marginBottom: 20,
    }}>
      <div>
        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: '#9CA3AF', marginBottom: 4, letterSpacing: '0.04em' }}>
          {meta.key}
        </div>
        <div style={{ fontSize: 21, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.25 }}>
          {meta.title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' as const }}>
          <span style={{ fontSize: 12, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: meta.statusColor, display: 'inline-block' }} />
            {meta.status}
          </span>
          {[meta.project, meta.sprint, `Opened ${meta.openedDate}`].filter(Boolean).map((item, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#9CA3AF' }}>·</span>
              <span style={{ fontSize: 12, color: '#6B7280' }}>{item}</span>
            </span>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        {meta.stats.map((s, i) => (
          <div key={i} style={{
            background: '#fff', border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: 8, padding: '10px 16px', textAlign: 'right', minWidth: 84,
          }}>
            <div style={{
              fontSize: 19, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1,
              color: s.color === 'red' ? '#EF4444' : s.color === 'green' ? '#10B981' : '#111827',
            }}>
              {s.value}
            </div>
            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 3, whiteSpace: 'nowrap' as const }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Legend ────────────────────────────────────────────────────────────────────

const LEGEND_ITEMS = [
  { label: 'Backlog',                    color: '#9CA3AF' },
  { label: 'To Do',                      color: '#6B7280' },
  { label: 'In Progress / In development', color: '#0EA5E9' },
  { label: 'In Review',                  color: '#8B5CF6' },
  { label: 'In testing',                 color: '#F59E0B' },
  { label: 'Blocked / Rolled back',      color: '#EF4444' },
  { label: 'Done / Released',            color: '#10B981' },
  { label: 'Version set',                color: '#059669' },
  { label: 'Version unset',              color: '#E5E7EB', border: '#D1D5DB' },
  { label: 'Date cleared',               diamond: true },
];

function Legend({ data: _ }: { data: IssueData }) {
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap' as const, gap: '5px 14px',
      marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(0,0,0,0.08)',
    }}>
      {LEGEND_ITEMS.map((item, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#6B7280' }}>
          {item.diamond ? (
            <svg width={12} height={12} viewBox="0 0 12 12" style={{ flexShrink: 0 }}>
              <path d="M6,1 L11,6 L6,11 L1,6 Z" fill="none" stroke="#EF4444" strokeWidth={1.5} />
            </svg>
          ) : (
            <span style={{
              width: 9, height: 9, borderRadius: 2, flexShrink: 0,
              background: item.color,
              border: item.border ? `1px solid ${item.border}` : undefined,
              display: 'inline-block',
            }} />
          )}
          {item.label}
        </span>
      ))}
    </div>
  );
}

// ── Loading / error ───────────────────────────────────────────────────────────

function LoadingState() {
  return (
    <div style={{ padding: 60, textAlign: 'center', color: '#9CA3AF', fontSize: 14 }}>
      Loading…
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div style={{ padding: 40, color: '#EF4444', fontSize: 13, fontFamily: "'DM Mono', monospace" }}>
      Error: {message}
    </div>
  );
}