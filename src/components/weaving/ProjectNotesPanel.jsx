import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { yarnStashApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { StickyNote } from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import YarnTable from '@/components/weaving/YarnTable';
import UnitToggle from '@/components/weaving/UnitToggle';
import HelpDialog from '@/components/weaving/HelpDialog';
import {
  formatLength,
  lengthNeeded,
  totalPicksNeeded,
  treadlingRepeatPlan,
  unitLabel,
  yarnUsage,
} from '@/lib/projectMath';
import { formatRepeats, threadingRepeatPlan } from '@/lib/threadingRepeats';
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

// Arranged so Reed Length sits immediately to the right of Reed DPI,
// and Fringe sits immediately to the right of Needed Finished Length.
const INPUTS = [
  { key: 'epi', label: 'EPI (ends/in)', placeholder: () => '12' },
  { key: 'ppi', label: 'PPI (picks/in)', placeholder: () => '12' },
  { key: 'reed_dpi', label: 'Reed DPI (dents/in)', placeholder: () => '10' },
  { key: 'reed_length', label: 'Reed Length', placeholder: (u) => `10 ${u}` },
  { key: 'planned_length', label: 'Needed Finished Length', placeholder: (u) => `20 ${u}` },
  { key: 'fringe', label: 'Fringe (each end)', placeholder: (u) => `3 ${u}` },
  { key: 'planned_width', label: 'Planned Weaving Width', placeholder: (u) => `20 ${u}` },
  { key: 'loom_waste', label: 'Estimated Loom Waste', placeholder: (u) => `22 ${u}` },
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
    threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
    treadlingRepeats: treadling?.total ?? repeats,
  });

  const yarnColorsSignature = yarnRows.map((row) => normalizeYarnColor(row.color)).join('|');
  const stashSignature = stash.map((item) => `${item.id}:${normalizeYarnColor(item.color_hex)}`).join('|');

  useEffect(() => {
    if (!usingStashPalette || !stash.length || !yarnRows.length || !onAutoLinkStash) return;
    onAutoLinkStash(yarnRows, stash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usingStashPalette, yarnColorsSignature, stashSignature, onAutoLinkStash]);

  const takeUpPlaceholder = takeUpMode === 'percent' ? '10' : takeUpMode === 'cm' ? '5' : '2';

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
              {field.label}
            </Label>
            <Input
              id={`pn-${field.key}`}
              value={projectNotes[field.key] || ''}
              onChange={(event) => onChange(field.key, event.target.value)}
              inputMode="decimal"
              placeholder={field.placeholder(unitLabel(units))}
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
              value={repeatMode === 'custom' ? (projectNotes.threading_repeats || '') : (threading?.label || '')}
              onChange={(event) => onChange('threading_repeats', event.target.value)}
              readOnly={repeatMode !== 'custom'}
              placeholder={repeatMode === 'custom' ? '6' : 'Add EPI and width'}
              className={`h-9 rounded-xl text-sm tabular-nums ${repeatMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
            />
            <UnitToggle
              value={repeatMode}
              onChange={(value) => onChange('threading_repeat_mode', value)}
              options={REPEAT_MODES}
            />
          </div>
          <p className="text-[11px] leading-tight text-muted-foreground">
            Auto calculates full repeats from EPI and planned width; Custom uses your count.
          </p>
        </div>

        <Calculated
          label="Total Ends"
          value={threading?.endsNeeded ? `${threading.endsNeeded} ends` : ''}
          hint={repeatMode === 'custom'
            ? 'Your custom repeat count × warp ends in the draft'
            : 'EPI × planned weaving width across the threading'}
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
              value={treadlingMode === 'custom' ? (projectNotes.treadling_repeats || '') : (treadling ? formatRepeats(treadling.total) : '')}
              onChange={(event) => onChange('treadling_repeats', event.target.value)}
              readOnly={treadlingMode !== 'custom'}
              placeholder={treadlingMode === 'custom' ? '6' : 'Add PPI and length'}
              className={`h-9 rounded-xl text-sm tabular-nums ${treadlingMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
            />
            <UnitToggle
              value={treadlingMode}
              onChange={(value) => onChange('treadling_repeat_mode', value)}
              options={REPEAT_MODES}
            />
          </div>
          <p className="text-[11px] leading-tight text-muted-foreground">
            Auto calculates repeats from PPI and woven length plus take up; Custom uses your count.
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
            <p className="text-muted-foreground">Enter EPI and Reed DPI above to see your reed sleying order.</p>
          ) : sley.tooFine ? (
            <p className="text-muted-foreground">
              This reed is too fine for {projectNotes.epi} ends per inch (less than one end per dent).
            </p>
          ) : (
            <div className="space-y-1 tabular-nums">
              <p className="font-heading text-base text-foreground">
                {sley.repeat.period === 1
                  ? `${sley.base} end${sley.base === 1 ? '' : 's'} per dent`
                  : `Sley ${sley.repeat.unit.join('-')} ends per dent`}
              </p>
              {sley.repeat.period > 1 && (
                <p className="text-xs text-muted-foreground">
                  Repeats every {sley.repeat.period} dents · {sley.repeat.count} times per inch
                </p>
              )}
              {sley.centering && (
                <div className="pt-1 text-xs text-muted-foreground space-y-0.5">
                  <p>
                    Total reed dents: <strong className="text-foreground">{sley.centering.totalReedDents}</strong> dents
                    {sley.centering.usedDents !== null && (
                      <> · Sleyed width: <strong className="text-foreground">{sley.centering.usedDents}</strong> dents</>
                    )}
                  </p>
                  {sley.centering.reedTooShort ? (
                    <p className="font-semibold text-destructive">
                      Weaving width needs {sley.centering.usedDents} dents, which exceeds this {sley.centering.totalReedDents}-dent reed.
                    </p>
                  ) : sley.centering.leftEmptyDents !== null ? (
                    <p>
                      Centered in reed: leave <strong className="text-foreground">{sley.centering.leftEmptyDents}</strong> empty dents on the left and <strong className="text-foreground">{sley.centering.rightEmptyDents}</strong> empty dents on the right ({sley.centering.unusedInchesEachSide.toFixed(2)} in each side).
                    </p>
                  ) : (
                    <p>Add Planned Weaving Width to calculate centered empty dents on each side.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-foreground">Yarns Used</span>
          <Link
            to="/stash"
            className="flex items-center gap-1 font-body text-xs font-medium text-primary hover:underline"
          >
            <YarnBallIcon className="h-3.5 w-3.5" /> Open Yarn Stash
          </Link>
        </div>
        <YarnTable
          rows={yarnRows}
          details={projectNotes.yarn_details || []}
          stash={stash}
          usingStashPalette={usingStashPalette}
          onChange={onYarnChange}
        />
        <p className="text-[11px] leading-tight text-muted-foreground">
          EPI, PPI, and Reed DPI stay per inch even when dimensions are set to cm. Yardage uses your width, length, and repeats; grams are calculated only for stash yarns from their yards-to-grams ratio.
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
    </section>
  );
}
