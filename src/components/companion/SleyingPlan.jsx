import React from 'react';
import { Input } from '@/components/ui/input';
import { sleyingPlan } from '@/lib/companionPlans';

export default function SleyingPlan({ epi, reed, onReedChange, onReedCommit }) {
  const plan = sleyingPlan(epi, reed);

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold text-foreground">Reed sleying plan</h2>
        <p className="text-xs text-muted-foreground">How many ends to pull through each dent of your reed.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Ends per inch
          </span>
          <span className="flex h-9 min-w-[5rem] items-center rounded-md border border-input px-3 text-sm tabular-nums text-foreground">
            {epi || '—'}
          </span>
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Reed dents per inch
          </span>
          <Input
            type="number"
            min="1"
            inputMode="numeric"
            value={reed}
            onChange={(event) => onReedChange(event.target.value)}
            onBlur={onReedCommit}
            placeholder="10"
            className="h-9 w-24"
          />
        </label>
      </div>

      <div className="mt-3 rounded-xl border border-border bg-muted/30 p-3 text-sm">
        {!epi ? (
          <p className="text-muted-foreground">
            Add ends per inch in the draft's Project Notes to get a sleying plan.
          </p>
        ) : !plan ? (
          <p className="text-muted-foreground">Enter the dents per inch of the reed you are using.</p>
        ) : plan.tooFine ? (
          <p className="text-muted-foreground">
            This reed is too fine for {epi} ends per inch: you would need less than one end per dent. Use a
            coarser reed.
          </p>
        ) : (
          <div className="space-y-1">
            <p className="font-heading text-base font-bold text-foreground">
              {plan.repeat.period === 1
                ? `${plan.base} end${plan.base === 1 ? '' : 's'} per dent`
                : `Sley ${plan.repeat.unit.join('-')} ends per dent`}
            </p>
            {plan.repeat.period > 1 && (
              <p className="text-xs text-muted-foreground">
                Pattern repeats every {plan.repeat.period} dents · {plan.repeat.count} times per inch
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Average {plan.perDent.toFixed(2)} ends per dent.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
