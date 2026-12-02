import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2, RotateCcw } from 'lucide-react';
import CompanionHeader from '@/components/companion/CompanionHeader';
import DraftMissing from '@/components/companion/DraftMissing';
import WarpEndPanel from '@/components/companion/WarpEndPanel';
import WarpColorRuns from '@/components/companion/WarpColorRuns';
import ThreadingOrder from '@/components/companion/ThreadingOrder';
import TieUpPlan from '@/components/companion/TieUpPlan';
import SleyingPlan from '@/components/companion/SleyingPlan';
import useCompanionSession from '@/hooks/useCompanionSession';
import { threadingOrder, yarnNameFor } from '@/lib/companionPlans';
import { threadingRepeatPlan } from '@/lib/threadingRepeats';
import DraftImage from '@/components/companion/DraftImage';

export default function WarpingCompanion() {
  const { draftId } = useParams();
  const [reed, setReed] = useState('');

  const { data: draft, isLoading, isError } = useQuery({
    queryKey: ['draft', draftId],
    queryFn: () => base44.entities.WeavingDraft.get(draftId),
    enabled: !!draftId,
  });
  const session = useCompanionSession({ draftId, kind: 'warping', draftTitle: draft?.title });

  useEffect(() => {
    if (!session.ready) return;
    // Fall back to the Reed DPI saved in the draft's Project Notes.
    setReed(session.reedSize ? String(session.reedSize) : draft?.reed_dpi ? String(draft.reed_dpi) : '');
    // Only seed the reed once the saved session has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.ready, draft?.id]);

  if (isLoading || !session.ready) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-background text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your companion...
      </div>
    );
  }

  if (isError || !draft) return <DraftMissing />;

  const colors = draft.warp_colors || [];
  const warpEnds = draft.warp_ends || colors.length;
  const current = Math.min(session.position, Math.max(warpEnds - 1, 0));
  const order = threadingOrder(draft.threading, warpEnds);
  // The threading repeats worked out for the draft, or the ones marked by hand.
  const plan = threadingRepeatPlan({
    epi: draft.epi,
    plannedWidth: draft.planned_width,
    units: draft.units,
    threadCount: warpEnds,
    customCount: draft.threading_repeats,
    mode: draft.threading_repeat_mode,
  });
  const threadingBrackets = plan?.brackets.length ? plan.brackets : (draft.threading_brackets || []);
  const color = colors[current] || '#2d1f3d';
  const shaft = order[current] || 0;
  const threaded = warpEnds ? Math.round(((current + 1) / warpEnds) * 100) : 0;

  const commitReed = () => {
    const value = Number(reed);
    session.save({
      position: session.position,
      reed_size: Number.isFinite(value) && value > 0 ? value : null,
    });
  };

  return (
    <div className="min-h-screen bg-background p-3 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <CompanionHeader kind="warping" draftId={draftId} draftTitle={draft.title} draft={draft} />

        <WarpColorRuns
          colors={colors}
          yarnDetails={draft.yarn_details || []}
          threadingRepeats={plan?.label || draft.threading_repeats || ''}
        />

        <WarpEndPanel
          endNumber={warpEnds ? current + 1 : 0}
          totalEnds={warpEnds}
          color={color}
          shaft={shaft}
          yarnName={yarnNameFor(draft.yarn_details || [], color)}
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
              disabled={current >= warpEnds - 1}
              onClick={() => session.moveTo(Math.min(current + 1, warpEnds - 1))}
            >
              Next end <ChevronRight className="h-3.5 w-3.5" />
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
              style={{ width: `${threaded}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {current} of {warpEnds} ends threaded
            {plan ? ` · ${plan.label} threading repeats` : ''}
          </p>
        </div>

        <ThreadingOrder
          threading={draft.threading}
          warpEnds={warpEnds}
          currentEnd={current}
          brackets={threadingBrackets}
          threadingRepeats={plan?.label || draft.threading_repeats || ''}
        />

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="mb-3">
            <h2 className="font-heading text-lg font-bold text-foreground">Threading and tie-up</h2>
            <p className="text-xs text-muted-foreground">The draft as it sits in your editor, with any bracketed repeats.</p>
          </div>
          <DraftImage draft={draft} mode="warp" threadingBrackets={threadingBrackets} />
        </section>

        <TieUpPlan
          shafts={draft.shafts || 4}
          treadles={draft.treadles || 6}
          tieUp={draft.tie_up}
          tieUpStates={draft.countermarch_tie_up}
          countermarch={!!draft.countermarch}
          sinkingShaft={!!draft.sinking_shaft}
        />

        <SleyingPlan
          epi={draft.epi}
          reed={reed}
          onReedChange={setReed}
          onReedCommit={commitReed}
        />

        {(draft.planned_width || draft.planned_length) && (
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-foreground">Project details</h2>
            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
              {draft.planned_width && (
                <p>Planned weaving width: {draft.planned_width} {draft.units === 'cm' ? 'cm' : 'in'}</p>
              )}
              {draft.planned_length && (
                <p>Needed woven length: {draft.planned_length} {draft.units === 'cm' ? 'cm' : 'in'}</p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
