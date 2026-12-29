import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { yarnStashApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Eye, Grid2X2, Plus, Printer, StickyNote } from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import YarnTable from '@/components/weaving/YarnTable';
import UnitToggle from '@/components/weaving/UnitToggle';
import HelpDialog from '@/components/weaving/HelpDialog';
import MultiProjectWarpSection from '@/components/weaving/MultiProjectWarpSection';
import WarpPrintPreviewModal from '@/components/weaving/WarpPrintPreviewModal';
import SettSwatchStrip from '@/components/weaving/SettSwatchStrip';
import StashCard from '@/components/stash/StashCard';
import StashFormDialog from '@/components/stash/StashFormDialog';
import { formatSettCompact, normalizeSettConfig } from '@/lib/tartanSett';
import {
  DIVIDER_MODE_LABELS,
  computeMultiProjectPlan,
  createWarpProject,
  formatLength,
  formatMeters,
  lengthNeeded,
  projectLengthBreakdown,
  totalPicksNeeded,
  treadlingRepeatPlan,
  unitLabel,
  yarnUsage,
} from '@/lib/projectMath';
import {
  getRepeatDisplayValue,
  parseCustomThreadingSequence,
  parseNonRepeatedWarpEnds,
  summarizeManualThreadingBrackets,
  threadingRepeatPlan,
} from '@/lib/threadingRepeats';
import { sleyingPlan } from '@/lib/companionPlans';
import { normalizeYarnColor } from '@/lib/yarnEffects';

const UNIT_OPTIONS = [
  { value: 'in', label: 'in' },
  { value: 'cm', label: 'cm' },
];

const TAKE_UP_OPTIONS = [
  { value: 'percent', label: '%' },
  { value: 'in', label: 'in' },
  { value: 'cm', label: 'cm' },
];

const REPEAT_MODES = [
  { value: 'auto', label: 'Auto' },
  { value: 'custom', label: 'Custom' },
];

const SHARED_WARP_INPUTS = [
  {
    key: 'epi',
    label: (u) => (u === 'cm' ? 'EPC (ends/cm)' : 'EPI (ends/in)'),
    placeholder: (u) => (u === 'cm' ? '5' : '12'),
  },
  {
    key: 'reed_dpi',
    label: (u) => (u === 'cm' ? 'Reed DPC (dents/cm)' : 'Reed DPI (dents/in)'),
    placeholder: (u) => (u === 'cm' ? '4' : '10'),
  },
  {
    key: 'reed_length',
    label: () => 'Reed Length',
    placeholder: (u) => (u === 'cm' ? '25 cm' : '10 in'),
  },
  {
    key: 'planned_width',
    label: () => 'Planned Weaving Width',
    placeholder: (u) => (u === 'cm' ? '50 cm' : '20 in'),
  },
  {
    key: 'loom_waste',
    label: () => 'Estimated Loom Waste',
    placeholder: (u) => (u === 'cm' ? '55 cm' : '22 in'),
  },
  {
    key: 'ppi',
    label: (u) => (u === 'cm' ? 'Default PPC (optional)' : 'Default PPI (optional)'),
    placeholder: (u) => (u === 'cm' ? '5' : '12'),
  },
];

// Arranged so Reed Length sits immediately to the right of Reed DPI/DPC,
// and the second row runs: Planned Weaving Width, Needed Finished Length, Fringe, Estimated Loom Waste.
const INPUTS = [
  {
    key: 'epi',
    label: (u) => (u === 'cm' ? 'EPC (ends/cm)' : 'EPI (ends/in)'),
    placeholder: (u) => (u === 'cm' ? '5' : '12'),
  },
  {
    key: 'ppi',
    label: (u) => (u === 'cm' ? 'PPC (picks/cm)' : 'PPI (picks/in)'),
    placeholder: (u) => (u === 'cm' ? '5' : '12'),
  },
  {
    key: 'reed_dpi',
    label: (u) => (u === 'cm' ? 'Reed DPC (dents/cm)' : 'Reed DPI (dents/in)'),
    placeholder: (u) => (u === 'cm' ? '4' : '10'),
  },
  {
    key: 'reed_length',
    label: () => 'Reed Length',
    placeholder: (u) => (u === 'cm' ? '25 cm' : '10 in'),
  },
  {
    key: 'planned_width',
    label: () => 'Planned Weaving Width',
    placeholder: (u) => (u === 'cm' ? '50 cm' : '20 in'),
  },
  {
    key: 'planned_length',
    label: () => 'Needed Finished Length',
    placeholder: (u) => (u === 'cm' ? '50 cm' : '20 in'),
  },
  {
    key: 'fringe',
    label: () => 'Fringe (each end)',
    placeholder: (u) => (u === 'cm' ? '8 cm' : '3 in'),
  },
  {
    key: 'loom_waste',
    label: () => 'Estimated Loom Waste',
    placeholder: (u) => (u === 'cm' ? '55 cm' : '22 in'),
  },
];

