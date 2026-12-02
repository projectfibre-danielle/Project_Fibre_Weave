import React, { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2, RotateCcw } from 'lucide-react';
import CompanionHeader from '@/components/companion/CompanionHeader';
import DraftMissing from '@/components/companion/DraftMissing';
import PickPanel from '@/components/companion/PickPanel';
import PickSequence from '@/components/companion/PickSequence';
import TieUpPlan from '@/components/companion/TieUpPlan';
import useCompanionSession from '@/hooks/useCompanionSession';
import { detectRepeat, pickSequence, yarnNameFor } from '@/lib/companionPlans';
import DraftImage from '@/components/companion/DraftImage';
import WeftColorRuns from '@/components/companion/WeftColorRuns';
import { formatLength, lengthNeeded, treadlingRepeatPlan } from '@/lib/projectMath';

export default function WeavingCompanion() {
  const { draftId } = useParams();

  const { data: draft, isLoading, isError } = useQuery({
    queryKey: ['draft', draftId],
    queryFn: () => base44.entities.WeavingDraft.get(draftId),
    enabled: !!draftId,
  });

  const picks = useMemo(
    () => pickSequence(draft?.treadling, draft?.weft_picks || 0),
    [draft]
  );
  const session = useCompanionSession({ draftId, kind: 'weaving', draftTitle: draft?.title });

  if (isLoading || !session.ready) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-background text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your companion...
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
  const lengthInfo = lengthNeeded({
    plannedLength: draft.planned_length,
    loomWaste: draft.loom_waste,
    takeUp: draft.take_up,
    takeUpMode: draft.take_up_mode,
    units: draft.units,
  });
  const weftColors = draft.weft_colors || [];
  const weftColor = weftColors[current] || '';
  const plan = treadlingRepeatPlan({
    ppi: draft.ppi,
    lengthInches: lengthInfo?.wovenWithTakeUpInches,
    weftPicks: draft.weft_picks,
    customCount: draft.treadling_repeats,
    mode: draft.treadling_repeat_mode,
  });
  const repeats = plan ? Math.max(1, Math.ceil(plan.total)) : null;

  return (
    <div className="min-h-screen bg-background p-3 md:p-6">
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
        />

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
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
          {repeats && (
            <p className="mt-1 text-xs text-muted-foreground">
              Weave the treadling {`${repeats}x`} to reach {lengthInfo ? formatLength(lengthInfo.wovenWithTakeUp, lengthInfo.units) : 'the length needed'}.
            </p>
          )}
        </div>

        <PickSequence picks={picks} current={current} onJump={(index) => session.moveTo(index)} />

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="mb-3">
            <h2 className="font-heading text-lg font-bold text-foreground">Drawdown and treadling</h2>
            <p className="text-xs text-muted-foreground">The draft as it sits in your editor, with any bracketed repeats.</p>
          </div>
          <DraftImage draft={draft} mode="weave" />
        </section>

        <WeftColorRuns
          colors={weftColors}
          yarnDetails={draft.yarn_details || []}
          brackets={draft.treadling_brackets || []}
          repeats={repeats}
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
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-foreground">Draft notes</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{draft.notes}</p>
          </section>
        )}
      </div>
    </div>
  );
}
