import React from 'react';

export default function WarpEndPanel({ endNumber, totalEnds, color, shaft, yarnName = '' }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
      <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Now warping
      </p>
      <p className="font-heading text-4xl font-bold leading-none text-foreground">
        End {endNumber}
        <span className="ml-2 text-lg font-semibold text-muted-foreground">of {totalEnds}</span>
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2">
          <span
            className="h-7 w-7 rounded-md border border-border"
            style={{ background: color || '#2d1f3d' }}
          />
          <div>
            <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Yarn
            </p>
            <p className="font-heading text-sm font-semibold text-foreground">{yarnName}</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-muted/30 px-3 py-2">
          <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Thread into
          </p>
          <p className="font-heading text-sm font-semibold text-foreground">
            {shaft ? `Shaft ${shaft}` : 'Not threaded'}
          </p>
        </div>
      </div>
    </section>
  );
}
