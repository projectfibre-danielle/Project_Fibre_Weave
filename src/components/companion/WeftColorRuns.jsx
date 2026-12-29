import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, Layers, RotateCcw } from 'lucide-react';
import { colorRuns, swatch, yarnNameFor } from '@/lib/companionPlans';
import { expandBracketedSequence } from '@/lib/threadingRepeats';
import CompanionSection from '@/components/companion/CompanionSection';
import { useTryDraft } from '@/lib/TryDraftContext';

function storageKeyFor(draftId, isTryMode) {
  if (isTryMode || !draftId) return '';
  return `pfw_weft_repeat_step_${draftId}`;
}

// Nested pick / treadling repeat tracker running left-to-right across tiers and top-to-bottom down picks.
export default function WeftColorRuns({
  draftId = '',
  colors = [],
  picks = [],
  currentPick = 0,
  onJumpPick,
  yarnDetails = [],
  brackets = [],
  treadlingPlan = null,
  repeats = null,
  repeatsLabel = '',
  totalPicks = null,
  isTryMode = false,
  collapsed = false,
  onToggleCollapse,
}) {
  const tryDraft = useTryDraft();
  const baseCount = Math.max(colors.length, picks.length);
  const effectiveColors = useMemo(
    () => Array.from({ length: baseCount }, (_, i) => colors[i] || '#e8b4c8'),
    [baseCount, colors]
  );

  const { sets, totalItems: expandedTotalPicks, hasNestedBrackets } = useMemo(() => {
    const expanded = expandBracketedSequence({
      length: baseCount,
      colors: effectiveColors,
      brackets,
      repeatPlan: treadlingPlan,
      unit: 'pick',
      direction: 'ltr-ttb',
    });

    const enrichedSets = expanded.sets.map((s) => {
      const rawRuns = colorRuns(s.threadColors);
      let localPos = 0;
      let globalPos = s.passStartGlobal;
      const runs = rawRuns.map((run) => {
        const sliceIndices = s.indices.slice(localPos, localPos + run.count);
        const startPickNum = (sliceIndices[0] ?? 0) + 1;
        const endPickNum = (sliceIndices[sliceIndices.length - 1] ?? 0) + 1;
        const globalStart = globalPos;
        const globalEnd = globalPos + run.count - 1;
        localPos += run.count;
        globalPos += run.count;
        return {
          color: run.color,
          count: run.count,
          startPos: startPickNum,
          endPos: endPickNum,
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
  }, [baseCount, effectiveColors, brackets, treadlingPlan]);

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

  const setStep = isTryMode ? tryDraft.companionState?.weftSetStep || 0 : localSetStep;
  const setSetStep = (nextVal) => {
    if (isTryMode) {
      const resolved = typeof nextVal === 'function' ? nextVal(setStep) : nextVal;
      tryDraft.updateCompanionState({ weftSetStep: resolved });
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

  if (!baseCount) {
    return (
      <CompanionSection
        title="Weft & treadling repeat sets"
        collapsedSummary="No weft picks set"
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        bodyId="wc-weft-color-body"
      >
        <p className="text-sm text-muted-foreground">
          This draft has no weft picks yet. Add them in the editor and save.
        </p>
      </CompanionSection>
    );
  }

  const totalSets = sets.length;
  const isComplete = totalSets > 0 && safeSetStep >= totalSets;
  const activeSet = !isComplete ? sets[safeSetStep] : null;
  const nextSet = !isComplete && safeSetStep + 1 < totalSets ? sets[safeSetStep + 1] : null;
  const nextSetFirstRun = nextSet?.runs?.[0] || null;

  const doneSets = safeSetStep;
  const stillNeededSets = Math.max(0, totalSets - safeSetStep);
  const wovenPicksCount = sets
    .slice(0, safeSetStep)
    .reduce((sum, item) => sum + item.threadColors.length, 0);
  const remainingPicksCount = Math.max(0, expandedTotalPicks - wovenPicksCount);
  const progressPct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
  const displayRepeat = repeatsLabel || (repeats ? `${repeats}x` : '');
  const labelForColor = (color) => yarnNameFor(yarnDetails, color) || swatch(color);

  const selectSet = (nextStep) => {
    const clamped = Math.min(Math.max(0, nextStep), totalSets);
    setSetStep(clamped);
    if (clamped < totalSets && sets[clamped]?.indices?.length && onJumpPick) {
      onJumpPick(sets[clamped].indices[0], sets[clamped].passStartGlobal);
    }
  };

  const headerBadges = (
    <>
      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-body font-semibold text-primary">
        Left → Right · Top → Bottom
      </span>
      {displayRepeat ? (
        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
          {displayRepeat}{displayRepeat.endsWith('x') ? '' : 'x'} treadling · {totalSets} {totalSets === 1 ? 'set' : 'sets'} · {totalPicks || expandedTotalPicks} picks
        </span>
      ) : (
        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
          {totalSets} {totalSets === 1 ? 'set' : 'sets'} · {expandedTotalPicks} picks
        </span>
      )}
      {hasNestedBrackets && (
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-body font-semibold text-secondary-foreground">
          <Layers className="h-3 w-3" /> Nested repeats
        </span>
      )}
    </>
  );

  return (
    <CompanionSection
      title="Weft & treadling repeat sets"
      subtitle="Weave picks top to bottom, stepping left to right across any nested treadling repeats."
      collapsedSummary={`${
        isComplete ? `${totalSets} of ${totalSets} sets done` : `Set ${safeSetStep + 1} of ${totalSets}`
      } · ${totalPicks || expandedTotalPicks} picks`}
      headerExtra={headerBadges}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      bodyId="wc-weft-color-body"
      bodyClassName="space-y-4"
    >

      {/* Sets & picks status summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
            Picks
          </span>
          <span className="font-heading text-base font-bold text-foreground tabular-nums">
            {wovenPicksCount} done · {remainingPicksCount} left
          </span>
        </div>
      </div>

      {/* Active Set Box */}
      <div className="manila-folder-compact rounded-xl border border-primary/35 bg-primary/5 p-3.5 space-y-3">
        {isComplete ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="font-heading text-base font-semibold text-foreground">
                  All treadling repeat sets woven
                </p>
                <p className="font-body text-xs text-muted-foreground tabular-nums">
                  {doneSets} of {totalSets} {totalSets === 1 ? 'set' : 'sets'} done · 0 still needed ({expandedTotalPicks} picks total).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => selectSet(Math.max(0, totalSets - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous set
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => selectSet(0)}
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
                    {activeSet.subtitle} ({activeSet.threadColors.length} picks)
                    {totalSets > 1
                      ? ` · Pick #${activeSet.passStartGlobal}–${activeSet.passEndGlobal}`
                      : ''}
                  </span>
                </div>
                {activeSet.tiers.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {activeSet.tiers.map((tier, tIdx) => (
                      <React.Fragment key={tIdx}>
                        {tIdx > 0 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                        <span className="rounded-md border border-primary/25 bg-card px-2 py-0.5 text-[10px] font-body font-semibold text-foreground tabular-nums">
                          {activeSet.tiers.length > 1 ? `Tier ${tIdx + 1} (${tIdx === 0 ? 'Left' : 'Right'}): ` : ''}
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
                  onClick={() => selectSet(Math.max(0, safeSetStep - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous set
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full gap-1 font-semibold"
                  onClick={() => selectSet(safeSetStep + 1)}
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
                    onClick={() => selectSet(0)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Start over
                  </Button>
                )}
              </div>
            </div>

            {/* Picks & treadles in this set, top to bottom */}
            <div className="space-y-1.5">
              <p className="font-body text-[11px] font-medium text-muted-foreground">
                Picks in top-to-bottom order ({activeSet.subtitle}):
              </p>
              <div className="flex flex-col gap-1 max-h-60 overflow-y-auto pr-1">
                {activeSet.indices.map((pickIdx, idx) => {
                  const treadles = picks[pickIdx] || [];
                  const pickColor = activeSet.threadColors[idx];
                  const isCurrentPick = pickIdx === currentPick;
                  return (
                    <button
                      key={`${pickIdx}-${idx}`}
                      type="button"
                      onClick={() => onJumpPick?.(pickIdx, activeSet.passStartGlobal + idx)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-body transition-colors ${
                        isCurrentPick
                          ? 'border-primary bg-primary text-primary-foreground font-semibold'
                          : 'border-border bg-card text-foreground hover:border-primary/40'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-12 text-[11px] font-semibold tabular-nums">
                          Pick {pickIdx + 1}
                        </span>
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded border border-border"
                          style={{ background: pickColor }}
                        />
                        <span>{labelForColor(pickColor)}</span>
                      </span>
                      <span className="text-[11px] tabular-nums opacity-85">
                        {treadles.length ? `Treadle ${treadles.join('+')}` : 'Plain / no treadle'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grouped weft colors in Set */}
            <div className="flex flex-wrap gap-1.5 text-[11px] font-body">
              {activeSet.runs.map((run, runIdx) => (
                <span
                  key={runIdx}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-foreground"
                >
                  <span className="opacity-70 tabular-nums">{runIdx + 1}.</span>
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm border border-border"
                    style={{ background: run.color }}
                  />
                  <span className="font-semibold">{labelForColor(run.color)}</span>
                  <span className="tabular-nums text-muted-foreground">× {run.count}</span>
                </span>
              ))}
            </div>

            {/* Next weft color / repeat */}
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
                    × {nextSetFirstRun.count} {nextSetFirstRun.count === 1 ? 'pick' : 'picks'} (Pick #{nextSetFirstRun.globalStart}
                    {nextSetFirstRun.globalEnd !== nextSetFirstRun.globalStart ? `–${nextSetFirstRun.globalEnd}` : ''})
                  </span>
                </div>
              ) : (
                <span className="font-semibold text-primary">
                  Final set — finishing this set completes all {expandedTotalPicks} picks.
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
            {doneSets} of {totalSets} {totalSets === 1 ? 'set' : 'sets'} done · {stillNeededSets} still needed · {wovenPicksCount} of {expandedTotalPicks} picks woven
          </p>
        </div>
      </div>

      {/* All treadling sets overview */}
      {totalSets > 1 && (
        <div className="space-y-2">
          <p className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            All sets in sequence ({totalSets} sets · Left → Right, Top → Bottom)
          </p>
          <div className="space-y-2">
            {sets.map((setItem) => {
              const setDone = setItem.setIndex < safeSetStep;
              const setActive = !isComplete && setItem.setIndex === safeSetStep;
              return (
                <div
                  key={setItem.id}
                  onClick={() => selectSet(setItem.setIndex)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectSet(setItem.setIndex);
                    }
                  }}
                  className={`manila-folder-compact cursor-pointer rounded-xl border p-3 space-y-1.5 transition-colors ${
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
                        {setItem.subtitle} · Pick #{setItem.passStartGlobal}–{setItem.passEndGlobal}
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
                </div>
              );
            })}
          </div>
        </div>
      )}
    </CompanionSection>
  );
}
