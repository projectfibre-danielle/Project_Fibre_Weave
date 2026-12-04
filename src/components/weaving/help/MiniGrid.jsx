import React from 'react';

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
}) {
  const cols = data[0]?.length || 0;
  const rows = data.length;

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
        row.map((on, c) => (
          <div
            key={`${r}-${c}`}
            style={{ width: cell, height: cell, background: on ? onColor : offColor }}
          />
        ))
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
