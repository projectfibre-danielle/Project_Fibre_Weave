import React from 'react';
import { colorRuns, detectRepeat, yarnNameFor } from '@/lib/companionPlans';

export default function WarpColorRuns({ colors, yarnDetails = [], threadingRepeats = '' }) {
  if (!colors.length) {
    return (
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-foreground">Warp color order</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This draft has no warp colors yet. Set them in the editor and save.
        </p>
      </section>
    );
  }

  const runs = colorRuns(colors);
  const repeat = detectRepeat(colors);

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold text-foreground">Warp color order</h2>
        <p className="text-xs text-muted-foreground">Wind the ends in this order, from the first end on.</p>
      </div>
      <div className="space-y-1.5">
        {runs.map((run, index) => (
          <div key={index} className="flex items-center gap-2">
            <span
              className="h-4 w-4 rounded border border-border"
              style={{ background: run.color }}
            />
            <span className="font-body text-sm font-semibold text-foreground">
              {yarnNameFor(yarnDetails, run.color)}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">× {run.count}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {threadingRepeats ? (
          <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground">
            Threading repeats · {String(threadingRepeats).replace(/x$/i, '')}x
          </span>
        ) : null}
        {repeat.count > 1 && (
          <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-body font-semibold text-secondary-foreground">
            Color order repeats every {repeat.period} ends · {repeat.count} times
          </span>
        )}
      </div>
    </section>
  );
}
