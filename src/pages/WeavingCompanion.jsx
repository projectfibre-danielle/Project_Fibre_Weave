import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { completedProjectsApi, weavingDraftsApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, PanelRight, RotateCcw, Sparkles } from 'lucide-react';
import CompanionHeader from '@/components/companion/CompanionHeader';
import DraftMissing from '@/components/companion/DraftMissing';
import PickPanel from '@/components/companion/PickPanel';
import PickSequence from '@/components/companion/PickSequence';
import TieUpPlan from '@/components/companion/TieUpPlan';
import useCompanionSession from '@/hooks/useCompanionSession';
import { detectRepeat, pickSequence, yarnNameFor } from '@/lib/companionPlans';
import { computePickShuttleSequence } from '@/lib/drawdown';
import DraftImage from '@/components/companion/DraftImage';
import WeftColorRuns from '@/components/companion/WeftColorRuns';
import TreadlingWeftColumn from '@/components/companion/TreadlingWeftColumn';
import { formatLength, lengthNeeded, totalPicksNeeded, treadlingRepeatPlan } from '@/lib/projectMath';
import { buildWeavingTreadlingPlan, formatRepeats } from '@/lib/threadingRepeats';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';
import { usePublishDiagnostics } from '@/lib/DiagnosticContext';

