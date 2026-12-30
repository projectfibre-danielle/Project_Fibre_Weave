import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { expandDraftSnapshot, extractLegacyPreviewUrl } from '@/lib/compactDraftSnapshot';
import { computeDrawdownData } from '@/lib/drawdown';
import { parseYarnEffect } from '@/lib/yarnEffects';

function hslVar(styles, name, fallback, alpha = null) {
  const raw = styles?.getPropertyValue(name)?.trim();
  if (!raw) return fallback;
  const parts = raw.split(/\s+/);
  if (parts.length < 3) return fallback;
  const [h, s, l] = parts;
  return alpha == null ? `hsl(${h}, ${s}, ${l})` : `hsla(${h}, ${s}, ${l}, ${alpha})`;
}

function readCanvasPalette() {
  if (typeof document === 'undefined') {
    return {
      thread: '#3b2a47',
      tieUp: '#e072a8',
      sunk: '#6a4a99',
      treadle: '#784cb0',
      ink: '#2d1f3d',
      primary: '#e072a8',
      gridLine: 'rgba(45, 31, 61, 0.14)',
      frameBorder: 'rgba(45, 31, 61, 0.28)',
    };
  }
  const styles = getComputedStyle(document.documentElement);
  return {
    thread: hslVar(styles, '--thread-fill', '#3b2a47'),
    tieUp: hslVar(styles, '--tieup-fill', '#e072a8'),
    sunk: hslVar(styles, '--tieup-sunk-fill', '#6a4a99'),
    treadle: hslVar(styles, '--treadling-fill', '#784cb0'),
    ink: hslVar(styles, '--foreground', '#2d1f3d'),
    primary: hslVar(styles, '--primary', '#e072a8'),
    gridLine: 'rgba(45, 31, 61, 0.14)',
    frameBorder: 'rgba(45, 31, 61, 0.28)',
  };
}

