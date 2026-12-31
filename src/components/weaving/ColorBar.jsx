import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import useViewportWindow from '@/hooks/useViewportWindow';
import { parseYarnEffect } from '@/lib/yarnEffects';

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

function fillYarnCell(ctx, x, y, w, h, raw, rootStyle, fallback) {
  const resolved = resolveCssColor(raw, rootStyle, fallback);
  const effect = parseYarnEffect(resolved);
  if (effect.mode === 'marled') {
    // Seamless diagonal split matching linear-gradient(135deg, A 0 50%, B 50% 100%)
    ctx.fillStyle = effect.colorA;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = effect.colorB;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (effect.mode === 'ombre') {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, effect.colorA);
    grad.addColorStop(1, effect.colorB);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    return;
  }
  ctx.fillStyle = resolved;
  ctx.fillRect(x, y, w, h);
}

const ColorBar = memo(function ColorBar({
  colors,
  direction = 'horizontal',
  label,
  onPaintRange,
  selectMode = false,
  pasteMode = false,
  inert = false,
  selection = null,
  onSelectStart,
  onSelectMove,
  onSelectEnd,
  onPasteClick,
  zoom = 1,
}) {
  const isHorizontal = direction === 'horizontal';
  const stripRef = useRef(null);
  const canvasRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const selectingRef = useRef(false);
  const hoverIndexRef = useRef(null);
  const [themeTick, setThemeTick] = useState(0);

  const canPaint = !inert && !selectMode && !pasteMode && typeof onPaintRange === 'function';

  const count = colors.length;
  const totalRows = isHorizontal ? 1 : count;
  const totalCols = isHorizontal ? count : 1;
  const totalW = totalCols * CELL;
  const totalH = totalRows * CELL;

  const view = useViewportWindow(stripRef, totalRows, totalCols, {
    overscan: 12,
    step: 8,
    enabled: count > 0,
    zoom,
  });

  const startIdx = isHorizontal ? view.startCol : view.startRow;
  const endIdx = isHorizontal ? view.endCol : view.endRow;
  const visibleLen = Math.max(0, endIdx - startIdx);
  const cssW = isHorizontal ? visibleLen * CELL : CELL;
  const cssH = isHorizontal ? CELL : visibleLen * CELL;

  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return undefined;
    const observer = new MutationObserver(() => setThemeTick((t) => t + 1));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style'],
    });
    return () => observer.disconnect();
  }, []);

  // The draft can be zoomed, so read the real cell size from the rendered strip
  const indexAt = useCallback(
    (e, clamp = false) => {
      if (!stripRef.current || count === 0) return null;
      const rect = stripRef.current.getBoundingClientRect();
      const span = isHorizontal ? rect.width : rect.height;
      if (!span) return null;
      const size = span / count;
      const pos = isHorizontal ? e.clientX - rect.left : e.clientY - rect.top;
      const raw = Math.floor(pos / size);
      if (raw < 0) return clamp ? 0 : null;
      if (raw >= count) return clamp ? count - 1 : null;
      return raw;
    },
    [count, isHorizontal]
  );

  const handleDown = (e) => {
    const i = indexAt(e);
    if (i === null || inert) return;
    if (selectMode) {
      e.preventDefault();
      selectingRef.current = true;
      stripRef.current?.setPointerCapture?.(e.pointerId);
      onSelectStart?.(i);
      return;
    }
    if (pasteMode) {
      e.preventDefault();
      onPasteClick?.(i);
      return;
    }
    if (canPaint) {
      e.preventDefault();
      stripRef.current?.setPointerCapture?.(e.pointerId);
      setDrag({ a: i, b: i });
    }
  };

  const handleMove = (e) => {
    if (selectingRef.current) {
      const i = indexAt(e, true);
      if (i !== null) onSelectMove?.(i);
      return;
    }
    if (drag) {
      // Clamp past either end so dragging off the strip still reaches the last end/pick
      const i = indexAt(e, true);
      if (i !== null) setDrag((d) => (d && d.b !== i ? { ...d, b: i } : d));
      return;
    }
    const i = indexAt(e);
    if (i !== hoverIndexRef.current) {
      hoverIndexRef.current = i;
      if (stripRef.current) {
        stripRef.current.title = i !== null ? `${label || ''} ${i + 1}`.trim() : label || '';
      }
    }
  };

  const handleLeave = () => {
    if (!drag && !selectingRef.current) {
      hoverIndexRef.current = null;
      if (stripRef.current) stripRef.current.title = label || '';
    }
  };

  const handleUp = (e) => {
    if (selectingRef.current) {
      const i = e?.type === 'pointerup' ? indexAt(e, true) : null;
      if (i !== null) onSelectMove?.(i);
      selectingRef.current = false;
      onSelectEnd?.();
      return;
    }
    if (!drag) return;
    const from = Math.min(drag.a, drag.b);
    const to = Math.max(drag.a, drag.b);
    setDrag(null);
    onPaintRange?.(from, to);
  };

  const dragLo = drag ? Math.min(drag.a, drag.b) : -1;
  const dragHi = drag ? Math.max(drag.a, drag.b) : -1;
  const selLo = selection
    ? isHorizontal
      ? Math.min(selection.c1, selection.c2)
      : Math.min(selection.r1, selection.r2)
    : -1;
  const selHi = selection
    ? isHorizontal
      ? Math.max(selection.c1, selection.c2)
      : Math.max(selection.r1, selection.r2)
    : -1;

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
    const primaryRaw = rootStyle.getPropertyValue('--primary').trim();
    const highlightColor = primaryRaw ? `hsl(${primaryRaw})` : '#6e3f73';
    const selTint = primaryRaw ? `hsla(${primaryRaw} / 0.35)` : 'rgba(99, 102, 241, 0.35)';

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetW, targetH);

    const cellPx = CELL * scale;
    const showDivider = CELL * zoom >= 8;

    for (let li = 0; li < visibleLen; li++) {
      const i = startIdx + li;
      const x0 = isHorizontal ? Math.round(li * cellPx) : 0;
      const x1 = isHorizontal ? Math.round((li + 1) * cellPx) : targetW;
      const y0 = isHorizontal ? 0 : Math.round(li * cellPx);
      const y1 = isHorizontal ? targetH : Math.round((li + 1) * cellPx);
      const w = x1 - x0;
      const h = y1 - y0;

      fillYarnCell(ctx, x0, y0, w, h, colors[i], rootStyle, '#2d1f3d');

      // Sleek subtle divider between adjacent yarn ends/picks
      if (showDivider && i < count - 1) {
        if (isHorizontal) {
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(x1 - 2, 0, 1, h);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(x1 - 1, 0, 1, h);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(0, y1 - 2, w, 1);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(0, y1 - 1, w, 1);
        }
      }

      const inSel = selLo >= 0 && i >= selLo && i <= selHi;
      const inDrag = dragLo >= 0 && i >= dragLo && i <= dragHi;
      if (inSel) {
        ctx.fillStyle = selTint;
        ctx.fillRect(x0, y0, w, h);
      }
      if (inSel || inDrag) {
        ctx.strokeStyle = highlightColor;
        ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
        ctx.strokeRect(x0 + 1, y0 + 1, Math.max(1, w - 2), Math.max(1, h - 2));
      }
    }
  }, [colors, count, isHorizontal, startIdx, visibleLen, cssW, cssH, dragLo, dragHi, selLo, selHi, zoom, themeTick]);

  const cursorClass = inert
    ? 'cursor-default'
    : pasteMode
      ? 'cursor-pointer'
      : selectMode
        ? 'cursor-cell'
        : canPaint
          ? 'cursor-crosshair'
          : 'cursor-default';

  const interactive = selectMode || pasteMode || canPaint;

  return (
    <div className="flex flex-col items-start">
      {label && (
        // A vertical bar's label is sized like a grid label so its first color lines up with the first row
        <span
          className={`flex justify-center whitespace-nowrap font-body font-semibold uppercase tracking-wider ${
            isHorizontal
              ? 'text-[10px] text-muted-foreground mb-0.5'
              : 'text-xs text-primary mb-1'
          }`}
          style={{ width: (isHorizontal ? totalW : CELL) + 2 }}
        >
          {label}
        </span>
      )}
      <div
        ref={stripRef}
        className={`relative border rounded-md overflow-hidden select-none transition-shadow ${cursorClass} ${
          pasteMode
            ? 'border-dashed border-2 border-primary/80 ring-2 ring-primary/20'
            : selectMode
              ? 'border-primary/70'
              : 'border-border'
        }`}
        style={{
          width: totalW,
          height: totalH,
          touchAction: interactive ? 'none' : undefined,
        }}
        title={label || undefined}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            left: isHorizontal ? startIdx * CELL : 0,
            top: isHorizontal ? 0 : startIdx * CELL,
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

export default ColorBar;
