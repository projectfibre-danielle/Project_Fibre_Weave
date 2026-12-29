import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, Layers, RotateCcw } from 'lucide-react';
import { colorRuns, detectRepeat, swatch, yarnNameFor } from '@/lib/companionPlans';
import { expandBracketedSequence } from '@/lib/threadingRepeats';
import { CM_PER_METER, INCHES_PER_YARD, formatLength, formatMeters } from '@/lib/projectMath';
import CompanionSection from '@/components/companion/CompanionSection';
import { useTryDraft } from '@/lib/TryDraftContext';

function storageKeyFor(draftId, isTryMode) {
  if (isTryMode || !draftId) return '';
  return `pfw_warp_repeat_step_${draftId}`;
}

function formatWarpLengthPair(lengthInfo, units = 'in') {
  if (!lengthInfo) return null;
  const isMetric = (lengthInfo.units || units) === 'cm';
  if (isMetric) {
    const cmVal = lengthInfo.cm ?? lengthInfo.value;
    if (!Number.isFinite(cmVal) || cmVal <= 0) return null;
    const meters = cmVal / CM_PER_METER;
    return {
      primary: formatLength(cmVal, 'cm', 1),
      secondary: `${formatMeters(meters)} m`,
    };
  }
  const inVal = lengthInfo.inches ?? lengthInfo.value;
  if (!Number.isFinite(inVal) || inVal <= 0) return null;
  const yards = Math.round((inVal / INCHES_PER_YARD) * 100) / 100;
  return {
    primary: formatLength(inVal, 'in', 1),
    secondary: `${yards.toLocaleString(undefined, { maximumFractionDigits: 2 })} yd`,
  };
}

