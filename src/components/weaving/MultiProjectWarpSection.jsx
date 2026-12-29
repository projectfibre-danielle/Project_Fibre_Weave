import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ArrowDown, ArrowUp, Info, Plus, Trash2 } from 'lucide-react';
import UnitToggle from '@/components/weaving/UnitToggle';
import {
  DIVIDER_MODE_LABELS,
  createWarpProject,
  formatLength,
  unitLabel,
} from '@/lib/projectMath';
import { getRepeatDisplayValue } from '@/lib/threadingRepeats';
import SettSwatchStrip from '@/components/weaving/SettSwatchStrip';
import { formatSettCompact, resolveProjectColorway } from '@/lib/tartanSett';

const TAKE_UP_OPTIONS = [
  { value: 'percent', label: '%' },
  { value: 'in', label: 'in' },
  { value: 'cm', label: 'cm' },
];

const REPEAT_MODES = [
  { value: 'auto', label: 'Auto' },
  { value: 'custom', label: 'Custom' },
];

export default function MultiProjectWarpSection({
  projectNotes = {},
  multiPlan,
  units = 'in',
  settPresets = [],
  onChange,
  onProjectsChange,
}) {
  const isMetric = units === 'cm';
  const unitShort = unitLabel(units);
  const settWeftLabel = isMetric ? 'PPC' : 'PPI';
  const rawProjects = Array.isArray(projectNotes.warp_projects) ? projectNotes.warp_projects : [];
  const dividerMode = multiPlan?.dividerMode || 'cut_fringe';

  const updateProject = (index, patch) => {
    const next = rawProjects.map((proj, i) => (i === index ? { ...proj, ...patch } : proj));
    onProjectsChange(next);
  };

  const handleAddProject = () => {
    const nextNumber = rawProjects.length + 1;
    const defaultLength = isMetric ? '50' : '20';
    onProjectsChange([
      ...rawProjects,
      createWarpProject({
        name: `Project ${nextNumber}`,
        quantity: '1',
        planned_length: defaultLength,
        take_up: projectNotes.take_up || '10',
        take_up_mode: projectNotes.take_up_mode || 'percent',
        treadling_repeat_mode: 'auto',
      }),
    ]);
  };

  const handleRemoveProject = (index) => {
    if (rawProjects.length <= 1) return;
    onProjectsChange(rawProjects.filter((_, i) => i !== index));
  };

  const handleMoveProject = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= rawProjects.length) return;
    const next = [...rawProjects];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onProjectsChange(next);
  };

  const spacingFormula = (() => {
    const parts = [];
    parts.push(`Outer start ${multiPlan.outerStart.toFixed(1)} ${unitShort}`);
    parts.push(`Outer end ${multiPlan.outerEnd.toFixed(1)} ${unitShort}`);
    if (dividerMode === 'none') {
      parts.push('No between-project divider');
    } else if (dividerMode === 'fixed') {
      parts.push(`${multiPlan.seamCount} seam${multiPlan.seamCount === 1 ? '' : 's'} × ${multiPlan.dividerBase.toFixed(1)} ${unitShort} gap`);
    } else if (dividerMode === 'cut_fringe') {
      parts.push(`${multiPlan.seamCount} seam${multiPlan.seamCount === 1 ? '' : 's'} × (${multiPlan.dividerBase.toFixed(1)} ${unitShort} × 2)`);
    } else {
      parts.push(`${multiPlan.seamCount} seam${multiPlan.seamCount === 1 ? '' : 's'} × (${multiPlan.dividerBase.toFixed(1)} ${unitShort} × ${multiPlan.dividerMultiplier})`);
    }
    return parts.join(' + ');
  })();

  const warpEquation = multiPlan.hasAnyLength
    ? `Woven ${multiPlan.totalWoven.toFixed(1)} + Take-up ${multiPlan.totalTakeUp.toFixed(1)} + Outer fringe ${multiPlan.outerFringeTotal.toFixed(1)} + Dividers ${multiPlan.dividerTotal.toFixed(1)} + Waste ${multiPlan.waste.toFixed(1)} = ${multiPlan.totalWarpLength.toFixed(1)} ${unitShort}`
    : 'Add at least one project finished length to calculate total warp length.';

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-4">
        {/* Outer fringe & between-project spacing */}
        <div className="rounded-xl border border-border bg-muted/25 p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-foreground">
                Fringe &amp; Between-Project Spacing
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Explain spacing math"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground hover:text-primary"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs text-[11px] leading-snug">
                  <p className="font-semibold mb-1">Flexible seam math</p>
                  <p>
                    Seams = total pieces across all projects minus 1 ({multiPlan.totalPieces} piece{multiPlan.totalPieces === 1 ? '' : 's'} → {multiPlan.seamCount} seam{multiPlan.seamCount === 1 ? '' : 's'}).
                  </p>
                  <p className="mt-1">{spacingFormula}</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <span className="text-[11px] font-medium tabular-nums text-primary">
              Outer: {formatLength(multiPlan.outerFringeTotal, units)} · Dividers: {formatLength(multiPlan.dividerTotal, units)} ({multiPlan.seamCount} seam{multiPlan.seamCount === 1 ? '' : 's'})
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="pn-outer_fringe_start" className="text-xs font-medium">
                Start Fringe (outer)
              </Label>
              <Input
                id="pn-outer_fringe_start"
                value={projectNotes.outer_fringe_start ?? ''}
                onChange={(e) => onChange('outer_fringe_start', e.target.value)}
                inputMode="decimal"
                placeholder={isMetric ? '8 cm' : '3 in'}
                className="h-9 rounded-xl text-sm tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="pn-outer_fringe_end" className="text-xs font-medium">
                End Fringe (outer)
              </Label>
              <Input
                id="pn-outer_fringe_end"
                value={projectNotes.outer_fringe_end ?? ''}
                onChange={(e) => onChange('outer_fringe_end', e.target.value)}
                inputMode="decimal"
                placeholder={isMetric ? '8 cm' : '3 in'}
                className="h-9 rounded-xl text-sm tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="pn-divider_mode" className="text-xs font-medium">
                Between-Project Mode
              </Label>
              <Select
                value={dividerMode}
                onValueChange={(value) => onChange('divider_mode', value)}
              >
                <SelectTrigger id="pn-divider_mode" className="h-9 rounded-xl text-sm">
                  <SelectValue placeholder="Choose spacing mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{DIVIDER_MODE_LABELS.none}</SelectItem>
                  <SelectItem value="fixed">{DIVIDER_MODE_LABELS.fixed}</SelectItem>
                  <SelectItem value="cut_fringe">{DIVIDER_MODE_LABELS.cut_fringe}</SelectItem>
                  <SelectItem value="custom">{DIVIDER_MODE_LABELS.custom}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="pn-divider_length" className="text-xs font-medium">
                {dividerMode === 'fixed'
                  ? 'Gap Length per Seam'
                  : dividerMode === 'cut_fringe'
                    ? 'Fringe per Side (×2)'
                    : dividerMode === 'custom'
                      ? 'Base Length per Seam'
                      : 'Divider Length'}
              </Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="pn-divider_length"
                  value={projectNotes.divider_length ?? ''}
                  onChange={(e) => onChange('divider_length', e.target.value)}
                  inputMode="decimal"
                  disabled={dividerMode === 'none'}
                  placeholder={dividerMode === 'none' ? '0' : (isMetric ? '5 cm' : '2 in')}
                  className="h-9 rounded-xl text-sm tabular-nums"
                />
                {dividerMode === 'custom' && (
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs font-semibold text-muted-foreground">×</span>
                    <Input
                      aria-label="Custom divider multiplier"
                      value={projectNotes.divider_multiplier ?? '2'}
                      onChange={(e) => onChange('divider_multiplier', e.target.value)}
                      inputMode="decimal"
                      placeholder="2"
                      className="h-9 w-16 rounded-xl text-sm tabular-nums"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] leading-tight text-muted-foreground tabular-nums">
            {spacingFormula}
            {dividerMode !== 'none' && multiPlan.dividerPerSeam > 0
              ? ` · ${formatLength(multiPlan.dividerPerSeam, units)} per seam`
              : ''}
          </p>
        </div>

        {/* Add / Remove / Reorderable Projects List */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-base text-foreground">
                Projects on This Warp ({rawProjects.length})
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Shared warp width, {units === 'cm' ? 'EPC' : 'EPI'}, reed sleying, and loom waste apply to every project below. Reorder projects to match the sequence you weave on the loom.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAddProject}
              className="rounded-full gap-1.5 border-primary/40 text-primary hover:bg-primary/10 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" /> Add project
            </Button>
          </div>

          <div className="space-y-3">
            {multiPlan.projects.map((calc, index) => {
              const raw = rawProjects[index] || calc.raw || {};
              const takeUpMode = raw.take_up_mode || projectNotes.take_up_mode || 'percent';
              const repeatMode = raw.treadling_repeat_mode === 'custom' ? 'custom' : 'auto';
              const ppiPlaceholder = projectNotes.ppi
                ? `Warp default (${projectNotes.ppi})`
                : (isMetric ? '5' : '12');

              return (
                <div
                  key={calc.id}
                  className="rounded-xl border border-border bg-card/80 p-3 space-y-3 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-primary/15 px-1.5 font-mono text-[11px] font-bold text-primary shrink-0">
                        #{index + 1}
                      </span>
                      <Input
                        aria-label={`Project ${index + 1} name`}
                        value={raw.name ?? ''}
                        onChange={(e) => updateProject(index, { name: e.target.value })}
                        placeholder={`Project ${index + 1} name (e.g., Hand Towels)`}
                        className="h-8 rounded-lg text-sm font-semibold max-w-sm"
                      />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={index === 0}
                        aria-label={`Move ${calc.name} up`}
                        title="Move up"
                        onClick={() => handleMoveProject(index, -1)}
                        className="h-7 w-7 rounded-full"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={index === rawProjects.length - 1}
                        aria-label={`Move ${calc.name} down`}
                        title="Move down"
                        onClick={() => handleMoveProject(index, 1)}
                        className="h-7 w-7 rounded-full"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={rawProjects.length <= 1}
                        aria-label={`Remove ${calc.name}`}
                        title={rawProjects.length <= 1 ? 'At least one project is required' : 'Remove project'}
                        onClick={() => handleRemoveProject(index)}
                        className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="space-y-1">
                      <Label htmlFor={`mp-qty-${calc.id}`} className="text-xs font-medium">
                        Quantity
                      </Label>
                      <Input
                        id={`mp-qty-${calc.id}`}
                        value={raw.quantity ?? '1'}
                        onChange={(e) => updateProject(index, { quantity: e.target.value })}
                        inputMode="numeric"
                        placeholder="1"
                        className="h-9 rounded-xl text-sm tabular-nums"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`mp-len-${calc.id}`} className="text-xs font-medium">
                        Finished Length (each)
                      </Label>
                      <Input
                        id={`mp-len-${calc.id}`}
                        value={raw.planned_length ?? ''}
                        onChange={(e) => updateProject(index, { planned_length: e.target.value })}
                        inputMode="decimal"
                        placeholder={isMetric ? '50 cm' : '24 in'}
                        className="h-9 rounded-xl text-sm tabular-nums"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`mp-ppi-${calc.id}`} className="text-xs font-medium">
                        {settWeftLabel} Override
                      </Label>
                      <Input
                        id={`mp-ppi-${calc.id}`}
                        value={raw.ppi ?? ''}
                        onChange={(e) => updateProject(index, { ppi: e.target.value })}
                        inputMode="decimal"
                        placeholder={ppiPlaceholder}
                        className="h-9 rounded-xl text-sm tabular-nums"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`mp-tu-${calc.id}`} className="text-xs font-medium">
                        Take Up
                      </Label>
                      <div className="flex items-center gap-1">
                        <Input
                          id={`mp-tu-${calc.id}`}
                          value={raw.take_up ?? ''}
                          onChange={(e) => updateProject(index, { take_up: e.target.value })}
                          inputMode="decimal"
                          placeholder={projectNotes.take_up || '10'}
                          className="h-9 rounded-xl text-sm tabular-nums"
                        />
                        <UnitToggle
                          value={takeUpMode}
                          onChange={(value) => updateProject(index, { take_up_mode: value })}
                          options={TAKE_UP_OPTIONS}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`mp-rep-${calc.id}`} className="text-xs font-medium">
                        Treadling Repeats
                      </Label>
                      <div className="flex items-center gap-1">
                        <Input
                          id={`mp-rep-${calc.id}`}
                          value={getRepeatDisplayValue({
                            mode: repeatMode,
                            customValue: raw.treadling_repeats,
                            plan: calc.treadling,
                          })}
                          onChange={(e) => updateProject(index, { treadling_repeats: e.target.value })}
                          readOnly={repeatMode !== 'custom'}
                          placeholder={repeatMode === 'custom' ? '6' : 'Auto'}
                          className={`h-9 rounded-xl text-sm tabular-nums ${repeatMode === 'custom' ? '' : 'bg-muted/40 text-muted-foreground'}`}
                        />
                        <UnitToggle
                          value={repeatMode}
                          onChange={(value) => updateProject(index, { treadling_repeat_mode: value })}
                          options={REPEAT_MODES}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Per-project calculated summary row */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-xs tabular-nums text-muted-foreground">
                    <span>
                      Each (w/ take-up):{' '}
                      <strong className="text-foreground">
                        {calc.hasLength ? formatLength(calc.wovenWithTakeUpPerPiece, units) : '—'}
                      </strong>
                      {calc.hasLength ? ` (${calc.wovenPerPiece.toFixed(1)} + ${calc.takeUpPerPiece.toFixed(1)})` : ''}
                    </span>
                    <span>
                      Subtotal (×{calc.quantity}):{' '}
                      <strong className="text-primary">
                        {calc.hasLength ? formatLength(calc.totalWovenWithTakeUp, units) : '—'}
                      </strong>
                    </span>
                    <span>
                      {settWeftLabel}:{' '}
                      <strong className="text-foreground">
                        {calc.effectivePpi ?? '—'}
                      </strong>
                      {calc.isPpiOverride ? ' (override)' : ' (default)'}
                    </span>
                    <span>
                      Picks:{' '}
                      <strong className="text-foreground">
                        {calc.totalPicks ? `${calc.totalPicks.toLocaleString()} total` : '—'}
                      </strong>
                      {calc.picksPerPiece && calc.quantity > 1
                        ? ` (${calc.picksPerPiece.toLocaleString()} each)`
                        : ''}
                    </span>
                  </div>

                  {(() => {
                    const currentValue =
                      raw.sett_source === 'draft'
                        ? '__draft__'
                        : raw.sett_source === 'preset' && raw.sett_preset_id
                          ? raw.sett_preset_id
                          : '__none__';
                    const resolved = resolveProjectColorway(
                      raw,
                      settPresets,
                      projectNotes.sett_config
                    );
                    return (
                      <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <Label htmlFor={`mp-sett-${calc.id}`} className="text-xs font-medium">
                              Colorway / Sett Note (does not change draft)
                            </Label>
                            <p className="text-[10px] text-muted-foreground">
                              For border/colorway planning and this project&rsquo;s printed sheet.
                            </p>
                          </div>
                          <Select
                            value={currentValue}
                            onValueChange={(value) => {
                              if (value === '__none__') {
                                updateProject(index, { sett_source: 'none', sett_preset_id: '' });
                              } else if (value === '__draft__') {
                                updateProject(index, { sett_source: 'draft', sett_preset_id: '' });
                              } else {
                                updateProject(index, { sett_source: 'preset', sett_preset_id: value });
                              }
                            }}
                          >
                            <SelectTrigger
                              id={`mp-sett-${calc.id}`}
                              className="h-8 w-[210px] rounded-lg text-xs bg-card"
                            >
                              <SelectValue placeholder="Choose colorway..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__" className="text-xs">
                                None
                              </SelectItem>
                              <SelectItem value="__draft__" className="text-xs">
                                Use Draft Sett
                              </SelectItem>
                              {settPresets.map((preset) => (
                                <SelectItem key={preset.id} value={preset.id} className="text-xs">
                                  {preset.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {resolved && !resolved.empty && (
                          <div className="space-y-1">
                            <div className="grid gap-2 sm:grid-cols-2">
                              <SettSwatchStrip
                                entries={resolved.warpSett}
                                repeatMode={resolved.warpMode}
                                label="Warp"
                                heightClass="h-4"
                              />
                              <SettSwatchStrip
                                entries={resolved.weftSett}
                                repeatMode={resolved.weftMode}
                                label="Weft"
                                heightClass="h-4"
                              />
                            </div>
                            <p className="text-[10px] font-mono text-muted-foreground truncate">
                              {resolved.label}: {formatSettCompact(resolved.warpSett, resolved.warpMode)}
                            </p>
                          </div>
                        )}
                        {resolved && resolved.empty && (
                          <p className="text-[11px] text-muted-foreground italic">
                            No draft sett saved yet — open Warp &amp; Weft Color Sett in the toolbar to define one.
                          </p>
                        )}
                        <Input
                          aria-label={`Colorway notes for ${calc.name}`}
                          value={raw.colorway_notes ?? ''}
                          onChange={(e) => updateProject(index, { colorway_notes: e.target.value })}
                          placeholder="Border/colorway notes (e.g., hem stripe colors, accent weft swaps)..."
                          className="h-8 rounded-lg text-xs bg-card"
                        />
                      </div>
                    );
                  })()}

                  <div className="space-y-1">
                    <Label htmlFor={`mp-notes-${calc.id}`} className="text-xs font-medium">
                      Finishing &amp; project notes ({calc.name})
                    </Label>
                    <Textarea
                      id={`mp-notes-${calc.id}`}
                      value={raw.notes ?? ''}
                      onChange={(e) => updateProject(index, { notes: e.target.value })}
                      placeholder="Hemstitching, hem allowance, fulling, washing, hanging loops, or gift tags..."
                      className="min-h-[60px] resize-y rounded-xl border-border/60 text-xs focus:border-primary/50"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Roll-up Warp Totals Card */}
        <div className="rounded-xl border border-primary/35 bg-primary/5 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-heading text-sm text-foreground">
                Multi-Project Warp Roll-Up
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Explain total warp calculation"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground hover:text-primary"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs text-[11px] leading-snug">
                  <p className="font-semibold mb-1">Roll-up math breakdown</p>
                  <p>{warpEquation}</p>
                  <p className="mt-1">
                    Take-up is calculated per project piece. Loom waste is added once for the entire warp.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
            <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-primary">
              {multiPlan.projectCount} project{multiPlan.projectCount === 1 ? '' : 's'} · {multiPlan.totalPieces} piece{multiPlan.totalPieces === 1 ? '' : 's'} · {multiPlan.seamCount} seam{multiPlan.seamCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 tabular-nums">
            <div className="rounded-lg border border-primary/30 bg-card px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total Warp Length</p>
              <p className="font-body text-base font-bold text-primary">
                {multiPlan.hasAnyLength ? formatLength(multiPlan.totalWarpLength, units) : '—'}
              </p>
              <p className="text-[10px] text-muted-foreground">Includes waste, fringe &amp; dividers</p>
            </div>

            <div className="rounded-lg border border-border bg-card/80 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Woven + Take-Up</p>
              <p className="font-body text-base font-semibold text-foreground">
                {multiPlan.hasAnyLength ? formatLength(multiPlan.totalWovenWithTakeUp, units) : '—'}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {multiPlan.totalWoven.toFixed(1)} woven + {multiPlan.totalTakeUp.toFixed(1)} take-up
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card/80 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Fringe &amp; Dividers</p>
              <p className="font-body text-base font-semibold text-foreground">
                {formatLength(multiPlan.outerFringeTotal + multiPlan.dividerTotal, units)}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {multiPlan.outerFringeTotal.toFixed(1)} outer + {multiPlan.dividerTotal.toFixed(1)} seams
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card/80 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Grand Total Picks</p>
              <p className="font-body text-base font-semibold text-foreground">
                {multiPlan.grandTotalPicks ? `${multiPlan.grandTotalPicks.toLocaleString()} picks` : '—'}
              </p>
              <p className="text-[10px] text-muted-foreground">Across all {multiPlan.totalPieces} piece{multiPlan.totalPieces === 1 ? '' : 's'}</p>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground tabular-nums leading-snug">
            {warpEquation}
          </p>

          {multiPlan.projects.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-body text-foreground tabular-nums">
              <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
                Start {multiPlan.outerStart.toFixed(1)}{unitShort}
              </span>
              {multiPlan.projects.map((p, idx) => (
                <React.Fragment key={`seq-${p.id}`}>
                  <span className="text-muted-foreground">→</span>
                  <span className="rounded-md border border-border bg-card px-2 py-0.5 font-medium">
                    {p.quantity}× {p.name}
                  </span>
                  {idx < multiPlan.projects.length - 1 && (
                    <>
                      <span className="text-muted-foreground">→</span>
                      <span className="rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {multiPlan.dividerPerSeam > 0 ? `${multiPlan.dividerPerSeam.toFixed(1)}${unitShort} seam` : 'cut'}
                      </span>
                    </>
                  )}
                </React.Fragment>
              ))}
              <span className="text-muted-foreground">→</span>
              <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
                End {multiPlan.outerEnd.toFixed(1)}{unitShort}
              </span>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
