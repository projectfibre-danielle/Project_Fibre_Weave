import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function WarpEndPanel({
  endNumber,
  totalEnds,
  color,
  shaft,
  yarnName = '',
  setLabel = '',
  threadInSet = null,
  setLength = null,
  isNonRepeating = false,
  outerContext = '',
  draftEndNumber = null,
  isCompleted = false,
}) {
  const hasSetContext = Boolean(setLabel && threadInSet != null && setLength != null && totalEnds > 0);
  const contextLine = hasSetContext
    ? `${endNumber} of ${totalEnds} • ${setLabel} (Thread ${threadInSet} of ${setLength})`
    : totalEnds > 0
      ? `${endNumber} of ${totalEnds}`
      : '';

  return (
    <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-body text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Now Threading
        </p>

        {!isCompleted && hasSetContext && (
          <div className="flex flex-wrap items-center gap-1.5">
            {outerContext && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 font-body text-[11px] font-semibold text-accent-foreground tabular-nums">
                {outerContext}
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 font-body text-[11px] font-semibold tabular-nums ${
                isNonRepeating
                  ? 'bg-secondary text-secondary-foreground'
                  : 'bg-primary/10 text-primary'
              }`}
            >
              {setLabel} · Thread {threadInSet} of {setLength}
            </span>
          </div>
        )}
      </div>

      {isCompleted ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-primary/35 bg-primary/10 p-4 md:p-5">
          <CheckCircle2 className="h-7 w-7 shrink-0 text-primary" />
          <div>
            <p className="font-heading text-xl font-bold text-foreground">
              All {totalEnds} ends threaded
            </p>
            <p className="font-body text-xs text-muted-foreground tabular-nums">
              {totalEnds} of {totalEnds} ends complete — ready to sley and tie up, or restart threading below.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between rounded-xl border border-border bg-muted/30 p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  End
                </p>
                {draftEndNumber != null && draftEndNumber !== endNumber && (
                  <span className="font-body text-[11px] font-medium text-muted-foreground tabular-nums">
                    Draft end {draftEndNumber}
                  </span>
                )}
              </div>
              <p className="mt-2 font-heading text-4xl leading-none text-foreground tabular-nums sm:text-5xl">
                {endNumber}
                <span className="ml-2 font-body text-lg font-semibold text-muted-foreground">of {totalEnds}</span>
              </p>
              {contextLine && (
                <p className="mt-2.5 font-body text-xs font-semibold text-foreground/85 tabular-nums">
                  {contextLine}
                </p>
              )}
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
        </>
      )}
    </section>
  );
}

