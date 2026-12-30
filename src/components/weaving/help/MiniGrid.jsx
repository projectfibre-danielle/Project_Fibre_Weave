import React from 'react';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

/**
 * A tiny read-only version of the editor's grids, used by the help figures.
 */
export default function MiniGrid({
  data,
  onColor,
  offColor = 'transparent',
  cell = 10,
  selection = null,
  borderClass = 'border-border',
  cellDisplayMode = 'box',
  getCellText = null,
  paper = false,
}) {
  const cols = data[0]?.length || 0;
  const rows = data.length;
  const displayMode = normalizeCellDisplayMode(cellDisplayMode);

  const box = selection
    ? {
        top: Math.min(selection.r0, selection.r1) * cell,
        left: Math.min(selection.c0, selection.c1) * cell,
        height: (Math.abs(selection.r1 - selection.r0) + 1) * cell,
        width: (Math.abs(selection.c1 - selection.c0) + 1) * cell,
      }
    : null;

  return (
    <div
      className={`relative rounded-md overflow-hidden border ${borderClass}`}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
        gridAutoRows: `${cell}px`,
        width: cols * cell,
        height: rows * cell,
      }}
    >
      {data.map((row, r) =>
        row.map((on, c) => {
          const isBox = displayMode === 'box';
          const symbol = !on
            ? ''
            : displayMode === 'x'
              ? 'x'
              : displayMode === 'number' && getCellText
                ? String(getCellText(r, c) ?? '')
                : '';
          const fontSize = Math.max(6, Math.round(cell * (symbol === 'x' ? 0.72 : 0.65)));
          return (
            <div
              key={`${r}-${c}`}
              className="relative flex items-center justify-center font-mono font-bold leading-none"
              style={{
                width: cell,
                height: cell,
                background: on && isBox ? onColor : offColor,
                fontSize,
                color: paper ? '#2d1f3d' : 'hsl(var(--foreground))',
              }}
            >
              {on && !isBox && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{ background: onColor }}
                />
              )}
              {symbol && <span className="relative z-10">{symbol}</span>}
            </div>
          );
        })
      )}
      {box && (
        <div
          className="absolute rounded-sm border-2 border-dashed border-primary bg-primary/20"
          style={box}
        />
      )}
    </div>
  );
}
