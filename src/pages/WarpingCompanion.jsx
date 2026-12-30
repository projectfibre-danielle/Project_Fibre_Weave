import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { weavingDraftsApi } from '@/lib/supabaseDb';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import CompanionHeader from '@/components/companion/CompanionHeader';
import CompanionSection from '@/components/companion/CompanionSection';
import DraftMissing from '@/components/companion/DraftMissing';
import WarpEndPanel from '@/components/companion/WarpEndPanel';
import WarpColorRuns from '@/components/companion/WarpColorRuns';
import ThreadingOrder from '@/components/companion/ThreadingOrder';
import HeddlesPerShaft from '@/components/companion/HeddlesPerShaft';
import TieUpPlan from '@/components/companion/TieUpPlan';
import SleyingPlan from '@/components/companion/SleyingPlan';
import useCompanionSession from '@/hooks/useCompanionSession';
import useSessionCollapse from '@/hooks/useSessionCollapse';
import { useTryDraft } from '@/lib/TryDraftContext';
import { computeShaftHeddlesPlan, threadingOrder, yarnNameFor } from '@/lib/companionPlans';
import { CM_PER_METER, INCHES_PER_YARD, computeMultiProjectPlan, formatLength, formatMeters, lengthNeeded, resolveStartEndFringe } from '@/lib/projectMath';
import { buildWarpingThreadingPlan, planFromThreadingBrackets, threadingRepeatPlan } from '@/lib/threadingRepeats';
import DraftImage from '@/components/companion/DraftImage';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';
import { usePublishDiagnostics } from '@/lib/DiagnosticContext';

