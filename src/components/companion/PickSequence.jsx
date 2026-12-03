import React from 'react';

export default function PickSequence({ picks, current, onJump }) {
  if (!picks.length) {
    return (
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-foreground">Treadling sequence</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This draft has no treadling yet. Add it in the editor and save, then come back.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold text-foreground">Treadling sequence</h2>
        <p className="text-xs text-muted-foreground">
          Tap a pick to jump to it. The numbers are the treadles to press.
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {picks.map((treadles, index) => {
          const active = index === current;
          const done = index < current;
          const state = active
            ? 'border-primary bg-primary text-primary-foreground shadow-md'
            : done
              ? 'border-border bg-muted text-muted-foreground'
              : 'border-border bg-card text-foreground hover:border-primary/40';
          return (
            <button
              key={index}
              type="button"
              onClick={() => onJump(index)}
              title={`Pick ${index + 1}`}
              className={`flex h-10 w-10 flex-col items-center justify-center rounded-lg border font-body font-semibold tabular-nums transition-colors ${state}`}
            >
              <span className="text-[9px] font-normal opacity-70">{index + 1}</span>
              <span className="text-xs">{treadles.length ? treadles.join('+') : '·'}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
