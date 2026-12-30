import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import ProfileMenu from '@/components/account/ProfileMenu';
import { exportDraftPng } from '@/lib/exportDraftPng';
import DraftPreviewCanvas from '@/components/library/DraftPreviewCanvas';
import {
  buildCompactDraftSnapshot,
  expandDraftSnapshot,
  extractLegacyPreviewUrl,
  hasDraftGridData,
} from '@/lib/compactDraftSnapshot';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';
import ManilaFolderTab from '@/components/ui/ManilaFolderTab';
import {
  METERS_PER_YARD,
  computeActualYarnAmounts,
  computeStashAdjustments,
  formatEditableYarnAmount,
  formatLength,
  formatMeters,
  lengthNeeded,
  resolveStashYardsPerGram,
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
    fold_side: d.fold_side === 'right' ? 'right' : 'left',
    cell_display_mode: d.cell_display_mode || 'box',
    planned_width: d.planned_width || '',
    planned_length: d.planned_length || '',
    fringe: d.fringe != null ? String(d.fringe) : '',
    outer_fringe_start: d.outer_fringe_start != null ? String(d.outer_fringe_start) : '',
    outer_fringe_end: d.outer_fringe_end != null ? String(d.outer_fringe_end) : '',
    loom_waste: d.loom_waste || '',
    take_up: d.take_up || '',
    threading_repeats: d.threading_repeats || '',
    threading_repeat_mode: d.threading_repeat_mode || 'auto',
    custom_threading_repeat: d.custom_threading_repeat || '',
    non_repeated_warp_ends: d.non_repeated_warp_ends != null ? String(d.non_repeated_warp_ends) : '',
    treadling_repeats: d.treadling_repeats || '',
    treadling_repeat_mode: d.treadling_repeat_mode || 'auto',
    multi_project_enabled: Boolean(d.multi_project_enabled),
    divider_mode: d.divider_mode || 'fixed',
    divider_length: d.divider_length != null ? String(d.divider_length) : '',
    warp_projects: Array.isArray(d.warp_projects) ? d.warp_projects : [],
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
  const [actualEpi, setActualEpi] = useState('');
  const [actualPpi, setActualPpi] = useState('');
  const [notes, setNotes] = useState('');
  const [actualUsageEdits, setActualUsageEdits] = useState({});
  const [usageUnitMode, setUsageUnitMode] = useState('length');
  const hydratedUnitProjectRef = useRef(null);
  const [exportingPng, setExportingPng] = useState(false);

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

  const rawSnapshot = project?.draft_snapshot || null;
  const rawDraft =
    (hasDraftGridData(rawSnapshot) ? rawSnapshot : null) ||
    liveDraft ||
    rawSnapshot ||
    location.state?.draft ||
    null;

  const draft = useMemo(() => {
    if (!rawDraft) return null;
    return expandDraftSnapshot(rawDraft) || rawDraft;
  }, [rawDraft]);

  const legacyPngUrl = useMemo(
    () => extractLegacyPreviewUrl(project, rawSnapshot),
    [project, rawSnapshot]
  );

  const canRenderDraftSheet = Boolean(expandDraftSnapshot(draft));

  const units = draft?.units || project?.units || 'in';
  const isMetric = units === 'cm';
  const settWarpLabel = isMetric ? 'EPC' : 'EPI';
  const settWeftLabel = isMetric ? 'PPC' : 'PPI';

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
    setActualEpi(
      project.actual_epi != null ? String(project.actual_epi) : ''
    );
    setActualPpi(
      project.actual_ppi != null ? String(project.actual_ppi) : ''
    );
    setNotes(project.notes || '');

    const savedUsage = project.actual_yarn_usage;
    if (savedUsage && typeof savedUsage === 'object') {
      const hydrated = {};
      const activeUnit = isMetric ? 'm' : 'yd';
      let hasSavedGramsEntry = false;
      for (const [colorKey, entry] of Object.entries(savedUsage)) {
        if (!entry || typeof entry !== 'object') continue;
        if (entry.unit === 'g' && entry.inputValue != null) {
          hydrated[colorKey] = { inputUnit: 'g', inputValue: String(entry.inputValue) };
          hasSavedGramsEntry = true;
        } else if (entry.unit === activeUnit && entry.inputValue != null) {
          hydrated[colorKey] = { inputUnit: activeUnit, inputValue: String(entry.inputValue) };
        } else if (entry.yards != null) {
          const val = isMetric ? Number(entry.yards) * METERS_PER_YARD : Number(entry.yards);
          hydrated[colorKey] = {
            inputUnit: activeUnit,
            inputValue: formatEditableYarnAmount(val, isMetric),
          };
        }
      }
      setActualUsageEdits(hydrated);
      if (hydratedUnitProjectRef.current !== project.id && hasSavedGramsEntry) {
        setUsageUnitMode('grams');
      }
      hydratedUnitProjectRef.current = project.id;
    } else {
      setActualUsageEdits({});
      if (hydratedUnitProjectRef.current !== project.id) {
        setUsageUnitMode('length');
        hydratedUnitProjectRef.current = project.id;
      }
    }
  }, [
    project?.id,
    project?.off_loom_width,
    project?.off_loom_length,
    project?.width_after_finishing,
    project?.length_after_finishing,
    project?.actual_epi,
    project?.actual_ppi,
    project?.notes,
    project?.actual_yarn_usage,
    isMetric,
  ]);
  const projectNotes = useMemo(() => projectNotesFromSource(draft || {}), [draft]);

  const lengthInfo = useMemo(
    () =>
      lengthNeeded({
        plannedLength: projectNotes.planned_length,
        startFringe: projectNotes.outer_fringe_start,
        endFringe: projectNotes.outer_fringe_end,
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

  const activeLengthUnit = isMetric ? 'm' : 'yd';

  const linkedStashUsage = useMemo(() => {
    const priorLog =
      project?.stash_deduction_log && typeof project.stash_deduction_log === 'object'
        ? project.stash_deduction_log
        : null;

    return yarnRows
      .map((row) => {
        const colorKey = normalizeYarnColor(row.color);
        const detail =
          yarnDetails.find((item) => normalizeYarnColor(item.color) === colorKey) || {};
        const stashItem = detail.stash_id
          ? stash.find((s) => s.id === detail.stash_id)
          : null;
        const usedYards = row.yards || 0;
        const usedMeters = row.meters || 0;
        const priorEntry = stashItem?.id && priorLog ? priorLog[stashItem.id] : null;
        const { yardsPerGram: estYpg } = resolveStashYardsPerGram({
          stashItem,
          priorEntry,
          detail: detail.stash_id ? detail : null,
        });
        const usedGrams =
          estYpg && usedYards > 0 ? Math.round((usedYards / estYpg) * 10) / 10 : null;
        const editEntry = Object.prototype.hasOwnProperty.call(actualUsageEdits, colorKey)
          ? actualUsageEdits[colorKey]
          : null;
        const actual = computeActualYarnAmounts({
          editEntry,
          fallbackYards: usedYards,
          isMetric,
          stashItem,
          detail: detail.stash_id ? detail : null,
          priorEntry,
        });

        const estimatedDisplayValue =
          usageUnitMode === 'grams'
            ? formatEditableYarnAmount(usedGrams ?? 0, false)
            : formatEditableYarnAmount(isMetric ? usedMeters : usedYards, isMetric);

        let displayInputValue = '';
        if (usageUnitMode === 'grams') {
          if (editEntry && editEntry.inputUnit === 'g') {
            displayInputValue = String(editEntry.inputValue ?? '');
          } else if (actual.canUseGrams) {
            displayInputValue = formatEditableYarnAmount(actual.actualGrams, false);
          }
        } else if (editEntry && editEntry.inputUnit === activeLengthUnit) {
          displayInputValue = String(editEntry.inputValue ?? '');
        } else {
          displayInputValue = formatEditableYarnAmount(
            isMetric ? actual.actualMeters : actual.actualYards,
            isMetric
          );
        }

        const isModified = Boolean(editEntry);

        return {
          ...row,
          colorKey,
          detail,
          stashItem,
          usedYards,
          usedMeters,
          usedGrams,
          estimatedDisplayValue,
          displayInputValue,
          editEntry,
          isModified,
          ...actual,
        };
      })
      .filter((entry) => entry.usedYards > 0 || entry.actualYards > 0 || entry.actualGrams > 0 || entry.stashItem);
  }, [
    yarnRows,
    yarnDetails,
    stash,
    project?.stash_deduction_log,
    actualUsageEdits,
    isMetric,
    usageUnitMode,
    activeLengthUnit,
  ]);

  const stashPlan = useMemo(
    () =>
      computeStashAdjustments({
        linkedEntries: linkedStashUsage,
        stashList: stash,
        priorDeductions: project?.stash_deduction_log || null,
        alreadyDeductedFlag: Boolean(project?.yarn_deducted),
      }),
    [linkedStashUsage, stash, project?.stash_deduction_log, project?.yarn_deducted]
  );

  const hasLinkedStash = linkedStashUsage.some((entry) => Boolean(entry.stashItem));
  const hasInvalidActualInput = linkedStashUsage.some((entry) => !entry.isValid);

  const buildActualUsagePayload = (includeAll = false) => {
    const map = {};
    for (const entry of linkedStashUsage) {
      if (!includeAll && !project?.yarn_deducted && !entry.isModified) continue;
      const savedUnit = entry.editEntry?.inputUnit || (usageUnitMode === 'grams' && entry.canUseGrams ? 'g' : activeLengthUnit);
      const savedInputValue = entry.editEntry?.inputValue ?? entry.displayInputValue;
      map[entry.colorKey] = {
        yards: entry.actualYards,
        meters: entry.actualMeters,
        grams: entry.actualGrams,
        inputValue: savedInputValue,
        unit: savedUnit,
      };
    }
    return map;
  };

  const withCompletedSnapshotExtras = (extras) => {
    const baseSource =
      (hasDraftGridData(project?.draft_snapshot) ? project.draft_snapshot : null) ||
      draft ||
      project?.draft_snapshot;
    if (!baseSource || typeof baseSource !== 'object') return undefined;
    const prevExtras =
      project?.draft_snapshot?._completed_extras &&
      typeof project.draft_snapshot._completed_extras === 'object'
        ? project.draft_snapshot._completed_extras
        : baseSource._completed_extras && typeof baseSource._completed_extras === 'object'
          ? baseSource._completed_extras
          : {};
    return buildCompactDraftSnapshot(baseSource, {
      ...prevExtras,
      ...extras,
    });
  };

  const saveNoteCardMutation = useMutation({
    mutationFn: () => {
      const parsedActualEpi = actualEpi === '' ? null : parseFloat(actualEpi);
      const parsedActualPpi = actualPpi === '' ? null : parseFloat(actualPpi);
      const actualUsagePayload = buildActualUsagePayload(false);
      const extraFields = {
        off_loom_width: offLoomWidth === '' ? null : parseFloat(offLoomWidth),
        off_loom_length: offLoomLength === '' ? null : parseFloat(offLoomLength),
        actual_epi: Number.isFinite(parsedActualEpi) ? parsedActualEpi : null,
        actual_ppi: Number.isFinite(parsedActualPpi) ? parsedActualPpi : null,
        actual_yarn_usage: actualUsagePayload,
      };
      const draftSnapshot = withCompletedSnapshotExtras(extraFields);

      return completedProjectsApi.update(project.id, {
        draft_title: draft?.title || project?.draft_title || 'Untitled Draft',
        ...extraFields,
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
        ...(draftSnapshot ? { draft_snapshot: draftSnapshot } : {}),
      });
    },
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
      if (hasInvalidActualInput) {
        throw new Error('Enter valid non-negative numbers for actual yarn used.');
      }
      if (!hasLinkedStash && !project?.yarn_deducted) {
        throw new Error('Link at least one yarn to your Yarn Stash in Project Notes first.');
      }
      if (!stashPlan.hasChanges) {
        return { updated: project, wasAdjustment: Boolean(project?.yarn_deducted), netDeltaYards: 0 };
      }

      for (const update of stashPlan.updates) {
        await yarnStashApi.update(update.stashItem.id, update.payload);
      }

      const actualUsagePayload = buildActualUsagePayload(true);
      const extraFields = {
        actual_yarn_usage: actualUsagePayload,
        stash_deduction_log: stashPlan.nextDeductionLog,
      };
      const draftSnapshot = withCompletedSnapshotExtras(extraFields);

      const updated = await completedProjectsApi.update(project.id, {
        yarn_deducted: true,
        ...extraFields,
        ...(draftSnapshot ? { draft_snapshot: draftSnapshot } : {}),
      });

      return {
        updated,
        wasAdjustment: Boolean(project?.yarn_deducted),
        netDeltaYards: stashPlan.netDeltaYards,
      };
    },
    onSuccess: ({ updated, wasAdjustment, netDeltaYards }) => {
      queryClient.setQueryData(['completed-project', projectId], updated);
      queryClient.invalidateQueries({ queryKey: ['yarn-stash'] });
      queryClient.invalidateQueries({ queryKey: ['completed-projects'] });
      if (wasAdjustment && netDeltaYards < 0) {
        toast.success('Yarn Stash adjusted and unused yarn returned!');
      } else if (wasAdjustment) {
        toast.success('Yarn Stash adjusted to match actual yarn used!');
      } else {
        toast.success('Actual yarn used subtracted from your Yarn Stash!');
      }
    },
    onError: (err) => {
      toast.error(err?.message || 'Could not update Yarn Stash.');
    },
  });

  const handleDownloadPng = async () => {
    if (!canRenderDraftSheet || !draft || exportingPng) return;
    setExportingPng(true);
    try {
      const autoBrackets = threading?.fromBrackets ? [] : (threading?.brackets || []);
      const threadingBrackets = [
        ...autoBrackets,
        ...(draft.threading_brackets || []),
      ];

      const blob = await exportDraftPng({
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
      });

      const safeName = (draft?.title || project?.draft_title || 'completed_draft')
        .trim()
        .replace(/[^\w-]+/g, '_');
      const filename = `${safeName}.png`;

      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: filename });
          toast.success('PNG exported');
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = filename;
      link.href = url;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast.success('PNG exported');
    } catch {
      toast.error('Could not generate PNG download.');
    } finally {
      setExportingPng(false);
    }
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

        <section className="manila-folder manila-folder-titled rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6 space-y-4">
          <ManilaFolderTab>Draft Pattern Sheet</ManilaFolderTab>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <p className="font-body text-xs text-muted-foreground">
              {canRenderDraftSheet
                ? 'Crisp draft preview rendered on demand from compact saved draft data.'
                : legacyPngUrl
                  ? 'Showing legacy preview image (save note card to upgrade to compact draft data).'
                  : 'Draft preview from your completed weave.'}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canRenderDraftSheet || exportingPng}
              onClick={handleDownloadPng}
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap ml-auto"
            >
              {exportingPng ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {exportingPng ? 'Preparing PNG…' : 'Download PNG'}
            </Button>
          </div>

          <DraftPreviewCanvas
            source={draft || rawSnapshot}
            project={project}
            legacyPngUrl={legacyPngUrl}
            alt={`${draft?.title || project.draft_title || 'Draft'} pattern preview`}
            compact={false}
          />
        </section>

        <section className="manila-folder manila-folder-titled rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6 space-y-4">
          <ManilaFolderTab>Wet-Finishing &amp; Take-Up Note Card</ManilaFolderTab>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <p className="font-body text-xs text-muted-foreground">
              Record off-the-loom (pre-wet finish) and wet-finished dimensions to separate loom take-up from wet-finishing shrinkage.
            </p>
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

          <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-heading text-sm text-foreground">
                3. Actual Finished Sett <span className="font-body text-xs font-normal text-muted-foreground">(Optional)</span>
              </h3>
              {(projectNotes.epi || projectNotes.ppi) && (
                <p className="font-body text-[11px] text-muted-foreground tabular-nums">
                  Planned: {projectNotes.epi || '—'} {settWarpLabel} · {projectNotes.ppi || '—'} {settWeftLabel}
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="cp-actual-epi" className="text-xs font-medium">
                  Actual EPI{isMetric ? ' (EPC)' : ''}
                </Label>
                <Input
                  id="cp-actual-epi"
                  value={actualEpi}
                  onChange={(e) => setActualEpi(e.target.value)}
                  inputMode="decimal"
                  placeholder={projectNotes.epi ? `Planned: ${projectNotes.epi}` : `e.g. ${isMetric ? '7' : '18'}`}
                  className="h-9 rounded-xl bg-background text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cp-actual-ppi" className="text-xs font-medium">
                  Actual PPI{isMetric ? ' (PPC)' : ''}
                </Label>
                <Input
                  id="cp-actual-ppi"
                  value={actualPpi}
                  onChange={(e) => setActualPpi(e.target.value)}
                  inputMode="decimal"
                  placeholder={projectNotes.ppi ? `Planned: ${projectNotes.ppi}` : `e.g. ${isMetric ? '6' : '16'}`}
                  className="h-9 rounded-xl bg-background text-sm tabular-nums"
                />
              </div>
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

        <section className="manila-folder manila-folder-titled rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6 space-y-4">
          <ManilaFolderTab icon={<YarnBallIcon className="h-3.5 w-3.5" />}>
            Yarn Stash Deduction
          </ManilaFolderTab>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
            <p className="font-body text-xs text-muted-foreground">
              Pre-filled with calculated {usageUnitMode === 'grams' ? 'grams' : (isMetric ? 'meters' : 'yards')}. Switch units or edit Actual Used before updating your Yarn Stash.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center rounded-full border border-border bg-background p-0.5"
                role="group"
                aria-label="Yarn usage input unit"
              >
                <button
                  type="button"
                  onClick={() => setUsageUnitMode('length')}
                  aria-pressed={usageUnitMode === 'length'}
                  className={`rounded-full px-2.5 py-0.5 font-body text-[11px] font-medium transition-colors ${
                    usageUnitMode === 'length'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {isMetric ? 'Meters' : 'Yards'}
                </button>
                <button
                  type="button"
                  onClick={() => setUsageUnitMode('grams')}
                  aria-pressed={usageUnitMode === 'grams'}
                  className={`rounded-full px-2.5 py-0.5 font-body text-[11px] font-medium transition-colors ${
                    usageUnitMode === 'grams'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Grams
                </button>
              </div>
              {project.yarn_deducted && !stashPlan.hasChanges ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 font-body text-xs font-semibold text-primary">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Subtracted from stash
                </span>
              ) : (
                <>
                  {project.yarn_deducted && stashPlan.hasChanges && (
                    <span className="font-body text-[11px] font-medium text-muted-foreground tabular-nums">
                      {stashPlan.netDeltaYards > 0
                        ? `Stash adjustment: −${
                            isMetric
                              ? `${formatMeters(stashPlan.netDeltaYards * METERS_PER_YARD)} m`
                              : `${(Math.round(stashPlan.netDeltaYards * 10) / 10).toLocaleString()} yd`
                          }${
                            stashPlan.netDeltaGrams > 0
                              ? ` (−${(Math.round(stashPlan.netDeltaGrams * 10) / 10).toLocaleString()} g)`
                              : ''
                          }`
                        : stashPlan.netDeltaYards < 0
                          ? `Stash adjustment: +${
                              isMetric
                                ? `${formatMeters(Math.abs(stashPlan.netDeltaYards) * METERS_PER_YARD)} m back`
                                : `${(Math.round(Math.abs(stashPlan.netDeltaYards) * 10) / 10).toLocaleString()} yd back`
                            }${
                              stashPlan.netDeltaGrams < 0
                                ? ` (+${(Math.round(Math.abs(stashPlan.netDeltaGrams) * 10) / 10).toLocaleString()} g)`
                                : ''
                            }`
                          : stashPlan.netDeltaGrams !== 0
                            ? `Stash adjustment: ${stashPlan.netDeltaGrams > 0 ? '−' : '+'}${(Math.round(Math.abs(stashPlan.netDeltaGrams) * 10) / 10).toLocaleString()} g`
                            : ''}
                    </span>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      deductStashMutation.isPending ||
                      hasInvalidActualInput ||
                      !stashPlan.hasChanges ||
                      (!hasLinkedStash && !project.yarn_deducted)
                    }
                    onClick={() => deductStashMutation.mutate()}
                    className="rounded-full gap-1.5 whitespace-nowrap"
                  >
                    {deductStashMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <YarnBallIcon className="h-3.5 w-3.5" />
                    )}
                    {project.yarn_deducted ? 'Update Stash Adjustment' : 'Subtract Used Yarn from Stash'}
                  </Button>
                </>
              )}
            </div>
          </div>

          {linkedStashUsage.length === 0 ? (
            <p className="font-body text-xs text-muted-foreground">
              Add width, finished length, sett, and link stash yarns inside Project Notes to subtract used {usageUnitMode === 'grams' ? 'weight' : (isMetric ? 'meterage' : 'yardage')} automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {linkedStashUsage.map((entry) => {
                const isGramsMode = usageUnitMode === 'grams';
                const unitSuffix = isGramsMode ? 'g' : activeLengthUnit;
                const inputDisabled = isGramsMode && !entry.canUseGrams;
                const estimatedLengthText = isMetric
                  ? (entry.usedMeters ? `${formatMeters(entry.usedMeters)} m` : '0 m')
                  : (entry.usedYards ? `${(Math.round(entry.usedYards * 10) / 10).toLocaleString()} yd` : '0 yd');
                const estimatedText = isGramsMode
                  ? (entry.usedGrams ? `${Math.round(entry.usedGrams).toLocaleString()} g (≈ ${estimatedLengthText})` : estimatedLengthText)
                  : `${estimatedLengthText}${entry.usedGrams ? ` (${Math.round(entry.usedGrams).toLocaleString()} g)` : ''}`;

                const conversionText = isGramsMode
                  ? (entry.yardsPerGram
                      ? `≈ ${
                          isMetric
                            ? `${formatMeters(entry.actualMeters)} m`
                            : `${(Math.round(entry.actualYards * 10) / 10).toLocaleString()} yd`
                        }${entry.ratioSource === 'wpi' ? ' (via WPI)' : ''}`
                      : (entry.stashItem?.grams != null && entry.stashItem?.yards == null
                          ? 'grams only'
                          : null))
                  : (entry.actualGrams > 0
                      ? `≈ ${Math.round(entry.actualGrams).toLocaleString()} g${entry.ratioSource === 'wpi' ? ' (via WPI)' : ''}`
                      : null);

                const stashPreview = entry.stashItem?.id ? stashPlan.byStashId?.[entry.stashItem.id] : null;
                const resultingBalanceParts = [];
                if (stashPreview?.hasChange && entry.isValid) {
                  if (stashPreview.resultingYards != null) {
                    resultingBalanceParts.push(
                      isMetric
                        ? `${formatMeters(stashPreview.resultingYards * METERS_PER_YARD)} m`
                        : `${(Math.round(stashPreview.resultingYards * 10) / 10).toLocaleString()} yd`
                    );
                  }
                  if (stashPreview.resultingGrams != null) {
                    resultingBalanceParts.push(
                      `${(Math.round(stashPreview.resultingGrams * 10) / 10).toLocaleString()} g`
                    );
                  }
                }

                return (
                  <div
                    key={entry.color}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3 text-sm tabular-nums"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-4 w-4 shrink-0 rounded border border-border"
                        style={{ background: entry.color }}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-body font-semibold text-foreground truncate">
                          {entry.stashItem?.name || entry.detail?.name || entry.color}
                        </p>
                        <p className="font-body text-[11px] text-muted-foreground">
                          Estimated: {estimatedText}
                          {' · '}
                          {entry.stashItem
                            ? `Current stash: ${
                                entry.stashItem.yards != null
                                  ? (isMetric
                                      ? `${formatMeters((entry.stashItem.yards || 0) * METERS_PER_YARD)} m`
                                      : `${Math.round(entry.stashItem.yards || 0).toLocaleString()} yd`)
                                  : ''
                              }${
                                entry.stashItem.yards != null && entry.stashItem.grams != null ? ' · ' : ''
                              }${
                                entry.stashItem.grams != null ? `${Math.round(entry.stashItem.grams)} g` : ''
                              }${
                                entry.stashItem.yards == null && entry.stashItem.grams == null ? 'No balance recorded' : ''
                              }`
                            : 'Not linked to a Yarn Stash entry'}
                        </p>
                        {resultingBalanceParts.length > 0 && (
                          <p className="font-body text-[11px] font-medium text-primary/90">
                            Resulting stash balance: {resultingBalanceParts.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 ml-auto">
                      <div className="flex items-center gap-2">
                        <Label
                          htmlFor={`cp-actual-yarn-${entry.colorKey}`}
                          className="font-body text-[11px] font-medium text-muted-foreground whitespace-nowrap"
                        >
                          Actual Used
                        </Label>
                        <div className="flex items-center gap-1.5">
                          <Input
                            id={`cp-actual-yarn-${entry.colorKey}`}
                            value={inputDisabled ? '' : entry.displayInputValue}
                            placeholder={inputDisabled ? '—' : undefined}
                            disabled={inputDisabled}
                            onChange={(e) =>
                              setActualUsageEdits((prev) => ({
                                ...prev,
                                [entry.colorKey]: {
                                  inputUnit: unitSuffix,
                                  inputValue: e.target.value,
                                },
                              }))
                            }
                            inputMode="decimal"
                            aria-label={`Actual used ${unitSuffix} for ${entry.stashItem?.name || entry.detail?.name || entry.color}`}
                            className={`h-8 w-24 rounded-lg bg-background text-right text-sm tabular-nums ${
                              !entry.isValid ? 'border-destructive focus-visible:ring-destructive' : ''
                            }`}
                          />
                          <span className="font-body text-xs font-medium text-muted-foreground">
                            {unitSuffix}
                          </span>
                        </div>
                        {conversionText && (
                          <span className="font-body text-xs text-muted-foreground whitespace-nowrap">
                            ({conversionText})
                          </span>
                        )}
                        {entry.isModified && (
                          <button
                            type="button"
                            onClick={() =>
                              setActualUsageEdits((prev) => {
                                const next = { ...prev };
                                delete next[entry.colorKey];
                                return next;
                              })
                            }
                            title="Reset to estimated amount"
                            aria-label="Reset to estimated amount"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      {inputDisabled && (
                        <p className="font-body text-[11px] text-muted-foreground">
                          Add grams on hand (or WPI) in Yarn Stash to enter grams
                        </p>
                      )}
                      {!entry.isValid && (
                        <p className="font-body text-[11px] text-destructive">
                          Enter 0 or a positive number
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
