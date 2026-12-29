import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { shaftsForTreadle } from '@/lib/companionPlans';
import CompanionSection from '@/components/companion/CompanionSection';

export default function PickPanel({
  pickNumber,
  totalPicks,
  treadles,
  shafts,
  tieUp,
  tieUpStates,
  countermarch,
  sinkingShaft,
  lastPick,
  color,
  yarnName = '',
  shuttleStep = null,
  edges = null,
  setLabel = '',
  pickInSet = null,
  setLength = null,
  isNonRepeating = false,
  outerContext = '',
  draftPickNumber = null,
  isCompleted = false,
  isTryMode = false,
  collapsed = false,
  onToggleCollapse,
}) {
  const hasSetContext = Boolean(setLabel && pickInSet != null && setLength != null && totalPicks > 0);
  const contextLine = hasSetContext
    ? `Pick ${pickNumber} of ${totalPicks} • ${setLabel} (Pick ${pickInSet} of ${setLength})`
    : totalPicks > 0
      ? `Pick ${pickNumber} of ${totalPicks}`
      : '';
  const inSetTreadleLabel = hasSetContext && treadles.length
    ? `Treadle ${treadles.join('+')} • Pick ${pickInSet} of ${setLength}`
    : '';

  const headerBadges = !isCompleted && hasSetContext ? (
    <>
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
        {setLabel} · Pick {pickInSet} of {setLength}
      </span>
    </>
  ) : null;

  return (
    <CompanionSection
      title="Now weaving"
      titleClassName="font-body text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
      collapsedSummary={
        isCompleted
          ? `All ${totalPicks} picks woven`
          : `Pick ${pickNumber} of ${totalPicks}${treadles.length ? ` · Treadle ${treadles.join('+')}` : ''}`
      }
      headerExtra={headerBadges}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      bodyId="wc-now-weaving-body"
      className="md:p-6"
    >
      {isCompleted ? (
        <div className="flex items-center gap-3 rounded-xl border border-primary/35 bg-primary/10 p-4 md:p-5">
          <CheckCircle2 className="h-7 w-7 shrink-0 text-primary" />
          <div>
            <p className="font-heading text-xl font-bold text-foreground">
              All {totalPicks} picks woven
            </p>
            <p className="font-body text-xs text-muted-foreground tabular-nums">
              {isTryMode
                ? `${totalPicks} of ${totalPicks} picks complete — sign in to save completed projects, or restart weaving.`
                : `${totalPicks} of ${totalPicks} picks complete — mark Weave Complete below to record finishing notes, or restart weaving.`}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-baseline gap-2">
                <p className="font-heading text-4xl leading-none text-foreground tabular-nums">
                  Pick {pickNumber}
                  <span className="ml-2 font-body text-lg font-semibold text-muted-foreground">of {totalPicks}</span>
                </p>
                {draftPickNumber != null && draftPickNumber !== pickNumber && (
                  <span className="font-body text-[11px] font-medium text-muted-foreground tabular-nums">
                    Draft pick {draftPickNumber}
                  </span>
                )}
              </div>
              {contextLine && (
                <p className="mt-2 font-body text-xs font-semibold text-foreground/85 tabular-nums">
                  {contextLine}
                </p>
              )}
              {inSetTreadleLabel && (
                <p className="mt-1 font-body text-xs font-semibold text-primary tabular-nums">
                  {inSetTreadleLabel}
                </p>
              )}
              {shuttleStep && edges && (
                <p className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-body font-semibold text-primary">
                  <span>{shuttleStep.layer === 'T' ? 'Top (T)' : shuttleStep.layer === 'B' ? 'Bottom (B)' : 'Top + Bottom'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{shuttleStep.arrow} {shuttleStep.route}</span>
                  <span className="text-[10px] font-normal text-muted-foreground">
                    (Fold: {edges.foldSide === 'left' ? 'Left' : 'Right'})
                  </span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2">
              <span
                className="h-7 w-7 rounded-md border border-border"
                style={{ background: color || '#e8b4c8' }}
              />
              <div>
                <p className="font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Weft
                </p>
                <p className="font-body text-sm font-semibold text-foreground">{yarnName}</p>
              </div>
            </div>
            {lastPick && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-body font-semibold text-accent-foreground">
                <CheckCircle2 className="h-3.5 w-3.5" /> Last pick
              </span>
            )}
          </div>

          <div className="mt-4">
            {treadles.length === 0 ? (
              <p className="text-sm text-muted-foreground">No treadle is set for this pick in the draft.</p>
            ) : (
              <div className="space-y-2">
                {treadles.map((treadle) => {
                  const { lifted, sunk } = shaftsForTreadle({
                    tieUp,
                    tieUpStates,
                    treadle,
                    shafts,
                    countermarch,
                    sinkingShaft,
                  });
                  return (
                    <div key={treadle} className="manila-folder-compact rounded-xl border border-border bg-muted/30 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-primary px-3 py-1 font-body text-sm font-semibold text-primary-foreground">
                            Treadle {treadle}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {lifted.length
                              ? `Lifts shaft${lifted.length === 1 ? '' : 's'} ${lifted.join(', ')}`
                              : 'Lifts no shafts'}
                          </span>
                        </div>
                        {hasSetContext && (
                          <span className="font-body text-[11px] font-semibold text-muted-foreground tabular-nums">
                            Pick {pickInSet} of {setLength}
                          </span>
                        )}
                      </div>
                      {lifted.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {lifted.map((shaft) => (
                            <span
                              key={shaft}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-primary/40 bg-primary/15 font-body text-xs font-semibold tabular-nums text-foreground"
                            >
                              {shaft}
                            </span>
                          ))}
                        </div>
                      )}
                      {countermarch && sunk.length > 0 && (
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          Sinks shaft{sunk.length === 1 ? '' : 's'} {sunk.join(', ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </CompanionSection>
  );
}
