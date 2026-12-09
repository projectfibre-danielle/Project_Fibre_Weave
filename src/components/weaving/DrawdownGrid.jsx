import React, { useMemo } from 'react';
import { computeDrawdownData } from '@/lib/drawdown';

const CELL = 18;

function LayerCells({
  rowsData,
  endIndices,
  pickIndices,
  warpColors,
  weftColors,
  label,
}) {
  const rowCount = pickIndices.length;
  const colCount = endIndices.length;
  if (rowCount === 0 || colCount === 0) return null;

  return (
    <div
      className="border border-border rounded-md overflow-hidden shrink-0"
      title={label}
      style={{ display: 'grid', gridTemplateColumns: `repeat(${colCount}, ${CELL}px)` }}
    >
      {rowsData.map((row, rowIdx) => {
        const pick = pickIndices[rowIdx];
        return row.map((warpUp, colIdx) => {
          const end = endIndices[colIdx];
          const color = warpUp
            ? (warpColors[end] || '#2d1f3d')
            : (weftColors[pick] || '#e8b4c8');
          const sameAbove = rowIdx > 0 && rowsData[rowIdx - 1][colIdx] === warpUp;
          const sameBelow = rowIdx < rowCount - 1 && rowsData[rowIdx + 1][colIdx] === warpUp;
          const sameLeft = colIdx > 0 && row[colIdx - 1] === warpUp;
          const sameRight = colIdx < colCount - 1 && row[colIdx + 1] === warpUp;
          const borderTop = sameAbove ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
          const borderBottom = sameBelow ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
          const borderLeft = sameLeft ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
          const borderRight = sameRight ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
          return (
            <div
              key={`${pick}-${end}`}
              style={{
                width: CELL,
                height: CELL,
                background: color,
                borderTop,
                borderBottom,
                borderLeft,
                borderRight,
              }}
            />
          );
        });
      })}
    </div>
  );
}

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

export default function DrawdownGrid({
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
}
