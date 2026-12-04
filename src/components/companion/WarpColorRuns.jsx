import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, RotateCcw, SkipForward } from 'lucide-react';
import { colorRuns, detectRepeat, swatch, yarnNameFor } from '@/lib/companionPlans';

function storageKeyFor(draftId) {
  return draftId ? `pfw_warp_color_step_${draftId}` : '';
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
  const { passes, sections, totalWarpEnds } = useMemo(() => {
    if (!baseCount) {
      return { passes: [], sections: [], totalWarpEnds: 0 };
    }

    const nextPasses = [];
    const nextSections = [];
    let globalCursor = 1;

    const appendPass = ({ id, kind, title, subtitle, passColors, startOffset = 0 }) => {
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

        const sectionIndex = nextSections.length;
        const entry = {
          sectionIndex,
          passIndex: nextPasses.length,
          passTitle: title,
          passKind: kind,
          color: run.color,
          count: run.count,
          startPos,
          endPos,
          globalStart,
          globalEnd,
        };
        nextSections.push(entry);
        return entry;
      });

      nextPasses.push({
        id,
        passIndex: nextPasses.length,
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
      const fullPasses = Math.max(0, repeatPlan.whole || 0);
      const partialEnds = Math.max(0, Math.min(baseCount, repeatPlan.partialEnds || 0));
      const effectiveFull = fullPasses === 0 && partialEnds === 0 ? 1 : fullPasses;

      for (let i = 0; i < effectiveFull; i++) {
        appendPass({
          id: `full-${i}`,
          kind: 'full',
          title:
            effectiveFull > 1 || partialEnds > 0
              ? `Repeat ${i + 1} of ${effectiveFull}`
              : 'Full warp color order',
          subtitle: `Ends 1–${baseCount}`,
          passColors: colors,
        });
      }

      if (partialEnds > 0) {
        const frac = repeatPlan?.total ? repeatPlan.total - effectiveFull : partialEnds / baseCount;
        const fracLabel = formatFractionRepeat(frac) || `${partialEnds}/${baseCount}`;
        appendPass({
          id: 'partial',
          kind: 'partial',
          title: `Partial repeat (${fracLabel})`,
          subtitle: `Ends 1–${partialEnds}`,
          passColors: colors.slice(0, partialEnds),
        });
      }
    } else if (Array.isArray(threadingBrackets) && threadingBrackets.length > 0) {
      // Expand sub-range manual brackets in end order when no global repeatPlan is set.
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
          appendPass({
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
          appendPass({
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
        appendPass({
          id: 'tail',
          kind: 'section',
          title: `Ends ${cursor + 1}–${baseCount}`,
          subtitle: `Ends ${cursor + 1}–${baseCount}`,
          startOffset: cursor,
          passColors: colors.slice(cursor),
        });
      }
    } else {
      appendPass({
        id: 'full-0',
        kind: 'full',
        title: 'Full warp color order',
        subtitle: `Ends 1–${baseCount}`,
        passColors: colors,
      });
    }

    return {
      passes: nextPasses,
      sections: nextSections,
      totalWarpEnds: globalCursor - 1,
    };
  }, [colors, baseCount, repeatPlan, threadingBrackets]);

  const storageKey = storageKeyFor(draftId);
  const [stepIndex, setStepIndex] = useState(() => {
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
      setStepIndex(Number.isFinite(saved) && saved >= 0 ? saved : 0);
    } catch {
      setStepIndex(0);
    }
  }, [storageKey]);

  const safeStep = sections.length ? Math.min(Math.max(0, stepIndex), sections.length) : 0;

  useEffect(() => {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey, String(safeStep));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, safeStep]);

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
  const isComplete = sections.length > 0 && safeStep >= sections.length;
  const activeSection = !isComplete ? sections[safeStep] : null;
  const activePass = activeSection ? passes[activeSection.passIndex] : null;
  const nextPassStart =
    activeSection && activeSection.passIndex + 1 < passes.length
      ? passes[activeSection.passIndex + 1].runs[0]?.sectionIndex
      : null;

  const woundEnds = sections
    .slice(0, safeStep)
    .reduce((sum, item) => sum + item.count, 0);
  const progressPct = sections.length ? Math.round((safeStep / sections.length) * 100) : 0;
  const showRepeatCount = passes.length > 1;
  const repeatSummaryLabel = repeatPlan?.label || (threadingRepeats ? `${String(threadingRepeats).replace(/x$/i, '')}x` : '');

  const labelForColor = (color) => yarnNameFor(yarnDetails, color) || swatch(color);

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">Warp color order</h2>
          <p className="text-xs text-muted-foreground">
            Wind each color section in order from End 1 onward, stepping through every threading repeat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {repeatSummaryLabel ? (
            <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
              {repeatSummaryLabel} threading repeats · {totalWarpEnds} ends
            </span>
          ) : (
            <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-body font-semibold text-accent-foreground tabular-nums">
              {totalWarpEnds} ends
            </span>
          )}
          {repeat.count > 1 && (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-body font-semibold text-secondary-foreground">
              Base pattern repeats every {repeat.period} ends ({repeat.count}×)
            </span>
          )}
        </div>
      </div>

      {/* Active warp color order step & Next control */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 space-y-3">
        {isComplete ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="font-heading text-base text-foreground">
                  Warp color order complete
                </p>
                <p className="font-body text-xs text-muted-foreground tabular-nums">
                  All {sections.length} sections ({totalWarpEnds} warp ends) completed.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => setStepIndex(Math.max(0, sections.length - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => setStepIndex(0)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Start over
              </Button>
            </div>
          </div>
        ) : activeSection ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-body text-[11px] font-semibold uppercase tracking-wider text-primary tabular-nums">
                  Section {safeStep + 1} of {sections.length} · {activeSection.passTitle}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                  <span
                    className="h-6 w-6 shrink-0 rounded-md border border-border"
                    style={{ background: activeSection.color }}
                  />
                  <span className="font-heading text-lg text-foreground">
                    {labelForColor(activeSection.color)}
                  </span>
                  <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-body text-xs font-semibold text-primary tabular-nums">
                    × {activeSection.count} {activeSection.count === 1 ? 'end' : 'ends'}
                  </span>
                  <span className="font-body text-xs text-muted-foreground tabular-nums">
                    {activeSection.startPos === activeSection.endPos
                      ? `End ${activeSection.startPos}`
                      : `Ends ${activeSection.startPos}–${activeSection.endPos}`}
                    {showRepeatCount
                      ? ` (Warp #${activeSection.globalStart}${
                          activeSection.globalEnd !== activeSection.globalStart
                            ? `–${activeSection.globalEnd}`
                            : ''
                        })`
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
                  disabled={safeStep === 0}
                  onClick={() => setStepIndex(Math.max(0, safeStep - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full gap-1 font-semibold"
                  onClick={() => setStepIndex(safeStep + 1)}
                >
                  {safeStep < sections.length - 1 ? 'Next' : 'Finish'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
                {nextPassStart !== null && nextPassStart > safeStep + 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full gap-1 text-xs border-primary/30 text-primary hover:bg-primary/10"
                    onClick={() => setStepIndex(nextPassStart)}
                    title="Jump to the next threading repeat"
                  >
                    <SkipForward className="h-3.5 w-3.5" /> Next repeat
                  </Button>
                )}
                {safeStep > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full gap-1 text-muted-foreground"
                    onClick={() => setStepIndex(0)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Start over
                  </Button>
                )}
              </div>
            </div>

            {activePass && (
              <div className="space-y-1">
                <p className="font-body text-[11px] text-muted-foreground">
                  Exact threads in order ({activePass.title} · {activePass.subtitle}):
                </p>
                <div className="flex flex-wrap gap-1">
                  {activePass.threadColors.map((threadColor, idx) => {
                    const localEnd = (activePass.startOffset || 0) + idx + 1;
                    const inActiveSection =
                      localEnd >= activeSection.startPos && localEnd <= activeSection.endPos;
                    return (
                      <div
                        key={idx}
                        title={`End ${localEnd} (Warp #${activePass.passStartGlobal + idx}): ${labelForColor(threadColor)}`}
                        className={`flex h-6 min-w-[22px] items-center justify-center rounded border px-1 text-[10px] font-body font-semibold tabular-nums transition-all ${
                          inActiveSection
                            ? 'ring-2 ring-primary ring-offset-1 ring-offset-card border-primary'
                            : 'border-border opacity-75'
                        }`}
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
            )}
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
            {safeStep} of {sections.length} color sections complete · {woundEnds} of {totalWarpEnds} warp ends wound
          </p>
        </div>
      </div>

      {/* Full repeat-by-repeat color order list in exact winding order */}
      <div className="space-y-3">
        {passes.map((pass) => {
          const passDone = pass.runs.every((r) => r.sectionIndex < safeStep);
          const passActive = activeSection?.passIndex === pass.passIndex;

          return (
            <div
              key={pass.id}
              className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                passActive
                  ? 'border-primary/50 bg-primary/5'
                  : passDone
                    ? 'border-border bg-muted/20 opacity-85'
                    : 'border-border bg-muted/15'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-sm font-semibold text-foreground">{pass.title}</span>
                  <span className="font-body text-[11px] text-muted-foreground tabular-nums">
                    {pass.subtitle}
                    {showRepeatCount
                      ? ` · Warp #${pass.passStartGlobal}–${pass.passEndGlobal}`
                      : ''}
                  </span>
                </div>
                {passDone ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 font-body text-[10px] font-semibold text-primary">
                    <Check className="h-3 w-3" /> Complete
                  </span>
                ) : passActive ? (
                  <span className="rounded-full bg-primary px-2 py-0.5 font-body text-[10px] font-semibold text-primary-foreground">
                    Current
                  </span>
                ) : null}
              </div>

              {/* Exact thread-by-thread order strip for this repeat */}
              <div className="flex flex-wrap gap-1">
                {pass.threadColors.map((threadColor, idx) => {
                  const localEnd = (pass.startOffset || 0) + idx + 1;
                  return (
                    <span
                      key={idx}
                      title={`End ${localEnd} (Warp #${pass.passStartGlobal + idx}): ${labelForColor(threadColor)}`}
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

              {/* Exact ordered thread groups within this repeat */}
              <ol className="space-y-1">
                {pass.runs.map((run, runIdx) => {
                  const done = run.sectionIndex < safeStep;
                  const current = run.sectionIndex === safeStep;
                  return (
                    <li key={run.sectionIndex}>
                      <button
                        type="button"
                        onClick={() => setStepIndex(run.sectionIndex)}
                        className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-body transition-colors ${
                          current
                            ? 'border-primary bg-primary text-primary-foreground font-semibold'
                            : done
                              ? 'border-primary/30 bg-primary/10 text-foreground'
                              : 'border-border bg-card text-foreground hover:border-primary/40'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-4 text-[11px] tabular-nums opacity-75">{runIdx + 1}.</span>
                          {done && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                          <span
                            className="h-4 w-4 shrink-0 rounded border border-border"
                            style={{ background: run.color }}
                          />
                          <span className="font-semibold">{labelForColor(run.color)}</span>
                          <span className="tabular-nums opacity-90">
                            × {run.count} {run.count === 1 ? 'end' : 'ends'}
                          </span>
                        </span>
                        <span className="text-[11px] tabular-nums opacity-80">
                          {run.startPos === run.endPos ? `End ${run.startPos}` : `Ends ${run.startPos}–${run.endPos}`}
                          {showRepeatCount
                            ? ` · Warp #${run.globalStart}${
                                run.globalEnd !== run.globalStart ? `–${run.globalEnd}` : ''
                              }`
                            : ''}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}
