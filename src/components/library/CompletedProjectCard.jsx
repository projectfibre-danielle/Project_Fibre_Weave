import React, { memo, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowUpRight, CheckCircle2, Trash2 } from 'lucide-react';
import { formatRelativeTime } from '@/lib/timeFormat';
import { totalPicksNeeded, treadlingRepeatPlan, unitLabel, wetFinishingMetrics, lengthNeeded } from '@/lib/projectMath';
import DraftPreviewCanvas from '@/components/library/DraftPreviewCanvas';
import { extractLegacyPreviewUrl, hasDraftGridData } from '@/lib/compactDraftSnapshot';

function CompletedProjectCard({ project, draft = null, onDelete }) {
  const rawSnapshot = project.draft_snapshot || draft || {};
  const snapshot = hasDraftGridData(rawSnapshot) ? rawSnapshot : (draft || rawSnapshot);
  const units = project.units || snapshot.units || draft?.units || 'in';

  const liveTitle = draft?.title?.trim();
  const savedTitle = project.draft_title?.trim();
  const rawTitle = project.title?.trim();
  const snapshotTitle = snapshot.title?.trim();
  const draftTitle =
    (liveTitle && liveTitle !== 'Untitled Draft' ? liveTitle : null) ||
    (savedTitle && savedTitle !== 'Untitled Draft' ? savedTitle : null) ||
    (rawTitle && rawTitle !== 'Untitled Draft' ? rawTitle : null) ||
    (snapshotTitle && snapshotTitle !== 'Untitled Draft' ? snapshotTitle : null) ||
    liveTitle ||
    savedTitle ||
    rawTitle ||
    snapshotTitle ||
    'Untitled Draft';

  const compactMeta = snapshot.compact_draft;
  const shafts = snapshot.shafts || compactMeta?.s || draft?.shafts || 4;
  const treadles = snapshot.treadles || compactMeta?.tr || draft?.treadles || 6;
  const warpEnds = snapshot.warp_ends || compactMeta?.we || draft?.warp_ends || (snapshot.threading?.length || 24);
  const weftPicks = snapshot.weft_picks || compactMeta?.wp || draft?.weft_picks || (snapshot.treadling?.length || 24);
  const isDoubleWidth = Boolean(snapshot.double_width || compactMeta?.d?.dw || draft?.double_width);

  const legacyPngUrl = useMemo(
    () => extractLegacyPreviewUrl(project, project.draft_snapshot),
    [project]
  );

  const metrics = useMemo(() => {
    const lengthInfo = lengthNeeded({
      plannedLength: snapshot.planned_length,
      startFringe: snapshot.outer_fringe_start,
      endFringe: snapshot.outer_fringe_end,
      fringe: snapshot.fringe,
      loomWaste: snapshot.loom_waste,
      takeUp: snapshot.take_up,
      takeUpMode: snapshot.take_up_mode,
      units,
    });
    const treadling = treadlingRepeatPlan({
      ppi: project.ppi || snapshot.ppi,
      lengthValue: lengthInfo?.wovenWithTakeUp,
      lengthInches: lengthInfo?.wovenWithTakeUpInches,
      weftPicks,
      customCount: snapshot.treadling_repeats,
      mode: snapshot.treadling_repeat_mode,
    });
    const totalPicks =
      project.total_picks ||
      totalPicksNeeded({
        weftPicks,
        treadlingRepeats: treadling?.total,
      });

    return wetFinishingMetrics({
      weavingWidth: project.weaving_width || snapshot.planned_width,
      offLoomWidth: project.off_loom_width,
      widthAfterWetFinishing: project.width_after_finishing,
      totalPicks,
      ppi: project.ppi || snapshot.ppi,
      offLoomLength: project.off_loom_length,
      lengthAfterWetFinishing: project.length_after_finishing,
    });
  }, [
    snapshot.planned_length,
    snapshot.outer_fringe_start,
    snapshot.outer_fringe_end,
    snapshot.fringe,
    snapshot.loom_waste,
    snapshot.take_up,
    snapshot.take_up_mode,
    snapshot.ppi,
    snapshot.treadling_repeats,
    snapshot.treadling_repeat_mode,
    snapshot.planned_width,
    weftPicks,
    project.ppi,
    project.total_picks,
    project.weaving_width,
    project.off_loom_width,
    project.width_after_finishing,
    project.off_loom_length,
    project.length_after_finishing,
    units,
  ]);

  const hasWetShrinkage = Boolean(metrics.wetShrinkage.width || metrics.wetShrinkage.length);
  const hasTakeUp = Boolean(metrics.takeUp.length || metrics.takeUp.width);

  return (
    <div className="manila-folder-compact flex flex-col justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-heading text-sm font-semibold text-foreground leading-snug line-clamp-2" title={draftTitle}>
              {draftTitle}
            </p>
            <p className="text-[11px] text-muted-foreground font-body tabular-nums">
              {shafts} shafts · {treadles} treadles · {warpEnds} × {weftPicks}
              {isDoubleWidth ? ' · Double width' : ''}
            </p>
          </div>
          {project.yarn_deducted && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-body text-[10px] font-semibold text-primary">
              <CheckCircle2 className="h-3 w-3" /> Stash updated
            </span>
          )}
        </div>

        <DraftPreviewCanvas
          source={snapshot}
          project={project}
          legacyPngUrl={legacyPngUrl}
          alt={`${draftTitle} draft preview`}
          compact
        />

        <p className="text-[11px] text-muted-foreground font-body">
          Completed{' '}
          {formatRelativeTime(
            project.completed_at || project.updated_at || project.created_at,
            'recently'
          )}
        </p>

        <div className="space-y-0.5 pt-0.5 font-body text-xs tabular-nums text-muted-foreground">
          <p>
            Off-the-loom length:{' '}
            <strong className="text-foreground">
              {project.off_loom_length != null ? `${project.off_loom_length} ${unitLabel(units)}` : 'Not recorded'}
            </strong>
          </p>
          <p>
            Off-the-loom width:{' '}
            <strong className="text-foreground">
              {project.off_loom_width != null ? `${project.off_loom_width} ${unitLabel(units)}` : 'Not recorded'}
            </strong>
          </p>
          {project.length_after_finishing != null && (
            <p>
              Finished length: <strong className="text-foreground">{project.length_after_finishing} {unitLabel(units)}</strong>
            </p>
          )}
          {project.width_after_finishing != null && (
            <p>
              Finished width: <strong className="text-foreground">{project.width_after_finishing} {unitLabel(units)}</strong>
            </p>
          )}
          {metrics.takeUp.length && (
            <p>
              Length take-up: <strong className="text-foreground">{metrics.takeUp.length.lossPct.toFixed(1)}%</strong> ({metrics.takeUp.length.retainedPct.toFixed(1)}% retained)
            </p>
          )}
          {metrics.takeUp.width && (
            <p>
              Width take-up: <strong className="text-foreground">{metrics.takeUp.width.lossPct.toFixed(1)}%</strong> ({metrics.takeUp.width.retainedPct.toFixed(1)}% retained)
            </p>
          )}
          {metrics.wetShrinkage.length && (
            <p>
              Wet shrinkage (length): <strong className="text-foreground">{metrics.wetShrinkage.length.lossPct.toFixed(1)}%</strong> ({metrics.wetShrinkage.length.retainedPct.toFixed(1)}% retained)
            </p>
          )}
          {metrics.wetShrinkage.width && (
            <p>
              Wet shrinkage (width): <strong className="text-foreground">{metrics.wetShrinkage.width.lossPct.toFixed(1)}%</strong> ({metrics.wetShrinkage.width.retainedPct.toFixed(1)}% retained)
            </p>
          )}
          {!hasWetShrinkage && !hasTakeUp && metrics.totalLoss.length && (
            <p>
              Combined length loss: <strong className="text-foreground">{metrics.totalLoss.length.lossPct.toFixed(1)}%</strong> ({metrics.totalLoss.length.retainedPct.toFixed(1)}% retained)
            </p>
          )}
          {!hasWetShrinkage && !hasTakeUp && metrics.totalLoss.width && (
            <p>
              Combined width loss: <strong className="text-foreground">{metrics.totalLoss.width.lossPct.toFixed(1)}%</strong> ({metrics.totalLoss.width.retainedPct.toFixed(1)}% retained)
            </p>
          )}
        </div>

        {project.notes && (
          <p className="line-clamp-2 text-[11px] text-muted-foreground font-body pt-0.5">
            {project.notes}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Button asChild size="sm" className="h-8 w-full rounded-full gap-1 text-xs">
          <Link to={`/completed/${project.id}`}>
            <ArrowUpRight className="h-3 w-3" /> Open Note Card
          </Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 w-full rounded-full gap-1 text-[11px] text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(project)}
        >
          <Trash2 className="h-3 w-3" /> Delete
        </Button>
      </div>
    </div>
  );
}

export default memo(CompletedProjectCard);
