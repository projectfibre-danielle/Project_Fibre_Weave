import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { completedProjectsApi, weavingDraftsApi, yarnStashApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  Play,
  Save,
  Sparkles,
} from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import ProfileMenu from '@/components/account/ProfileMenu';
import { exportDraftPng } from '@/lib/exportDraftPng';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';
import {
  METERS_PER_YARD,
  formatLength,
  formatMeters,
  lengthNeeded,
  stashGramsNeeded,
  totalPicksNeeded,
  treadlingRepeatPlan,
  unitLabel,
  wetFinishingMetrics,
  yarnUsage,
} from '@/lib/projectMath';
import { threadingRepeatPlan } from '@/lib/threadingRepeats';
import { normalizeYarnColor } from '@/lib/yarnEffects';

function projectNotesFromSource(d = {}) {
  return {
    epi: d.epi || '',
    ppi: d.ppi || '',
    reed_dpi: d.reed_dpi || '',
    reed_length: d.reed_length != null ? String(d.reed_length) : '',
    double_width: Boolean(d.double_width),
    planned_width: d.planned_width || '',
    planned_length: d.planned_length || '',
    fringe: d.fringe != null ? String(d.fringe) : '',
    loom_waste: d.loom_waste || '',
    take_up: d.take_up || '',
    threading_repeats: d.threading_repeats || '',
    threading_repeat_mode: d.threading_repeat_mode || 'auto',
    custom_threading_repeat: d.custom_threading_repeat || '',
    non_repeated_warp_ends: d.non_repeated_warp_ends != null ? String(d.non_repeated_warp_ends) : '',
    treadling_repeats: d.treadling_repeats || '',
    treadling_repeat_mode: d.treadling_repeat_mode || 'auto',
    units: d.units || 'in',
    take_up_mode: d.take_up_mode || 'percent',
    yarn_details: d.yarn_details || [],
  };
}