function fillParsedYarnCell(ctx, x, y, w, h, effect) {
  if (effect.mode === 'marled') {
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
  ctx.fillStyle = effect.colorA;
  ctx.fillRect(x, y, w, h);
}

function drawActiveCellText(ctx, text, x, y, w, h, color) {
  if (!text || w < 8 || h < 8) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `600 ${Math.max(7, Math.min(11, Math.floor(Math.min(w, h) * 0.65)))}px "IBM Plex Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  ctx.restore();
}

function drawGridLines(ctx, x, y, cols, rows, cellPx, lineColor, frameColor) {
  if (cellPx >= 4 && cols * rows <= 40000) {
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let c = 1; c < cols; c += 1) {
      const lx = x + c * cellPx;
      ctx.moveTo(lx, y);
      ctx.lineTo(lx, y + rows * cellPx);
    }
    for (let r = 1; r < rows; r += 1) {
      const ly = y + r * cellPx;
      ctx.moveTo(x, ly);
      ctx.lineTo(x + cols * cellPx, ly);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = frameColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, cols * cellPx, rows * cellPx);
}

function renderDraftToCanvas(canvas, expanded, containerWidth, compact) {
  if (!canvas || !expanded) return;
  const {
    shafts,
    treadles,
    warpEnds,
    weftPicks,
    threading,
    tieUp,
    tieUpStates,
    treadling,
    warpColors,
    weftColors,
    treadleLayers,
    sinkingShaft,
    countermarch,
    doubleWidth,
    foldSide,
    cellDisplayMode,
  } = expanded;

  const parsedWarpColors = warpColors.map(parseYarnEffect);
  const parsedWeftColors = weftColors.map(parseYarnEffect);

  const drawdownData = computeDrawdownData({
    threading,
    tieUp,
    tieUpStates,
    treadling,
    warpEnds,
    weftPicks,
    shafts,
    treadles,
    sinkingShaft,
    countermarch,
    doubleWidth,
    treadleLayers,
    foldSide,
    mirror: true,
  });

  const maxW = Math.max(180, containerWidth || (compact ? 300 : 820));
  const maxH = compact ? 168 : 680;
  const gapPx = compact ? 4 : 6;
  const padPx = compact ? 8 : 14;
  const colorStripFactor = 1; // 1 cell thick warp/weft bar
  const layerBarRows = doubleWidth ? 1 : 0;

  const totalCols = warpEnds + treadles + colorStripFactor;
  const totalRows = Math.max(shafts + colorStripFactor, shafts + layerBarRows) + weftPicks;

  const maxCellPx = compact ? 9 : 14;
  const minCellPx = compact ? 0.35 : 0.75;
  const availW = Math.max(80, maxW - padPx * 2 - gapPx * 2);
  const availH = Math.max(80, maxH - padPx * 2 - gapPx * 2);
  const rawCell = Math.min(availW / Math.max(1, totalCols), availH / Math.max(1, totalRows));
  const cellPx = Math.max(minCellPx, Math.min(maxCellPx, rawCell));

  const colorStripPx = Math.max(4, Math.min(12, cellPx));
  const layerBarPx = doubleWidth ? Math.max(4, Math.min(12, cellPx)) : 0;

  const leftW = warpEnds * cellPx;
  const rightW = treadles * cellPx;
  const topLeftH = colorStripPx + (compact ? 2 : 4) + shafts * cellPx;
  const topRightH = layerBarPx + (doubleWidth ? (compact ? 2 : 3) : 0) + shafts * cellPx;
  const topH = Math.max(topLeftH, topRightH);
  const bottomH = weftPicks * cellPx;

  const logicalW = Math.ceil(padPx * 2 + leftW + gapPx + rightW + gapPx + colorStripPx);
  const logicalH = Math.ceil(padPx * 2 + topH + gapPx + bottomH);

  const dpr = typeof window !== 'undefined' ? Math.min(2.5, window.devicePixelRatio || 1) : 1;
  canvas.width = Math.max(1, Math.round(logicalW * dpr));
  canvas.height = Math.max(1, Math.round(logicalH * dpr));
  canvas.style.width = `${logicalW}px`;
  canvas.style.height = `${logicalH}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const palette = readCanvasPalette();

  // Crisp white card background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, logicalW, logicalH);

  const leftX = padPx;
  const rightX = padPx + leftW + gapPx;
  const weftX = rightX + rightW + gapPx;

  const threadingY = padPx + topH - shafts * cellPx;
  const warpColorY = threadingY - (compact ? 2 : 4) - colorStripPx;
  const tieUpY = threadingY;
  const layerBarY = tieUpY - layerBarPx - (compact ? 2 : 3);
  const bottomY = padPx + topH + gapPx;

  // 1. Warp color strip (right-to-left)
  for (let col = 0; col < warpEnds; col += 1) {
    const end = warpEnds - 1 - col;
    fillParsedYarnCell(ctx, leftX + col * cellPx, warpColorY, cellPx, colorStripPx, parsedWarpColors[end]);
  }
  ctx.strokeStyle = palette.frameBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(leftX, warpColorY, leftW, colorStripPx);

  // 2. Threading (top-left, right-to-left, shaft 1 at bottom)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(leftX, threadingY, leftW, shafts * cellPx);
  for (let col = 0; col < warpEnds; col += 1) {
    const end = warpEnds - 1 - col;
    const row = threading[end] || [];
    for (let s = 0; s < shafts; s += 1) {
      if (!row[s]) continue;
      const r = shafts - 1 - s;
      const cx = leftX + col * cellPx;
      const cy = threadingY + r * cellPx;
      if (cellDisplayMode === 'box' || cellPx < 8) {
        ctx.fillStyle = palette.thread;
        ctx.fillRect(cx, cy, cellPx, cellPx);
      } else {
        ctx.fillStyle = 'rgba(59, 42, 71, 0.14)';
        ctx.fillRect(cx, cy, cellPx, cellPx);
        drawActiveCellText(
          ctx,
          cellDisplayMode === 'number' ? String(s + 1) : 'x',
          cx,
          cy,
          cellPx,
          cellPx,
          palette.ink
        );
      }
    }
  }
  drawGridLines(ctx, leftX, threadingY, warpEnds, shafts, cellPx, palette.gridLine, palette.frameBorder);

  // 3. Double Width T/B bar (if enabled) + Tie-up (top-right)
  if (doubleWidth) {
    for (let t = 0; t < treadles; t += 1) {
      const isTop = treadleLayers[t] !== 'B';
      ctx.fillStyle = isTop ? palette.primary : 'rgba(45, 31, 61, 0.15)';
      ctx.fillRect(rightX + t * cellPx, layerBarY, cellPx, layerBarPx);
    }
    ctx.strokeStyle = palette.frameBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(rightX, layerBarY, rightW, layerBarPx);
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rightX, tieUpY, rightW, shafts * cellPx);
  for (let t = 0; t < treadles; t += 1) {
    for (let s = 0; s < shafts; s += 1) {
      const r = shafts - 1 - s;
      const cx = rightX + t * cellPx;
      const cy = tieUpY + r * cellPx;
      if (countermarch) {
        const st = tieUpStates?.[t]?.[s] || 0;
        if (!st) continue;
        ctx.fillStyle = st === 1 ? palette.tieUp : palette.sunk;
        ctx.fillRect(cx, cy, cellPx, cellPx);
        if (cellPx >= 8) {
          drawActiveCellText(ctx, st === 1 ? 'O' : 'X', cx, cy, cellPx, cellPx, '#ffffff');
        }
      } else if (tieUp?.[t]?.[s]) {
        if (cellDisplayMode === 'box' || cellPx < 8) {
          ctx.fillStyle = palette.tieUp;
          ctx.fillRect(cx, cy, cellPx, cellPx);
        } else {
          ctx.fillStyle = 'rgba(224, 114, 168, 0.18)';
          ctx.fillRect(cx, cy, cellPx, cellPx);
          drawActiveCellText(
            ctx,
            cellDisplayMode === 'number' ? String(s + 1) : 'x',
            cx,
            cy,
            cellPx,
            cellPx,
            palette.ink
          );
        }
      }
    }
  }
  drawGridLines(ctx, rightX, tieUpY, treadles, shafts, cellPx, palette.gridLine, palette.frameBorder);

  // 4. Drawdown (bottom-left: split Top-Right / Bottom-Left if Double Width active with B treadles)
  const drawSubDrawdown = (rows, endIndices, pickIndices, ox, oy) => {
    const subCols = endIndices.length;
    const subRows = pickIndices.length;
    if (subCols === 0 || subRows === 0) return;
    for (let r = 0; r < subRows; r += 1) {
      const pick = pickIndices[r];
      const weftEff = parsedWeftColors[pick];
      const rowData = rows[r] || [];
      for (let c = 0; c < subCols; c += 1) {
        const end = endIndices[c];
        const isWarpUp = Boolean(rowData[c]);
        fillParsedYarnCell(
          ctx,
          ox + c * cellPx,
          oy + r * cellPx,
          cellPx,
          cellPx,
          isWarpUp ? parsedWarpColors[end] : weftEff
        );
      }
    }
    ctx.strokeStyle = palette.frameBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(ox, oy, subCols * cellPx, subRows * cellPx);
  };

  if (drawdownData.filtered) {
    const topCols = drawdownData.top.endIndices.length;
    const topRows = drawdownData.top.pickIndices.length;
    const botCols = drawdownData.bottom.endIndices.length;
    const botRows = drawdownData.bottom.pickIndices.length;
    const splitW = (topCols + botCols) * cellPx;
    const splitH = (topRows + botRows) * cellPx;
    ctx.fillStyle = 'rgba(45, 31, 61, 0.04)';
    ctx.fillRect(leftX, bottomY, Math.max(leftW, splitW), Math.max(bottomH, splitH));
    drawSubDrawdown(
      drawdownData.top.rows,
      drawdownData.top.endIndices,
      drawdownData.top.pickIndices,
      leftX + botCols * cellPx,
      bottomY
    );
    drawSubDrawdown(
      drawdownData.bottom.rows,
      drawdownData.bottom.endIndices,
      drawdownData.bottom.pickIndices,
      leftX,
      bottomY + topRows * cellPx
    );
  } else {
    drawSubDrawdown(
      drawdownData.rows,
      drawdownData.endIndices,
      drawdownData.pickIndices,
      leftX,
      bottomY
    );
  }

  // 5. Treadling (bottom-right)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rightX, bottomY, rightW, bottomH);
  for (let p = 0; p < weftPicks; p += 1) {
    const row = treadling[p] || [];
    for (let t = 0; t < treadles; t += 1) {
      if (!row[t]) continue;
      const cx = rightX + t * cellPx;
      const cy = bottomY + p * cellPx;
      if (cellDisplayMode === 'box' || cellPx < 8) {
        ctx.fillStyle = palette.treadle;
        ctx.fillRect(cx, cy, cellPx, cellPx);
      } else {
        ctx.fillStyle = 'rgba(120, 76, 176, 0.18)';
        ctx.fillRect(cx, cy, cellPx, cellPx);
        drawActiveCellText(
          ctx,
          cellDisplayMode === 'number' ? String(t + 1) : 'x',
          cx,
          cy,
          cellPx,
          cellPx,
          palette.ink
        );
      }
    }
  }
  drawGridLines(ctx, rightX, bottomY, treadles, weftPicks, cellPx, palette.gridLine, palette.frameBorder);

  // 6. Weft color bar (far right vertical strip)
  for (let p = 0; p < weftPicks; p += 1) {
    fillParsedYarnCell(ctx, weftX, bottomY + p * cellPx, colorStripPx, cellPx, parsedWeftColors[p]);
  }
  ctx.strokeStyle = palette.frameBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(weftX, bottomY, colorStripPx, bottomH);
}

function DraftPreviewCanvas({
  source,
  project = null,
  legacyPngUrl = null,
  alt = 'Draft preview',
  compact = true,
  className = '',
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [containerWidth, setContainerWidth] = useState(compact ? 300 : 760);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    if (typeof IntersectionObserver !== 'undefined' && !hasEnteredViewport) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting || entry.intersectionRatio > 0)) {
            setHasEnteredViewport(true);
            io.disconnect();
          }
        },
        { rootMargin: '220px 0px' }
      );
      io.observe(el);
      return () => io.disconnect();
    }
    return undefined;
  }, [hasEnteredViewport]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const updateWidth = () => {
      const next = Math.floor(el.clientWidth || 0);
      if (next > 0) {
        setContainerWidth((prev) => (Math.abs(prev - next) >= 8 ? next : prev));
      }
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const expanded = useMemo(() => {
    if (!hasEnteredViewport) return null;
    return expandDraftSnapshot(source);
  }, [hasEnteredViewport, source]);

  const resolvedLegacyUrl = useMemo(
    () => legacyPngUrl || extractLegacyPreviewUrl(project, source),
    [legacyPngUrl, project, source]
  );

  useEffect(() => {
    if (!hasEnteredViewport || !expanded || !canvasRef.current) return;
    renderDraftToCanvas(canvasRef.current, expanded, containerWidth, compact);
  }, [hasEnteredViewport, expanded, containerWidth, compact]);

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white ${
        compact ? 'min-h-[116px] p-1.5' : 'min-h-[180px] p-3 overflow-auto'
      } ${className}`}
    >
      {!hasEnteredViewport ? (
        <div
          className="h-28 w-full animate-pulse rounded-lg bg-muted/40"
          aria-label="Draft preview waiting to enter viewport"
        />
      ) : expanded ? (
        <canvas
          ref={canvasRef}
          aria-label={alt}
          role="img"
          className="block max-w-full h-auto"
        />
      ) : resolvedLegacyUrl ? (
        <img
          src={resolvedLegacyUrl}
          alt={alt}
          loading="lazy"
          className={`block max-w-full h-auto ${compact ? 'max-h-[168px] object-contain' : ''}`}
        />
      ) : (
        <p className="px-3 py-6 text-center font-body text-xs text-muted-foreground">
          Draft preview unavailable because the underlying draft snapshot was not found.
        </p>
      )}
    </div>
  );
}

export default memo(DraftPreviewCanvas);
