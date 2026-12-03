import React from 'react';

const CELL = 18;
const SUNK_COLOR = 'hsl(var(--tieup-sunk-fill))';

// A read-only draft grid, used for the images the companions show.
export default function StaticGrid({ rows, cols, data = [], getColor, triState = false }) {
  return (
    <div
      className="overflow-hidden rounded-md border border-border"
      style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${CELL}px)` }}
    >
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const value = triState ? (data[r]?.[c] || 0) : data[r]?.[c];
          const active = triState ? value > 0 : !!value;
          const background = !active
            ? 'transparent'
            : triState && value === 2
              ? SUNK_COLOR
              : getColor
                ? getColor(r, c)
                : 'hsl(var(--thread-fill))';
          return (
            <div
              key={`${r}-${c}`}
              style={{
                width: CELL,
                height: CELL,
                background,
                border: '0.5px solid hsl(var(--border) / 0.4)',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 9,
                fontWeight: 700,
                color: value === 1 ? 'hsl(var(--tieup-text))' : '#fff',
                lineHeight: 1,
              }}
            >
              {triState && value > 0 ? (value === 1 ? 'O' : 'X') : ''}
            </div>
          );
        })
      )}
    </div>
  );
}
