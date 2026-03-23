import { useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { TooltipState } from '../types';

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useTooltip() {
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    html: '',
  });

  const showTooltip = useCallback((html: string, e: React.MouseEvent | MouseEvent) => {
    let x = e.clientX + 14;
    let y = e.clientY - 8;
    if (x + 220 > window.innerWidth) x = e.clientX - 224;
    if (y + 120 > window.innerHeight) y = e.clientY - 90;
    setTooltip({ visible: true, x, y, html });
  }, []);

  const moveTooltip = useCallback((e: React.MouseEvent | MouseEvent) => {
    setTooltip(prev => {
      if (!prev.visible) return prev;
      let x = e.clientX + 14;
      let y = e.clientY - 8;
      if (x + 220 > window.innerWidth) x = e.clientX - 224;
      if (y + 120 > window.innerHeight) y = e.clientY - 90;
      return { ...prev, x, y };
    });
  }, []);

  const hideTooltip = useCallback(() => {
    setTooltip(prev => ({ ...prev, visible: false }));
  }, []);

  return { tooltip, showTooltip, moveTooltip, hideTooltip };
}

// ── Component ─────────────────────────────────────────────────────────────────

interface TooltipProps {
  state: TooltipState;
}

export function Tooltip({ state }: TooltipProps) {
  if (!state.visible) return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        left: state.x,
        top: state.y,
        pointerEvents: 'none',
        background: '#fff',
        border: '1px solid rgba(0,0,0,0.14)',
        borderRadius: 7,
        padding: '9px 12px',
        fontSize: 11,
        color: '#111827',
        lineHeight: 1.7,
        zIndex: 9999,
        maxWidth: 220,
        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
        fontFamily: "'DM Sans', sans-serif",
      }}
      dangerouslySetInnerHTML={{ __html: state.html }}
    />,
    document.body
  );
}
