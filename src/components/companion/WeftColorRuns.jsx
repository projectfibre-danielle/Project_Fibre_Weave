import React from 'react';
import { colorRuns, yarnNameFor } from '@/lib/companionPlans';

// The weft as it sits in the draft, with any bracketed repeats marked beside it.
export default function WeftColorRuns({
  colors = [],
  yarnDetails = [],
  brackets = [],
  repeats = null,
  repeatsLabel = '',
  totalPicks = null,
}) {
  if (!colors.length) {
    return (
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-foreground">Weft colors</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This draft has no weft colors yet. Set them in the editor and save.
        </p>
      </section>
    );
  }

  const runs = colorRuns(colors);
  const displayRepeat = repeatsLabel || (repeats ? `${repeats}x` : '');

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold text-foreground">Weft colors</h2>
        <p className="text-xs text-muted-foreground">Weave the picks in this order, from the first pick on.</p>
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

      {brackets.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {brackets.map((bracket, index) => (
            <span
              key={index}
              className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold tabular-nums text-accent-foreground"
            >
              Picks {bracket.start + 1}–{bracket.end + 1} · {`${bracket.count}x`}
            </span>
          ))}
        </div>
      )}

      {displayRepeat ? (
        <p className="mt-3 rounded-lg bg-accent px-3 py-2 text-xs font-body font-semibold text-accent-foreground tabular-nums">
          Weave the treadling {displayRepeat}{displayRepeat.endsWith('x') ? '' : 'x'}
          {totalPicks ? ` (${totalPicks.toLocaleString()} total picks)` : ''} to reach the length needed.
        </p>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Add PPI and the length needed in Project Notes to see how many treadling repeats to weave.
        </p>
      )}
    </section>
  );
}
