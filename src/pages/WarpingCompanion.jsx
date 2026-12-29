import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { weavingDraftsApi } from '@/lib/supabaseDb';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CheckCircle2, ChevronLeft, ChevronRight, Pin, RotateCcw } from 'lucide-react';
import CompanionHeader from '@/components/companion/CompanionHeader';
import DraftMissing from '@/components/companion/DraftMissing';
import WarpEndPanel from '@/components/companion/WarpEndPanel';
import WarpColorRuns from '@/components/companion/WarpColorRuns';
import ThreadingOrder from '@/components/companion/ThreadingOrder';
import HeddlesPerShaft from '@/components/companion/HeddlesPerShaft';
import TieUpPlan from '@/components/companion/TieUpPlan';
import SleyingPlan from '@/components/companion/SleyingPlan';
import useCompanionSession from '@/hooks/useCompanionSession';
import { computeShaftHeddlesPlan, threadingOrder, yarnNameFor } from '@/lib/companionPlans';
import { CM_PER_METER, INCHES_PER_YARD, computeMultiProjectPlan, formatLength, formatMeters, lengthNeeded } from '@/lib/projectMath';
import { buildWarpingThreadingPlan, planFromThreadingBrackets, threadingRepeatPlan } from '@/lib/threadingRepeats';
import DraftImage from '@/components/companion/DraftImage';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';
import { usePublishDiagnostics } from '@/lib/DiagnosticContext';

