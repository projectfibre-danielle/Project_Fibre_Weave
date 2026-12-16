import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { weavingDraftsApi } from '@/lib/supabaseDb';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import CompanionHeader from '@/components/companion/CompanionHeader';
import DraftMissing from '@/components/companion/DraftMissing';
import WarpEndPanel from '@/components/companion/WarpEndPanel';
import WarpColorRuns from '@/components/companion/WarpColorRuns';
import ThreadingOrder from '@/components/companion/ThreadingOrder';
import TieUpPlan from '@/components/companion/TieUpPlan';
import SleyingPlan from '@/components/companion/SleyingPlan';
import useCompanionSession from '@/hooks/useCompanionSession';
import { threadingOrder, yarnNameFor } from '@/lib/companionPlans';
import { CM_PER_METER, INCHES_PER_YARD, formatLength, formatMeters, lengthNeeded } from '@/lib/projectMath';
import { planFromThreadingBrackets, threadingRepeatPlan } from '@/lib/threadingRepeats';
import DraftImage from '@/components/companion/DraftImage';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';

export default function WarpingCompanion() {
  const { draftId } = useParams();
  const queryClient = useQueryClient();
  const [reed, setReed] = useState('');
  const [reedLength, setReedLength] = useState('');
  const [doubleWidth, setDoubleWidth] = useState(false);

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

  if (isLoading || !session.ready) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <LoomSquirrelLoader size="lg" label="Loading your companion..." />
      </div>
    );
  }

  if (isError || !draft) return <DraftMissing />;

  const colors = draft.warp_colors || [];
  const warpEnds = draft.warp_ends || colors.length;
  const current = Math.min(session.position, Math.max(warpEnds - 1, 0));
  const order = threadingOrder(draft.threading, warpEnds);
  // The threading repeats worked out for the draft, or the ones marked by hand.
  const manualBrackets = draft.threading_brackets || [];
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
  const basePlan =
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
  const bracketPlan = !basePlan
    ? planFromThreadingBrackets(manualBrackets, warpEnds, colors)
    : null;
  const plan = basePlan || bracketPlan;
  const threadingBrackets = [
    ...(basePlan?.fromBrackets ? [] : (basePlan?.brackets || [])),
    ...manualBrackets,
  ];
  const color = colors[current] || '#2d1f3d';
  const shaft = order[current] || 0;
  const threaded = warpEnds ? Math.round(((current + 1) / warpEnds) * 100) : 0;
  const units = draft.units || 'in';
  const lengthInfo = lengthNeeded({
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
          endNumber={warpEnds ? current + 1 : 0}
          totalEnds={warpEnds}
          color={color}
          shaft={shaft}
          yarnName={yarnNameFor(draft.yarn_details || [], color)}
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

        <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm">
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
