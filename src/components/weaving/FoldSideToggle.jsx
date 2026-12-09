import React from 'react';

export default function FoldSideToggle({ foldSide = 'left', onChange }) {
  const normalized = foldSide === 'right' ? 'right' : 'left';
  const selvedge = normalized === 'left' ? 'Right' : 'Left';

  return (
    <div
      role="group"
      aria-label="Double width fold side"
      title={`Fold on ${normalized === 'left' ? 'Left' : 'Right'} · Selvedge automatically on ${selvedge}`}
      className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-card px-2 py-0.5 text-xs font-body"
    >
      <span className="font-medium text-muted-foreground pl-0.5">Fold:</span>
      <div className="inline-flex items-center rounded-full bg-muted/60 p-0.5">
        {['left', 'right'].map((side) => {
          const active = normalized === side;
          const label = side === 'left' ? 'Left' : 'Right';
          return (
            <button
              key={side}
              type="button"
              onClick={() => onChange?.(side)}
              aria-pressed={active}
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <span className="hidden sm:inline text-[10px] text-muted-foreground pr-0.5">
        Selvedge: {selvedge}
      </span>
    </div>
  );
}
