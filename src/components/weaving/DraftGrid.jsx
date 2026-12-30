import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import useViewportWindow from '@/hooks/useViewportWindow';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

const CELL = 18;
const MAX_CANVAS_DIM_PX = 4096;

function resolveCssColor(raw, rootStyle, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  if (!raw.includes('var(')) return raw;
  const resolved = raw.replace(/var\((--[a-zA-Z0-9_-]+)\)/g, (_, name) =>
    rootStyle.getPropertyValue(name).trim()
  );
  return resolved.trim() || fallback;
}

const DraftGrid = memo(function DraftGrid({
  rows,
  cols,
  data,
  onToggle,
  getColor,
  label,
  ariaLabel = null,
  className = '',
  eraserMode = false,
  triState = false,
  cellDisplayMode = 'box',
  getCellText = null,
  // copy/paste props
  selectMode = false,
  pasteMode = false,
  inert = false,
  selection = null,
  selectionAxis = null,
  onSelectStart,
  onSelectMove,
  onSelectEnd,
  onPasteClick,
  onStrokeStart,
  onStrokeEnd,
  zoom = 1,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const selecting = useRef(false);
  const dragging = useRef(false);
  const dragValue = useRef(null);
  const lastCell = useRef(null);
  const pendingMovesRef = useRef([]);
  const moveRafRef = useRef(0);
  const [themeTick, setThemeTick] = useState(0);

  const flushPendingMoves = useCallback(() => {
    moveRafRef.current = 0;
    const queue = pendingMovesRef.current;
    if (!queue.length) return;
    pendingMovesRef.current = [];
    for (let i = 0; i < queue.length; i += 1) {
      const { r, c, value } = queue[i];
      onToggle(r, c, value, { batch: true });
    }
  }, [onToggle]);

  useEffect(() => {
    return () => {
      if (moveRafRef.current) {
        window.cancelAnimationFrame(moveRafRef.current);
        moveRafRef.current = 0;
      }
      pendingMovesRef.current = [];
    };
  }, []);

  // Re-paint canvas theme tokens when Day/Night mode or UI style changes
  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return undefined;
    const observer = new MutationObserver(() => setThemeTick((t) => t + 1));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style'],
    });
    return () => observer.disconnect();
  }, []);

  const totalW = cols * CELL;
  const totalH = rows * CELL;

  const view = useViewportWindow(containerRef, rows, cols, {
    overscan: 10,
    step: 6,
    enabled: rows > 0 && cols > 0,
    zoom,
  });

  const rowLen = Math.max(0, view.endRow - view.startRow);
  const colLen = Math.max(0, view.endCol - view.startCol);
  const cssW = colLen * CELL;
  const cssH = rowLen * CELL;

  const cellAt = useCallback(
    (clientX, clientY) => {
      const el = containerRef.current;
      if (!el || rows <= 0 || cols <= 0) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const c = Math.floor(((clientX - rect.left) / rect.width) * cols);
      const r = Math.floor(((clientY - rect.top) / rect.height) * rows);
      if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
      return { r, c };
    },
    [rows, cols]
  );

  // One unified pointer path for mouse, touch and stylus — a single tap always
  // toggles exactly once (no duplicate mouse + touch events cancelling out).
  const handlePointerDown = (e) => {
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    if (inert) return;
    if (selectMode) {
      e.preventDefault();
      selecting.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onSelectStart?.(cell.r, cell.c);
      return;
    }
    if (pasteMode) {
      e.preventDefault();
      onPasteClick?.(cell.r, cell.c);
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragging.current = true;
    dragValue.current = triState
      ? eraserMode
        ? 0
        : ((data[cell.r]?.[cell.c] || 0) + 1) % 3
      : eraserMode
        ? false
        : !data[cell.r]?.[cell.c];
    lastCell.current = cell;
    onStrokeStart?.();
    onToggle(cell.r, cell.c, dragValue.current, { batch: true });
  };

  const handlePointerMove = (e) => {
    const cell = cellAt(e.clientX, e.clientY);
    if (selecting.current) {
      if (cell) onSelectMove?.(cell.r, cell.c);
      return;
    }
    if (!dragging.current || !cell) return;
    const last = lastCell.current;
    if (last && last.r === cell.r && last.c === cell.c) return;
    lastCell.current = cell;
    pendingMovesRef.current.push({ r: cell.r, c: cell.c, value: dragValue.current });
    if (!moveRafRef.current) {
      moveRafRef.current = window.requestAnimationFrame(flushPendingMoves);
    }
  };

  const handlePointerUp = (e) => {
    if (selecting.current) {
      const cell = e.type === 'pointerup' ? cellAt(e.clientX, e.clientY) : null;
      if (cell) onSelectMove?.(cell.r, cell.c);
      onSelectEnd?.();
    }
    if (dragging.current) {
      if (moveRafRef.current) {
        window.cancelAnimationFrame(moveRafRef.current);
        moveRafRef.current = 0;
      }
      flushPendingMoves();
      onStrokeEnd?.();
    }
    selecting.current = false;
    dragging.current = false;
    dragValue.current = null;
    lastCell.current = null;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (cssW <= 0 || cssH <= 0) {
      if (canvas.width !== 0 || canvas.height !== 0) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }

    const safeZoom = Number.isFinite(zoom) ? Math.min(2, Math.max(0.25, zoom)) : 1;
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const screenDpr = Math.min(2.5, Math.max(1, rawDpr));
    const idealScale = screenDpr * safeZoom;
    const maxSafeScale = MAX_CANVAS_DIM_PX / Math.max(1, cssW, cssH);
    const scale = Math.max(0.25, Math.min(idealScale, maxSafeScale));

    const targetW = Math.max(1, Math.round(cssW * scale));
    const targetH = Math.max(1, Math.round(cssH * scale));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rootStyle = window.getComputedStyle(document.documentElement);
    const borderColor = resolveCssColor('hsl(var(--border) / 0.38)', rootStyle, 'rgba(128,128,128,0.22)');
    const defaultFill = resolveCssColor('hsl(var(--thread-fill))', rootStyle, '#2d1f3d');
    const sunkFill = resolveCssColor('hsl(var(--tieup-sunk-fill))', rootStyle, '#4a3d52');
    const tieUpText = resolveCssColor('hsl(var(--tieup-text))', rootStyle, '#1f1628');
    const inkColor = resolveCssColor('hsl(var(--foreground))', rootStyle, '#1f1628');
    const selFill = resolveCssColor('hsl(var(--primary) / 0.32)', rootStyle, 'rgba(120,70,130,0.32)');
    const selOutline = resolveCssColor('hsl(var(--primary))', rootStyle, '#6e3f73');
    const displayMode = normalizeCellDisplayMode(cellDisplayMode);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetW, targetH);

    const cellPx = CELL * scale;

    // Subtle crisp 1px gridlines snapped to half-pixels in device space
    ctx.beginPath();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    for (let lr = 0; lr <= rowLen; lr++) {
      const y = Math.round(lr * cellPx) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(targetW, y);
    }
    for (let lc = 0; lc <= colLen; lc++) {
      const x = Math.round(lc * cellPx) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, targetH);
    }
    ctx.stroke();

    const rMin = selection ? Math.min(selection.r1, selection.r2) : -1;
    const rMax = selection ? Math.max(selection.r1, selection.r2) : -1;
    const cMin = selection ? Math.min(selection.c1, selection.c2) : -1;
    const cMax = selection ? Math.max(selection.c1, selection.c2) : -1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontFamily = 'ui-sans-serif, system-ui, sans-serif';
    const triStateFont = `700 ${Math.max(5, Math.min(cellPx * 0.65, Math.round(10 * scale)))}px ${fontFamily}`;
    const singleDigitFont = `700 ${Math.max(5, Math.min(cellPx * 0.68, Math.round(10.5 * scale)))}px ${fontFamily}`;
    const doubleDigitFont = `700 ${Math.max(5, Math.min(cellPx * 0.56, Math.round(9 * scale)))}px ${fontFamily}`;
    const xMarkFont = `700 ${Math.max(5, Math.min(cellPx * 0.72, Math.round(11.5 * scale)))}px ${fontFamily}`;

    const colorCache = new Map();
    const resolveBg = (r, c) => {
      if (!getColor) return defaultFill;
      const raw = getColor(r, c);
      if (!colorCache.has(raw)) {
        colorCache.set(raw, resolveCssColor(raw, rootStyle, defaultFill));
      }
      return colorCache.get(raw);
    };

    for (let lr = 0; lr < rowLen; lr++) {
      const r = view.startRow + lr;
      const rowData = data[r];
      const y0 = Math.round(lr * cellPx);
      const y1 = Math.round((lr + 1) * cellPx);
      const h = y1 - y0;
      for (let lc = 0; lc < colLen; lc++) {
        const c = view.startCol + lc;
        const x0 = Math.round(lc * cellPx);
        const x1 = Math.round((lc + 1) * cellPx);
        const w = x1 - x0;
        const inSel = selection
          ? selectionAxis === 'column'
            ? c >= cMin && c <= cMax
            : selectionAxis === 'row'
              ? r >= rMin && r <= rMax
              : r >= rMin && r <= rMax && c >= cMin && c <= cMax
          : false;

        const value = triState ? rowData?.[c] || 0 : rowData?.[c];
        const active = triState ? value > 0 : !!value;
        const isCountermarchSunk = triState && value === 2;
        const cellFill = isCountermarchSunk ? sunkFill : resolveBg(r, c);
        const useSolidBlock = displayMode === 'box' || isCountermarchSunk;

        if (inSel) {
          ctx.fillStyle = selFill;
          ctx.fillRect(x0, y0, w, h);
          ctx.strokeStyle = selOutline;
          ctx.lineWidth = Math.max(1, Math.round(scale));
          ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
        } else if (active) {
          if (useSolidBlock) {
            ctx.fillStyle = cellFill;
            ctx.fillRect(x0 + 1, y0 + 1, Math.max(1, w - 1), Math.max(1, h - 1));
          } else {
            ctx.save();
            ctx.globalAlpha = 0.16;
            ctx.fillStyle = cellFill;
            ctx.fillRect(x0 + 1, y0 + 1, Math.max(1, w - 1), Math.max(1, h - 1));
            ctx.restore();
          }
        }

        if (!active) continue;

        let symbol = '';
        let fontToUse = singleDigitFont;
        let textColor = inkColor;

        if (triState) {
          if (value === 2) {
            symbol = 'X';
            fontToUse = triStateFont;
            textColor = '#ffffff';
          } else if (displayMode === 'box') {
            symbol = 'O';
            fontToUse = triStateFont;
            textColor = tieUpText;
          } else if (displayMode === 'x') {
            symbol = 'x';
            fontToUse = xMarkFont;
          } else {
            symbol = getCellText ? String(getCellText(r, c) ?? '') : 'O';
            fontToUse = symbol.length >= 2 ? doubleDigitFont : singleDigitFont;
          }
        } else if (displayMode === 'x') {
          symbol = 'x';
          fontToUse = xMarkFont;
        } else if (displayMode === 'number') {
          symbol = getCellText ? String(getCellText(r, c) ?? '') : '';
          fontToUse = symbol.length >= 2 ? doubleDigitFont : singleDigitFont;
        }

        if (symbol) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0 + 0.5, y0 + 0.5, Math.max(1, w - 1), Math.max(1, h - 1));
          ctx.clip();
          ctx.font = fontToUse;
          ctx.fillStyle = textColor;
          ctx.fillText(symbol, x0 + w / 2, y0 + h / 2 + (symbol === 'x' ? 0 : 0.5));
          ctx.restore();
        }
      }
    }
  }, [
    data,
    getColor,
    triState,
    cellDisplayMode,
    getCellText,
    selection,
    selectionAxis,
    view.startRow,
    view.startCol,
    rowLen,
    colLen,
    cssW,
    cssH,
    themeTick,
    zoom,
  ]);

  let cursor = 'pointer';
  if (eraserMode) cursor = 'cell';
  if (selectMode) cursor = 'crosshair';
  if (pasteMode) cursor = 'copy';
  if (inert) cursor = 'default';

  return (
    <div className={`flex flex-col items-start ${className}`}>
      {label && (
        <span
          className="flex justify-center whitespace-nowrap text-xs font-body font-semibold text-primary mb-1 uppercase tracking-wider"
          style={{ width: totalW + 2 }}
        >
          {label}
        </span>
      )}
      <div
        ref={containerRef}
        role="grid"
        aria-label={ariaLabel || label || 'Draft grid'}
        className="relative border border-border rounded-md overflow-hidden select-none"
        style={{
          width: totalW,
          height: totalH,
          cursor,
          touchAction: 'none',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
      >
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            left: view.startCol * CELL,
            top: view.startRow * CELL,
            width: cssW,
            height: cssH,
            display: 'block',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
});

export default DraftGrid;
