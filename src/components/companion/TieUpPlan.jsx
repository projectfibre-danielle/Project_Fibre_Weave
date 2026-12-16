import React from 'react';
import { shaftsForTreadle } from '@/lib/companionPlans';

export default function TieUpPlan({
  shafts,
  treadles,
  tieUp,
  tieUpStates,
  countermarch,
  sinkingShaft,
  activeTreadles = [],
}) {
  const rows = Array.from({ length: treadles || 0 }, (_, index) =>
    shaftsForTreadle({
      tieUp,
      tieUpStates,
      treadle: index + 1,
      shafts,
      countermarch,
      sinkingShaft,
    })
  );

  return (
    <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold text-foreground">Tie-up plan</h2>
        <p className="text-xs text-muted-foreground">
          {countermarch
            ? 'Countermarch loom: every shaft is tied, lifted or sunk.'
            : sinkingShaft
              ? 'Sinking shaft loom: the shafts left untied are the ones that lift.'
              : 'The shafts each treadle lifts.'}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((row, index) => {
          const treadle = index + 1;
          const active = activeTreadles.includes(treadle);
          const showSunk = countermarch || sinkingShaft;
          return (
            <div
              key={treadle}
              className={`manila-folder-compact rounded-xl border p-3.5 ${
                active ? 'border-primary/50 bg-primary/10' : 'border-border bg-muted/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-base font-bold text-foreground">Treadle {treadle}</span>
                {active && (
                  <span className="font-body text-[11px] font-bold uppercase tracking-wider text-primary">
                    Active
                  </span>
                )}
              </div>

              <div className="mt-2.5 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2">
                  <span className="font-body text-xs font-bold uppercase tracking-wider text-primary">
                    {countermarch ? 'Lifts (O)' : 'Lifts'}
                  </span>
                  <span className="font-heading text-lg sm:text-xl font-bold leading-tight text-foreground tabular-nums">
                    {row.lifted.length ? `Shafts ${row.lifted.join(', ')}` : 'None'}
                  </span>
                </div>

                {showSunk && (
                  <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border bg-card/85 px-3 py-2">
                    <span className="font-body text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {countermarch ? 'Sinks (X)' : 'Sinks'}
                    </span>
                    <span className="font-heading text-lg sm:text-xl font-bold leading-tight text-foreground tabular-nums">
                      {row.sunk.length ? `Shafts ${row.sunk.join(', ')}` : 'None'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
