import React, { useRef, useState } from 'react';
import EndColorPicker from '@/components/weaving/EndColorPicker';

const CELL = 18;

export default function ColorBar({
  colors,
  direction = 'horizontal',
  label,
  mode = 'paint',
  onPaintRange,
  onColorChange,
}) {
  const isHorizontal = direction === 'horizontal';
  const stripRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const canPaint = mode === 'paint' && !!onPaintRange;

  // The draft can be zoomed, so read the real cell size from the rendered strip
  const indexAt = (e, clamp = false) => {
    if (!stripRef.current || colors.length === 0) return null;
    const rect = stripRef.current.getBoundingClientRect();
    const span = colors.length * CELL;
    if (!span) return null;
    const size = (isHorizontal ? rect.width : rect.height) / colors.length;
    const pos = isHorizontal ? e.clientX - rect.left : e.clientY - rect.top;
    const raw = Math.floor(pos / size);
    if (raw < 0) return clamp ? 0 : null;
    if (raw >= colors.length) return clamp ? colors.length - 1 : null;
    return raw;
  };

  const handleDown = (e) => {
    if (!canPaint) return;
    const i = indexAt(e);
    if (i === null) return;
    stripRef.current?.setPointerCapture?.(e.pointerId);
    setDrag({ a: i, b: i });
  };

  const handleMove = (e) => {
    if (!drag) return;
    // Clamp past either end so dragging off the strip still reaches the last end/pick
    const i = indexAt(e, true);
    if (i !== null) setDrag((d) => (d && d.b !== i ? { ...d, b: i } : d));
  };

  const handleUp = () => {
    if (!drag) return;
    const from = Math.min(drag.a, drag.b);
    const to = Math.max(drag.a, drag.b);
    setDrag(null);
    onPaintRange?.(from, to);
  };

  const lo = drag ? Math.min(drag.a, drag.b) : -1;
  const hi = drag ? Math.max(drag.a, drag.b) : -1;

  const renderCell = (color, i) => {
    const hasDivider = i < colors.length - 1;
    const dividerClass = hasDivider
      ? isHorizontal
        ? 'border-r-[1.5px] border-r-black/55 shadow-[inset_-1px_0_0_rgba(255,255,255,0.6)]'
        : 'border-b-[1.5px] border-b-black/55 shadow-[inset_0_-1px_0_rgba(255,255,255,0.6)]'
      : '';
    return (
      <div
        className={`${dividerClass} transition-all ${
          canPaint ? 'cursor-crosshair' : 'cursor-pointer'
        } ${i >= lo && i <= hi ? 'ring-2 ring-primary z-10' : ''}`}
        style={{ width: CELL, height: CELL, background: color }}
        title={`${label || ''} ${i + 1}`}
      />
    );
  };

  return (
    <div className="flex flex-col items-start">
      {label && (
        // A vertical bar's label is sized like a grid label so its first color lines up with the first row
        <span
          className={`flex justify-center whitespace-nowrap font-body font-semibold uppercase tracking-wider ${
            isHorizontal
              ? 'text-[10px] text-muted-foreground mb-0.5'
              : 'text-xs text-primary mb-1'
          }`}
          style={{ width: (isHorizontal ? colors.length * CELL : CELL) + 2 }}
        >
          {label}
        </span>
      )}
      <div
        ref={stripRef}
        className="border border-border rounded-md overflow-hidden select-none"
        style={{
          display: 'grid',
          gridTemplateColumns: isHorizontal ? `repeat(${colors.length}, ${CELL}px)` : `${CELL}px`,
          gridTemplateRows: isHorizontal ? `${CELL}px` : `repeat(${colors.length}, ${CELL}px)`,
          touchAction: canPaint ? 'none' : undefined,
        }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        {colors.map((color, i) =>
          canPaint ? (
            <React.Fragment key={i}>{renderCell(color, i)}</React.Fragment>
          ) : (
            <EndColorPicker key={i} color={color} onChange={(c) => onColorChange?.(i, c)}>
              {renderCell(color, i)}
            </EndColorPicker>
          )
        )}
      </div>
    </div>
  );
}