export default function WarpingCompanion() {
  const { draftId } = useParams();
  const queryClient = useQueryClient();
  const [reed, setReed] = useState('');
  const [reedLength, setReedLength] = useState('');
  const [doubleWidth, setDoubleWidth] = useState(false);
  const [stickyDraft, setStickyDraft] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('pfw_warping_sticky_draft') === '1';
    } catch {
      return false;
    }
  });

  const handleStickyDraftChange = (checked) => {
    const next = Boolean(checked);
    setStickyDraft(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('pfw_warping_sticky_draft', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
  };

  const { data: draft, isLoading, isError } = useQuery({
    queryKey: ['draft', draftId],
    queryFn: () => weavingDraftsApi.get(draftId),
    enabled: !!draftId,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const session = useCompanionSession({ draftId, kind: 'warping', draftTitle: draft?.title });

  useEffect(() => {
    if (!session.ready) return;
    // Sync from latest saved draft notes first, falling back to companion session reed size.
    setReed(draft?.reed_dpi ? String(draft.reed_dpi) : session.reedSize ? String(session.reedSize) : '');
    setReedLength(draft?.reed_length ? String(draft.reed_length) : '');
    setDoubleWidth(Boolean(draft?.double_width));
  }, [session.ready, session.reedSize, draft?.id, draft?.reed_dpi, draft?.reed_length, draft?.double_width, draft?.updated_date]);

  const colors = useMemo(() => draft?.warp_colors || [], [draft?.warp_colors]);
  const warpEnds = draft ? (draft.warp_ends || colors.length) : 0;

  usePublishDiagnostics(
    draft
      ? {
          viewLabel: 'Warping Companion',
          shafts: draft.shafts || 4,
          treadles: draft.treadles || 6,
          warpEnds,
          weftPicks: draft.weft_picks || 0,
          doubleWidth: Boolean(draft.double_width),
          demoMode: false,
        }
      : null
  );

  const order = useMemo(
    () => (draft ? threadingOrder(draft.threading, warpEnds) : []),
    [draft, warpEnds]
  );

  const manualBrackets = useMemo(
    () => draft?.threading_brackets || [],
    [draft?.threading_brackets]
  );

  const { basePlan, plan, threadingBrackets } = useMemo(() => {
    if (!draft) {
      return { basePlan: null, plan: null, threadingBrackets: [] };
    }
    const autoOrCustomPlan = threadingRepeatPlan({
      epi: draft.epi,
      plannedWidth: draft.planned_width,
      units: draft.units,
      threadCount: warpEnds,
      customCount: draft.threading_repeats,
      customRepeatSequence: draft.custom_threading_repeat,
      nonRepeatedEndsInput: draft.non_repeated_warp_ends,
      manualBrackets,
      warpColors: colors,
      mode: draft.threading_repeat_mode,
    });
    const fallbackRepeatNum = parseFloat(String(draft.threading_repeats || '').replace(/[^\d.]/g, ''));
    const nextBasePlan =
      autoOrCustomPlan ||
      (Number.isFinite(fallbackRepeatNum) && fallbackRepeatNum > 0
        ? threadingRepeatPlan({
            threadCount: warpEnds,
            customCount: fallbackRepeatNum,
            customRepeatSequence: draft.custom_threading_repeat,
            nonRepeatedEndsInput: draft.non_repeated_warp_ends,
            manualBrackets,
            warpColors: colors,
            mode: 'custom',
          })
        : null);
    const nextBracketPlan = !nextBasePlan
      ? planFromThreadingBrackets(manualBrackets, warpEnds, colors)
      : null;
    const nextPlan = nextBasePlan || nextBracketPlan;
    const nextBrackets = [
      ...(nextBasePlan?.fromBrackets ? [] : (nextBasePlan?.brackets || [])),
      ...manualBrackets,
    ];
    return { basePlan: nextBasePlan, plan: nextPlan, threadingBrackets: nextBrackets };
  }, [draft, warpEnds, manualBrackets, colors]);

  const warpingPlan = useMemo(() => {
    if (!draft) {
      return { sets: [], entries: [], totalEnds: 0, totalSets: 0, hasNestedBrackets: false, truncated: false };
    }
    return buildWarpingThreadingPlan({
      threading: draft.threading,
      warpEnds,
      colors: colors.slice(0, warpEnds || colors.length),
      manualBrackets,
      plan,
      customRepeatSequence: draft.custom_threading_repeat,
      nonRepeatedEndsInput: draft.non_repeated_warp_ends,
      mode: draft.threading_repeat_mode,
    });
  }, [draft, warpEnds, colors, manualBrackets, plan]);

  const heddlesPlan = useMemo(
    () =>
      draft
        ? computeShaftHeddlesPlan({
            threading: draft.threading,
            shafts: draft.shafts || 4,
            warpEnds,
            warpingPlan,
            plan,
          })
        : null,
    [draft, warpEnds, warpingPlan, plan]
  );

  const multiProjectSummary = useMemo(() => {
    if (!draft?.multi_project_enabled) return null;
    const rawList = Array.isArray(draft.warp_projects) ? draft.warp_projects : [];
    if (!rawList.length) return null;
    const totalPieces = rawList.reduce(
      (sum, item) => sum + Math.max(1, Math.round(parseFloat(item?.quantity) || 1)),
      0
    );
    const breakdownText = rawList
      .slice(0, 4)
      .map((item, idx) => {
        const qty = Math.max(1, Math.round(parseFloat(item?.quantity) || 1));
        const name = String(item?.name || '').trim() || `Project ${idx + 1}`;
        return `${qty}× ${name}`;
      })
      .join(', ');
    const extraCount = rawList.length > 4 ? ` (+${rawList.length - 4} more)` : '';
    return {
      projectCount: rawList.length,
      totalPieces,
      breakdownText: `${breakdownText}${extraCount}`,
    };
  }, [draft?.multi_project_enabled, draft?.warp_projects]);

  if (isLoading || !session.ready) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <LoomSquirrelLoader size="lg" label="Loading your companion..." />
      </div>
    );
  }

  if (isError || !draft) return <DraftMissing />;

  const totalPlanEnds = warpingPlan.totalEnds || warpEnds;
  const isCompleted = totalPlanEnds > 0 && session.position >= totalPlanEnds;
  const current = totalPlanEnds ? Math.min(Math.max(0, session.position), totalPlanEnds - 1) : 0;
  const activeEntry = warpingPlan.entries[current] || null;
  const color = activeEntry?.color || colors[current] || '#2d1f3d';
  const shaft = activeEntry?.shaft ?? (order[current] || 0);
  const threaded = isCompleted
    ? 100
    : totalPlanEnds
      ? Math.round((current / totalPlanEnds) * 100)
      : 0;
  const units = draft.units || 'in';
  const multiPlan = draft.multi_project_enabled
    ? computeMultiProjectPlan({
        projectNotes: draft,
        weftPicks: draft.weft_picks || 0,
        units,
      })
    : null;
  const lengthInfo = multiPlan?.lengthInfo || lengthNeeded({
    plannedLength: draft.planned_length,
    fringe: draft.fringe,
    loomWaste: draft.loom_waste,
    takeUp: draft.take_up,
    takeUpMode: draft.take_up_mode || 'percent',
    units,
  });
  const totalLengthText = (() => {
    if (!lengthInfo) return '';
    if (units === 'cm') {
      const meters = (lengthInfo.cm ?? lengthInfo.value) / CM_PER_METER;
      return `${formatLength(lengthInfo.cm ?? lengthInfo.value, 'cm', 1)} (${formatMeters(meters)} m)`;
    }
    const inches = lengthInfo.inches ?? lengthInfo.value;
    const yards = Math.round((inches / INCHES_PER_YARD) * 100) / 100;
    return `${formatLength(inches, 'in', 1)} (${yards.toLocaleString(undefined, { maximumFractionDigits: 2 })} yd)`;
  })();

  const commitReed = async () => {
    const value = Number(reed);
    await session.save({
      position: session.position,
      reed_size: Number.isFinite(value) && value > 0 ? value : null,
    });
    if (String(reed || '') !== String(draft.reed_dpi || '')) {
      try {
        const updated = await weavingDraftsApi.update(draftId, { reed_dpi: reed || '' });
        queryClient.setQueryData(['draft', draftId], updated);
        queryClient.invalidateQueries({ queryKey: ['drafts'] });
      } catch {
        // Session still remembers the reed DPI locally.
      }
    }
  };

  const commitReedLength = async () => {
    if (String(reedLength || '') === String(draft.reed_length || '')) return;
    try {
      const updated = await weavingDraftsApi.update(draftId, { reed_length: reedLength || null });
      queryClient.setQueryData(['draft', draftId], updated);
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
    } catch {
      // Ignore if offline
    }
  };

  const handleDoubleWidthChange = async (nextValue) => {
    const next = Boolean(nextValue);
    setDoubleWidth(next);
    try {
      const updated = await weavingDraftsApi.update(draftId, { double_width: next });
      queryClient.setQueryData(['draft', draftId], updated);
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
    } catch {
      // Local state still updates immediately
    }
  };

  return (
    <div className="flex-1 bg-background p-3 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <CompanionHeader kind="warping" draftId={draftId} draftTitle={draft.title} draft={draft} />

        <div className={stickyDraft ? 'sticky top-3 z-30' : ''}>
          <section
            aria-label="Threading and tie-up"
            className={`manila-folder rounded-2xl border bg-card shadow-sm transition-shadow ${
              stickyDraft
                ? 'border-primary/40 bg-card/95 p-3 shadow-md ring-1 ring-primary/20 backdrop-blur-md md:p-3.5'
                : 'border-border p-4'
            }`}
          >
            <div className={`flex flex-wrap items-center justify-between gap-2 ${stickyDraft ? 'mb-2' : 'mb-3'}`}>
              <div className="min-w-0">
                <h2 className="font-heading text-lg font-bold text-foreground">Threading and tie-up</h2>
                {!stickyDraft && (
                  <p className="text-xs text-muted-foreground">
                    The draft as it sits in your editor, with any bracketed repeats.
                  </p>
                )}
              </div>
              <label
                htmlFor="wc-sticky-draft"
                className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-foreground select-none hover:border-primary/40"
              >
                <Pin className={`h-3.5 w-3.5 ${stickyDraft ? 'text-primary' : 'text-muted-foreground'}`} />
                <span>Pin while scrolling</span>
                <Switch
                  id="wc-sticky-draft"
                  checked={stickyDraft}
                  onCheckedChange={handleStickyDraftChange}
                  aria-label="Pin Threading and tie-up while scrolling"
                />
              </label>
            </div>
            <div className={stickyDraft ? 'max-h-[30vh] sm:max-h-[36vh] overflow-y-auto overscroll-contain pr-1' : ''}>
              <DraftImage draft={draft} mode="warp" threadingBrackets={threadingBrackets} />
            </div>
          </section>
        </div>

        <HeddlesPerShaft
          heddlesPlan={heddlesPlan}
          draftId={draftId}
          threadingRepeatsLabel={plan?.label || draft.threading_repeats || ''}
          hasRepeatContribution={Boolean(plan || manualBrackets.length > 0)}
          multiProjectSummary={multiProjectSummary}
        />

        <WarpColorRuns
          draftId={draftId}
          colors={colors.slice(0, warpEnds || colors.length)}
          yarnDetails={draft.yarn_details || []}
          threadingRepeats={plan?.label || draft.threading_repeats || ''}
          repeatPlan={plan?.usesManualBracketTree ? null : plan}
          threadingBrackets={plan?.usesManualBracketTree ? manualBrackets : (plan?.fromBrackets ? [] : manualBrackets)}
          lengthInfo={lengthInfo}
          units={units}
        />

        <WarpEndPanel
          endNumber={totalPlanEnds ? (isCompleted ? totalPlanEnds : current + 1) : 0}
          totalEnds={totalPlanEnds}
          color={color}
          shaft={shaft}
          yarnName={yarnNameFor(draft.yarn_details || [], color)}
          setLabel={activeEntry?.setLabel || ''}
          threadInSet={activeEntry?.threadInSet ?? null}
          setLength={activeEntry?.setLength ?? null}
          isNonRepeating={Boolean(activeEntry?.isNonRepeating)}
          outerContext={activeEntry?.outerContext || ''}
          draftEndNumber={activeEntry?.draftEndNumber ?? null}
          isCompleted={isCompleted}
        />

        <div className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5"
              disabled={totalPlanEnds === 0 || (!isCompleted && current === 0)}
              onClick={() => session.moveTo(isCompleted ? Math.max(0, totalPlanEnds - 1) : Math.max(current - 1, 0))}
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Button>

            {isCompleted ? (
              <Button
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => session.moveTo(0)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart Threading
              </Button>
            ) : totalPlanEnds > 0 && current >= totalPlanEnds - 1 ? (
              <Button
                size="sm"
                className="rounded-full gap-1.5 font-semibold"
                onClick={() => session.moveTo(totalPlanEnds)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Finish Threading
              </Button>
            ) : activeEntry?.isEndOfSet && activeEntry?.hasNextSet ? (
              <Button
                size="sm"
                className="rounded-full gap-1.5 font-semibold"
                onClick={() => session.moveTo(current + 1)}
              >
                Next Set <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                size="sm"
                className="rounded-full gap-1.5"
                disabled={totalPlanEnds === 0}
                onClick={() => session.moveTo(Math.min(current + 1, totalPlanEnds - 1))}
              >
                Next end <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}

            {!isCompleted && current > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto rounded-full gap-1.5 text-muted-foreground"
                onClick={() => session.moveTo(0)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart threading
              </Button>
            )}
          </div>

          {warpingPlan.sets.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {warpingPlan.sets.length <= 16 ? (
                warpingPlan.sets.map((setItem) => {
                  const isActiveSet = !isCompleted && activeEntry?.setIndex === setItem.setIndex;
                  const isDoneSet = isCompleted || current >= setItem.startIndex + setItem.setLength;
                  return (
                    <button
                      key={setItem.id}
                      type="button"
                      onClick={() => session.moveTo(setItem.startIndex)}
                      title={`Jump to ${setItem.setLabel} (Ends ${setItem.startGlobal}–${setItem.endGlobal})`}
                      className={`rounded-full border px-2.5 py-0.5 font-body text-[11px] font-semibold tabular-nums transition-colors ${
                        isActiveSet
                          ? 'border-primary bg-primary text-primary-foreground'
                          : isDoneSet
                            ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
                            : 'border-border bg-muted/40 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      {setItem.setLabel}
                    </button>
                  );
                })
              ) : (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Jump to set:</span>
                  <select
                    value={isCompleted ? warpingPlan.sets.length - 1 : (activeEntry?.setIndex ?? 0)}
                    onChange={(e) => {
                      const target = warpingPlan.sets[Number(e.target.value)];
                      if (target) session.moveTo(target.startIndex);
                    }}
                    className="h-7 rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground tabular-nums"
                  >
                    {warpingPlan.sets.map((setItem) => (
                      <option key={setItem.id} value={setItem.setIndex}>
                        {setItem.setLabel} (Ends {setItem.startGlobal}–{setItem.endGlobal})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          <div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${threaded}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground tabular-nums">
              {isCompleted
                ? `${totalPlanEnds} of ${totalPlanEnds} ends threaded · Complete`
                : activeEntry
                  ? activeEntry.contextText
                  : `${current} of ${totalPlanEnds} ends threaded`}
              {plan ? ` · ${plan.label} threading repeats` : ''}
            </p>
          </div>
        </div>

        <ThreadingOrder
          threading={draft.threading}
          warpEnds={warpEnds}
          currentEnd={isCompleted ? -1 : (activeEntry?.baseEndIndex ?? -1)}
          brackets={threadingBrackets}
          threadingRepeats={plan?.label || draft.threading_repeats || ''}
        />

        <SleyingPlan
          epi={draft.epi}
          reed={reed}
          onReedChange={setReed}
          onReedCommit={commitReed}
          reedLength={reedLength}
          onReedLengthChange={setReedLength}
          onReedLengthCommit={commitReedLength}
          plannedWidth={draft.planned_width}
          totalEnds={plan?.endsNeeded}
          preferTotalEnds={Boolean(plan?.isCustom || (plan?.fromBrackets && !draft.planned_width))}
          units={draft.units || 'in'}
          doubleWidth={doubleWidth}
          onDoubleWidthChange={handleDoubleWidthChange}
        />

        <TieUpPlan
          shafts={draft.shafts || 4}
          treadles={draft.treadles || 6}
          tieUp={draft.tie_up}
          tieUpStates={draft.countermarch_tie_up}
          countermarch={!!draft.countermarch}
          sinkingShaft={!!draft.sinking_shaft}
        />

        {(draft.planned_width || draft.planned_length || draft.fringe || lengthInfo) && (
          <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-foreground">Project details</h2>
            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
              {draft.planned_width && (
                <p>Planned weaving width: {draft.planned_width} {units === 'cm' ? 'cm' : 'in'}</p>
              )}
              {draft.planned_length && (
                <p>Needed finished length: {draft.planned_length} {units === 'cm' ? 'cm' : 'in'}</p>
              )}
              {draft.fringe && (
                <p>Fringe (each end): {draft.fringe} {units === 'cm' ? 'cm' : 'in'}</p>
              )}
              {totalLengthText && (
                <p className="font-medium text-foreground">Total length: {totalLengthText}</p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
