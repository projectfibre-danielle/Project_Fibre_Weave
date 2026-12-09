import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { completedProjectsApi, weavingDraftsApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, RotateCcw, Sparkles } from 'lucide-react';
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
import { formatLength, lengthNeeded, totalPicksNeeded, treadlingRepeatPlan } from '@/lib/projectMath';
import { formatRepeats } from '@/lib/threadingRepeats';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';

export default function WeavingCompanion() {
  const { draftId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [completing, setCompleting] = useState(false);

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

  if (isLoading || !session.ready) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <LoomSquirrelLoader size="lg" label="Loading your companion..." />
      </div>
    );
  }

  if (isError || !draft) return <DraftMissing />;

  const total = picks.length;
  const current = Math.min(session.position, Math.max(total - 1, 0));
  const treadles = picks[current] || [];
  const lastPick = total > 0 && current >= total - 1;
  const repeat = detectRepeat(picks.map((pressed) => pressed.join('+')));
  const woven = total ? Math.round((current / total) * 100) : 0;
  const shuttlePlan = draft.double_width
    ? computePickShuttleSequence({
        treadling: draft.treadling,
        treadleLayers: draft.treadle_layers,
        weftPicks: draft.weft_picks || total,
        treadles: draft.treadles || 6,
        foldSide: draft.fold_side === 'right' ? 'right' : 'left',
      })
    : null;
  const currentShuttle = shuttlePlan?.byPick?.[current] || null;
  const lengthInfo = lengthNeeded({
    plannedLength: draft.planned_length,
    fringe: draft.fringe,
    loomWaste: draft.loom_waste,
    takeUp: draft.take_up,
    takeUpMode: draft.take_up_mode,
    units: draft.units,
  });
  const weftColors = draft.weft_colors || [];
  const weftColor = weftColors[current] || '';
  const plan = treadlingRepeatPlan({
    ppi: draft.ppi,
    lengthValue: lengthInfo?.wovenWithTakeUp,
    lengthInches: lengthInfo?.wovenWithTakeUpInches,
    weftPicks: draft.weft_picks || total,
    customCount: draft.treadling_repeats,
    mode: draft.treadling_repeat_mode,
  });
  const repeats = plan ? Math.max(1, Math.ceil(plan.total)) : null;
  const repeatsLabel = plan ? `${formatRepeats(plan.total)}x` : '';
  const plannedTotalPicks = totalPicksNeeded({
    weftPicks: draft.weft_picks || total,
    treadlingRepeats: plan?.total,
  });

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

  return (
    <div className="flex-1 bg-background p-3 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <CompanionHeader kind="weaving" draftId={draftId} draftTitle={draft.title} draft={draft} />

        <PickPanel
          pickNumber={total ? current + 1 : 0}
          totalPicks={total}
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
        />

        <div className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5"
              disabled={current === 0}
              onClick={() => session.moveTo(Math.max(current - 1, 0))}
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Button>
            <Button
              size="sm"
              className="rounded-full gap-1.5"
              disabled={lastPick}
              onClick={() => session.moveTo(Math.min(current + 1, total - 1))}
            >
              Next pick <ChevronRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full gap-1.5 text-muted-foreground"
              onClick={() => session.moveTo(0)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Start over
            </Button>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${woven}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {current} of {total} picks woven · your place is saved as you go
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

        <PickSequence
          picks={picks}
          current={current}
          brackets={draft.treadling_brackets || []}
          shuttleByPick={shuttlePlan?.byPick || null}
          onJump={(index) => session.moveTo(index)}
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
          currentPick={current}
          onJumpPick={(index) => session.moveTo(index)}
          yarnDetails={draft.yarn_details || []}
          brackets={draft.treadling_brackets || []}
          treadlingPlan={plan}
          repeats={repeats}
          repeatsLabel={repeatsLabel}
          totalPicks={plannedTotalPicks}
        />

        <TieUpPlan
          shafts={draft.shafts || 4}
          treadles={draft.treadles || 6}
          tieUp={draft.tie_up}
          tieUpStates={draft.countermarch_tie_up}
          countermarch={!!draft.countermarch}
          sinkingShaft={!!draft.sinking_shaft}
          activeTreadles={treadles}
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
    </div>
  );
}
