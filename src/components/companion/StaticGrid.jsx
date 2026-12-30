import React from 'react';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

const CELL = 18;
const SUNK_COLOR = 'hsl(var(--tieup-sunk-fill))';

// A read-only draft grid, used for the images the companions show.
export default function StaticGrid({
  rows,
  cols,
  data = [],
  getColor,
  triState = false,
  cellDisplayMode = 'box',
  getCellText = null,
}) {
  const displayMode = normalizeCellDisplayMode(cellDisplayMode);

  return (
    <div
      className="overflow-hidden rounded-md border border-border"
      style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${CELL}px)` }}
    >
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const value = triState ? (data[r]?.[c] || 0) : data[r]?.[c];
          const active = triState ? value > 0 : !!value;
          const isCountermarchSunk = triState && value === 2;
          const fillColor = isCountermarchSunk
            ? SUNK_COLOR
            : getColor
              ? getColor(r, c)
              : 'hsl(var(--thread-fill))';
          const useSolid = displayMode === 'box' || isCountermarchSunk;

          let symbol = '';
          if (active) {
            if (triState) {
              if (value === 2) symbol = 'X';
              else if (displayMode === 'box') symbol = 'O';
              else if (displayMode === 'x') symbol = 'x';
              else symbol = getCellText ? String(getCellText(r, c) ?? '') : 'O';
            } else if (displayMode === 'x') {
              symbol = 'x';
            } else if (displayMode === 'number') {
              symbol = getCellText ? String(getCellText(r, c) ?? '') : '';
            }
          }

          const fontSize =
            symbol === 'x'
              ? 11
              : symbol.length >= 2
                ? 8.5
                : 9.5;

          return (
            <div
              key={`${r}-${c}`}
              className="relative"
              style={{
                width: CELL,
                height: CELL,
                background: active && useSolid ? fillColor : 'transparent',
                border: '0.5px solid hsl(var(--border) / 0.4)',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize,
                fontWeight: 700,
                color: isCountermarchSunk
                  ? '#fff'
                  : triState && displayMode === 'box'
                    ? 'hsl(var(--tieup-text))'
                    : 'hsl(var(--foreground))',
                lineHeight: 1,
              }}
            >
              {active && !useSolid && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-15"
                  style={{ background: fillColor }}
                />
              )}
              {symbol && <span className="relative z-10">{symbol}</span>}
            </div>
          );
        })
      )}
    </div>
  );
}
