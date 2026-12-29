import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { PRESET_COLORS } from '@/lib/colorPresets';
import { solidHex } from '@/lib/yarnEffects';
import useViewportWindow from '@/hooks/useViewportWindow';

const CELL = 18;
const MAX_CANVAS_DIM_PX = 4096;

const ColorBar = memo(function ColorBar({
  colors,
  direction = 'horizontal',
  label,
  mode = 'paint',
  onPaintRange,
  onColorChange,
  zoom = 1,
}) {
  const isHorizontal = direction === 'horizontal';
  const stripRef = useRef(null);
  const canvasRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const [pickerIndex, setPickerIndex] = useState(null);
  const hoverIndexRef = useRef(null);
  const canPaint = mode === 'paint' && !!onPaintRange;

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

  // Close the shared popover if user switches back to Paint mode or colors shrink
  useEffect(() => {
    if (canPaint && pickerIndex !== null) {
      setPickerIndex(null);
    } else if (pickerIndex !== null && pickerIndex >= count) {
      setPickerIndex(null);
    }
  }, [canPaint, count, pickerIndex]);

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
    if (i === null) return;
    if (canPaint) {
      stripRef.current?.setPointerCapture?.(e.pointerId);
      setDrag({ a: i, b: i });
      return;
    }
    setPickerIndex(i);
  };

  const handleMove = (e) => {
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
    if (!drag) {
      hoverIndexRef.current = null;
      if (stripRef.current) stripRef.current.title = label || '';
    }
  };

  const handleUp = () => {
    if (!drag) return;
    const from = Math.min(drag.a, drag.b);
    const to = Math.max(drag.a, drag.b);
    setDrag(null);
    onPaintRange?.(from, to);
  };

  const lo = drag ? Math.min(drag.a, drag.b) : -1;
  const hi = drag ? Math.max(drag.a, drag.b) : -1;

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

      ctx.fillStyle = colors[i] || '#2d1f3d';
      ctx.fillRect(x0, y0, w, h);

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

      if (i >= lo && i <= hi) {
        ctx.strokeStyle = highlightColor;
        ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
        ctx.strokeRect(x0 + 1, y0 + 1, Math.max(1, w - 2), Math.max(1, h - 2));
      }
    }
  }, [colors, count, isHorizontal, startIdx, visibleLen, cssW, cssH, lo, hi, zoom]);

  const activeColor = pickerIndex !== null ? colors[pickerIndex] || '#2d1f3d' : '#2d1f3d';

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
        className={`relative border border-border rounded-md overflow-hidden select-none ${
          canPaint ? 'cursor-crosshair' : 'cursor-pointer'
        }`}
        style={{
          width: totalW,
          height: totalH,
          touchAction: canPaint ? 'none' : undefined,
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
        {/* Single shared color picker popover instead of mounting up to 600 Radix popovers */}
        {!canPaint && pickerIndex !== null && (
          <Popover
            open
            onOpenChange={(open) => {
              if (!open) setPickerIndex(null);
            }}
          >
            <PopoverAnchor asChild>
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: isHorizontal ? pickerIndex * CELL : 0,
                  top: isHorizontal ? 0 : pickerIndex * CELL,
                  width: CELL,
                  height: CELL,
                  pointerEvents: 'none',
                }}
              />
            </PopoverAnchor>
            <PopoverContent className="w-52 p-2" align="center">
              <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                {label || 'Color'} {pickerIndex + 1}
              </div>
              <div className="grid grid-cols-6 gap-1">
                {PRESET_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                      activeColor === c ? 'border-primary ring-2 ring-primary/30' : 'border-transparent'
                    }`}
                    style={{ background: c }}
                    onClick={() => onColorChange?.(pickerIndex, c)}
                  />
                ))}
              </div>
              <Input
                type="color"
                value={solidHex(activeColor, '#2d1f3d')}
                onChange={(e) => onColorChange?.(pickerIndex, e.target.value)}
                className="mt-2 w-full h-8 p-0 border-none cursor-pointer rounded-lg"
              />
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
});

export default ColorBar;