export default function WeavingCompanion() {
  const { draftId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [completing, setCompleting] = useState(false);
  const [showTreadlingColumn, setShowTreadlingColumn] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('pfw_weaving_treadling_col') === '1';
    } catch {
      return false;
    }
  });

  const handleTreadlingColumnChange = (checked) => {
    const next = Boolean(checked);
    setShowTreadlingColumn(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('pfw_weaving_treadling_col', next ? '1' : '0');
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

  const picks = useMemo(
    () => pickSequence(draft?.treadling, draft?.weft_picks || 0),
    [draft]
  );
  const session = useCompanionSession({ draftId, kind: 'weaving', draftTitle: draft?.title });

  usePublishDiagnostics(
    draft
      ? {
          viewLabel: 'Weaving Companion',
          shafts: draft.shafts || 4,
          treadles: draft.treadles || 6,
          warpEnds: draft.warp_ends || 0,
          weftPicks: draft.weft_picks || 0,
          doubleWidth: Boolean(draft.double_width),
          demoMode: false,
        }
      : null
  );

  if (isLoading || !session.ready) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <LoomSquirrelLoader size="lg" label="Loading your companion..." />
      </div>
    );
  }

  if (isError || !draft) return <DraftMissing />;

  const total = picks.length;
  const repeat = detectRepeat(picks.map((pressed) => pressed.join('+')));
  const shuttlePlan = draft.double_width
    ? computePickShuttleSequence({
        treadling: draft.treadling,
        treadleLayers: draft.treadle_layers,
        weftPicks: draft.weft_picks || total,
        treadles: draft.treadles || 6,
        foldSide: draft.fold_side === 'right' ? 'right' : 'left',
      })
    : null;
  const lengthInfo = lengthNeeded({
    plannedLength: draft.planned_length,
    fringe: draft.fringe,
    loomWaste: draft.loom_waste,
    takeUp: draft.take_up,
    takeUpMode: draft.take_up_mode,
    units: draft.units,
  });
  const weftColors = draft.weft_colors || [];
  const plan = treadlingRepeatPlan({
    ppi: draft.ppi,
    lengthValue: lengthInfo?.wovenWithTakeUp,
    lengthInches: lengthInfo?.wovenWithTakeUpInches,
    weftPicks: draft.weft_picks || total,
    customCount: draft.treadling_repeats,
    mode: draft.treadling_repeat_mode,
  });
  const repeats = plan ? Math.max(1, Math.ceil(plan.total)) : null;
  const repeatsLabel = plan ? formatRepeats(plan.total) : '';
  const plannedTotalPicks = totalPicksNeeded({
    weftPicks: draft.weft_picks || total,
    treadlingRepeats: plan?.total,
  });
  const treadlingPlan = buildWeavingTreadlingPlan({
    picks,
    weftPicks: draft.weft_picks || total,
    colors: weftColors,
    manualBrackets: draft.treadling_brackets || [],
    plan,
    shuttleByPick: shuttlePlan?.byPick || null,
  });
  const totalPlanPicks = treadlingPlan.totalPicks || total;
  const isCompleted = totalPlanPicks > 0 && session.position >= totalPlanPicks;
  const current = totalPlanPicks ? Math.min(Math.max(0, session.position), totalPlanPicks - 1) : 0;
  const activeEntry = treadlingPlan.entries[current] || null;
  const treadles = activeEntry?.treadles || picks[current] || [];
  const lastPick = totalPlanPicks > 0 && !isCompleted && current >= totalPlanPicks - 1;
  const woven = isCompleted
    ? 100
    : totalPlanPicks
      ? Math.round((current / totalPlanPicks) * 100)
      : 0;
  const currentShuttle = activeEntry?.shuttleStep || shuttlePlan?.byPick?.[current] || null;
  const weftColor = activeEntry?.color || weftColors[current] || '';

  const jumpToBasePick = (basePickIndex, globalPickNumber = null) => {
    if (Number.isFinite(globalPickNumber) && globalPickNumber >= 1) {
      session.moveTo(Math.min(Math.max(0, globalPickNumber - 1), Math.max(0, totalPlanPicks - 1)));
      return;
    }
    const currentSetIdx = activeEntry?.setIndex ?? 0;
    const matchInSet = treadlingPlan.entries.find(
      (entry) => entry.setIndex === currentSetIdx && entry.basePickIndex === basePickIndex
    );
    const firstMatch = matchInSet || treadlingPlan.entries.find((entry) => entry.basePickIndex === basePickIndex);
    session.moveTo(firstMatch ? firstMatch.globalIndex : basePickIndex);
  };

  const handleWeaveComplete = async () => {
    if (completing) return;
    setCompleting(true);
    try {
      try {
        confetti({
          particleCount: 95,
          spread: 75,
          origin: { y: 0.7 },
        });
      } catch {
        // Confetti is decorative; ignore canvas errors
      }

      const basePayload = {
        draft_title: draft.title || 'Untitled Draft',
        units: draft.units || 'in',
        weaving_width: draft.planned_width || null,
        planned_length: draft.planned_length || null,
        fringe: draft.fringe || null,
        ppi: draft.ppi || null,
        epi: draft.epi || null,
        reed_dpi: draft.reed_dpi || null,
        reed_length: draft.reed_length || null,
        total_picks: plannedTotalPicks || null,
        yarn_details: draft.yarn_details || [],
        draft_snapshot: draft,
      };

      const saveCompleted = async () => {
        const existing = await completedProjectsApi.getByDraftId(draft.id);
        if (!existing) {
          return completedProjectsApi.create({
            ...basePayload,
            draft_id: draft.id,
            yarn_deducted: false,
            notes: '',
          });
        }
        return completedProjectsApi.update(existing.id, basePayload);
      };

      const [record] = await Promise.all([
        saveCompleted(),
        new Promise((resolve) => setTimeout(resolve, 1100)),
      ]);

      if (user?.id) {
        queryClient.setQueryData(['completed-projects', user.id], (prev) => {
          const list = Array.isArray(prev) ? prev : [];
          return [record, ...list.filter((item) => item.id !== record.id)];
        });
      }
      queryClient.invalidateQueries({ queryKey: ['completed-projects'] });
      navigate(`/completed/${record.id}`, {
        state: {
          justCompleted: true,
          completedProject: record,
          draft,
        },
      });
    } catch (err) {
      toast.error(err?.message || 'Could not save completed project.');
      setCompleting(false);
    }
  };

  if (completing) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <div
          role="status"
          aria-live="polite"
          className="manila-folder mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-primary/30 bg-card p-8 text-center shadow-sm"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Sparkles className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-heading text-2xl text-foreground">
              Congratulations weaver; project complete
            </h1>
            <p className="font-body text-xs text-muted-foreground">
              Saving your completed project note card...
            </p>
          </div>
          <LoomSquirrelLoader size="md" label="" />
        </div>
      </div>
    );
  }

  const treadlingColumnToggle = (
    <label
      htmlFor="wc-treadling-column"
      className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground select-none hover:border-primary/40 whitespace-nowrap"
    >
      <PanelRight className={`h-3.5 w-3.5 ${showTreadlingColumn ? 'text-primary' : 'text-muted-foreground'}`} />
      <span>Treadling &amp; Weft Column</span>
      <Switch
        id="wc-treadling-column"
        checked={showTreadlingColumn}
        onCheckedChange={handleTreadlingColumnChange}
        aria-label="Toggle Treadling and Weft Column"
      />
    </label>
  );

  return (
    <div className="flex-1 bg-background p-3 md:p-6">
      <div className={`mx-auto space-y-4 ${showTreadlingColumn ? 'max-w-6xl' : 'max-w-5xl'}`}>
        <CompanionHeader
          kind="weaving"
          draftId={draftId}
          draftTitle={draft.title}
          draft={draft}
          extraControl={treadlingColumnToggle}
        />

        <div
          className={
            showTreadlingColumn
              ? 'grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_270px] lg:grid-cols-[minmax(0,1fr)_320px] md:items-start'
              : 'space-y-4'
          }
        >
          <div className="min-w-0 space-y-4 order-2 md:order-1">
            <PickPanel
          pickNumber={totalPlanPicks ? (isCompleted ? totalPlanPicks : current + 1) : 0}
          totalPicks={totalPlanPicks}
          treadles={treadles}
          shafts={draft.shafts || 4}
          tieUp={draft.tie_up}
          tieUpStates={draft.countermarch_tie_up}
          countermarch={!!draft.countermarch}
          sinkingShaft={!!draft.sinking_shaft}
          lastPick={lastPick}
          color={weftColor}
          yarnName={yarnNameFor(draft.yarn_details || [], weftColor)}
          shuttleStep={currentShuttle}
          edges={shuttlePlan?.edges || null}
          setLabel={activeEntry?.setLabel || ''}
          pickInSet={activeEntry?.pickInSet ?? null}
          setLength={activeEntry?.setLength ?? null}
          isNonRepeating={Boolean(activeEntry?.isNonRepeating)}
          outerContext={activeEntry?.outerContext || ''}
          draftPickNumber={activeEntry?.draftPickNumber ?? null}
          isCompleted={isCompleted}
        />

        <div className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5"
              disabled={totalPlanPicks === 0 || (!isCompleted && current === 0)}
              onClick={() => session.moveTo(isCompleted ? Math.max(0, totalPlanPicks - 1) : Math.max(current - 1, 0))}
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Button>

            {isCompleted ? (
              <Button
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => session.moveTo(0)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart Weaving
              </Button>
            ) : totalPlanPicks > 0 && current >= totalPlanPicks - 1 ? (
              <Button
                size="sm"
                className="rounded-full gap-1.5 font-semibold"
                onClick={() => session.moveTo(totalPlanPicks)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Finish Weaving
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
                disabled={totalPlanPicks === 0}
                onClick={() => session.moveTo(Math.min(current + 1, totalPlanPicks - 1))}
              >
                Next pick <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}

            {!isCompleted && current > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto rounded-full gap-1.5 text-muted-foreground"
                onClick={() => session.moveTo(0)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart weaving
              </Button>
            )}
          </div>

          {treadlingPlan.sets.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {treadlingPlan.sets.length <= 16 ? (
                treadlingPlan.sets.map((setItem) => {
                  const isActiveSet = !isCompleted && activeEntry?.setIndex === setItem.setIndex;
                  const isDoneSet = isCompleted || current >= setItem.startIndex + setItem.setLength;
                  return (
                    <button
                      key={setItem.id}
                      type="button"
                      onClick={() => session.moveTo(setItem.startIndex)}
                      title={`Jump to ${setItem.setLabel} (Picks ${setItem.startGlobal}–${setItem.endGlobal})`}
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
                    value={isCompleted ? treadlingPlan.sets.length - 1 : (activeEntry?.setIndex ?? 0)}
                    onChange={(e) => {
                      const target = treadlingPlan.sets[Number(e.target.value)];
                      if (target) session.moveTo(target.startIndex);
                    }}
                    className="h-7 rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground tabular-nums"
                  >
                    {treadlingPlan.sets.map((setItem) => (
                      <option key={setItem.id} value={setItem.setIndex}>
                        {setItem.setLabel} (Picks {setItem.startGlobal}–{setItem.endGlobal})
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
                style={{ width: `${woven}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground tabular-nums">
              {isCompleted
                ? `${totalPlanPicks} of ${totalPlanPicks} picks woven · Complete`
                : activeEntry
                  ? `${activeEntry.contextText}${activeEntry.treadles.length ? ` • ${activeEntry.treadleLabel}` : ''} · your place is saved as you go`
                  : `${current} of ${totalPlanPicks} picks woven · your place is saved as you go`}
            </p>

            {repeat.count > 1 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Treadling repeats every {repeat.period} picks · {repeat.count} times
              </p>
            )}
            {repeatsLabel && (
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                Weave the treadling {repeatsLabel}
                {plannedTotalPicks ? ` (${plannedTotalPicks.toLocaleString()} total picks)` : ''} to reach {lengthInfo ? formatLength(lengthInfo.wovenWithTakeUp, lengthInfo.units) : 'the length needed'}.
              </p>
            )}
          </div>
        </div>

        <PickSequence
          picks={picks}
          current={isCompleted ? -1 : (activeEntry?.basePickIndex ?? 0)}
          brackets={draft.treadling_brackets || []}
          shuttleByPick={shuttlePlan?.byPick || null}
          onJump={jumpToBasePick}
        />

        <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="mb-3">
            <h2 className="font-heading text-lg font-bold text-foreground">Drawdown and treadling</h2>
            <p className="text-xs text-muted-foreground">The draft as it sits in your editor, with any bracketed repeats.</p>
          </div>
          <DraftImage draft={draft} mode="weave" />
        </section>

        <WeftColorRuns
          draftId={draftId}
          colors={weftColors}
          picks={picks}
          currentPick={isCompleted ? -1 : (activeEntry?.basePickIndex ?? 0)}
          onJumpPick={jumpToBasePick}
          yarnDetails={draft.yarn_details || []}
          brackets={draft.treadling_brackets || []}
          treadlingPlan={plan}
          repeats={repeats}
          repeatsLabel={repeatsLabel}
          totalPicks={plannedTotalPicks || totalPlanPicks}
        />

        <TieUpPlan
          shafts={draft.shafts || 4}
          treadles={draft.treadles || 6}
          tieUp={draft.tie_up}
          tieUpStates={draft.countermarch_tie_up}
          countermarch={!!draft.countermarch}
          sinkingShaft={!!draft.sinking_shaft}
          activeTreadles={isCompleted ? [] : treadles}
        />

        {draft.notes && (
          <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-foreground">Draft notes</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{draft.notes}</p>
          </section>
        )}

        <section className="manila-folder rounded-2xl border border-primary/30 bg-card p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-bold text-foreground">Finished weaving?</h2>
            <p className="text-xs text-muted-foreground font-body">
              Record off-the-loom and wet-finishing measurements, take-up, shrinkage, and subtract used yarn from your stash.
            </p>
          </div>
            <Button
              type="button"
              size="lg"
              disabled={completing}
              onClick={handleWeaveComplete}
              className="rounded-full gap-2 font-body font-semibold whitespace-nowrap shrink-0"
            >
              {completing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Weave Complete
            </Button>
          </section>
          </div>

          {showTreadlingColumn && (
            <aside className="order-1 md:order-2 md:sticky md:top-3 z-20 min-w-0">
              <TreadlingWeftColumn
                draft={draft}
                picks={picks}
                currentBasePick={isCompleted ? -1 : (activeEntry?.basePickIndex ?? 0)}
                isCompleted={isCompleted}
                activeEntry={activeEntry}
                onJumpPick={jumpToBasePick}
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
