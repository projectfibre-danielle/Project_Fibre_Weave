import React from 'react';

export default function WarpEndPanel({ endNumber, totalEnds, color, shaft, yarnName = '' }) {
  return (
    <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
      <p className="font-body text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Now Threading
      </p>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-border bg-muted/30 p-4 md:p-5">
          <p className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            End
          </p>
          <p className="mt-2 font-heading text-4xl leading-none text-foreground tabular-nums sm:text-5xl">
            {endNumber}
            <span className="ml-2 font-body text-lg font-semibold text-muted-foreground">of {totalEnds}</span>
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-primary/35 bg-primary/10 p-4 md:p-5">
          <p className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Shaft
          </p>
          {shaft ? (
            <p className="mt-2 font-heading text-4xl leading-none text-foreground tabular-nums sm:text-5xl">
              {shaft}
            </p>
          ) : (
            <p className="mt-2 font-body text-lg font-semibold leading-tight text-muted-foreground sm:text-xl">
              Not threaded
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-border bg-muted/30 px-3.5 py-2.5">
        <span
          className="h-7 w-7 shrink-0 rounded-md border border-border"
          style={{ background: color || '#2d1f3d' }}
        />
        <div className="min-w-0">
          <p className="font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Yarn
          </p>
          <p className="truncate font-body text-sm font-semibold text-foreground">{yarnName}</p>
        </div>
      </div>
    </section>
  );
}
