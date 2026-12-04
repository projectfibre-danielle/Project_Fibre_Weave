import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { colorRuns, detectRepeat, swatch, yarnNameFor } from '@/lib/companionPlans';

function storageKeyFor(draftId) {
  return draftId ? `pfw_warp_repeat_step_${draftId}` : '';
}

function formatFractionRepeat(fraction) {
  const rounded = Math.round(fraction * 100) / 100;
  if (rounded <= 0) return '';
  return `${String(rounded).replace(/^0\./, '.')}x`;
}

export default function WarpColorRuns({
  draftId = '',
  colors = [],
  yarnDetails = [],
  threadingRepeats = '',
  repeatPlan = null,
  threadingBrackets = [],
}) {
  const baseCount = colors.length;
  const { sets, totalWarpEnds } = useMemo(() => {
    if (!baseCount) {
      return { sets: [], totalWarpEnds: 0 };
    }

    const nextSets = [];
    let globalCursor = 1;

    const appendSet = ({ id, kind, title, subtitle, passColors, startOffset = 0 }) => {
      if (!passColors.length) return;
      const rawRuns = colorRuns(passColors);
      let localCursor = startOffset + 1;
      const passStartGlobal = globalCursor;
      const enrichedRuns = rawRuns.map((run) => {
        const startPos = localCursor;
        const endPos = localCursor + run.count - 1;
        const globalStart = globalCursor;
        const globalEnd = globalCursor + run.count - 1;
        localCursor += run.count;
        globalCursor += run.count;

        return {
          color: run.color,
          count: run.count,
          startPos,
          endPos,
          globalStart,
          globalEnd,
        };
      });

      nextSets.push({
        id,
        setIndex: nextSets.length,
        kind,
        title,
        subtitle,
        startOffset,
        threadColors: passColors,
        passStartGlobal,
        passEndGlobal: globalCursor - 1,
        runs: enrichedRuns,
      });
    };

    if (repeatPlan) {
      const fullSets = Math.max(0, repeatPlan.whole || 0);
      const partialEnds = Math.max(0, Math.min(baseCount, repeatPlan.partialEnds || 0));
      const effectiveFull = fullSets === 0 && partialEnds === 0 ? 1 : fullSets;

      for (let i = 0; i < effectiveFull; i++) {
        appendSet({
          id: `full-${i}`,
          kind: 'full',
          title:
            effectiveFull > 1 || partialEnds > 0
              ? `Full repeat ${i + 1} of ${effectiveFull}`
              : 'Full warp color order',
          subtitle: `Ends 1–${baseCount}`,
          passColors: colors,
        });
      }

      if (partialEnds > 0) {
        const frac = repeatPlan?.total ? repeatPlan.total - effectiveFull : partialEnds / baseCount;
        const fracLabel = formatFractionRepeat(frac) || `${partialEnds}/${baseCount}`;
        appendSet({
          id: 'partial',
          kind: 'partial',
          title: `Partial repeat (${fracLabel})`,
          subtitle: `Ends 1–${partialEnds}`,
          passColors: colors.slice(0, partialEnds),
        });
      }
    } else if (Array.isArray(threadingBrackets) && threadingBrackets.length > 0) {
      const sorted = [...threadingBrackets]
        .filter((b) => (b.end ?? -1) >= (b.start ?? 0) && (b.start ?? 0) < baseCount)
        .sort((a, b) => (a.start ?? 0) - (b.start ?? 0) || (b.end ?? 0) - (a.end ?? 0));

      let cursor = 0;
      sorted.forEach((b, bIdx) => {
        const bStart = Math.max(0, b.start ?? 0);
        const bEnd = Math.min(baseCount - 1, b.end ?? baseCount - 1);
        if (bEnd < cursor) return;
        const effectiveStart = Math.max(cursor, bStart);
        if (effectiveStart > cursor) {
          appendSet({
            id: `gap-${bIdx}`,
            kind: 'section',
            title: `Ends ${cursor + 1}–${effectiveStart}`,
            subtitle: `Ends ${cursor + 1}–${effectiveStart}`,
            startOffset: cursor,
            passColors: colors.slice(cursor, effectiveStart),
          });
        }
        const repeatCount = Math.max(1, Math.round(Number(b.count) || 1));
        const slice = colors.slice(effectiveStart, bEnd + 1);
        for (let r = 0; r < repeatCount; r++) {
          appendSet({
            id: `bracket-${bIdx}-${r}`,
            kind: repeatCount > 1 ? 'full' : 'section',
            title:
              repeatCount > 1
                ? `Repeat ${r + 1} of ${repeatCount} (Ends ${effectiveStart + 1}–${bEnd + 1})`
                : `Ends ${effectiveStart + 1}–${bEnd + 1}`,
            subtitle: `Ends ${effectiveStart + 1}–${bEnd + 1}`,
            startOffset: effectiveStart,
            passColors: slice,
          });
        }
        cursor = bEnd + 1;
      });

      if (cursor < baseCount) {
        appendSet({
          id: 'tail',
          kind: 'section',
          title: `Ends ${cursor + 1}–${baseCount}`,
          subtitle: `Ends ${cursor + 1}–${baseCount}`,
          startOffset: cursor,
          passColors: colors.slice(cursor),
        });
      }
    } else {
      appendSet({
        id: 'full-0',
        kind: 'full',
        title: 'Full warp color order',
        subtitle: `Ends 1–${baseCount}`,
        passColors: colors,
      });
    }

    return {
      sets: nextSets,
      totalWarpEnds: globalCursor - 1,
    };
  }, [colors, baseCount, repeatPlan, threadingBrackets]);

  const storageKey = storageKeyFor(draftId);
  const [setStep, setSetStep] = useState(() => {
    if (!storageKey || typeof window === 'undefined') return 0;
    try {
      const saved = parseInt(window.localStorage.getItem(storageKey) || '0', 10);
      return Number.isFinite(saved) && saved >= 0 ? saved : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      const saved = parseInt(window.localStorage.getItem(storageKey) || '0', 10);
      setSetStep(Number.isFinite(saved) && saved >= 0 ? saved : 0);
    } catch {
      setSetStep(0);
    }
  }, [storageKey]);

  const safeSetStep = sets.length ? Math.min(Math.max(0, setStep), sets.length) : 0;

  useEffect(() => {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey, String(safeSetStep));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, safeSetStep]);

  if (!colors.length) {
    return (
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-foreground">Warp color order</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This draft has no warp colors yet. Set them in the editor and save.
        </p>
      </section>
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

  const labelForColor = (color) => yarnNameFor(yarnDetails, color) || swatch(color);

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">Warp color order</h2>
          <p className="text-xs text-muted-foreground">
            Warping board guide: wind each color-repeat set in order, then click Next set when moving to the next repeat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {repeatSummaryLabel ? (
            <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
              {repeatSummaryLabel} threading repeats · {totalSets} {totalSets === 1 ? 'set' : 'sets'} · {totalWarpEnds} ends
            </span>
          ) : (
            <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
              {totalSets} {totalSets === 1 ? 'set' : 'sets'} · {totalWarpEnds} ends
            </span>
          )}
          {repeat.count > 1 && (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-body font-semibold text-secondary-foreground">
              Base pattern repeats every {repeat.period} ends ({repeat.count}×)
            </span>
          )}
        </div>
      </div>

      {/* Overall sets & ends status summary */}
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
            Warp ends
          </span>
          <span className="font-heading text-base font-bold text-foreground tabular-nums">
            {woundEnds} done · {remainingEnds} left
          </span>
        </div>
      </div>

      {/* Active Set Box: shows ALL warp colors in this repeat set + Next warp color + Next set button */}
      <div className="rounded-xl border border-primary/35 bg-primary/5 p-3.5 space-y-3">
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
              <div className="space-y-0.5">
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

            {/* Every warp end in this repeat set in exact order */}
            <div className="space-y-1.5">
              <p className="font-body text-[11px] font-medium text-muted-foreground">
                Exact threads in winding order ({activeSet.subtitle}):
              </p>
              <div className="flex flex-wrap gap-1">
                {activeSet.threadColors.map((threadColor, idx) => {
                  const localEnd = (activeSet.startOffset || 0) + idx + 1;
                  return (
                    <div
                      key={idx}
                      title={`End ${localEnd} (Warp #${activeSet.passStartGlobal + idx}): ${labelForColor(threadColor)}`}
                      className="flex h-6 min-w-[22px] items-center justify-center rounded border border-border px-1 text-[10px] font-body font-semibold tabular-nums"
                      style={{ background: threadColor }}
                    >
                      <span className="rounded bg-white/85 px-1 text-[9px] leading-tight text-[#1a1a1a]">
                        {localEnd}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All warp color groups within this repeat set + what color comes next */}
            <div className="space-y-1.5">
              <p className="font-body text-[11px] font-medium text-muted-foreground">
                Warp color sequence in Set {safeSetStep + 1}:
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
            All sets in winding order ({totalSets} sets)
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
                  className={`cursor-pointer rounded-xl border p-3.5 space-y-2 transition-colors ${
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

                  <div className="flex flex-wrap gap-1">
                    {setItem.threadColors.map((threadColor, idx) => {
                      const localEnd = (setItem.startOffset || 0) + idx + 1;
                      return (
                        <span
                          key={idx}
                          title={`End ${localEnd} (Warp #${setItem.passStartGlobal + idx}): ${labelForColor(threadColor)}`}
                          className="flex h-4 min-w-[16px] items-center justify-center rounded-[3px] border border-border/80 px-0.5 text-[8px] font-body font-semibold tabular-nums"
                          style={{ background: threadColor }}
                        >
                          <span className="rounded-[2px] bg-white/80 px-0.5 leading-none text-[#1a1a1a]">
                            {localEnd}
                          </span>
                        </span>
                      );
                    })}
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
    </section>
  );
}
