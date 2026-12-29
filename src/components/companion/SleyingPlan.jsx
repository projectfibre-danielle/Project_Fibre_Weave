import React from 'react';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { sleyingPlan } from '@/lib/companionPlans';
import CompanionSection from '@/components/companion/CompanionSection';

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
  preferTotalEnds = false,
  units = 'in',
  doubleWidth = false,
  onDoubleWidthChange,
  collapsed = false,
  onToggleCollapse,
}) {
  const isMetric = units === 'cm';
  const unitSingular = isMetric ? 'centimeter' : 'inch';
  const unitShort = isMetric ? 'cm' : 'in';
  const isDouble = Boolean(doubleWidth);
  const plan = sleyingPlan(epi, reed, {
    reedLength,
    plannedWidth,
    totalEnds,
    preferTotalEnds,
    units,
    doubleWidth: isDouble,
  });

  const doubleWidthCheckbox = onDoubleWidthChange ? (
    <label
      htmlFor="companion-double-width"
      className="flex cursor-pointer items-start gap-2 font-body text-xs text-foreground"
    >
      <Checkbox
        id="companion-double-width"
        checked={isDouble}
        onCheckedChange={(checked) => onDoubleWidthChange(Boolean(checked))}
        className="mt-0.5"
      />
      <span>
        Yes — weave double width (sley both top &amp; bottom layers in the same dents)
      </span>
    </label>
  ) : null;

  const summaryParts = [];
  if (epi) summaryParts.push(`${epi} ends/${unitShort}`);
  if (reed) summaryParts.push(`${reed}-dent reed`);
  if (isDouble) summaryParts.push('Double width');

  return (
    <CompanionSection
      title="Reed sleying plan"
      subtitle="How many ends to pull through each dent, centered in your reed."
      collapsedSummary={summaryParts.length ? summaryParts.join(' · ') : null}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      bodyId="wc-sleying-body"
    >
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
          <div className="space-y-2">
            <p className="text-muted-foreground">
              This reed is too fine for {epi} ends per {unitSingular}: you would need less than one end per dent. Use a
              coarser reed.
            </p>
            {isDouble && doubleWidthCheckbox && (
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5">
                {doubleWidthCheckbox}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1.5 tabular-nums">
            {plan.doubleWidth && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-primary/15 px-2 py-0.5 font-body text-[11px] font-semibold text-primary">
                  Double-Width Sleying (Top + Bottom Layers)
                </span>
                {plan.centering && Number.isFinite(plan.centering.widthInUnits) && Number.isFinite(plan.centering.fullWidthInUnits) && (
                  <span className="text-xs text-muted-foreground">
                    On-loom width: <strong className="text-foreground">{Number(plan.centering.widthInUnits.toFixed(2))} {unitShort}</strong> ({Number(plan.centering.fullWidthInUnits.toFixed(2))} {unitShort} ÷ 2)
                  </span>
                )}
              </div>
            )}
            <p className="font-heading text-base font-bold text-foreground">
              {plan.repeat.period === 1
                ? `${plan.base} end${plan.base === 1 ? '' : 's'} per dent`
                : `Sley ${plan.repeat.unit.join('-')} ends per dent`}
            </p>
            {plan.doubleWidth && (
              <p className="text-xs text-muted-foreground">
                Doubled ends per dent account for both top &amp; bottom layers; total warp ends and winding counts still use your full unfolded width.
              </p>
            )}
            {plan.doubleWidth && plan.layerCounts && (
              <p className="text-xs text-muted-foreground">
                Layer counts: <strong className="text-foreground">{plan.layerCounts.topLayerEnds}</strong> top · <strong className="text-foreground">{plan.layerCounts.bottomLayerEnds}</strong> bottom ({plan.layerCounts.totalEnds} total ends)
              </p>
            )}
            {plan.repeat.period > 1 && (
              <p className="text-xs text-muted-foreground">
                Pattern repeats every {plan.repeat.period} dents · {plan.repeat.count} times per {unitSingular}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Average {Number.isFinite(plan.perDent) ? plan.perDent.toFixed(2) : '0.00'} ends per dent.
            </p>
            {plan.centering && (
              <div className="pt-1 text-xs text-muted-foreground space-y-1.5">
                <p>
                  Total reed dents: <strong className="text-foreground">{plan.centering.totalReedDents}</strong> dents
                  {Number.isFinite(plan.centering.usedDents) && (
                    <> · Sleyed width: <strong className="text-foreground">{plan.centering.usedDents}</strong> dents</>
                  )}
                </p>
                {plan.centering.reedTooShort ? (
                  <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-2.5 space-y-2 text-foreground">
                    <p className="font-semibold text-destructive">
                      {isDouble
                        ? `Even at half width (${Number.isFinite(plan.centering.widthInUnits) ? Number(plan.centering.widthInUnits.toFixed(2)) : '—'} ${unitShort}), double-width weaving needs ${plan.centering.usedDents} dents, which exceeds this ${plan.centering.totalReedDents}-dent reed (${plan.centering.reedLength} ${unitShort}).`
                        : `Weaving width needs ${plan.centering.usedDents} dents (${Number.isFinite(plan.centering.widthInUnits) ? Number(plan.centering.widthInUnits.toFixed(2)) : '—'} ${unitShort}), which exceeds this ${plan.centering.totalReedDents}-dent reed (${plan.centering.reedLength} ${unitShort}).`}
                    </p>
                    {doubleWidthCheckbox && (
                      <div className="space-y-1.5 border-t border-destructive/20 pt-2">
                        <p className="font-body text-xs font-medium text-foreground">
                          Are you planning to weave a double-width project (two layers with one folded side)?
                        </p>
                        {doubleWidthCheckbox}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {plan.centering.leftEmptyDents != null && Number.isFinite(plan.centering.unusedEachSide) && (
                      <p>
                        Centered in reed: leave <strong className="text-foreground">{plan.centering.leftEmptyDents}</strong> empty dents on the left and <strong className="text-foreground">{plan.centering.rightEmptyDents}</strong> empty dents on the right ({plan.centering.unusedEachSide.toFixed(2)} {unitShort} each side).
                      </p>
                    )}
                    {isDouble && doubleWidthCheckbox && (
                      <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5">
                        {doubleWidthCheckbox}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {!plan.centering && isDouble && doubleWidthCheckbox && (
              <div className="pt-1 rounded-lg border border-primary/25 bg-primary/5 p-2.5">
                {doubleWidthCheckbox}
              </div>
            )}
          </div>
        )}
      </div>
    </CompanionSection>
  );
}