export default function WarpingCompanion({ demoMode = false }) {
  const { draftId } = useParams();
  const queryClient = useQueryClient();
  const tryDraft = useTryDraft();
  const [reed, setReed] = useState('');
  const [reedLength, setReedLength] = useState('');
  const [doubleWidth, setDoubleWidth] = useState(false);
  const [localStickyDraft, setLocalStickyDraft] = useState(() => {
    if (demoMode || typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('pfw_warping_sticky_draft') === '1';
    } catch {
      return false;
    }
  });

  const stickyDraft = demoMode
    ? Boolean(tryDraft.companionState?.stickyDraft)
    : localStickyDraft;

  const handleStickyDraftChange = (checked) => {
    const next = Boolean(checked);
    if (demoMode) {
      tryDraft.updateCompanionState({ stickyDraft: next });
      return;
    }
    setLocalStickyDraft(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('pfw_warping_sticky_draft', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
  };

  const { data: fetchedDraft, isLoading, isError } = useQuery({
    queryKey: ['draft', draftId],
    queryFn: () => weavingDraftsApi.get(draftId),
    enabled: !demoMode && !!draftId,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const draft = demoMode ? tryDraft.tryCompanionDraft : fetchedDraft;
  const effectiveDraftId = demoMode ? 'try-demo' : draftId;
  const session = useCompanionSession({
    draftId: effectiveDraftId,
    kind: 'warping',
    draftTitle: draft?.title,
    demoMode,
  });
  const { isCollapsed, toggleSection } = useSessionCollapse(
    'warping',
    demoMode ? 'try' : draftId
  );

  useEffect(() => {
    if (!session.ready) return;
    // Sync from latest draft notes first, falling back to companion session reed size.
    setReed(draft?.reed_dpi ? String(draft.reed_dpi) : session.reedSize ? String(session.reedSize) : '');
    setReedLength(draft?.reed_length ? String(draft.reed_length) : '');
    setDoubleWidth(Boolean(draft?.double_width));
  }, [session.ready, session.reedSize, draft?.id, draft?.reed_dpi, draft?.reed_length, draft?.double_width, draft?.updated_date]);

  const colors = useMemo(() => draft?.warp_colors || [], [draft?.warp_colors]);
  const warpEnds = draft ? (draft.warp_ends || colors.length) : 0;

  usePublishDiagnostics(
    draft
      ? {
          viewLabel: demoMode ? 'Warping Companion (Try It Out)' : 'Warping Companion',
          shafts: draft.shafts || 4,
          treadles: draft.treadles || 6,
          warpEnds,
          weftPicks: draft.weft_picks || 0,
          doubleWidth: Boolean(draft.double_width),
          demoMode,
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

  const { plan, threadingBrackets } = useMemo(() => {
    if (!draft) {
      return { plan: null, threadingBrackets: [] };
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
    return { plan: nextPlan, threadingBrackets: nextBrackets };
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

  if (!demoMode && (isLoading || !session.ready)) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <LoomSquirrelLoader size="lg" label="Loading your companion..." />
      </div>
    );
  }

  if (!demoMode && (isError || !draft)) return <DraftMissing />;
  if (!draft) return <DraftMissing />;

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
  const resolvedFringe = resolveStartEndFringe(draft);
  const lengthInfo = multiPlan?.lengthInfo || lengthNeeded({
    plannedLength: draft.planned_length,
    startFringe: draft.outer_fringe_start,
    endFringe: draft.outer_fringe_end,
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
    if (demoMode) {
      if (String(reed || '') !== String(draft.reed_dpi || '')) {
        tryDraft.updateTryProjectNotes({ reed_dpi: reed || '' });
      }
      return;
    }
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
    if (demoMode) {
      tryDraft.updateTryProjectNotes({ reed_length: reedLength || '' });
      return;
    }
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
    if (demoMode) {
      tryDraft.updateTryProjectNotes({ double_width: next });
      return;
    }
    try {
      const updated = await weavingDraftsApi.update(draftId, { double_width: next });
      queryClient.setQueryData(['draft', draftId], updated);
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
    } catch {
      // Local state still updates immediately
    }
  };

  const controlsCollapsed = isCollapsed('controls');
  const detailsCollapsed = isCollapsed('details');

  return (
    <div className="flex-1 bg-background p-3 pb-8 md:p-6 md:pb-10">
      <div className="mx-auto max-w-5xl space-y-4">
        <CompanionHeader
          kind="warping"
          draftId={effectiveDraftId}
          draftTitle={draft.title}
          draft={draft}
          demoMode={demoMode}
        />

        {demoMode && (
          <div className="manila-folder-compact flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
            <div className="space-y-0.5 min-w-0">
              <p className="font-heading text-sm font-semibold text-foreground">
                Local Demo Mode — Warping Companion
              </p>
              <p className="font-body text-xs text-muted-foreground">
                Explore Warp color order, Total heddles per shaft, step-by-step threading, and the centered Reed Sleying Plan with your sample draft. Nothing is saved or sent to our servers, and exporting or printing is disabled until you sign in.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button asChild variant="outline" size="sm" className="rounded-full border-primary/30 bg-card/80 text-primary hover:bg-card">
                <Link to="/try">Back to Draft</Link>
              </Button>
              <Button asChild size="sm" className="rounded-full">
                <Link to="/login">Sign in to save</Link>
              </Button>
            </div>
          </div>
        )}

        {/* Only non-collapsible box in Warping Companion: supports Pin while scrolling */}
        <CompanionSection
          ariaLabel="Threading and tie-up"
          title="Threading and tie-up"
          subtitle="The draft as it sits in your editor, with any bracketed repeats."
          pinnable
          pinned={stickyDraft}
          onPinnedChange={handleStickyDraftChange}
          pinId="wc-sticky-draft"
          pinAriaLabel="Pin Threading and tie-up while scrolling"
          bodyId="wc-draft-top-body"
          bodyClassName={stickyDraft ? 'max-h-[30vh] sm:max-h-[36vh] overflow-y-auto overscroll-contain pr-1' : ''}
        >
          <DraftImage draft={draft} mode="warp" threadingBrackets={threadingBrackets} />
        </CompanionSection>

        <WarpColorRuns
          draftId={effectiveDraftId}
          colors={colors.slice(0, warpEnds || colors.length)}
          yarnDetails={draft.yarn_details || []}
          threadingRepeats={plan?.label || draft.threading_repeats || ''}
          repeatPlan={plan?.usesManualBracketTree ? null : plan}
          threadingBrackets={plan?.usesManualBracketTree ? manualBrackets : (plan?.fromBrackets ? [] : manualBrackets)}
          lengthInfo={lengthInfo}
          units={units}
          isTryMode={demoMode}
          collapsed={isCollapsed('warpColors')}
          onToggleCollapse={() => toggleSection('warpColors')}
        />

        <HeddlesPerShaft
          heddlesPlan={heddlesPlan}
          draftId={effectiveDraftId}
          isTryMode={demoMode}
          threadingRepeatsLabel={plan?.label || draft.threading_repeats || ''}
          hasRepeatContribution={Boolean(plan || manualBrackets.length > 0)}
          multiProjectSummary={multiProjectSummary}
          collapsed={isCollapsed('heddles')}
          onToggleCollapse={() => toggleSection('heddles')}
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
          collapsed={isCollapsed('nowThreading')}
          onToggleCollapse={() => toggleSection('nowThreading')}
        />

        <CompanionSection
          title="Threading controls & progress"
          collapsedSummary={
            isCompleted
              ? `${totalPlanEnds} of ${totalPlanEnds} ends · Complete`
              : `${current} of ${totalPlanEnds} ends (${threaded}%)`
          }
          collapsed={controlsCollapsed}
          onToggleCollapse={() => toggleSection('controls')}
          bodyId="wc-threading-controls-body"
          bodyClassName="space-y-3"
        >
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
        </CompanionSection>

        <ThreadingOrder
          threading={draft.threading}
          warpEnds={warpEnds}
          currentEnd={isCompleted ? -1 : (activeEntry?.baseEndIndex ?? -1)}
          brackets={threadingBrackets}
          threadingRepeats={plan?.label || draft.threading_repeats || ''}
          collapsed={isCollapsed('threadingOrder')}
          onToggleCollapse={() => toggleSection('threadingOrder')}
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
          collapsed={isCollapsed('sleyingPlan')}
          onToggleCollapse={() => toggleSection('sleyingPlan')}
        />

        <TieUpPlan
          shafts={draft.shafts || 4}
          treadles={draft.treadles || 6}
          tieUp={draft.tie_up}
          tieUpStates={draft.countermarch_tie_up}
          countermarch={!!draft.countermarch}
          sinkingShaft={!!draft.sinking_shaft}
          collapsed={isCollapsed('tieUpPlan')}
          onToggleCollapse={() => toggleSection('tieUpPlan')}
        />

        {(draft.planned_width || draft.planned_length || resolvedFringe.hasExplicit || resolvedFringe.fringeTotal > 0 || lengthInfo) && (
          <CompanionSection
            title="Project details"
            collapsedSummary={totalLengthText || (draft.planned_width ? `Width: ${draft.planned_width} ${units === 'cm' ? 'cm' : 'in'}` : null)}
            collapsed={detailsCollapsed}
            onToggleCollapse={() => toggleSection('details')}
            bodyId="wc-project-details-body"
            bodyClassName="space-y-1 text-sm text-muted-foreground"
          >
            {draft.planned_width && (
              <p>Planned weaving width: {draft.planned_width} {units === 'cm' ? 'cm' : 'in'}</p>
            )}
            {draft.planned_length && (
              <p>Needed finished length: {draft.planned_length} {units === 'cm' ? 'cm' : 'in'}</p>
            )}
            {(resolvedFringe.hasExplicit || resolvedFringe.fringeTotal > 0) && (
              <>
                <p>Start fringe: {resolvedFringe.startFringe} {units === 'cm' ? 'cm' : 'in'}</p>
                <p>End fringe: {resolvedFringe.endFringe} {units === 'cm' ? 'cm' : 'in'}</p>
              </>
            )}
            {totalLengthText && (
              <p className="font-medium text-foreground">Total length: {totalLengthText}</p>
            )}
          </CompanionSection>
        )}
      </div>
    </div>
  );
}
