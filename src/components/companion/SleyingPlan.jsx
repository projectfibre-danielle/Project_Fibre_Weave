import React from 'react';
import { Input } from '@/components/ui/input';
import { sleyingPlan } from '@/lib/companionPlans';

export default function SleyingPlan({
  epi,
  reed,
  onReedChange,
  onReedCommit,
  reedLength = '',
  onReedLengthChange,
  onReedLengthCommit,
  plannedWidth,
  totalEnds,
  units = 'in',
}) {
  const isMetric = units === 'cm';
  const unitSingular = isMetric ? 'centimeter' : 'inch';
  const unitShort = isMetric ? 'cm' : 'in';
  const plan = sleyingPlan(epi, reed, { reedLength, plannedWidth, totalEnds, units });

  return (
    <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold text-foreground">Reed sleying plan</h2>
        <p className="text-xs text-muted-foreground">How many ends to pull through each dent, centered in your reed.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Ends per {unitSingular}
          </span>
          <span className="flex h-9 min-w-[5rem] items-center rounded-md border border-input px-3 text-sm tabular-nums text-foreground">
            {epi || '—'}
          </span>
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Reed dents per {unitSingular}
          </span>
          <Input
            type="number"
            min="1"
            inputMode="numeric"
            value={reed}
            onChange={(event) => onReedChange(event.target.value)}
            onBlur={onReedCommit}
            placeholder={isMetric ? '4' : '10'}
            className="h-9 w-24"
          />
        </label>
        {onReedLengthChange && (
          <label className="flex flex-col gap-1">
            <span className="font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Reed length ({unitShort})
            </span>
            <Input
              type="number"
              min="1"
              step="any"
              inputMode="decimal"
              value={reedLength}
              onChange={(event) => onReedLengthChange(event.target.value)}
              onBlur={onReedLengthCommit}
              placeholder={isMetric ? '25' : '10'}
              className="h-9 w-24"
            />
          </label>
        )}
      </div>

      <div className="mt-3 rounded-xl border border-border bg-muted/30 p-3 text-sm">
        {!epi ? (
          <p className="text-muted-foreground">
            Add ends per {unitSingular} in the draft's Project Notes to get a sleying plan.
          </p>
        ) : !plan ? (
          <p className="text-muted-foreground">Enter the dents per {unitSingular} of the reed you are using.</p>
        ) : plan.tooFine ? (
          <p className="text-muted-foreground">
            This reed is too fine for {epi} ends per {unitSingular}: you would need less than one end per dent. Use a
            coarser reed.
          </p>
        ) : (
          <div className="space-y-1 tabular-nums">
            <p className="font-heading text-base font-bold text-foreground">
              {plan.repeat.period === 1
                ? `${plan.base} end${plan.base === 1 ? '' : 's'} per dent`
                : `Sley ${plan.repeat.unit.join('-')} ends per dent`}
            </p>
            {plan.repeat.period > 1 && (
              <p className="text-xs text-muted-foreground">
                Pattern repeats every {plan.repeat.period} dents · {plan.repeat.count} times per {unitSingular}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Average {plan.perDent.toFixed(2)} ends per dent.
            </p>
            {plan.centering && (
              <div className="pt-1 text-xs text-muted-foreground space-y-0.5">
                <p>
                  Total reed dents: <strong className="text-foreground">{plan.centering.totalReedDents}</strong> dents
                  {plan.centering.usedDents !== null && (
                    <> · Sleyed width: <strong className="text-foreground">{plan.centering.usedDents}</strong> dents</>
                  )}
                </p>
                {plan.centering.reedTooShort ? (
                  <p className="font-semibold text-destructive">
                    Weaving width needs {plan.centering.usedDents} dents, which exceeds this {plan.centering.totalReedDents}-dent reed.
                  </p>
                ) : plan.centering.leftEmptyDents !== null ? (
                  <p>
                    Centered in reed: leave <strong className="text-foreground">{plan.centering.leftEmptyDents}</strong> empty dents on the left and <strong className="text-foreground">{plan.centering.rightEmptyDents}</strong> empty dents on the right ({plan.centering.unusedEachSide.toFixed(2)} {unitShort} each side).
                  </p>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
