import React, { useMemo } from 'react';
import { computeDrawdownData } from '@/lib/drawdown';

const CELL = 18;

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
  alignWithLayerBar = false,
}) {
  const { rows: shownRows, endIndices, pickIndices, filtered } = useMemo(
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
  const cols = endIndices.length;
  const rows = pickIndices.length;

  return (
    <div
      className={`flex flex-col ${filtered ? 'items-end' : 'items-start'}`}
      style={{ minWidth: slotWidth }}
    >
      <span
        className={`flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-body font-semibold text-primary uppercase tracking-wider ${
          alignWithLayerBar ? 'mb-[28px]' : 'mb-1'
        }`}
        style={{ width: slotWidth }}
      >
        <span>{doubleWidth ? 'Drawdown · Top Layer (T)' : 'Drawdown'}</span>
        {filtered && cols > 0 && rows > 0 && (
          <span className="rounded-full bg-primary/10 px-1.5 py-0.2 text-[10px] font-medium normal-case tracking-normal text-primary tabular-nums">
            {cols}×{rows}
          </span>
        )}
      </span>

      {cols === 0 || rows === 0 ? (
        <div
          className="flex items-center justify-center rounded-md border border-dashed border-border bg-muted/25 px-3 py-4 text-center font-body text-[11px] leading-snug text-muted-foreground"
          style={{ width: slotWidth, minHeight: Math.min(weftPicks * CELL, 144) }}
        >
          Assign at least one Top (T) treadle with tied shafts and picks to preview the top layer.
        </div>
      ) : (
        <div
          className="border border-border rounded-md overflow-hidden"
          style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${CELL}px)` }}
        >
          {shownRows.map((row, rowIdx) => {
            const pick = pickIndices[rowIdx];
            return row.map((warpUp, colIdx) => {
              const end = endIndices[colIdx];
              const color = warpUp
                ? (warpColors[end] || '#2d1f3d')
                : (weftColors[pick] || '#e8b4c8');
              const sameAbove = rowIdx > 0 && shownRows[rowIdx - 1][colIdx] === warpUp;
              const sameBelow = rowIdx < rows - 1 && shownRows[rowIdx + 1][colIdx] === warpUp;
              const sameLeft = colIdx > 0 && row[colIdx - 1] === warpUp;
              const sameRight = colIdx < cols - 1 && row[colIdx + 1] === warpUp;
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
      )}
    </div>
  );
}
