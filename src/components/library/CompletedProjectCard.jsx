import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowUpRight, CheckCircle2, Trash2 } from 'lucide-react';
import moment from 'moment';
import { totalPicksNeeded, treadlingRepeatPlan, unitLabel, wetFinishingMetrics, lengthNeeded } from '@/lib/projectMath';

export default function CompletedProjectCard({ project, onDelete }) {
  const snapshot = project.draft_snapshot || {};
  const units = project.units || snapshot.units || 'in';

  const lengthInfo = lengthNeeded({
    plannedLength: snapshot.planned_length,
    fringe: snapshot.fringe,
    loomWaste: snapshot.loom_waste,
    takeUp: snapshot.take_up,
    takeUpMode: snapshot.take_up_mode,
    units,
  });
  const treadling = treadlingRepeatPlan({
    ppi: project.ppi || snapshot.ppi,
    lengthInches: lengthInfo?.wovenWithTakeUpInches,
    weftPicks: snapshot.weft_picks || (snapshot.treadling?.length || 0),
    customCount: snapshot.treadling_repeats,
    mode: snapshot.treadling_repeat_mode,
  });
  const totalPicks =
    project.total_picks ||
    totalPicksNeeded({
      weftPicks: snapshot.weft_picks || (snapshot.treadling?.length || 0),
      treadlingRepeats: treadling?.total,
    });

  const metrics = wetFinishingMetrics({
    weavingWidth: project.weaving_width || snapshot.planned_width,
    widthAfterWetFinishing: project.width_after_finishing,
    totalPicks,
    ppi: project.ppi || snapshot.ppi,
    lengthAfterWetFinishing: project.length_after_finishing,
    units,
  });

  return (
    <div className="manila-folder-compact flex flex-col justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-heading text-sm font-semibold text-foreground">
            {project.draft_title || snapshot.title || 'Completed Draft'}
          </p>
          {project.yarn_deducted && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-body text-[10px] font-semibold text-primary">
              <CheckCircle2 className="h-3 w-3" /> Stash updated
            </span>
          )}
        </div>

        <p className="text-[11px] text-muted-foreground font-body">
          Completed{' '}
          {project.completed_at || project.updated_at || project.created_at
            ? moment(project.completed_at || project.updated_at || project.created_at).fromNow()
            : 'recently'}
        </p>

        <div className="space-y-0.5 pt-1 font-body text-xs tabular-nums text-muted-foreground">
          {project.width_after_finishing != null && (
            <p>
              Finished width: <strong className="text-foreground">{project.width_after_finishing} {unitLabel(units)}</strong>
            </p>
          )}
          {project.length_after_finishing != null && (
            <p>
              Finished length: <strong className="text-foreground">{project.length_after_finishing} {unitLabel(units)}</strong>
            </p>
          )}
          {metrics.shrinkage && (
            <p>
              Shrinkage: <strong className="text-foreground">{metrics.shrinkage.lossPct.toFixed(1)}%</strong> ({metrics.shrinkage.retainedPct.toFixed(1)}% retained)
            </p>
          )}
          {metrics.takeUp && metrics.takeUp.lossPct !== null && (
            <p>
              Total take-up: <strong className="text-foreground">{metrics.takeUp.lossPct.toFixed(1)}%</strong> ({metrics.takeUp.retainedPct.toFixed(1)}% retained)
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