export default function CompletedProject() {
  const { projectId } = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoad = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const [offLoomWidth, setOffLoomWidth] = useState('');
  const [offLoomLength, setOffLoomLength] = useState('');
  const [widthAfter, setWidthAfter] = useState('');
  const [lengthAfter, setLengthAfter] = useState('');
  const [notes, setNotes] = useState('');
  const [pngUrl, setPngUrl] = useState('');
  const [pngBlob, setPngBlob] = useState(null);
  const [renderingPng, setRenderingPng] = useState(false);

  useEffect(() => {
    if (!location.state?.justCompleted) return;
    try {
      confetti({ particleCount: 110, spread: 80, origin: { y: 0.65 } });
    } catch {
      // Ignore decorative confetti issues
    }
  }, [location.state]);

  const {
    data: project,
    isLoading: loadingProject,
    isError: projectError,
  } = useQuery({
    queryKey: ['completed-project', projectId],
    queryFn: () => completedProjectsApi.get(projectId),
    enabled: Boolean(projectId) && canLoad,
    initialData: location.state?.completedProject || undefined,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const draftId = project?.draft_id || location.state?.draft?.id || null;

  const { data: liveDraft } = useQuery({
    queryKey: ['draft', draftId],
    queryFn: () => weavingDraftsApi.get(draftId),
    enabled: Boolean(draftId) && canLoad,
    initialData: location.state?.draft || undefined,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: stash = [] } = useQuery({
    queryKey: ['yarn-stash', user?.id],
    queryFn: () => yarnStashApi.list(),
    enabled: canLoad,
  });

  const draft = liveDraft || project?.draft_snapshot || location.state?.draft || null;

  useEffect(() => {
    if (!project) return;
    setOffLoomWidth(
      project.off_loom_width != null ? String(project.off_loom_width) : ''
    );
    setOffLoomLength(
      project.off_loom_length != null ? String(project.off_loom_length) : ''
    );
    setWidthAfter(
      project.width_after_finishing != null ? String(project.width_after_finishing) : ''
    );
    setLengthAfter(
      project.length_after_finishing != null ? String(project.length_after_finishing) : ''
    );
    setNotes(project.notes || '');
  }, [
    project?.id,
    project?.off_loom_width,
    project?.off_loom_length,
    project?.width_after_finishing,
    project?.length_after_finishing,
    project?.notes,
  ]);

  const units = draft?.units || project?.units || 'in';
  const isMetric = units === 'cm';
  const settWeftLabel = isMetric ? 'PPC' : 'PPI';
  const projectNotes = useMemo(() => projectNotesFromSource(draft || {}), [draft]);

  const lengthInfo = useMemo(
    () =>
      lengthNeeded({
        plannedLength: projectNotes.planned_length,
        fringe: projectNotes.fringe,
        loomWaste: projectNotes.loom_waste,
        takeUp: projectNotes.take_up,
        takeUpMode: projectNotes.take_up_mode,
        units,
      }),
    [projectNotes, units]
  );

  const treadling = useMemo(
    () =>
      treadlingRepeatPlan({
        ppi: projectNotes.ppi,
        lengthValue: lengthInfo?.wovenWithTakeUp,
        lengthInches: lengthInfo?.wovenWithTakeUpInches,
        weftPicks: draft?.weft_picks || (draft?.treadling?.length || 0),
        customCount: projectNotes.treadling_repeats,
        mode: projectNotes.treadling_repeat_mode,
      }),
    [projectNotes, lengthInfo, draft]
  );

  const threading = useMemo(
    () =>
      threadingRepeatPlan({
        epi: projectNotes.epi,
        plannedWidth: projectNotes.planned_width,
        units,
        threadCount: draft?.warp_ends || (draft?.threading?.length || 0),
        customCount: projectNotes.threading_repeats,
        customRepeatSequence: projectNotes.custom_threading_repeat,
        nonRepeatedEndsInput: projectNotes.non_repeated_warp_ends,
        manualBrackets: draft?.threading_brackets || [],
        warpColors: draft?.warp_colors || [],
        mode: projectNotes.threading_repeat_mode,
      }),
    [projectNotes, units, draft]
  );

  const totalPicks = useMemo(
    () =>
      project?.total_picks ||
      totalPicksNeeded({
        weftPicks: draft?.weft_picks || (draft?.treadling?.length || 0),
        treadlingRepeats: treadling?.total,
      }),
    [project?.total_picks, draft, treadling]
  );

  const metrics = useMemo(
    () =>
      wetFinishingMetrics({
        weavingWidth: draft?.planned_width || project?.weaving_width,
        offLoomWidth,
        widthAfterWetFinishing: widthAfter,
        totalPicks,
        ppi: draft?.ppi || project?.ppi,
        offLoomLength,
        lengthAfterWetFinishing: lengthAfter,
      }),
    [draft, project, offLoomWidth, widthAfter, totalPicks, offLoomLength, lengthAfter]
  );

  const yarnRows = useMemo(() => {
    if (!draft) return [];
    const repeats = treadling ? Math.max(1, Math.ceil(treadling.total)) : null;
    const preferCustomEnds = Boolean(
      threading?.isCustom || (threading?.fromBrackets && !projectNotes.planned_width)
    );
    return yarnUsage({
      warpColors: draft.warp_colors || [],
      weftColors: draft.weft_colors || [],
      epi: projectNotes.epi,
      ppi: projectNotes.ppi,
      plannedWidth: projectNotes.planned_width,
      units,
      lengthNeededInches: lengthInfo?.inches,
      wovenLengthInches: lengthInfo?.wovenWithTakeUpInches,
      lengthNeededCm: lengthInfo?.cm,
      wovenLengthCm: lengthInfo?.wovenWithTakeUpCm,
      threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
      treadlingRepeats: treadling?.total ?? repeats,
      totalWarpEnds: threading?.endsNeeded,
      threadingRepeatMode: preferCustomEnds ? 'custom' : (projectNotes.threading_repeat_mode || 'auto'),
      expandedWarpColors: threading?.expandedColors || null,
    });
  }, [draft, projectNotes, units, lengthInfo, threading, treadling]);

  const yarnDetails = projectNotes.yarn_details || project?.yarn_details || [];

  const linkedStashUsage = useMemo(() => {
    return yarnRows
      .map((row) => {
        const target = normalizeYarnColor(row.color);
        const detail =
          yarnDetails.find((item) => normalizeYarnColor(item.color) === target) || {};
        const stashItem = detail.stash_id
          ? stash.find((s) => s.id === detail.stash_id)
          : null;
        const usedYards = row.yards || 0;
        const usedMeters = row.meters || 0;
        const usedGrams = stashGramsNeeded(usedYards, stashItem || (detail.stash_id ? detail : null));
        return {
          ...row,
          detail,
          stashItem,
          usedYards,
          usedMeters,
          usedGrams,
        };
      })
      .filter((entry) => entry.usedYards > 0 || entry.stashItem);
  }, [yarnRows, yarnDetails, stash]);

  const stashItemsToDeduct = linkedStashUsage.filter((entry) => entry.stashItem && entry.usedYards > 0);

  // Generate draft PNG preview using the exact same renderer as Draft Editor PNG export
  useEffect(() => {
    if (!draft) return undefined;
    let active = true;
    let objectUrl = '';
    setRenderingPng(true);

    const autoBrackets = threading?.fromBrackets ? [] : (threading?.brackets || []);
    const threadingBrackets = [
      ...autoBrackets,
      ...(draft.threading_brackets || []),
    ];

    exportDraftPng({
      draft: {
        shafts: draft.shafts || 4,
        treadles: draft.treadles || 6,
        warpEnds: draft.warp_ends || (draft.warp_colors?.length || 24),
        weftPicks: draft.weft_picks || (draft.weft_colors?.length || 24),
        threading: draft.threading || [],
        tieUp: draft.tie_up || [],
        tieUpStates: draft.countermarch_tie_up || [],
        treadling: draft.treadling || [],
        warpColors: draft.warp_colors || [],
        weftColors: draft.weft_colors || [],
        treadleLayers: draft.treadle_layers || [],
      },
      title: draft.title || project?.draft_title || 'Completed Draft',
      notes: draft.notes || '',
      projectNotes,
      stash,
      sinkingShaft: !!draft.sinking_shaft,
      countermarch: !!draft.countermarch,
      multipleTreadles: !!draft.multiple_treadles && !draft.countermarch,
      doubleWidth: Boolean(draft.double_width ?? projectNotes?.double_width),
      foldSide: draft.fold_side === 'right' ? 'right' : 'left',
      threadingBrackets,
      treadlingBrackets: draft.treadling_brackets || [],
      treadlingRepeatParts: treadling,
    })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPngBlob(blob);
        setPngUrl(objectUrl);
      })
      .catch(() => {
        // Fallback silently if canvas cannot encode
      })
      .finally(() => {
        if (active) setRenderingPng(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [draft, project?.draft_title, projectNotes, stash, threading, treadling]);

  const saveNoteCardMutation = useMutation({
    mutationFn: () =>
      completedProjectsApi.update(project.id, {
        draft_title: draft?.title || project?.draft_title || 'Untitled Draft',
        off_loom_width: offLoomWidth === '' ? null : parseFloat(offLoomWidth),
        off_loom_length: offLoomLength === '' ? null : parseFloat(offLoomLength),
        width_after_finishing: widthAfter === '' ? null : parseFloat(widthAfter),
        length_after_finishing: lengthAfter === '' ? null : parseFloat(lengthAfter),
        shrinkage_pct: metrics.wetShrinkage.width
          ? Number(metrics.wetShrinkage.width.lossPct.toFixed(2))
          : metrics.wetShrinkage.length
            ? Number(metrics.wetShrinkage.length.lossPct.toFixed(2))
            : null,
        take_up_pct: metrics.takeUp.length
          ? Number(metrics.takeUp.length.lossPct.toFixed(2))
          : metrics.takeUp.width
            ? Number(metrics.takeUp.width.lossPct.toFixed(2))
            : null,
        notes,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['completed-project', projectId], updated);
      if (user?.id) {
        queryClient.setQueryData(['completed-projects', user.id], (prev) => {
          if (!Array.isArray(prev)) return prev;
          return prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item));
        });
      }
      queryClient.invalidateQueries({ queryKey: ['completed-projects'] });
      toast.success('Completed project note card saved');
    },
    onError: (err) => {
      toast.error(err?.message || 'Could not save note card.');
    },
  });

  const deductStashMutation = useMutation({
    mutationFn: async () => {
      if (!stashItemsToDeduct.length) {
        throw new Error('Link at least one yarn to your Yarn Stash in Project Notes first.');
      }
      const grouped = new Map();
      for (const entry of stashItemsToDeduct) {
        const id = entry.stashItem.id;
        const prev = grouped.get(id) || {
          stashItem: entry.stashItem,
          yards: 0,
          grams: 0,
          hasGrams: false,
        };
        prev.yards += entry.usedYards || 0;
        if (entry.usedGrams) {
          prev.grams += entry.usedGrams;
          prev.hasGrams = true;
        }
        grouped.set(id, prev);
      }

      for (const { stashItem, yards, grams, hasGrams } of grouped.values()) {
        const nextYards = Math.max(0, Math.round((Number(stashItem.yards || 0) - yards) * 10) / 10);
        const payload = { yards: nextYards };
        if (hasGrams && stashItem.grams != null && Number(stashItem.grams) > 0) {
          payload.grams = Math.max(0, Math.round((Number(stashItem.grams) - grams) * 10) / 10);
        }
        await yarnStashApi.update(stashItem.id, payload);
      }

      return completedProjectsApi.update(project.id, { yarn_deducted: true });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['completed-project', projectId], updated);
      queryClient.invalidateQueries({ queryKey: ['yarn-stash'] });
      queryClient.invalidateQueries({ queryKey: ['completed-projects'] });
      toast.success('Used yarn subtracted from your Yarn Stash!');
    },
    onError: (err) => {
      toast.error(err?.message || 'Could not subtract yarn from stash.');
    },
  });

  const handleDownloadPng = () => {
    if (!pngBlob) return;
    const safeName = (draft?.title || project?.draft_title || 'completed_draft')
      .trim()
      .replace(/[^\w-]+/g, '_');
    const url = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.download = `${safeName}.png`;
    link.href = url;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  if (loadingProject && !project) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <LoomSquirrelLoader
          size="lg"
          label={
            location.state?.justCompleted
              ? 'Congratulations weaver; project complete'
              : 'Loading completed project...'
          }
        />
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <div className="manila-folder max-w-md rounded-2xl border border-border bg-card p-6 text-center space-y-3 shadow-sm">
          <h1 className="font-heading text-xl text-foreground">Completed project not found</h1>
          <p className="font-body text-sm text-muted-foreground">
            This project may have been deleted from your library.
          </p>
          <Button asChild size="sm" className="rounded-full">
            <Link to="/library">Back to Library</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background p-3 md:p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="manila-folder flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary shrink-0" />
              <span className="font-body text-xs font-semibold uppercase tracking-wider text-primary">
                Completed Project
              </span>
            </div>
            <h1 className="font-heading text-2xl text-foreground truncate">
              {draft?.title || project.draft_title || 'Untitled Draft'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10"
            >
              <Link to="/library">
                <ArrowLeft className="h-3.5 w-3.5" /> Library
              </Link>
            </Button>
            {draftId && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10"
              >
                <Link to={`/companion/weaving/${draftId}`}>
                  <Play className="h-3.5 w-3.5" /> Weaving Companion
                </Link>
              </Button>
            )}
            <ProfileMenu />
          </div>
        </header>

        <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div>
              <h2 className="font-heading text-lg text-foreground">Draft Pattern Sheet</h2>
              <p className="font-body text-xs text-muted-foreground">
                PNG draft preview generated directly from your saved draft.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pngBlob}
              onClick={handleDownloadPng}
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" /> Download PNG
            </Button>
          </div>

          {renderingPng && !pngUrl ? (
            <div className="py-6">
              <LoomSquirrelLoader size="md" label="Rendering draft PNG preview..." />
            </div>
          ) : pngUrl ? (
            <div className="overflow-auto rounded-xl border border-border bg-white p-3">
              <img
                src={pngUrl}
                alt={`${draft?.title || project.draft_title || 'Draft'} pattern preview`}
                className="mx-auto max-w-full h-auto"
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Draft preview is unavailable because the underlying draft snapshot was not found.
            </p>
          )}
        </section>

        <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div>
              <h2 className="font-heading text-lg text-foreground">Wet-Finishing &amp; Take-Up Note Card</h2>
              <p className="font-body text-xs text-muted-foreground">
                Record off-the-loom (pre-wet finish) and wet-finished dimensions to separate loom take-up from wet-finishing shrinkage.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={saveNoteCardMutation.isPending}
              onClick={() => saveNoteCardMutation.mutate()}
              className="rounded-full gap-1.5 whitespace-nowrap"
            >
              {saveNoteCardMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Note Card
            </Button>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 space-y-3">
              <div>
                <h3 className="font-heading text-sm text-foreground">
                  1. Off-the-Loom Dimensions (Pre-Wet Finish)
                </h3>
                <p className="font-body text-[11px] text-muted-foreground">
                  Measure after cutting from loom tension and before washing to calculate relaxation Take-Up (%).
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cp-off-loom-length" className="text-xs font-medium">
                    Off-the-Loom Length (Pre-Wet Finish) ({unitLabel(units)})
                  </Label>
                  <Input
                    id="cp-off-loom-length"
                    value={offLoomLength}
                    onChange={(e) => setOffLoomLength(e.target.value)}
                    inputMode="decimal"
                    placeholder={`e.g. ${isMetric ? '225' : '90'} ${unitLabel(units)}`}
                    className="h-9 rounded-xl bg-background text-sm tabular-nums"
                  />
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    On-loom woven length (Total Picks ÷ {settWeftLabel}):{' '}
                    {metrics.onLoomLength != null
                      ? formatLength(metrics.onLoomLength, units)
                      : `Add ${settWeftLabel} and Total Picks in Project Notes`}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cp-off-loom-width" className="text-xs font-medium">
                    Off-the-Loom Width (Pre-Wet Finish) ({unitLabel(units)})
                  </Label>
                  <Input
                    id="cp-off-loom-width"
                    value={offLoomWidth}
                    onChange={(e) => setOffLoomWidth(e.target.value)}
                    inputMode="decimal"
                    placeholder={`e.g. ${isMetric ? '48' : '19'} ${unitLabel(units)}`}
                    className="h-9 rounded-xl bg-background text-sm tabular-nums"
                  />
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    On-loom weaving width:{' '}
                    {metrics.onLoomWidth != null
                      ? `${metrics.onLoomWidth} ${unitLabel(units)}`
                      : 'Add Planned Weaving Width in Project Notes'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
              <div>
                <h3 className="font-heading text-sm text-foreground">
                  2. Wet Finished Dimensions (After Washing &amp; Finishing)
                </h3>
                <p className="font-body text-[11px] text-muted-foreground">
                  Measure after wet finishing to calculate Wet-Finishing Shrinkage (%) from your Off-the-Loom size.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cp-length-after" className="text-xs font-medium">
                    Length After Wet Finishing ({unitLabel(units)})
                  </Label>
                  <Input
                    id="cp-length-after"
                    value={lengthAfter}
                    onChange={(e) => setLengthAfter(e.target.value)}
                    inputMode="decimal"
                    placeholder={`e.g. ${isMetric ? '205' : '82'} ${unitLabel(units)}`}
                    className="h-9 rounded-xl bg-background text-sm tabular-nums"
                  />
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {metrics.offLoomLength != null
                      ? `Off-the-loom length: ${metrics.offLoomLength} ${unitLabel(units)}`
                      : 'Add Off-the-Loom Length above to measure wet-finishing shrinkage'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cp-width-after" className="text-xs font-medium">
                    Width After Wet Finishing ({unitLabel(units)})
                  </Label>
                  <Input
                    id="cp-width-after"
                    value={widthAfter}
                    onChange={(e) => setWidthAfter(e.target.value)}
                    inputMode="decimal"
                    placeholder={`e.g. ${isMetric ? '45' : '18'} ${unitLabel(units)}`}
                    className="h-9 rounded-xl bg-background text-sm tabular-nums"
                  />
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {metrics.offLoomWidth != null
                      ? `Off-the-loom width: ${metrics.offLoomWidth} ${unitLabel(units)}`
                      : 'Add Off-the-Loom Width above to measure wet-finishing shrinkage'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="manila-folder-compact rounded-xl border border-border bg-muted/30 p-3.5 space-y-2 tabular-nums">
              <div>
                <span className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Take-Up (%) · On-Loom → Off-the-Loom
                </span>
                <p className="font-body text-[11px] text-muted-foreground">
                  Relaxation after cutting from tension, before wet finishing
                </p>
              </div>
              {metrics.takeUp.length || metrics.takeUp.width ? (
                <div className="space-y-2">
                  {metrics.takeUp.length && (
                    <div>
                      <p className="font-heading text-lg text-foreground">
                        Length: {metrics.takeUp.length.lossPct.toFixed(1)}% take-up · {metrics.takeUp.length.retainedPct.toFixed(1)}% retained
                      </p>
                      <p className="font-body text-[11px] text-muted-foreground">
                        ({metrics.takeUp.length.before.toFixed(2)} − {metrics.takeUp.length.after}) ÷ {metrics.takeUp.length.before.toFixed(2)} {unitLabel(units)} (On-loom → Off-the-loom)
                      </p>
                    </div>
                  )}
                  {metrics.takeUp.width && (
                    <div>
                      <p className="font-heading text-lg text-foreground">
                        Width (Draw-in): {metrics.takeUp.width.lossPct.toFixed(1)}% take-up · {metrics.takeUp.width.retainedPct.toFixed(1)}% retained
                      </p>
                      <p className="font-body text-[11px] text-muted-foreground">
                        ({metrics.takeUp.width.before} − {metrics.takeUp.width.after}) ÷ {metrics.takeUp.width.before} {unitLabel(units)} (On-loom → Off-the-loom)
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="font-body text-sm text-muted-foreground">
                  Enter Off-the-Loom Width and/or Length above (with on-loom width and {settWeftLabel}) to calculate take-up.
                </p>
              )}
            </div>

            <div className="manila-folder-compact rounded-xl border border-border bg-muted/30 p-3.5 space-y-2 tabular-nums">
              <div>
                <span className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Wet-Finishing Shrinkage (%) · Off-the-Loom → Wet Finished
                </span>
                <p className="font-body text-[11px] text-muted-foreground">
                  Shrinkage from washing &amp; finishing only
                </p>
              </div>
              {metrics.wetShrinkage.width || metrics.wetShrinkage.length ? (
                <div className="space-y-2">
                  {metrics.wetShrinkage.width && (
                    <div>
                      <p className="font-heading text-lg text-foreground">
                        Width: {metrics.wetShrinkage.width.lossPct.toFixed(1)}% loss · {metrics.wetShrinkage.width.retainedPct.toFixed(1)}% retained
                      </p>
                      <p className="font-body text-[11px] text-muted-foreground">
                        ({metrics.wetShrinkage.width.before} − {metrics.wetShrinkage.width.after}) ÷ {metrics.wetShrinkage.width.before} {unitLabel(units)}
                      </p>
                    </div>
                  )}
                  {metrics.wetShrinkage.length && (
                    <div>
                      <p className="font-heading text-lg text-foreground">
                        Length: {metrics.wetShrinkage.length.lossPct.toFixed(1)}% loss · {metrics.wetShrinkage.length.retainedPct.toFixed(1)}% retained
                      </p>
                      <p className="font-body text-[11px] text-muted-foreground">
                        ({metrics.wetShrinkage.length.before} − {metrics.wetShrinkage.length.after}) ÷ {metrics.wetShrinkage.length.before} {unitLabel(units)}
                      </p>
                    </div>
                  )}
                  {(metrics.totalLoss.width || metrics.totalLoss.length) && (
                    <div className="border-t border-border/60 pt-1.5 font-body text-[11px] text-muted-foreground space-y-0.5">
                      <p className="font-semibold text-foreground/80">Total combined loss (On-loom → Wet finished):</p>
                      {metrics.totalLoss.width && (
                        <p>Width: {metrics.totalLoss.width.lossPct.toFixed(1)}% ({metrics.totalLoss.width.before} → {metrics.totalLoss.width.after} {unitLabel(units)})</p>
                      )}
                      {metrics.totalLoss.length && (
                        <p>Length: {metrics.totalLoss.length.lossPct.toFixed(1)}% ({metrics.totalLoss.length.before.toFixed(2)} → {metrics.totalLoss.length.after} {unitLabel(units)})</p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <p className="font-body text-sm text-muted-foreground">
                    Enter both Off-the-Loom and Wet Finished dimensions above to calculate wet-finishing shrinkage separately from take-up.
                  </p>
                  {(metrics.totalLoss.width || metrics.totalLoss.length) && (
                    <div className="border-t border-border/60 pt-1.5 font-body text-[11px] text-muted-foreground space-y-0.5">
                      <p className="font-semibold text-foreground/80">Combined loss (On-loom → Wet finished):</p>
                      {metrics.totalLoss.width && (
                        <p>Width: {metrics.totalLoss.width.lossPct.toFixed(1)}% ({metrics.totalLoss.width.before} → {metrics.totalLoss.width.after} {unitLabel(units)})</p>
                      )}
                      {metrics.totalLoss.length && (
                        <p>Length: {metrics.totalLoss.length.lossPct.toFixed(1)}% ({metrics.totalLoss.length.before.toFixed(2)} → {metrics.totalLoss.length.after} {unitLabel(units)})</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-notes" className="text-xs font-medium">
              Finishing Notes
            </Label>
            <Textarea
              id="cp-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Washing temperature, fulling time, pressing notes, or handfeel after wet finishing..."
              className="min-h-[96px] rounded-xl text-sm"
            />
          </div>
        </section>

        <section className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
            <div>
              <h2 className="font-heading text-lg text-foreground flex items-center gap-2">
                <YarnBallIcon className="h-4 w-4 text-primary" /> Yarn Stash Deduction
              </h2>
              <p className="font-body text-xs text-muted-foreground">
                Subtract estimated {isMetric ? 'meters' : 'yards'} and stash-ratio grams for linked yarns from your Yarn Stash.
              </p>
            </div>
            {project.yarn_deducted ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 font-body text-xs font-semibold text-primary">
                <CheckCircle2 className="h-3.5 w-3.5" /> Subtracted from stash
              </span>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={deductStashMutation.isPending || stashItemsToDeduct.length === 0}
                onClick={() => deductStashMutation.mutate()}
                className="rounded-full gap-1.5 whitespace-nowrap"
              >
                {deductStashMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <YarnBallIcon className="h-3.5 w-3.5" />
                )}
                Subtract Used Yarn from Stash
              </Button>
            )}
          </div>

          {linkedStashUsage.length === 0 ? (
            <p className="font-body text-xs text-muted-foreground">
              Add width, finished length, sett, and link stash yarns inside Project Notes to subtract used {isMetric ? 'meterage' : 'yardage'} automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {linkedStashUsage.map((entry) => (
                <div
                  key={entry.color}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3 text-sm tabular-nums"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-4 w-4 shrink-0 rounded border border-border"
                      style={{ background: entry.color }}
                    />
                    <div className="min-w-0">
                      <p className="font-body font-semibold text-foreground truncate">
                        {entry.stashItem?.name || entry.detail?.name || entry.color}
                      </p>
                      <p className="font-body text-[11px] text-muted-foreground">
                        {entry.stashItem
                          ? `Current stash: ${
                              isMetric
                                ? `${formatMeters((entry.stashItem.yards || 0) * METERS_PER_YARD)} m`
                                : `${Math.round(entry.stashItem.yards || 0).toLocaleString()} yd`
                            }${
                              entry.stashItem.grams != null ? ` · ${Math.round(entry.stashItem.grams)} g` : ''
                            }`
                          : 'Not linked to a Yarn Stash entry'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-body text-xs font-semibold text-foreground">
                    <span>
                      {isMetric
                        ? (entry.usedMeters ? `-${formatMeters(entry.usedMeters)} m` : '—')
                        : (entry.usedYards ? `-${Math.round(entry.usedYards).toLocaleString()} yd` : '—')}
                    </span>
                    {entry.usedGrams ? (
                      <span className="ml-2 text-muted-foreground">(-{Math.round(entry.usedGrams).toLocaleString()} g)</span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
