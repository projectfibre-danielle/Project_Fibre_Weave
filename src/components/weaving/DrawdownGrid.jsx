import React, { memo, useEffect, useMemo, useRef } from 'react';
import { computeDrawdownData } from '@/lib/drawdown';
import useViewportWindow from '@/hooks/useViewportWindow';
import { parseYarnEffect } from '@/lib/yarnEffects';

const CELL = 18;
// Keep the single viewport canvas safely inside desktop & iPad Safari pixel limits.
const MAX_CANVAS_DIM_PX = 4096;

function fillYarnEffectCell(ctx, x, y, w, h, effect, fallback) {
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
  ctx.fillStyle = fallback || effect.colorA;
  ctx.fillRect(x, y, w, h);
}

const LayerCells = memo(function LayerCells({
  rowsData,
  endIndices,
  pickIndices,
  warpColors,
  weftColors,
  label,
  zoom = 1,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const rowCount = pickIndices.length;
  const colCount = endIndices.length;

  const totalW = colCount * CELL;
  const totalH = rowCount * CELL;

  const view = useViewportWindow(containerRef, rowCount, colCount, {
    overscan: 10,
    step: 6,
    enabled: rowCount > 0 && colCount > 0,
    zoom,
  });

  const rowLen = Math.max(0, view.endRow - view.startRow);
  const colLen = Math.max(0, view.endCol - view.startCol);
  const cssW = colLen * CELL;
  const cssH = rowLen * CELL;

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
    // Match backing pixels to actual on-screen zoomed size so fills and lines stay razor-sharp
    // without allocating oversized buffers when zoomed far out (e.g. 25%).
    const idealScale = screenDpr * safeZoom;
    const maxDimScale = MAX_CANVAS_DIM_PX / Math.max(1, cssW, cssH);
    const maxAreaScale = Math.sqrt(16_000_000 / Math.max(1, cssW * cssH));
    const scale = Math.max(0.25, Math.min(idealScale, maxDimScale, maxAreaScale));

    const targetW = Math.max(1, Math.round(cssW * scale));
    const targetH = Math.max(1, Math.round(cssH * scale));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw directly in device pixels so every fill edge and hairline lands on whole pixels
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetW, targetH);

    const cellPx = CELL * scale;

    // Fill yarn color runs snapped to integer device pixels (zero sub-pixel seams or blur).
    // Marled & ombré CSS gradients are drawn per-cell using Canvas primitives because
    // ctx.fillStyle ignores CSS linear-gradient() strings.
    const effectCache = new Map();
    const getEffect = (raw) => {
      if (effectCache.has(raw)) return effectCache.get(raw);
      const parsed = parseYarnEffect(raw);
      effectCache.set(raw, parsed);
      return parsed;
    };

    for (let lr = 0; lr < rowLen; lr++) {
      const gr = view.startRow + lr;
      const row = rowsData[gr];
      if (!row) continue;
      const pick = pickIndices[gr];
      const weftFallback = weftColors[pick] || '#e8b4c8';
      const weftEffect = getEffect(weftFallback);
      const y0 = Math.round(lr * cellPx);
      const y1 = Math.round((lr + 1) * cellPx);
      const h = y1 - y0;
      if (h <= 0) continue;

      let runColor = null;
      let runStart = 0;
      const flushRun = (endLc) => {
        if (runColor === null) return;
        const x0 = Math.round(runStart * cellPx);
        const x1 = Math.round(endLc * cellPx);
        ctx.fillStyle = runColor;
        ctx.fillRect(x0, y0, x1 - x0, h);
        runColor = null;
      };

      for (let lc = 0; lc < colLen; lc++) {
        const gc = view.startCol + lc;
        const warpUp = row[gc];
        const end = endIndices[gc];
        const rawColor = warpUp ? (warpColors[end] || '#2d1f3d') : weftFallback;
        const effect = warpUp ? getEffect(rawColor) : weftEffect;

        if (effect.mode !== 'solid') {
          flushRun(lc);
          const x0 = Math.round(lc * cellPx);
          const x1 = Math.round((lc + 1) * cellPx);
          fillYarnEffectCell(ctx, x0, y0, x1 - x0, h, effect, rawColor);
          continue;
        }

        if (rawColor === runColor) continue;
        flushRun(lc);
        runColor = rawColor;
        runStart = lc;
      }
      flushRun(colLen);
    }

    // Sleek, low-contrast woven-float edges only when cells are large enough on screen (>= 7 CSS px)
    // Drawing only the top/left shared transition avoids stacking double black outlines.
    const onScreenCell = CELL * zoom;
    if (onScreenCell >= 7) {
      const alpha = onScreenCell >= 14 ? 0.14 : 0.08;
      ctx.fillStyle = `rgba(0,0,0,${alpha})`;
      for (let lr = 0; lr < rowLen; lr++) {
        const gr = view.startRow + lr;
        const row = rowsData[gr];
        if (!row) continue;
        const prevRow = gr > 0 ? rowsData[gr - 1] : null;
        const y0 = Math.round(lr * cellPx);
        const y1 = Math.round((lr + 1) * cellPx);
        const h = y1 - y0;

        for (let lc = 0; lc < colLen; lc++) {
          const gc = view.startCol + lc;
          const warpUp = row[gc];
          const x0 = Math.round(lc * cellPx);
          const x1 = Math.round((lc + 1) * cellPx);
          const w = x1 - x0;

          if (prevRow && prevRow[gc] !== warpUp) {
            ctx.fillRect(x0, y0, w, 1);
          }
          if (gc > 0 && row[gc - 1] !== warpUp) {
            ctx.fillRect(x0, y0, 1, h);
          }
        }
      }
    }
  }, [
    rowsData,
    endIndices,
    pickIndices,
    warpColors,
    weftColors,
    view.startRow,
    view.startCol,
    rowLen,
    colLen,
    rowCount,
    colCount,
    cssW,
    cssH,
    zoom,
  ]);

  if (rowCount === 0 || colCount === 0) return null;

  return (
    <div
      ref={containerRef}
      className="relative border border-border rounded-md overflow-hidden shrink-0"
      title={label}
      role="img"
      aria-label={`${label} (${colCount} ends by ${rowCount} picks)`}
      style={{ width: totalW, height: totalH }}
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
        }}
      />
    </div>
  );
});

