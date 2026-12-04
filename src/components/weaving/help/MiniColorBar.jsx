import React from 'react';

/**
 * Small read-only version of the warp / weft colour bars.
 * `background` (not backgroundColor) so marled gradient yarns render too.
 */
export default function MiniColorBar({ colors, direction = 'horizontal', cell = 10, borderClass = 'border-border' }) {
  const horizontal = direction === 'horizontal';

  return (
    <div
      className={`rounded-md overflow-hidden border ${borderClass}`}
      style={{
        display: 'grid',
        gridTemplateColumns: horizontal ? `repeat(${colors.length}, ${cell}px)` : `${cell}px`,
        gridAutoRows: `${cell}px`,
        width: horizontal ? colors.length * cell : cell,
        height: horizontal ? cell : colors.length * cell,
      }}
    >
      {colors.map((color, i) => (
        <div key={i} style={{ width: cell, height: cell, background: color }} />
      ))}
    </div>
  );
}
