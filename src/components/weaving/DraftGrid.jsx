import React, { useCallback, useRef } from 'react';

const CELL = 18;
// A countermarch cell holds 0 (blank), 1 (lifted) or 2 (sunk).
const SUNK_COLOR = 'hsl(var(--tieup-sunk-fill))';

export default function DraftGrid({
  rows, cols, data, onToggle, getColor, label, className = '',
  eraserMode = false,
  triState = false,
  // copy/paste props
  selectMode = false,
  pasteMode = false,
  inert = false,
  selection = null,
  selectionAxis = null,
  onSelectStart,
  onSelectMove,
  onSelectEnd,
  onPasteClick,
}) {
  const containerRef = useRef(null);
  const selecting = useRef(false);
  const dragging = useRef(false);
  const dragValue = useRef(null);
  const lastCell = useRef(null);

  const cellAt = useCallback((clientX, clientY) => {
    // Hit the actual rendered tile, so zoom, scrolling and borders cannot offset it.
    const tile = document.elementFromPoint(clientX, clientY)?.closest('[data-grid-row][data-grid-col]');
    if (!tile || tile.parentElement !== containerRef.current) return null;
    return { r: Number(tile.dataset.gridRow), c: Number(tile.dataset.gridCol) };
  }, []);

  // One unified pointer path for mouse, touch and stylus — a single tap always
  // toggles exactly once (no duplicate mouse + touch events cancelling out).
  const handlePointerDown = (e) => {
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    // A pattern armed for another grid: taps here are ignored instead of drawing.
    if (inert) return;
    if (selectMode) {
      e.preventDefault();
      selecting.current = true;
      // Capture the pointer so a drag released outside the grid still finishes
      // the selection and the Copy button appears.
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onSelectStart?.(cell.r, cell.c);
      return;
    }
    if (pasteMode) {
      e.preventDefault();
      onPasteClick?.(cell.r, cell.c);
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragging.current = true;
    // Countermarch cells cycle blank → lifted → sunk → blank on each tap.
    dragValue.current = triState
      ? (eraserMode ? 0 : ((data[cell.r]?.[cell.c] || 0) + 1) % 3)
      : (eraserMode ? false : !data[cell.r]?.[cell.c]);
    lastCell.current = cell;
    onToggle(cell.r, cell.c, dragValue.current);
  };

  const handlePointerMove = (e) => {
    const cell = cellAt(e.clientX, e.clientY);
    if (selecting.current) {
      if (cell) onSelectMove?.(cell.r, cell.c);
      return;
    }
    if (!dragging.current || !cell) return;
    const last = lastCell.current;
    if (last && last.r === cell.r && last.c === cell.c) return;
    lastCell.current = cell;
    onToggle(cell.r, cell.c, dragValue.current);
  };

  const handlePointerUp = (e) => {
    if (selecting.current) {
      // Include the release tile even when the last move event was coalesced.
      const cell = e.type === 'pointerup' ? cellAt(e.clientX, e.clientY) : null;
      if (cell) onSelectMove?.(cell.r, cell.c);
      onSelectEnd?.();
    }
    selecting.current = false;
    dragging.current = false;
    dragValue.current = null;
    lastCell.current = null;
  };

  const isInSelection = (r, c) => {
    if (!selection) return false;
    const rMin = Math.min(selection.r1, selection.r2);
    const rMax = Math.max(selection.r1, selection.r2);
    const cMin = Math.min(selection.c1, selection.c2);
    const cMax = Math.max(selection.c1, selection.c2);
    if (selectionAxis === 'column') return c >= cMin && c <= cMax;
    if (selectionAxis === 'row') return r >= rMin && r <= rMax;
    return r >= rMin && r <= rMax && c >= cMin && c <= cMax;
  };

  return (
    <div className={`flex flex-col items-start ${className}`}>
      {label && (
        <span
          className="flex justify-center whitespace-nowrap text-xs font-body font-semibold text-primary mb-1 uppercase tracking-wider"
          style={{ width: cols * CELL + 2 }}
        >
          {label}
        </span>
      )}
      <div
        ref={containerRef}
        className="border border-border rounded-md overflow-hidden select-none"
        style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${CELL}px)`, touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
      >
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const value = triState ? (data[r]?.[c] || 0) : data[r]?.[c];
            const active = triState ? value > 0 : !!value;
            const bg = !active
              ? 'transparent'
              : triState && value === 2
                ? SUNK_COLOR
                : getColor
                  ? getColor(r, c)
                  : 'hsl(var(--thread-fill))';
            const inSel = isInSelection(r, c);

            let cursor = 'pointer';
            if (eraserMode) cursor = 'cell';
            if (selectMode) cursor = 'crosshair';
            if (pasteMode) cursor = 'copy';
            if (inert) cursor = 'default';

            return (
              <div
                key={`${r}-${c}`}
                data-grid-row={r}
                data-grid-col={c}
                className="border-[0.5px] border-border/40 transition-colors duration-75"
                style={{
                  width: CELL,
                  height: CELL,
                  backgroundColor: inSel ? 'hsl(var(--primary) / 0.35)' : bg,
                  outline: inSel ? '1px solid hsl(var(--primary))' : undefined,
                  cursor,
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {triState && value > 0 && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      lineHeight: 1,
                      color: value === 1 ? 'hsl(var(--tieup-text))' : '#fff',
                      pointerEvents: 'none',
                    }}
                  >
                    {value === 1 ? 'O' : 'X'}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