export default function WarpColorRuns({
  draftId = '',
  colors = [],
  yarnDetails = [],
  threadingRepeats = '',
  repeatPlan = null,
  threadingBrackets = [],
  lengthInfo = null,
  units = 'in',
  isTryMode = false,
  collapsed = false,
  onToggleCollapse,
}) {
  const tryDraft = useTryDraft();
  const baseCount = colors.length;
  const { sets, totalItems: totalWarpEnds, hasNestedBrackets } = useMemo(() => {
    const expanded = expandBracketedSequence({
      length: baseCount,
      colors,
      brackets: threadingBrackets,
      repeatPlan,
      unit: 'end',
      direction: 'rtl-btt',
    });

    const enrichedSets = expanded.sets.map((s) => {
      const rawRuns = colorRuns(s.threadColors);
      let localPos = 0;
      let globalPos = s.passStartGlobal;
      const runs = rawRuns.map((run) => {
        const sliceIndices = s.indices.slice(localPos, localPos + run.count);
        const startEndNum = (sliceIndices[0] ?? 0) + 1;
        const endEndNum = (sliceIndices[sliceIndices.length - 1] ?? 0) + 1;
        const globalStart = globalPos;
        const globalEnd = globalPos + run.count - 1;
        localPos += run.count;
        globalPos += run.count;
        return {
          color: run.color,
          count: run.count,
          startPos: startEndNum,
          endPos: endEndNum,
          globalStart,
          globalEnd,
        };
      });
      return { ...s, runs };
    });

    return {
      sets: enrichedSets,
      totalItems: expanded.totalItems,
      hasNestedBrackets: expanded.hasNestedBrackets,
    };
  }, [colors, baseCount, repeatPlan, threadingBrackets]);

  const storageKey = storageKeyFor(draftId, isTryMode);
  const [localSetStep, setLocalSetStep] = useState(() => {
    if (isTryMode || !storageKey || typeof window === 'undefined') return 0;
    try {
      const saved = parseInt(window.localStorage.getItem(storageKey) || '0', 10);
      return Number.isFinite(saved) && saved >= 0 ? saved : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (isTryMode || !storageKey || typeof window === 'undefined') return;
    try {
      const saved = parseInt(window.localStorage.getItem(storageKey) || '0', 10);
      setLocalSetStep(Number.isFinite(saved) && saved >= 0 ? saved : 0);
    } catch {
      setLocalSetStep(0);
    }
  }, [storageKey, isTryMode]);

  const setStep = isTryMode ? tryDraft.companionState?.warpSetStep || 0 : localSetStep;
  const setSetStep = (nextVal) => {
    if (isTryMode) {
      const resolved = typeof nextVal === 'function' ? nextVal(setStep) : nextVal;
      tryDraft.updateCompanionState({ warpSetStep: resolved });
      return;
    }
    setLocalSetStep(nextVal);
  };

  const safeSetStep = sets.length ? Math.min(Math.max(0, setStep), sets.length) : 0;

  useEffect(() => {
    if (isTryMode || !storageKey || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey, String(safeSetStep));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, safeSetStep, isTryMode]);

  if (!colors.length) {
    return (
      <CompanionSection
        title="Warp color order"
        collapsedSummary="No warp colors set"
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        bodyId="wc-warp-color-body"
      >
        <p className="text-sm text-muted-foreground">
          This draft has no warp colors yet. Set them in the editor and save.
        </p>
      </CompanionSection>
    );
  }

  const repeat = detectRepeat(colors);
  const totalSets = sets.length;
  const isComplete = totalSets > 0 && safeSetStep >= totalSets;
  const activeSet = !isComplete ? sets[safeSetStep] : null;
  const nextSet = !isComplete && safeSetStep + 1 < totalSets ? sets[safeSetStep + 1] : null;
  const nextSetFirstRun = nextSet?.runs?.[0] || null;

  const doneSets = safeSetStep;
  const stillNeededSets = Math.max(0, totalSets - safeSetStep);
  const woundEnds = sets
    .slice(0, safeSetStep)
    .reduce((sum, item) => sum + item.threadColors.length, 0);
  const remainingEnds = Math.max(0, totalWarpEnds - woundEnds);
  const progressPct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
  const repeatSummaryLabel = repeatPlan?.label || (threadingRepeats ? `${String(threadingRepeats).replace(/x$/i, '')}x` : '');
  const warpLengthPair = formatWarpLengthPair(lengthInfo, units);

  const labelForColor = (color) => yarnNameFor(yarnDetails, color) || swatch(color);

  // Threading / warping strips read right-to-left from End 1 on the right.
  const rtlEntries = (setItem) =>
    setItem.indices
      .map((endIdx, idx) => ({
        endNumber: endIdx + 1,
        color: setItem.threadColors[idx],
        globalNumber: setItem.passStartGlobal + idx,
      }))
      .reverse();

  const headerBadges = (
    <>
      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-body font-semibold text-primary">
        Right → Left · Bottom → Top
      </span>
      {repeatSummaryLabel ? (
        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
          {repeatSummaryLabel} threading repeats · {totalSets} {totalSets === 1 ? 'set' : 'sets'} · {totalWarpEnds} ends
        </span>
      ) : (
        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
          {totalSets} {totalSets === 1 ? 'set' : 'sets'} · {totalWarpEnds} ends
        </span>
      )}
      {warpLengthPair && (
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-body font-semibold text-primary tabular-nums">
          Total warp length: {warpLengthPair.primary} ({warpLengthPair.secondary})
        </span>
      )}
      {hasNestedBrackets && (
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-body font-semibold text-secondary-foreground">
          <Layers className="h-3 w-3" /> Nested repeats
        </span>
      )}
      {repeat.count > 1 && (
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-body font-semibold text-secondary-foreground">
          Base pattern repeats every {repeat.period} ends ({repeat.count}×)
        </span>
      )}
    </>
  );

  return (
    <CompanionSection
      title="Warp color order"
      subtitle="Warping board guide: wind each repeat set from End 1 onward (right to left, bottom to top across nested repeats), then click Next set."
      collapsedSummary={`${
        isComplete ? `${totalSets} of ${totalSets} sets done` : `Set ${safeSetStep + 1} of ${totalSets}`
      } · ${totalWarpEnds} ends`}
      headerExtra={headerBadges}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      bodyId="wc-warp-color-body"
      bodyClassName="space-y-4"
    >

      {/* Overall sets & ends status summary */}
      <div className={`grid grid-cols-2 gap-2 ${warpLengthPair ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}>
        <div className="rounded-xl border border-border bg-muted/25 px-3 py-2">
          <span className="block font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Active set
          </span>
          <span className="font-heading text-base font-bold text-foreground tabular-nums">
            {isComplete ? `${totalSets} of ${totalSets}` : `Set ${safeSetStep + 1} of ${totalSets}`}
          </span>
        </div>
        <div className="rounded-xl border border-border bg-muted/25 px-3 py-2">
          <span className="block font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Sets done
          </span>
          <span className="font-heading text-base font-bold text-primary tabular-nums">
            {doneSets} done
          </span>
        </div>
        <div className="rounded-xl border border-border bg-muted/25 px-3 py-2">
          <span className="block font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Sets still needed
          </span>
          <span className="font-heading text-base font-bold text-foreground tabular-nums">
            {stillNeededSets} still needed
          </span>
        </div>
        <div className="rounded-xl border border-border bg-muted/25 px-3 py-2">
          <span className="block font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Warp ends
          </span>
          <span className="font-heading text-base font-bold text-foreground tabular-nums">
            {woundEnds} done · {remainingEnds} left
          </span>
        </div>
        {warpLengthPair && (
          <div className="col-span-2 sm:col-span-1 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2">
            <span className="block font-body text-[10px] font-semibold uppercase tracking-wider text-primary">
              Total warp length
            </span>
            <span className="block font-heading text-base font-bold text-foreground tabular-nums">
              {warpLengthPair.primary}
            </span>
            <span className="block font-body text-[11px] font-semibold text-muted-foreground tabular-nums">
              {warpLengthPair.secondary}
            </span>
          </div>
        )}
      </div>

      {/* Active Set Box */}
      <div className="manila-folder-compact rounded-xl border border-primary/35 bg-primary/5 p-3.5 space-y-3">
        {isComplete ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="font-heading text-base font-semibold text-foreground">
                  All warp color sets wound
                </p>
                <p className="font-body text-xs text-muted-foreground tabular-nums">
                  {doneSets} of {totalSets} {totalSets === 1 ? 'set' : 'sets'} done · 0 still needed ({totalWarpEnds} warp ends total).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => setSetStep(Math.max(0, totalSets - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous set
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => setSetStep(0)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Start over
              </Button>
            </div>
          </div>
        ) : activeSet ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <p className="font-body text-[11px] font-semibold uppercase tracking-wider text-primary tabular-nums">
                  Set {safeSetStep + 1} of {totalSets} · {doneSets} done · {stillNeededSets} still needed
                </p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="font-heading text-lg font-bold text-foreground">
                    {activeSet.title}
                  </h3>
                  <span className="font-body text-xs text-muted-foreground tabular-nums">
                    {activeSet.subtitle} ({activeSet.threadColors.length} ends)
                    {totalSets > 1
                      ? ` · Warp #${activeSet.passStartGlobal}–${activeSet.passEndGlobal}`
                      : ''}
                  </span>
                </div>
                {activeSet.tiers.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {activeSet.tiers.map((tier, tIdx) => (
                      <React.Fragment key={tIdx}>
                        {tIdx > 0 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                        <span className="rounded-md border border-primary/25 bg-card px-2 py-0.5 text-[10px] font-body font-semibold text-foreground tabular-nums">
                          {activeSet.tiers.length > 1 ? `Tier ${tIdx + 1} (${tIdx === 0 ? 'Bottom' : 'Upper'}): ` : ''}
                          {tier.rangeLabel} · {tier.tierLabel}
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full gap-1"
                  disabled={safeSetStep === 0}
                  onClick={() => setSetStep(Math.max(0, safeSetStep - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous set
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full gap-1 font-semibold"
                  onClick={() => setSetStep(safeSetStep + 1)}
                >
                  {safeSetStep < totalSets - 1 ? 'Next set' : 'Finish final set'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
                {safeSetStep > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full gap-1 text-muted-foreground"
                    onClick={() => setSetStep(0)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Start over
                  </Button>
                )}
              </div>
            </div>

            {/* Every warp end in this repeat set shown right-to-left (End 1 at right) */}
            <div className="space-y-1.5">
              <p className="font-body text-[11px] font-medium text-muted-foreground">
                Exact threads in right-to-left order (← start at {activeSet.subtitle.split('–')[0]} on the right):
              </p>
              <div className="flex flex-wrap justify-end gap-1 rounded-lg border border-border/70 bg-card/60 p-2">
                {rtlEntries(activeSet).map((entry, idx) => (
                  <div
                    key={idx}
                    title={`End ${entry.endNumber} (Warp #${entry.globalNumber}): ${labelForColor(entry.color)}`}
                    className="flex h-6 min-w-[22px] items-center justify-center rounded border border-border px-1 text-[10px] font-body font-semibold tabular-nums"
                    style={{ background: entry.color }}
                  >
                    <span className="rounded bg-white/85 px-1 text-[9px] leading-tight text-[#1a1a1a]">
                      {entry.endNumber}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* All warp color groups within this repeat set in winding order + what color comes next */}
            <div className="space-y-1.5">
              <p className="font-body text-[11px] font-medium text-muted-foreground">
                Warp color sequence in Set {safeSetStep + 1} (wind in order 1 → {activeSet.runs.length}):
              </p>
              <ol className="space-y-1.5">
                {activeSet.runs.map((run, runIdx) => {
                  const nextRunInSet = activeSet.runs[runIdx + 1] || null;
                  return (
                    <li
                      key={`${activeSet.id}-${runIdx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-body text-foreground"
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="w-4 text-[11px] font-semibold tabular-nums text-muted-foreground">
                          {runIdx + 1}.
                        </span>
                        <span
                          className="h-4 w-4 shrink-0 rounded border border-border"
                          style={{ background: run.color }}
                        />
                        <span className="font-semibold">{labelForColor(run.color)}</span>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
                          × {run.count} {run.count === 1 ? 'end' : 'ends'}
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          ({run.startPos === run.endPos ? `End ${run.startPos}` : `Ends ${run.startPos}–${run.endPos}`}
                          {totalSets > 1
                            ? ` · Warp #${run.globalStart}${
                                run.globalEnd !== run.globalStart ? `–${run.globalEnd}` : ''
                              }`
                            : ''})
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <ArrowRight className="h-3 w-3 shrink-0" />
                        {nextRunInSet
                          ? `Next: ${labelForColor(nextRunInSet.color)}`
                          : nextSetFirstRun
                            ? `Then Set ${safeSetStep + 2}: ${labelForColor(nextSetFirstRun.color)}`
                            : 'End of warp'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Next warp color coming up in the next set */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-card px-3 py-2 text-xs font-body">
              {nextSet && nextSetFirstRun ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-primary">
                    Next up (Set {safeSetStep + 2} of {totalSets} · {nextSet.title}):
                  </span>
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded border border-border"
                    style={{ background: nextSetFirstRun.color }}
                  />
                  <span className="font-semibold text-foreground">{labelForColor(nextSetFirstRun.color)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    × {nextSetFirstRun.count} {nextSetFirstRun.count === 1 ? 'end' : 'ends'} (Warp #{nextSetFirstRun.globalStart}
                    {nextSetFirstRun.globalEnd !== nextSetFirstRun.globalStart ? `–${nextSetFirstRun.globalEnd}` : ''})
                  </span>
                </div>
              ) : (
                <span className="font-semibold text-primary">
                  Final set — finishing this set completes all {totalWarpEnds} warp ends.
                </span>
              )}
            </div>
          </>
        ) : null}

        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {doneSets} of {totalSets} {totalSets === 1 ? 'set' : 'sets'} done · {stillNeededSets} still needed · {woundEnds} of {totalWarpEnds} warp ends wound
          </p>
        </div>
      </div>

      {/* Full expanded overview of every set in winding order */}
      {totalSets > 1 && (
        <div className="space-y-2.5">
          <p className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            All sets in sequence ({totalSets} sets · Right → Left, Bottom → Top)
          </p>
          <div className="space-y-2.5">
            {sets.map((setItem) => {
              const setDone = setItem.setIndex < safeSetStep;
              const setActive = !isComplete && setItem.setIndex === safeSetStep;

              return (
                <div
                  key={setItem.id}
                  onClick={() => setSetStep(setItem.setIndex)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSetStep(setItem.setIndex);
                    }
                  }}
                  className={`manila-folder-compact cursor-pointer rounded-xl border p-3.5 space-y-2 transition-colors ${
                    setActive
                      ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                      : setDone
                        ? 'border-border bg-muted/20 opacity-85 hover:border-primary/30'
                        : 'border-border bg-card hover:border-primary/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-accent px-2 py-0.5 font-body text-[10px] font-semibold text-accent-foreground tabular-nums">
                        Set {setItem.setIndex + 1} of {totalSets}
                      </span>
                      <span className="font-heading text-sm font-semibold text-foreground">{setItem.title}</span>
                      <span className="font-body text-[11px] text-muted-foreground tabular-nums">
                        {setItem.subtitle} · Warp #{setItem.passStartGlobal}–{setItem.passEndGlobal}
                      </span>
                    </div>
                    {setDone ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 font-body text-[10px] font-semibold text-primary">
                        <Check className="h-3 w-3" /> Done
                      </span>
                    ) : setActive ? (
                      <span className="rounded-full bg-primary px-2 py-0.5 font-body text-[10px] font-semibold text-primary-foreground">
                        Current set
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-2 py-0.5 font-body text-[10px] font-medium text-muted-foreground">
                        Still needed
                      </span>
                    )}
                  </div>

                  {setItem.tiers.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1">
                      {setItem.tiers.map((tier, tIdx) => (
                        <span
                          key={tIdx}
                          className="rounded bg-muted/50 px-1.5 py-0.5 text-[10px] font-body text-muted-foreground tabular-nums"
                        >
                          {tier.rangeLabel} · {tier.tierLabel}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap justify-end gap-1">
                    {rtlEntries(setItem).map((entry, idx) => (
                      <span
                        key={idx}
                        title={`End ${entry.endNumber} (Warp #${entry.globalNumber}): ${labelForColor(entry.color)}`}
                        className="flex h-4 min-w-[16px] items-center justify-center rounded-[3px] border border-border/80 px-0.5 text-[8px] font-body font-semibold tabular-nums"
                        style={{ background: entry.color }}
                      >
                        <span className="rounded-[2px] bg-white/80 px-0.5 leading-none text-[#1a1a1a]">
                          {entry.endNumber}
                        </span>
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-body">
                    {setItem.runs.map((run, runIdx) => (
                      <span
                        key={runIdx}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-2 py-0.5 text-foreground"
                      >
                        <span className="opacity-70 tabular-nums">{runIdx + 1}.</span>
                        <span
                          className="h-3 w-3 shrink-0 rounded-sm border border-border"
                          style={{ background: run.color }}
                        />
                        <span className="font-medium">{labelForColor(run.color)}</span>
                        <span className="tabular-nums text-muted-foreground">× {run.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </CompanionSection>
  );
}
