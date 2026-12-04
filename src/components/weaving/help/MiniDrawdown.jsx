import React from 'react';

/**
 * Small read-only drawdown: warp colour where the warp is up, weft colour where
 * the weft shows. Mirrors the editor's DrawdownGrid colour mapping.
 */
export default function MiniDrawdown({ data, warpColors, weftColors, cell = 10, borderClass = 'border-border' }) {
  const cols = data[0]?.length || 0;

  return (
    <div
      className={`rounded-md overflow-hidden border ${borderClass}`}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
        gridAutoRows: `${cell}px`,
        width: cols * cell,
      }}
    >
      {data.map((row, pick) =>
        row.map((warpUp, end) => (
          <div
            key={`${pick}-${end}`}
            style={{
              width: cell,
              height: cell,
              background: warpUp ? warpColors[end] : weftColors[pick],
            }}
          />
        ))
      )}
    </div>
  );
}