function ShuttlePathSpacer({
  shuttlePaths = [],
  width,
  height,
  cornerClass,
  layerLabel,
}) {
  if (width <= 0 || height <= 0) return null;
  const showFull = width >= 68;
  const showPickAndArrow = width >= 38 && width < 68;
  const showArrowOnly = width >= 18 && width < 38;

  return (
    <div
      className={`flex flex-col overflow-hidden border border-dashed border-border/50 bg-muted/15 select-none ${cornerClass}`}
      style={{ width, height }}
      aria-label={`${layerLabel} shuttle travel`}
    >
      {shuttlePaths.map((step) => {
        const tip = `Pick ${step.pick + 1} (${step.layer}): ${step.route} (${step.arrow})`;
        return (
          <div
            key={`${step.layer}-${step.pick}`}
            title={tip}
            data-shuttle-pick={step.pick + 1}
            data-shuttle-route={step.route}
            data-shuttle-dir={step.direction}
            className="flex items-center justify-center px-1 font-mono text-[9px] font-semibold leading-none text-muted-foreground whitespace-nowrap border-b border-border/20 last:border-b-0"
            style={{ width, height: CELL }}
          >
            {showFull
              ? `P${step.pick + 1} ${step.arrow} ${step.shortRoute}`
              : showPickAndArrow
                ? `${step.pick + 1}${step.arrow}`
                : showArrowOnly
                  ? step.arrow
                  : null}
          </div>
        );
      })}
    </div>
  );
}

