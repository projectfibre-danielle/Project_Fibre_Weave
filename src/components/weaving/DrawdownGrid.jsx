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
  tieUpStates = [],
  mirror = false,
}) {
  const { rows: fullRows, endIndices: fullEnds, pickIndices: fullPicks, filtered, top, bottom } = useMemo(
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

  return (
    <div
      className={`flex flex-col ${filtered ? 'items-end' : 'items-start'}`}
      style={{ minWidth: slotWidth }}
    >
      <span
        className="flex flex-wrap items-center justify-center gap-1 text-center text-xs font-body font-semibold text-primary mb-1 uppercase tracking-wider leading-tight"
        style={{ width: slotWidth, maxWidth: slotWidth }}
      >
        <span>{doubleWidth ? 'Drawdown · Double Width' : 'Drawdown'}</span>
        {filtered && (
          <span className="whitespace-nowrap rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium leading-none normal-case tracking-normal text-primary tabular-nums">
            T {topCols}×{topRows} · B {bottomCols}×{bottomRows}
          </span>
        )}
      </span>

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
          {/* Top half: empty Top-Left spacer + Top Layer (T) in Top-Right */}
          {topRows > 0 && (
            <div className="flex items-stretch">
              {bottomCols > 0 && (
                <div
                  className="flex items-center justify-center overflow-hidden rounded-tl-md border border-dashed border-border/50 bg-muted/15 px-1 text-center font-body text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/80 select-none"
                  style={{ width: bottomCols * CELL, height: topRows * CELL }}
                >
                  {bottomCols * CELL >= 64 && topRows * CELL >= 24 ? 'Top (T) →' : null}
                </div>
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

          {/* Bottom half: Bottom Layer (B) in Bottom-Left + empty Bottom-Right spacer */}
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
                <div
                  className="flex items-center justify-center overflow-hidden rounded-br-md border border-dashed border-border/50 bg-muted/15 px-1 text-center font-body text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/80 select-none"
                  style={{ width: topCols * CELL, height: bottomRows * CELL }}
                >
                  {topCols * CELL >= 64 && bottomRows * CELL >= 24 ? '← Bottom (B)' : null}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
