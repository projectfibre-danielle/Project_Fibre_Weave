import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { yarnStashApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { StickyNote, Warehouse } from 'lucide-react';
import YarnTable from '@/components/weaving/YarnTable';
import UnitToggle from '@/components/weaving/UnitToggle';
import { formatLength, lengthNeeded, treadlingRepeatPlan, unitLabel, yarnUsage } from '@/lib/projectMath';
import { formatRepeats, threadingRepeatPlan } from '@/lib/threadingRepeats';
import { sleyingPlan } from '@/lib/companionPlans';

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

const INPUTS = [
  { key: 'epi', label: 'EPI', placeholder: () => '12' },
  { key: 'ppi', label: 'PPI', placeholder: () => '12' },
  { key: 'reed_dpi', label: 'Reed DPI', placeholder: () => '10' },
  { key: 'planned_width', label: 'Planned Weaving Width', placeholder: (u) => `20 ${u}` },
  { key: 'planned_length', label: 'Needed Woven Length', placeholder: (u) => `20 ${u}` },
  { key: 'loom_waste', label: 'Estimated Loom Waste', placeholder: (u) => `22 ${u}` },
];

function Calculated({ label, value, hint }) {
  return (
    <div className="space-y-1">
      <span className="text-xs font-medium">{label}</span>
      <div className="flex h-9 items-center rounded-xl border border-border bg-muted/40 px-3 text-sm text-foreground">
        {value || '—'}
      </div>
      {hint ? <p className="text-[10px] leading-tight text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default function ProjectNotesPanel({
  projectNotes = {},
  onChange,
  onYarnChange,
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
  const threading = threadingRepeatPlan({
    epi: projectNotes.epi,
    plannedWidth: projectNotes.planned_width,
    units,
    threadCount: warpEnds,
    customCount: projectNotes.threading_repeats,
    mode: repeatMode,
  });
  const sley = sleyingPlan(projectNotes.epi, projectNotes.reed_dpi);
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
    treadlingRepeats: repeats,
  });

  const takeUpPlaceholder = takeUpMode === 'percent' ? '10' : takeUpMode === 'cm' ? '5' : '2';

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-primary" />
          <span className="text-sm font-heading font-bold text-foreground">Project Notes</span>
        </div>
        <UnitToggle
          value={units}
          onChange={(value) => onChange('units', value)}
          options={UNIT_OPTIONS}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {INPUTS.map((field) => (
          <div key={field.key} className="space-y-1">
            <Label htmlFor={`pn-${field.key}`} className="text-xs">
              {field.label}
            </Label>
            <Input
              id={`pn-${field.key}`}
              value={projectNotes[field.key] || ''}
              onChange={(event) => onChange(field.key, event.target.value)}
              placeholder={field.placeholder(unitLabel(units))}
              className="h-9 rounded-xl text-sm"
            />
          </div>
        ))}

        <div className="space-y-1">
          <Label htmlFor="pn-take_up" className="text-xs">Estimated Take Up</Label>
          <div className="flex items-center gap-1.5">
            <Input
              id="pn-take_up"
              value={projectNotes.take_up || ''}
              onChange={(event) => onChange('take_up', event.target.value)}
              inputMode="decimal"
              placeholder={takeUpPlaceholder}
              className="h-9 rounded-xl text-sm"
            />
            <UnitToggle
              value={takeUpMode}
              onChange={(value) => onChange('take_up_mode', value)}
              options={TAKE_UP_OPTIONS}
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="pn-threading_repeats" className="text-xs">Threading repeats</Label>
          <div className="flex items-center gap-1.5">
            <Input
              id="pn-threading_repeats"
              value={repeatMode === 'custom' ? (projectNotes.threading_repeats || '') : (threading?.label || '')}
              onChange={(event) => onChange('threading_repeats', event.target.value)}
              readOnly={repeatMode !== 'custom'}
              placeholder={repeatMode === 'custom' ? '6' : 'add EPI and width'}
              className={`h-9 rounded-xl text-sm ${repeatMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
            />
            <UnitToggle
              value={repeatMode}
              onChange={(value) => onChange('threading_repeat_mode', value)}
              options={REPEAT_MODES}
            />
          </div>
          <p className="text-[10px] leading-tight text-muted-foreground">
            Auto counts the whole threading from EPI and planned width; Custom uses the count you enter.
          </p>
        </div>

        <Calculated
          label="Length Needed"
          value={length ? formatLength(length.value, units) : ''}
          hint="Needed woven length + loom waste + take up on both"
        />
        <div className="space-y-1">
          <Label htmlFor="pn-treadling_repeats" className="text-xs">Treadling repeats</Label>
          <div className="flex items-center gap-1.5">
            <Input
              id="pn-treadling_repeats"
              value={treadlingMode === 'custom' ? (projectNotes.treadling_repeats || '') : (treadling ? formatRepeats(treadling.total) : '')}
              onChange={(event) => onChange('treadling_repeats', event.target.value)}
              readOnly={treadlingMode !== 'custom'}
              placeholder={treadlingMode === 'custom' ? '6' : 'add PPI and length'}
              className={`h-9 rounded-xl text-sm ${treadlingMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
            />
            <UnitToggle
              value={treadlingMode}
              onChange={(value) => onChange('treadling_repeat_mode', value)}
              options={REPEAT_MODES}
            />
          </div>
          <p className="text-[10px] leading-tight text-muted-foreground">
            Auto counts the repeats from PPI and the woven length plus take up; Custom uses the count you enter.
          </p>
        </div>
        <Calculated
          label="Warp ends needed"
          value={threading?.endsNeeded ? `${threading.endsNeeded} ends` : ''}
          hint={repeatMode === 'custom'
            ? 'Your repeat count × the ends in the threading'
            : 'EPI × planned weaving width, across the whole threading'}
        />
      </div>

      <div className="space-y-1">
        <span className="text-xs font-medium">Reed Sley Plan</span>
        <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm">
          {!projectNotes.epi || !projectNotes.reed_dpi || !sley ? (
            <p className="text-muted-foreground">Enter EPI and Reed DPI to see the sley order.</p>
          ) : sley.tooFine ? (
            <p className="text-muted-foreground">
              This reed is too fine for {projectNotes.epi} ends per inch: you would need less than one end per dent.
            </p>
          ) : (
            <div className="space-y-0.5">
              <p className="font-heading font-bold text-foreground">
                {sley.repeat.period === 1
                  ? `${sley.base} end${sley.base === 1 ? '' : 's'} per dent`
                  : `Sley ${sley.repeat.unit.join('-')} ends per dent`}
              </p>
              {sley.repeat.period > 1 && (
                <p className="text-xs text-muted-foreground">
                  Repeats every {sley.repeat.period} dents · {sley.repeat.count} times per inch
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium">Yarns Used</span>
          <Link
            to="/stash"
            className="flex items-center gap-1 font-heading text-[11px] font-semibold text-primary hover:underline"
          >
            <Warehouse className="h-3 w-3" /> Yarn stash
          </Link>
        </div>
        <YarnTable
          rows={yarnRows}
          details={projectNotes.yarn_details || []}
          stash={stash}
          onChange={onYarnChange}
        />
        <p className="text-[10px] leading-tight text-muted-foreground">
          EPI, PPI and Reed DPI are per inch. Yardage is an estimate from them plus the width, length and
          repeats; grams come from the yarn count worked out from WPI, fiber and ply, so treat them as a guide.
        </p>
      </div>

      <div className="space-y-1">
        <Label htmlFor="pn-more" className="text-xs">
          More notes
        </Label>
        <Textarea
          id="pn-more"
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          placeholder="Yarn details, finishing, ideas... 📝"
          className="min-h-[80px] resize-none rounded-xl border-border/50 text-sm focus:border-primary/50"
        />
      </div>
    </div>
  );
}