const DrawdownGrid = memo(function DrawdownGrid({
  threading,
  tieUp,
  treadling,
  warpColors,
  weftColors,
  warpEnds,
  weftPicks,
  shafts = 0,
  treadles = 0,
  sinkingShaft = false,
  countermarch = false,
  doubleWidth = false,
  treadleLayers = [],
  foldSide = 'left',
  tieUpStates = [],
  mirror = false,
  zoom = 1,
}) {
  const {
    rows: fullRows,
    endIndices: fullEnds,
    pickIndices: fullPicks,
    filtered,
    edges,
    top,
    bottom,
  } = useMemo(
    () =>
      computeDrawdownData({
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
        mirror,
      }),
    [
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
      mirror,
    ]
  );

  const slotWidth = warpEnds * CELL + 2;
  const topCols = top.endIndices.length;
  const topRows = top.pickIndices.length;
  const bottomCols = bottom.endIndices.length;
  const bottomRows = bottom.pickIndices.length;
  const hasTopBlock = topCols > 0 && topRows > 0;
  const hasBottomBlock = bottomCols > 0 && bottomRows > 0;
  const displayWidth = filtered ? Math.max(slotWidth, (bottomCols + topCols) * CELL) : slotWidth;
  const compactEdges = displayWidth < 130;
  const leftEdgeText = compactEdges && edges.leftLabel === 'Selvedge' ? 'Selv' : edges.leftLabel;
  const rightEdgeText = compactEdges && edges.rightLabel === 'Selvedge' ? 'Selv' : edges.rightLabel;

  return (
    <div
      className={`flex flex-col ${filtered ? 'items-end' : 'items-start'}`}
      style={{ minWidth: slotWidth }}
      data-fold-side={doubleWidth ? edges.foldSide : undefined}
      data-selvedge-side={doubleWidth ? edges.selvedgeSide : undefined}
    >
      <span
        className="flex flex-wrap items-center justify-center gap-1 text-center text-xs font-body font-semibold text-primary mb-1 uppercase tracking-wider leading-tight"
        style={{ width: displayWidth, maxWidth: displayWidth }}
      >
        <span>{doubleWidth ? 'Drawdown · Double Width' : 'Drawdown'}</span>
        {filtered && (
          <span className="whitespace-nowrap rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium leading-none normal-case tracking-normal text-primary tabular-nums">
            T {topCols}×{topRows} · B {bottomCols}×{bottomRows}
          </span>
        )}
      </span>

      {doubleWidth && (
        <div
          data-testid="double-width-edges"
          className="mb-1 flex items-center justify-between gap-1 text-[9px] font-body font-semibold uppercase tracking-wider select-none"
          style={{ width: displayWidth, maxWidth: displayWidth }}
        >
          <span
            data-edge="left"
            className={`rounded px-1.5 py-0.5 leading-none border ${
              edges.foldSide === 'left'
                ? 'border-primary/40 bg-primary/15 text-primary'
                : 'border-border bg-muted/50 text-muted-foreground'
            }`}
          >
            {leftEdgeText}
          </span>
          <span className="h-px flex-1 bg-border/60" aria-hidden="true" />
          <span
            data-edge="right"
            className={`rounded px-1.5 py-0.5 leading-none border ${
              edges.foldSide === 'right'
                ? 'border-primary/40 bg-primary/15 text-primary'
                : 'border-border bg-muted/50 text-muted-foreground'
            }`}
          >
            {rightEdgeText}
          </span>
        </div>
      )}

      {!filtered ? (
        <LayerCells
          rowsData={fullRows}
          endIndices={fullEnds}
          pickIndices={fullPicks}
          warpColors={warpColors}
          weftColors={weftColors}
          label="Drawdown"
          zoom={zoom}
        />
      ) : !hasTopBlock && !hasBottomBlock ? (
        <div
          className="flex items-center justify-center rounded-md border border-dashed border-border bg-muted/25 px-3 py-4 text-center font-body text-[11px] leading-snug text-muted-foreground"
          style={{ width: slotWidth, minHeight: Math.min(weftPicks * CELL, 144) }}
        >
          Tie shafts and treadling picks to preview Top (T) top-right and Bottom (B) bottom-left.
        </div>
      ) : (
        <div
          className="flex flex-col items-end"
          data-testid="split-drawdown"
          style={{ minWidth: (bottomCols + topCols) * CELL }}
        >
          {/* Top half: Top-Left shuttle spacer + Top Layer (T) in Top-Right */}
          {topRows > 0 && (
            <div className="flex items-stretch">
              {bottomCols > 0 && (
                <ShuttlePathSpacer
                  shuttlePaths={top.shuttlePaths}
                  width={bottomCols * CELL}
                  height={topRows * CELL}
                  cornerClass="rounded-tl-md"
                  layerLabel="Top (T)"
                />
              )}
              {hasTopBlock ? (
                <div data-layer-quadrant="top-right">
                  <LayerCells
                    rowsData={top.rows}
                    endIndices={top.endIndices}
                    pickIndices={top.pickIndices}
                    warpColors={warpColors}
                    weftColors={weftColors}
                    label="Top layer (T)"
                    zoom={zoom}
                  />
                </div>
              ) : (
                <div
                  className="flex items-center justify-center rounded-tr-md border border-dashed border-border/60 bg-muted/20 px-2 text-center font-body text-[10px] text-muted-foreground"
                  style={{ width: Math.max(topCols * CELL, 72), height: topRows * CELL }}
                >
                  No Top (T) ends
                </div>
              )}
            </div>
          )}

          {/* Bottom half: Bottom Layer (B) in Bottom-Left + Bottom-Right shuttle spacer */}
          {bottomRows > 0 && (
            <div className="flex items-stretch">
              {hasBottomBlock ? (
                <div data-layer-quadrant="bottom-left">
                  <LayerCells
                    rowsData={bottom.rows}
                    endIndices={bottom.endIndices}
                    pickIndices={bottom.pickIndices}
                    warpColors={warpColors}
                    weftColors={weftColors}
                    label="Bottom layer (B)"
                    zoom={zoom}
                  />
                </div>
              ) : (
                <div
                  className="flex items-center justify-center rounded-bl-md border border-dashed border-border/60 bg-muted/20 px-2 text-center font-body text-[10px] text-muted-foreground"
                  style={{ width: Math.max(bottomCols * CELL, 72), height: bottomRows * CELL }}
                >
                  No Bottom (B) ends
                </div>
              )}
              {topCols > 0 && (
                <ShuttlePathSpacer
                  shuttlePaths={bottom.shuttlePaths}
                  width={topCols * CELL}
                  height={bottomRows * CELL}
                  cornerClass="rounded-br-md"
                  layerLabel="Bottom (B)"
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default DrawdownGrid;
