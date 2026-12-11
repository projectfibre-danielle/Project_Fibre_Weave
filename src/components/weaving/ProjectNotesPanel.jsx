import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { yarnStashApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, StickyNote } from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import YarnTable from '@/components/weaving/YarnTable';
import UnitToggle from '@/components/weaving/UnitToggle';
import HelpDialog from '@/components/weaving/HelpDialog';
import StashCard from '@/components/stash/StashCard';
import StashFormDialog from '@/components/stash/StashFormDialog';
import {
  formatLength,
  formatMeters,
  lengthNeeded,
  projectLengthBreakdown,
  totalPicksNeeded,
  treadlingRepeatPlan,
  unitLabel,
  yarnUsage,
} from '@/lib/projectMath';
import { getRepeatDisplayValue, threadingRepeatPlan } from '@/lib/threadingRepeats';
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

// Arranged so Reed Length sits immediately to the right of Reed DPI/DPC,
// and Fringe sits immediately to the right of Needed Finished Length.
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
    key: 'planned_width',
    label: () => 'Planned Weaving Width',
    placeholder: (u) => (u === 'cm' ? '50 cm' : '20 in'),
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
  projectNotes = {},
  onChange,
  onYarnChange,
  usingStashPalette = false,
  onAutoLinkStash,
  warpColors = [],
  weftColors = [],
  warpEnds = 0,
  weftPicks = 0,
  notes,
  onNotesChange,
}) {
  const units = projectNotes.units || 'in';
  const isMetric = units === 'cm';
  const doubleWidth = Boolean(projectNotes.double_width);
  const takeUpMode = projectNotes.take_up_mode || 'percent';
  const repeatMode = projectNotes.threading_repeat_mode || 'auto';
  const treadlingMode = projectNotes.treadling_repeat_mode || 'auto';

  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoad = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const { data: stash = [] } = useQuery({
    queryKey: ['yarn-stash', user?.id],
    queryFn: () => yarnStashApi.list(),
    enabled: canLoad,
  });

  const queryClient = useQueryClient();
  const [stashModalOpen, setStashModalOpen] = useState(false);
  const [stashFormOpen, setStashFormOpen] = useState(false);
  const [editingStash, setEditingStash] = useState(null);

  const saveStashMutation = useMutation({
    mutationFn: (data) => (editingStash
      ? yarnStashApi.update(editingStash.id, data)
      : yarnStashApi.create(data)),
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
    mutationFn: (id) => yarnStashApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn-stash', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['palettes', user?.id] });
      toast.success('Yarn removed');
    },
    onError: (error) => toast.error('Could not remove: ' + (error?.message || 'Unknown error')),
  });

  const length = lengthNeeded({
    plannedLength: projectNotes.planned_length,
    fringe: projectNotes.fringe,
    loomWaste: projectNotes.loom_waste,
    takeUp: projectNotes.take_up,
    takeUpMode,
    units,
  });
  const treadling = treadlingRepeatPlan({
    ppi: projectNotes.ppi,
    lengthValue: length?.wovenWithTakeUp,
    lengthInches: length?.wovenWithTakeUpInches,
    weftPicks,
    customCount: projectNotes.treadling_repeats,
    mode: treadlingMode,
  });
  const repeats = treadling ? Math.max(1, Math.ceil(treadling.total)) : null;
  const totalPicks = totalPicksNeeded({
    weftPicks,
    treadlingRepeats: treadling?.total,
  });
  const threading = threadingRepeatPlan({
    epi: projectNotes.epi,
    plannedWidth: projectNotes.planned_width,
    units,
    threadCount: warpEnds,
    customCount: projectNotes.threading_repeats,
    mode: repeatMode,
  });
  const sley = sleyingPlan(projectNotes.epi, projectNotes.reed_dpi, {
    reedLength: projectNotes.reed_length,
    plannedWidth: projectNotes.planned_width,
    totalEnds: threading?.endsNeeded,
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
    units,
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
          <HelpDialog defaultTab="notes" label="Notes help" />
          <UnitToggle
            value={units}
            onChange={(value) => onChange('units', value)}
            options={UNIT_OPTIONS}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {INPUTS.map((field) => (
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

        <div className="space-y-1">
          <Label htmlFor="pn-threading_repeats" className="text-xs font-medium">Threading repeats</Label>
          <div className="flex items-center gap-1.5">
            <Input
              id="pn-threading_repeats"
              value={getRepeatDisplayValue({ mode: repeatMode, customValue: projectNotes.threading_repeats, plan: threading })}
              onChange={(event) => onChange('threading_repeats', event.target.value)}
              readOnly={repeatMode !== 'custom'}
              placeholder={repeatMode === 'custom' ? '6' : `Add ${settWarpLabel} and width`}
              className={`h-9 rounded-xl text-sm tabular-nums ${repeatMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
            />
            <UnitToggle
              value={repeatMode}
              onChange={(value) => onChange('threading_repeat_mode', value)}
              options={REPEAT_MODES}
            />
          </div>
          <p className="text-[11px] leading-tight text-muted-foreground">
            Auto calculates full repeats from {settWarpLabel} and planned width; Custom uses your count.
          </p>
        </div>

        <Calculated
          label="Total Ends"
          value={threading?.endsNeeded ? `${threading.endsNeeded} ends` : ''}
          hint={repeatMode === 'custom'
            ? 'Your custom repeat count × warp ends in the draft'
            : `${settWarpLabel} × planned weaving width across the threading`}
        />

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
      </div>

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
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-primary/15 px-2 py-0.5 font-body text-[11px] font-semibold text-primary">
                    Double-Width Sleying (Top + Bottom Layers)
                  </span>
                  {sley.centering && Number.isFinite(sley.centering.widthInUnits) && Number.isFinite(sley.centering.fullWidthInUnits) && (
                    <span className="text-xs text-muted-foreground">
                      On-loom width: <strong className="text-foreground">{Number(sley.centering.widthInUnits.toFixed(2))} {unitShort}</strong> ({Number(sley.centering.fullWidthInUnits.toFixed(2))} {unitShort} ÷ 2)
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
                        <p>Add Planned Weaving Width to calculate centered empty dents on each side.</p>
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
          <button
            type="button"
            onClick={() => setStashModalOpen(true)}
            className="flex items-center gap-1 font-body text-xs font-medium text-primary hover:underline bg-transparent border-0 p-0 cursor-pointer"
          >
            <YarnBallIcon className="h-3.5 w-3.5" /> Open Yarn Stash
          </button>
        </div>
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

        <p className="text-[11px] leading-tight text-muted-foreground">
          {isMetric
            ? `EPC, PPC, and Reed DPC use centimeters when units are set to cm. Meterage divides total centimeters needed by 100 to calculate meters; grams are calculated only for stash yarns from their meters-to-grams ratio.`
            : `EPI, PPI, and Reed DPI use inches when units are set to in. Yardage divides total inches needed by 36 to calculate yards; grams are calculated only for stash yarns from their yards-to-grams ratio.`}
        </p>
      </div>

      <div className="space-y-1">
        <Label htmlFor="pn-more" className="text-xs font-medium">
          More notes
        </Label>
        <Textarea
          id="pn-more"
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          placeholder="Yarn notes, sett adjustments, wet-finishing steps, or loom reminders..."
          className="min-h-[88px] resize-y rounded-xl border-border/60 text-sm focus:border-primary/50"
        />
      </div>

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