function Calculated({ label, value, hint }) {
  return (
    <div className="space-y-1">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <div className="flex h-9 items-center rounded-xl border border-border bg-muted/40 px-3 text-sm font-medium tabular-nums text-foreground">
        {value || '—'}
      </div>
      {hint ? <p className="text-[11px] leading-tight text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default function ProjectNotesPanel({
  title = 'Untitled Draft',
  projectNotes = {},
  onChange,
  onYarnChange,
  usingStashPalette = false,
  onAutoLinkStash,
  warpColors = [],
  weftColors = [],
  warpEnds = 0,
  weftPicks = 0,
  threadingBrackets = [],
  notes,
  onNotesChange,
  demoMode = false,
  demoResetKey = 0,
  settPresets = [],
  onOpenSettGenerator,
}) {
  const units = projectNotes.units || 'in';
  const isMetric = units === 'cm';
  const doubleWidth = Boolean(projectNotes.double_width);
  const multiEnabled = Boolean(projectNotes.multi_project_enabled);
  const takeUpMode = projectNotes.take_up_mode || 'percent';
  const repeatMode = projectNotes.threading_repeat_mode || 'auto';
  const treadlingMode = projectNotes.treadling_repeat_mode || 'auto';

  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoad = !demoMode && authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const { data: stash = [] } = useQuery({
    queryKey: ['yarn-stash', user?.id],
    queryFn: () => yarnStashApi.list(),
    enabled: canLoad,
  });

  const queryClient = useQueryClient();
  const [stashModalOpen, setStashModalOpen] = useState(false);
  const [stashFormOpen, setStashFormOpen] = useState(false);
  const [editingStash, setEditingStash] = useState(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [quickPresetId, setQuickPresetId] = useState('');

  useEffect(() => {
    if (!demoMode) return;
    setPrintOpen(false);
    setStashModalOpen(false);
    setQuickPresetId('');
  }, [demoMode, demoResetKey]);

  const saveStashMutation = useMutation({
    mutationFn: (data) => {
      if (demoMode) {
        return Promise.reject(new Error('Saving yarn stash items is disabled in Try It Out mode.'));
      }
      return editingStash
        ? yarnStashApi.update(editingStash.id, data)
        : yarnStashApi.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn-stash', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['palettes', user?.id] });
      setStashFormOpen(false);
      setEditingStash(null);
      toast.success('Yarn saved to your stash');
    },
    onError: (error) => toast.error('Could not save: ' + (error?.message || 'Unknown error')),
  });

  const deleteStashMutation = useMutation({
    mutationFn: (id) => {
      if (demoMode) {
        return Promise.reject(new Error('Editing yarn stash items is disabled in Try It Out mode.'));
      }
      return yarnStashApi.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn-stash', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['palettes', user?.id] });
      toast.success('Yarn removed');
    },
    onError: (error) => toast.error('Could not remove: ' + (error?.message || 'Unknown error')),
  });

  const handleToggleMultiProject = (enabled) => {
    const next = Boolean(enabled);
    onChange('multi_project_enabled', next);
    if (!next) return;

    // Seed multi-project fields seamlessly from existing single-project notes on first toggle ON
    const existing = Array.isArray(projectNotes.warp_projects) ? projectNotes.warp_projects : [];
    if (existing.length === 0) {
      onChange('warp_projects', [
        createWarpProject({
          name: 'Project 1',
          quantity: '1',
          ppi: '',
          planned_length: projectNotes.planned_length || '',
          take_up: projectNotes.take_up || '',
          take_up_mode: projectNotes.take_up_mode || 'percent',
          treadling_repeat_mode: projectNotes.treadling_repeat_mode || 'auto',
          treadling_repeats: projectNotes.treadling_repeats || '',
          notes: '',
        }),
      ]);
    }
    if (
      (projectNotes.outer_fringe_start === '' || projectNotes.outer_fringe_start == null) &&
      projectNotes.fringe !== '' &&
      projectNotes.fringe != null
    ) {
      onChange('outer_fringe_start', String(projectNotes.fringe));
    }
    if (
      (projectNotes.outer_fringe_end === '' || projectNotes.outer_fringe_end == null) &&
      projectNotes.fringe !== '' &&
      projectNotes.fringe != null
    ) {
      onChange('outer_fringe_end', String(projectNotes.fringe));
    }
    if (!projectNotes.divider_mode) {
      onChange('divider_mode', 'cut_fringe');
    }
    if (projectNotes.divider_multiplier === '' || projectNotes.divider_multiplier == null) {
      onChange('divider_multiplier', '2');
    }
  };

  const singleLength = lengthNeeded({
    plannedLength: projectNotes.planned_length,
    fringe: projectNotes.fringe,
    loomWaste: projectNotes.loom_waste,
    takeUp: projectNotes.take_up,
    takeUpMode,
    units,
  });
  const multiPlan = computeMultiProjectPlan({
    projectNotes,
    weftPicks,
    units,
  });
  const length = multiEnabled ? multiPlan.lengthInfo : singleLength;

  const treadling = treadlingRepeatPlan({
    ppi: projectNotes.ppi,
    lengthValue: singleLength?.wovenWithTakeUp,
    lengthInches: singleLength?.wovenWithTakeUpInches,
    weftPicks,
    customCount: projectNotes.treadling_repeats,
    mode: treadlingMode,
  });
  const repeats = treadling ? Math.max(1, Math.ceil(treadling.total)) : null;
  const totalPicks = multiEnabled
    ? multiPlan.grandTotalPicks
    : totalPicksNeeded({
        weftPicks,
        treadlingRepeats: treadling?.total,
      });
  const customSeqInfo = parseCustomThreadingSequence(projectNotes.custom_threading_repeat);
  const nonRepeatedInfo = parseNonRepeatedWarpEnds(projectNotes.non_repeated_warp_ends);
  const manualBracketSummary = summarizeManualThreadingBrackets(threadingBrackets, warpEnds, warpColors);

  const threading = threadingRepeatPlan({
    epi: projectNotes.epi,
    plannedWidth: projectNotes.planned_width,
    units,
    threadCount: warpEnds,
    customCount: projectNotes.threading_repeats,
    customRepeatSequence: projectNotes.custom_threading_repeat,
    nonRepeatedEndsInput: projectNotes.non_repeated_warp_ends,
    manualBrackets: threadingBrackets,
    warpColors,
    mode: repeatMode,
  });
  const preferCustomEnds = Boolean(
    threading?.isCustom || (threading?.fromBrackets && !projectNotes.planned_width)
  );
  const displayRepeatLength =
    threading?.repeatLength ??
    (customSeqInfo.count > 0
      ? customSeqInfo.count
      : manualBracketSummary
        ? manualBracketSummary.repeatLength
        : warpEnds);
  const displayNonRepeatedEnds =
    threading?.nonRepeatedEnds ??
    (nonRepeatedInfo.provided
      ? nonRepeatedInfo.count
      : manualBracketSummary
        ? manualBracketSummary.nonRepeatedEnds
        : 0);
  const sley = sleyingPlan(projectNotes.epi, projectNotes.reed_dpi, {
    reedLength: projectNotes.reed_length,
    plannedWidth: projectNotes.planned_width,
    totalEnds: threading?.endsNeeded,
    preferTotalEnds: preferCustomEnds,
    units,
    doubleWidth,
  });
  const yarnRows = yarnUsage({
    warpColors,
    weftColors,
    epi: projectNotes.epi,
    ppi: projectNotes.ppi,
    plannedWidth: projectNotes.planned_width,
    units,
    lengthNeededInches: length?.inches,
    wovenLengthInches: length?.wovenWithTakeUpInches,
    lengthNeededCm: length?.cm,
    wovenLengthCm: length?.wovenWithTakeUpCm,
    threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
    treadlingRepeats: treadling?.total ?? repeats,
    totalWarpEnds: threading?.endsNeeded,
    threadingRepeatMode: preferCustomEnds ? 'custom' : repeatMode,
    expandedWarpColors: threading?.expandedColors || null,
    totalPicksOverride: multiEnabled ? multiPlan.grandTotalPicks : null,
  });
  const breakdown = projectLengthBreakdown({
    warpColorsLength: warpColors.length,
    weftColorsLength: weftColors.length,
    epi: projectNotes.epi,
    ppi: projectNotes.ppi,
    plannedWidth: projectNotes.planned_width,
    lengthInfo: length,
    threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
    treadlingRepeats: treadling?.total ?? repeats,
    totalWarpEnds: threading?.endsNeeded,
    threadingRepeatMode: preferCustomEnds ? 'custom' : repeatMode,
    units,
    totalPicksOverride: multiEnabled ? multiPlan.grandTotalPicks : null,
  });

  const yarnColorsSignature = yarnRows.map((row) => normalizeYarnColor(row.color)).join('|');
  const stashSignature = stash.map((item) => `${item.id}:${normalizeYarnColor(item.color_hex)}`).join('|');

  useEffect(() => {
    if (!usingStashPalette || !stash.length || !yarnRows.length || !onAutoLinkStash) return;
    onAutoLinkStash(yarnRows, stash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usingStashPalette, yarnColorsSignature, stashSignature, onAutoLinkStash]);

  const takeUpPlaceholder = takeUpMode === 'percent' ? '10' : takeUpMode === 'cm' ? '5' : '2';
  const settWarpLabel = isMetric ? 'EPC' : 'EPI';
  const settWeftLabel = isMetric ? 'PPC' : 'PPI';
  const settReedLabel = isMetric ? 'Reed DPC' : 'Reed DPI';
  const unitSingular = isMetric ? 'centimeter' : 'inch';
  const unitPlural = isMetric ? 'centimeters' : 'inches';
  const unitShort = unitLabel(units);
  const outputUnitShort = isMetric ? 'm' : 'yd';
  const outputUnitPlural = isMetric ? 'meters' : 'yards';
  const calculatorTitle = isMetric ? 'Meterage' : 'Yardage';

  const formatBreakdownOutput = (val) =>
    isMetric ? formatMeters(val) : Math.round(val).toLocaleString();

  return (
    <section className="manila-folder space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-primary" />
          <h2 className="text-lg font-heading text-foreground">Project Notes</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPrintOpen(true)}
            title={
              demoMode
                ? 'Preview plan (saving as PDF and printing are disabled in Try It Out mode)'
                : 'Preview, save as PDF, or print plan'
            }
            className="h-8 rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
          >
            {demoMode ? (
              <>
                <Eye className="h-3.5 w-3.5" /> Preview Plan
              </>
            ) : (
              <>
                <Printer className="h-3.5 w-3.5" /> Print Plan
              </>
            )}
          </Button>
          <HelpDialog defaultTab="notes" label="Notes help" />
          <UnitToggle
            value={units}
            onChange={(value) => onChange('units', value)}
            options={UNIT_OPTIONS}
          />
        </div>
      </div>

      {/* Multiple projects on one warp toggle (OFF by default) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 px-3 py-2.5">
        <label
          htmlFor="pn-multi_project_enabled"
          className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground"
        >
          <Switch
            id="pn-multi_project_enabled"
            checked={multiEnabled}
            onCheckedChange={handleToggleMultiProject}
          />
          <span>Multiple projects on one warp</span>
        </label>
        <p className="text-[11px] text-muted-foreground">
          {multiEnabled
            ? `Shared warp specs above · ${multiPlan.projectCount} project${multiPlan.projectCount === 1 ? '' : 's'} · ${DIVIDER_MODE_LABELS[multiPlan.dividerMode]} · ${
                demoMode
                  ? 'Preview shows Master Sheet + 1 page per project.'
                  : 'Prints Master Sheet + 1 page per project.'
              }`
            : 'Plan a single project (default), or toggle ON to weave towels, scarves, or sets on one continuous warp.'}
        </p>
      </div>

      {/* Shared / single-project top inputs */}
      <div className={multiEnabled ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4'}>
        {(multiEnabled ? SHARED_WARP_INPUTS : INPUTS).map((field) => (
          <div key={field.key} className="space-y-1">
            <Label htmlFor={`pn-${field.key}`} className="text-xs font-medium">
              {field.label(units)}
            </Label>
            <Input
              id={`pn-${field.key}`}
              value={projectNotes[field.key] || ''}
              onChange={(event) => onChange(field.key, event.target.value)}
              inputMode="decimal"
              placeholder={field.placeholder(units)}
              className="h-9 rounded-xl text-sm tabular-nums"
            />
          </div>
        ))}
      </div>

      <div className={multiEnabled ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3'}>
        {!multiEnabled && (
          <div className="space-y-1">
            <Label htmlFor="pn-take_up" className="text-xs font-medium">Estimated Take Up</Label>
            <div className="flex items-center gap-1.5">
              <Input
                id="pn-take_up"
                value={projectNotes.take_up || ''}
                onChange={(event) => onChange('take_up', event.target.value)}
                inputMode="decimal"
                placeholder={takeUpPlaceholder}
                className="h-9 rounded-xl text-sm tabular-nums"
              />
              <UnitToggle
                value={takeUpMode}
                onChange={(value) => onChange('take_up_mode', value)}
                options={TAKE_UP_OPTIONS}
              />
            </div>
          </div>
        )}

        <div className="space-y-1">
          <Label htmlFor="pn-threading_repeats" className="text-xs font-medium">Threading repeats</Label>
          <div className="flex items-center gap-1.5">
            <Input
              id="pn-threading_repeats"
              value={getRepeatDisplayValue({ mode: repeatMode, customValue: projectNotes.threading_repeats, plan: threading })}
              onChange={(event) => onChange('threading_repeats', event.target.value)}
              readOnly={repeatMode !== 'custom'}
              placeholder={
                repeatMode === 'custom'
                  ? (manualBracketSummary ? String(manualBracketSummary.repeatCount) : '1')
                  : `Add ${settWarpLabel} and width`
              }
              className={`h-9 rounded-xl text-sm tabular-nums ${repeatMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
            />
            <UnitToggle
              value={repeatMode}
              onChange={(value) => onChange('threading_repeat_mode', value)}
              options={REPEAT_MODES}
            />
          </div>
          <p className="text-[11px] leading-tight text-muted-foreground">
            Auto calculates full repeats from {settWarpLabel} and planned width; Custom uses your repeat and non-repeated ends.
          </p>
        </div>

        <Calculated
          label="Total Ends"
          value={threading?.endsNeeded ? `${threading.endsNeeded.toLocaleString()} ends` : ''}
          hint={
            repeatMode === 'custom' || threading?.fromBrackets
              ? threading?.endsNeeded
                ? `(${threading.repeatLength} × ${Math.round(threading.repeatCount * 100) / 100}) + ${threading.nonRepeatedEnds} non-repeated${
                    doubleWidth
                      ? ` · ${Math.ceil(threading.endsNeeded / 2)} top / ${Math.floor(threading.endsNeeded / 2)} bottom`
                      : ''
                  }`
                : 'Enter a repeat count, custom repeat sequence, or bracket repeat'
              : `${settWarpLabel} × planned weaving width across the threading${
                  doubleWidth && threading?.endsNeeded
                    ? ` · ${Math.ceil(threading.endsNeeded / 2)} top / ${Math.floor(threading.endsNeeded / 2)} bottom`
                    : ''
                }`
          }
        />

        {repeatMode === 'custom' ? (
          <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-border bg-muted/25 p-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="pn-custom_threading_repeat" className="text-xs font-medium">
                    Custom threading repeat
                  </Label>
                  <span className="text-[11px] font-medium tabular-nums text-primary">
                    Repeat length: {displayRepeatLength} {displayRepeatLength === 1 ? 'end' : 'ends'}
                  </span>
                </div>
                <Input
                  id="pn-custom_threading_repeat"
                  value={projectNotes.custom_threading_repeat || ''}
                  onChange={(event) => onChange('custom_threading_repeat', event.target.value)}
                  placeholder={
                    manualBracketSummary
                      ? `Draft bracket repeat (${manualBracketSummary.repeatLength} ends) or e.g. 1, 2, 3, 4`
                      : `e.g. 1, 2, 3, 4 or 1 2 3 4 (blank = ${warpEnds} draft ends)`
                  }
                  className="h-9 rounded-xl text-sm font-mono"
                />
                <p className="text-[11px] leading-tight text-muted-foreground">
                  Comma- or space-separated shaft numbers or entries; trailing commas and extra spaces are ignored.
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="pn-non_repeated_warp_ends" className="text-xs font-medium">
                    Non-repeated warp ends
                  </Label>
                  <span className="text-[11px] font-medium tabular-nums text-primary">
                    Non-repeated ends: {displayNonRepeatedEnds} {displayNonRepeatedEnds === 1 ? 'end' : 'ends'}
                  </span>
                </div>
                <Input
                  id="pn-non_repeated_warp_ends"
                  value={projectNotes.non_repeated_warp_ends ?? ''}
                  onChange={(event) => onChange('non_repeated_warp_ends', event.target.value)}
                  placeholder={
                    manualBracketSummary
                      ? `Draft non-repeated (${manualBracketSummary.nonRepeatedEnds} ends) or e.g. 8`
                      : 'e.g. 8 or 1, 2, 3, 4, 4, 3, 2, 1'
                  }
                  className="h-9 rounded-xl text-sm tabular-nums"
                />
                <p className="text-[11px] leading-tight text-muted-foreground">
                  Lead-in, edge, or unrepeated threads outside the repeat block (count or thread sequence).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-border/70 bg-card/70 px-3 py-2 text-xs tabular-nums">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                <span>
                  Repeat length: <strong className="text-foreground">{displayRepeatLength} {displayRepeatLength === 1 ? 'end' : 'ends'}</strong>
                </span>
                <span>
                  Non-repeated ends: <strong className="text-foreground">{displayNonRepeatedEnds} {displayNonRepeatedEnds === 1 ? 'end' : 'ends'}</strong>
                </span>
                <span>
                  Total warp ends:{' '}
                  <strong className="text-primary">
                    {threading?.endsNeeded ? `${threading.endsNeeded.toLocaleString()} ends` : '—'}
                  </strong>
                </span>
              </div>
              {doubleWidth && threading?.endsNeeded ? (
                <span className="text-muted-foreground">
                  Double-width layers: <strong className="text-foreground">{Math.ceil(threading.endsNeeded / 2)} top</strong> · <strong className="text-foreground">{Math.floor(threading.endsNeeded / 2)} bottom</strong>
                </span>
              ) : null}
            </div>
          </div>
        ) : manualBracketSummary ? (
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-border bg-muted/25 px-3 py-2 text-xs tabular-nums text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-medium text-foreground">Draft threading repeat:</span>
              <span>
                Repeat length: <strong className="text-foreground">{manualBracketSummary.repeatLength} {manualBracketSummary.repeatLength === 1 ? 'end' : 'ends'}</strong>
              </span>
              <span>
                Non-repeated ends: <strong className="text-foreground">{manualBracketSummary.nonRepeatedEnds} {manualBracketSummary.nonRepeatedEnds === 1 ? 'end' : 'ends'}</strong>
              </span>
              <span>
                Total warp ends:{' '}
                <strong className="text-primary">
                  {threading?.endsNeeded ? `${threading.endsNeeded.toLocaleString()} ends` : `${manualBracketSummary.endsNeeded.toLocaleString()} ends`}
                </strong>
              </span>
            </div>
            {doubleWidth && (threading?.endsNeeded || manualBracketSummary.endsNeeded) ? (
              <span>
                Double-width layers:{' '}
                <strong className="text-foreground">
                  {Math.ceil((threading?.endsNeeded || manualBracketSummary.endsNeeded) / 2)} top
                </strong>{' '}
                ·{' '}
                <strong className="text-foreground">
                  {Math.floor((threading?.endsNeeded || manualBracketSummary.endsNeeded) / 2)} bottom
                </strong>
              </span>
            ) : null}
          </div>
        ) : null}

        {!multiEnabled && (
          <>
            <Calculated
              label="Length Needed"
              value={length ? formatLength(length.value, units) : ''}
              hint="Needed finished length + (fringe × 2) + loom waste + take up"
            />

            <div className="space-y-1">
              <Label htmlFor="pn-treadling_repeats" className="text-xs font-medium">Treadling repeats</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="pn-treadling_repeats"
                  value={getRepeatDisplayValue({ mode: treadlingMode, customValue: projectNotes.treadling_repeats, plan: treadling })}
                  onChange={(event) => onChange('treadling_repeats', event.target.value)}
                  readOnly={treadlingMode !== 'custom'}
                  placeholder={treadlingMode === 'custom' ? '6' : `Add ${settWeftLabel} and length`}
                  className={`h-9 rounded-xl text-sm tabular-nums ${treadlingMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
                />
                <UnitToggle
                  value={treadlingMode}
                  onChange={(value) => onChange('treadling_repeat_mode', value)}
                  options={REPEAT_MODES}
                />
              </div>
              <p className="text-[11px] leading-tight text-muted-foreground">
                Auto calculates repeats from {settWeftLabel} and woven length plus take up; Custom uses your count.
              </p>
            </div>

            <Calculated
              label="Total Picks"
              value={totalPicks ? `${totalPicks.toLocaleString()} picks` : ''}
              hint="Treadling rows × treadling repeats"
            />
          </>
        )}
      </div>

      {multiEnabled && (
        <MultiProjectWarpSection
          projectNotes={projectNotes}
          multiPlan={multiPlan}
          units={units}
          settPresets={settPresets}
          onChange={onChange}
          onProjectsChange={(nextProjects) => onChange('warp_projects', nextProjects)}
        />
      )}

      <div className="space-y-1">
        <span className="text-xs font-medium text-foreground">Reed Sley Plan</span>
        <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm">
          {!projectNotes.epi || !projectNotes.reed_dpi || !sley ? (
            <p className="text-muted-foreground">
              Enter {settWarpLabel} and {settReedLabel} above to see your reed sleying order.
            </p>
          ) : sley.tooFine ? (
            <div className="space-y-2">
              <p className="text-muted-foreground">
                This reed is too fine for {projectNotes.epi} ends per {unitSingular} (less than one end per dent).
              </p>
              {doubleWidth && (
                <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5">
                  <label
                    htmlFor="pn-double_width"
                    className="flex cursor-pointer items-start gap-2 font-body text-xs text-foreground"
                  >
                    <Checkbox
                      id="pn-double_width"
                      checked={doubleWidth}
                      onCheckedChange={(checked) => onChange('double_width', Boolean(checked))}
                      className="mt-0.5"
                    />
                    <span>
                      Yes — weave double width (sley both top &amp; bottom layers in the same dents)
                    </span>
                  </label>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5 tabular-nums">
              {sley.doubleWidth && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center rounded-md bg-primary/15 px-2 py-0.5 font-body text-[11px] font-semibold text-primary">
                    Double-Width Sleying (Top + Bottom Layers)
                  </span>
                  {sley.centering && Number.isFinite(sley.centering.widthInUnits) && Number.isFinite(sley.centering.fullWidthInUnits) && (
                    <span className="text-xs text-muted-foreground">
                      On-loom width: <strong className="text-foreground">{Number(sley.centering.widthInUnits.toFixed(2))} {unitShort}</strong> ({Number(sley.centering.fullWidthInUnits.toFixed(2))} {unitShort} ÷ 2)
                    </span>
                  )}
                  {sley.layerCounts && (
                    <span className="text-xs text-muted-foreground">
                      Layer counts: <strong className="text-foreground">{sley.layerCounts.topLayerEnds} top</strong> · <strong className="text-foreground">{sley.layerCounts.bottomLayerEnds} bottom</strong> ({sley.layerCounts.totalEnds.toLocaleString()} total)
                    </span>
                  )}
                </div>
              )}
              <p className="font-heading text-base text-foreground">
                {sley.repeat.period === 1
                  ? `${sley.base} end${sley.base === 1 ? '' : 's'} per dent`
                  : `Sley ${sley.repeat.unit.join('-')} ends per dent`}
              </p>
              {sley.doubleWidth && (
                <p className="text-xs text-muted-foreground">
                  Doubled ends per dent account for both top &amp; bottom layers; total warp ends and yarn {outputUnitPlural} still use your full unfolded width.
                </p>
              )}
              {sley.repeat.period > 1 && (
                <p className="text-xs text-muted-foreground">
                  Repeats every {sley.repeat.period} dents · {sley.repeat.count} times per {unitSingular}
                </p>
              )}
              {sley.centering && (
                <div className="pt-1 text-xs text-muted-foreground space-y-1.5">
                  <p>
                    Total reed dents: <strong className="text-foreground">{sley.centering.totalReedDents}</strong> dents
                    {Number.isFinite(sley.centering.usedDents) && (
                      <> · Sleyed width: <strong className="text-foreground">{sley.centering.usedDents}</strong> dents</>
                    )}
                  </p>
                  {sley.centering.reedTooShort ? (
                    <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-2.5 space-y-2 text-foreground">
                      <p className="font-semibold text-destructive">
                        {doubleWidth
                          ? `Even at half width (${Number.isFinite(sley.centering.widthInUnits) ? Number(sley.centering.widthInUnits.toFixed(2)) : '—'} ${unitShort}), double-width weaving needs ${sley.centering.usedDents} dents, which exceeds this ${sley.centering.totalReedDents}-dent reed (${sley.centering.reedLength} ${unitShort}).`
                          : `Weaving width needs ${sley.centering.usedDents} dents (${Number.isFinite(sley.centering.widthInUnits) ? Number(sley.centering.widthInUnits.toFixed(2)) : '—'} ${unitShort}), which exceeds this ${sley.centering.totalReedDents}-dent reed (${sley.centering.reedLength} ${unitShort}).`}
                      </p>
                      <div className="space-y-1.5 border-t border-destructive/20 pt-2">
                        <p className="font-body text-xs font-medium text-foreground">
                          Are you planning to weave a double-width project (two layers with one folded side)?
                        </p>
                        <label
                          htmlFor="pn-double_width"
                          className="flex cursor-pointer items-start gap-2 font-body text-xs text-foreground"
                        >
                          <Checkbox
                            id="pn-double_width"
                            checked={doubleWidth}
                            onCheckedChange={(checked) => onChange('double_width', Boolean(checked))}
                            className="mt-0.5"
                          />
                          <span>
                            Yes — weave double width (sley both top &amp; bottom layers in the same dents)
                          </span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <>
                      {sley.centering.leftEmptyDents != null && Number.isFinite(sley.centering.unusedEachSide) ? (
                        <p>
                          Centered in reed: leave <strong className="text-foreground">{sley.centering.leftEmptyDents}</strong> empty dents on the left and <strong className="text-foreground">{sley.centering.rightEmptyDents}</strong> empty dents on the right ({sley.centering.unusedEachSide.toFixed(2)} {unitShort} each side).
                        </p>
                      ) : (
                        <p>Add Planned Weaving Width or a custom threading repeat to calculate centered empty dents on each side.</p>
                      )}
                      {doubleWidth && (
                        <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5">
                          <label
                            htmlFor="pn-double_width"
                            className="flex cursor-pointer items-start gap-2 font-body text-xs text-foreground"
                          >
                            <Checkbox
                              id="pn-double_width"
                              checked={doubleWidth}
                              onCheckedChange={(checked) => onChange('double_width', Boolean(checked))}
                              className="mt-0.5"
                            />
                            <span>
                              Yes — weave double width (sley both top &amp; bottom layers in the same dents)
                            </span>
                          </label>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
              {!sley.centering && doubleWidth && (
                <div className="pt-1 rounded-lg border border-primary/25 bg-primary/5 p-2.5">
                  <label
                    htmlFor="pn-double_width"
                    className="flex cursor-pointer items-start gap-2 font-body text-xs text-foreground"
                  >
                    <Checkbox
                      id="pn-double_width"
                      checked={doubleWidth}
                      onCheckedChange={(checked) => onChange('double_width', Boolean(checked))}
                      className="mt-0.5"
                    />
                    <span>
                      Yes — weave double width (sley both top &amp; bottom layers in the same dents)
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-foreground">
              Yarns Used · {calculatorTitle} Calculator
            </span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-body text-[10px] font-semibold text-primary">
              {unitPlural} → {outputUnitPlural}
            </span>
          </div>
          {demoMode ? (
            <Link
              to="/login"
              className="flex items-center gap-1 font-body text-xs font-medium text-primary hover:underline"
            >
              <YarnBallIcon className="h-3.5 w-3.5" /> Sign in to link Yarn Stash
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStashModalOpen(true)}
              className="flex items-center gap-1 font-body text-xs font-medium text-primary hover:underline bg-transparent border-0 p-0 cursor-pointer"
            >
              <YarnBallIcon className="h-3.5 w-3.5" /> Open Yarn Stash
            </button>
          )}
        </div>
        {/* Compact Sett Preset Picker */}
        {(settPresets.length > 0 || onOpenSettGenerator || normalizeSettConfig(projectNotes.sett_config).warpSett.length > 0) && (() => {
          const draftSett = normalizeSettConfig(projectNotes.sett_config);
          const selectedQuick = quickPresetId
            ? settPresets.find((p) => p.id === quickPresetId) || null
            : null;
          const previewSett = selectedQuick || (draftSett.warpSett.length > 0 ? {
            name: 'Current Draft Sett',
            warpSett: draftSett.warpSett,
            weftSett: draftSett.weftSett,
            warpMode: draftSett.warpMode,
            weftMode: draftSett.weftMode,
          } : null);
          return (
            <div className="rounded-xl border border-border bg-muted/20 p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Grid2X2 className="h-3.5 w-3.5 text-primary" />
                  <span>Sett Presets</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {settPresets.length > 0 && (
                    <Select
                      value={quickPresetId || '__draft__'}
                      onValueChange={(value) => setQuickPresetId(value === '__draft__' ? '' : value)}
                    >
                      <SelectTrigger className="h-7 w-[190px] rounded-lg text-xs bg-card">
                        <SelectValue placeholder="Choose a sett preset..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__draft__" className="text-xs">
                          Current Draft Sett
                        </SelectItem>
                        {settPresets.map((preset) => (
                          <SelectItem key={preset.id} value={preset.id} className="text-xs">
                            {preset.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {onOpenSettGenerator && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenSettGenerator(quickPresetId || '')}
                      className="h-7 rounded-full text-[11px] border-primary/40 text-primary hover:bg-primary/10"
                    >
                      {selectedQuick ? 'Open / Apply Preset' : 'Open Color Sett Builder'}
                    </Button>
                  )}
                </div>
              </div>
              {previewSett ? (
                <div className="space-y-1">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <SettSwatchStrip
                      entries={previewSett.warpSett}
                      repeatMode={previewSett.warpMode}
                      label="Warp"
                      heightClass="h-4"
                    />
                    <SettSwatchStrip
                      entries={previewSett.weftSett}
                      repeatMode={previewSett.weftMode}
                      label="Weft"
                      heightClass="h-4"
                    />
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground truncate">
                    {previewSett.name}: {formatSettCompact(previewSett.warpSett, previewSett.warpMode)}
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {demoMode
                    ? 'No draft sett applied yet — pick a sample preset above or open Warp & Weft Color Sett.'
                    : 'No draft sett saved yet — pick a preset above or open Warp & Weft Color Sett.'}
                </p>
              )}
            </div>
          );
        })()}

        <YarnTable
          rows={yarnRows}
          details={projectNotes.yarn_details || []}
          stash={stash}
          usingStashPalette={usingStashPalette}
          units={units}
          onChange={onYarnChange}
        />

        {breakdown && (
          <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs tabular-nums space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-heading text-sm text-foreground">
                Total {calculatorTitle} Breakdown
              </span>
              <span className="font-body font-semibold text-primary">
                Total: ≈ {formatBreakdownOutput(breakdown.totalOutput)} {outputUnitPlural}
                {breakdown.totalSub
                  ? ` (${breakdown.totalSub.major.toLocaleString()} ${outputUnitShort} ${breakdown.totalSub.minor} ${unitShort})`
                  : ''}
              </span>
            </div>
            <p className="text-muted-foreground">
              Warp: {Math.round(breakdown.totalEnds).toLocaleString()} ends × {Number.isFinite(breakdown.lengthInUnits) ? breakdown.lengthInUnits.toFixed(1) : '0.0'} {unitPlural} = {Math.round(breakdown.warpBase).toLocaleString()} {unitShort} ÷ {breakdown.divisor} ={' '}
              <strong className="text-foreground">
                {formatBreakdownOutput(breakdown.warpOutput)} {outputUnitPlural}
              </strong>
              {breakdown.warpSub ? ` (${breakdown.warpSub.major} ${outputUnitShort} ${breakdown.warpSub.minor} ${unitShort})` : ''}
            </p>
            {breakdown.weftBase > 0 && (
              <p className="text-muted-foreground">
                Weft: {Math.round(breakdown.totalPicks).toLocaleString()} picks × {Number.isFinite(breakdown.widthInUnits) ? breakdown.widthInUnits.toFixed(1) : '0.0'} {unitPlural} = {Math.round(breakdown.weftBase).toLocaleString()} {unitShort} ÷ {breakdown.divisor} ={' '}
                <strong className="text-foreground">
                  {formatBreakdownOutput(breakdown.weftOutput)} {outputUnitPlural}
                </strong>
                {breakdown.weftSub ? ` (${breakdown.weftSub.major} ${outputUnitShort} ${breakdown.weftSub.minor} ${unitShort})` : ''}
              </p>
            )}
          </div>
        )}

        {multiEnabled && multiPlan.projects.length > 0 && (
          <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs tabular-nums space-y-1.5">
            <span className="font-heading text-xs text-foreground">
              Per-Project Weft Share (Warp is Shared Across All Projects)
            </span>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {multiPlan.projects.map((p) => {
                const effWidth = breakdown?.widthInUnits || Number(projectNotes.planned_width) || 0;
                const projWeftBase = p.totalPicks && effWidth ? p.totalPicks * effWidth : 0;
                const projWeftOut = projWeftBase
                  ? isMetric
                    ? `${formatMeters(projWeftBase / 100)} m`
                    : `${Math.round(projWeftBase / 36).toLocaleString()} yd`
                  : '—';
                return (
                  <div
                    key={`weft-share-${p.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-card/70 px-2.5 py-1.5"
                  >
                    <span className="truncate font-medium text-foreground">
                      {p.quantity}× {p.name}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {p.totalPicks ? `${p.totalPicks.toLocaleString()} picks · ` : ''}
                      <strong className="text-foreground">≈ {projWeftOut}</strong>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <p className="text-[11px] leading-tight text-muted-foreground">
          {isMetric
            ? `EPC, PPC, and Reed DPC use centimeters when units are set to cm. Meterage divides total centimeters needed by 100 to calculate meters; grams are calculated only for stash yarns from their meters-to-grams ratio.`
            : `EPI, PPI, and Reed DPI use inches when units are set to in. Yardage divides total inches needed by 36 to calculate yards; grams are calculated only for stash yarns from their yards-to-grams ratio.`}
        </p>
      </div>

      <div className="space-y-1">
        <Label htmlFor="pn-more" className="text-xs font-medium">
          {multiEnabled ? 'Warp-wide & general notes' : 'More notes'}
        </Label>
        <Textarea
          id="pn-more"
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          placeholder={
            multiEnabled
              ? 'Shared warp instructions, beaming/tie-on reminders, dye lots, or loom setup notes (put item-specific finishing notes on each project above)...'
              : 'Yarn notes, sett adjustments, wet-finishing steps, or loom reminders...'
          }
          className="min-h-[88px] resize-y rounded-xl border-border/60 text-sm focus:border-primary/50"
        />
      </div>

      <WarpPrintPreviewModal
        open={printOpen}
        onOpenChange={setPrintOpen}
        title={title}
        projectNotes={projectNotes}
        notes={notes}
        warpColors={warpColors}
        weftColors={weftColors}
        warpEnds={warpEnds}
        weftPicks={weftPicks}
        threadingBrackets={threadingBrackets}
        stash={stash}
        demoMode={demoMode}
        settPresets={settPresets}
      />

      <Dialog open={stashModalOpen} onOpenChange={setStashModalOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Your yarn stash</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-body text-xs text-muted-foreground">
                Every yarn color you add updates your &ldquo;stash&rdquo; palette in the Editor and checks yardage in Yarns Used.
              </p>
              <Button
                size="sm"
                onClick={() => { setEditingStash(null); setStashFormOpen(true); }}
                className="rounded-full gap-1.5 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" /> Add yarn
              </Button>
            </div>

            {stash.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center">
                <YarnBallIcon className="mx-auto mb-2 h-5 w-5 text-primary/50" />
                <p className="font-heading text-base">Nothing in your stash yet</p>
                <p className="font-body text-xs text-muted-foreground">
                  Add a solid, ombré, or marled yarn color with its grams and yards to fill your shelf and build your &ldquo;stash&rdquo; color palette.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stash.map((item) => (
                  <StashCard
                    key={item.id}
                    item={item}
                    onEdit={() => { setEditingStash(item); setStashFormOpen(true); }}
                    onDelete={() => deleteStashMutation.mutate(item.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <StashFormDialog
        open={stashFormOpen}
        onOpenChange={(open) => {
          setStashFormOpen(open);
          if (!open) setEditingStash(null);
        }}
        initial={editingStash}
        onSave={(data) => saveStashMutation.mutate(data)}
        isSaving={saveStashMutation.isPending}
      />
    </section>
  );
}
