import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FileText,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import SettSwatchStrip from '@/components/weaving/SettSwatchStrip';
import {
  MAX_DRAFT_SIZE,
  MIN_DRAFT_SIZE,
  SETT_APPLY_MODE_LABELS,
  SETT_REPEAT_MODE_LABELS,
  SETT_REPEAT_MODES,
  SETT_TARGET_AXES,
  SETT_TARGET_AXIS_LABELS,
  applyWarpSequence,
  applyWeftSequence,
  countSettEntries,
  createSettEntry,
  expandSettSequence,
  formatSettText,
  normalizeHexColor,
  normalizeSettConfig,
  parseSettText,
  scaleSettEntries,
} from '@/lib/tartanSett';

function PlaidMiniPreview({ warpSeq, weftSeq, targetAxis = 'both' }) {
  const maxSample = 40;
  if (!warpSeq.length && !weftSeq.length) return null;
  const cols = warpSeq.length
    ? Array.from({ length: Math.min(maxSample, warpSeq.length) }, (_, i) => warpSeq[i % warpSeq.length])
    : ['#e8d5e0'];
  const rows = weftSeq.length
    ? Array.from({ length: Math.min(maxSample, weftSeq.length) }, (_, i) => weftSeq[i % weftSeq.length])
    : cols;

  const size = 96;
  const cellW = size / cols.length;
  const cellH = size / rows.length;

  return (
    <div className="shrink-0">
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {targetAxis === 'warp' ? 'Warp Preview' : targetAxis === 'weft' ? 'Weft Preview' : 'Color Preview'}
      </div>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="rounded-md border border-border bg-white shadow-sm"
        role="img"
        aria-label="Live warp and weft color sett preview"
      >
        {cols.map((color, cIdx) => (
          <rect
            key={`c-${cIdx}`}
            x={cIdx * cellW}
            y={0}
            width={cellW + 0.25}
            height={size}
            fill={color}
          />
        ))}
        {rows.map((color, rIdx) => (
          <rect
            key={`r-${rIdx}`}
            x={0}
            y={rIdx * cellH}
            width={size}
            height={cellH + 0.25}
            fill={color}
            fillOpacity={targetAxis === 'warp' ? 0.15 : targetAxis === 'weft' ? 0.9 : 0.5}
          />
        ))}
      </svg>
    </div>
  );
}

function SettListEditor({
  title,
  entries,
  repeatMode,
  onRepeatModeChange,
  onEntriesChange,
}) {
  const [hexDrafts, setHexDrafts] = useState({});
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [customScale, setCustomScale] = useState('1.5');
  const [scaleNote, setScaleNote] = useState('');

  const parsedImport = useMemo(
    () =>
      importText.trim()
        ? parseSettText(importText)
        : { entries: [], errors: [], warnings: [], format: 'hex', pivotDetected: false },
    [importText]
  );

  const stats = countSettEntries(entries, repeatMode);

  const numericScale = Number(customScale);
  const validCustomScale =
    customScale.trim() !== '' && Number.isFinite(numericScale) && numericScale >= 0.1 && numericScale <= 20;
  const scalePreview = useMemo(() => {
    if (!entries.length || !validCustomScale) return null;
    const result = scaleSettEntries(entries, numericScale);
    return {
      ...result,
      stats: countSettEntries(result.entries, repeatMode),
    };
  }, [entries, validCustomScale, numericScale, repeatMode]);

  const handleScaleBlur = () => {
    if (customScale.trim() === '' || !Number.isFinite(numericScale)) return;
    const clamped = Math.min(20, Math.max(0.1, numericScale));
    if (clamped !== numericScale) {
      setCustomScale(String(clamped));
    }
  };

  const applyScale = (factor) => {
    if (!entries.length || !Number.isFinite(factor)) return;
    const clampedFactor = Math.min(20, Math.max(0.1, factor));
    const result = scaleSettEntries(entries, clampedFactor);
    onEntriesChange(result.entries);
    const notes = [];
    if (result.floorHitCount > 0) notes.push(`${result.floorHitCount} kept at min 1`);
    if (result.clampedCount > 0) notes.push(`${result.clampedCount} capped at ${MAX_DRAFT_SIZE}`);
    const nextStats = countSettEntries(result.entries, repeatMode);
    setScaleNote(
      `Scaled ${clampedFactor}× → ${nextStats.listed} threads/picks` +
        (nextStats.expanded !== nextStats.listed ? ` (${nextStats.expanded} expanded)` : '') +
        (notes.length ? ` · ${notes.join(', ')}` : '')
    );
  };

  const updateEntry = (id, patch) => {
    onEntriesChange(entries.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  };

  const handleHexInput = (id, raw) => {
    setHexDrafts((prev) => ({ ...prev, [id]: raw }));
    const normalized = normalizeHexColor(raw);
    if (normalized) {
      updateEntry(id, { color: normalized });
    }
  };

  const handleHexBlur = (entry) => {
    const raw = hexDrafts[entry.id];
    const normalized = raw !== undefined ? normalizeHexColor(raw) : null;
    if (normalized) {
      updateEntry(entry.id, { color: normalized });
    }
    setHexDrafts((prev) => {
      const next = { ...prev };
      delete next[entry.id];
      return next;
    });
  };

  const moveEntry = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= entries.length) return;
    const next = [...entries];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onEntriesChange(next);
  };

  const duplicateEntry = (index) => {
    const source = entries[index];
    if (!source) return;
    const next = [...entries];
    next.splice(index + 1, 0, createSettEntry({ color: source.color, count: source.count, name: source.name }));
    onEntriesChange(next);
  };

  const deleteEntry = (id) => {
    onEntriesChange(entries.filter((entry) => entry.id !== id));
  };

  const addEntry = () => {
    const lastColor = entries[entries.length - 1]?.color || '#5b3a63';
    onEntriesChange([...entries, createSettEntry({ color: lastColor, count: 4 })]);
  };

  const applyImport = (mode) => {
    if (!parsedImport.entries.length) return;
    if (mode === 'replace') {
      onEntriesChange(parsedImport.entries);
    } else {
      onEntriesChange([...entries, ...parsedImport.entries]);
    }
    setImportText('');
    setImportOpen(false);
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-sm text-foreground">{title}</h3>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {stats.stripes} stripe{stats.stripes === 1 ? '' : 's'} · {stats.listed} threads/picks
            {stats.expanded !== stats.listed ? ` → ${stats.expanded} expanded` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Select value={repeatMode} onValueChange={onRepeatModeChange}>
            <SelectTrigger className="h-8 w-[160px] rounded-lg text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SETT_REPEAT_MODES.map((mode) => (
                <SelectItem key={mode} value={mode} className="text-xs">
                  {SETT_REPEAT_MODE_LABELS[mode]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setImportOpen((v) => !v)}
            className="h-8 rounded-lg gap-1 text-xs"
          >
            <FileText className="h-3.5 w-3.5" /> Paste / Import
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addEntry}
            className="h-8 rounded-lg gap-1 text-xs border-primary/40 text-primary hover:bg-primary/10"
          >
            <Plus className="h-3.5 w-3.5" /> Add stripe
          </Button>
        </div>
      </div>

      <p className="text-[11px] leading-tight text-muted-foreground">
        {repeatMode === 'pivot'
          ? 'Pivot reverses the middle stripes and turns cleanly on the first and last color blocks so repeats never double the seam.'
          : repeatMode === 'mirror'
            ? 'Mirror repeats the full sequence in reverse, including the first and last color blocks.'
            : 'Exact Sequence shows on your draft exactly as listed'}
      </p>

      {/* Sett Scale Control (custom multiplier only) */}
      {entries.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-muted/25 px-2.5 py-2">
          <span className="text-[11px] font-semibold text-foreground shrink-0">Scale sett</span>
          <div className="flex items-center gap-1.5">
            <Input
              type="number"
              min={0.1}
              max={20}
              step={0.1}
              value={customScale}
              onChange={(e) => setCustomScale(e.target.value)}
              onBlur={handleScaleBlur}
              aria-label="Custom scale multiplier"
              className="h-7 w-16 rounded-lg px-2 text-xs tabular-nums"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!validCustomScale}
              onClick={() => applyScale(numericScale)}
              className="h-7 rounded-full px-2.5 text-[11px]"
            >
              Apply
            </Button>
          </div>
          {scalePreview && (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {customScale}× preview: {scalePreview.stats.listed} threads/picks
              {scalePreview.stats.expanded !== scalePreview.stats.listed
                ? ` → ${scalePreview.stats.expanded} expanded`
                : ''}
              {scalePreview.floorHitCount > 0 ? ` · ${scalePreview.floorHitCount} at min 1` : ''}
              {scalePreview.clampedCount > 0 ? ` · ${scalePreview.clampedCount} capped` : ''}
            </span>
          )}
          {scaleNote && (
            <span className="w-full text-[11px] text-primary tabular-nums">{scaleNote}</span>
          )}
        </div>
      )}

      {importOpen && (
        <div className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-medium">
              Paste hex colors or Tartan Sett text
            </Label>
            <button
              type="button"
              onClick={() => {
                setImportText(formatSettText(entries));
              }}
              className="text-[11px] text-primary hover:underline bg-transparent border-0 p-0 cursor-pointer"
            >
              Load current list
            </button>
          </div>
          <Textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={
              'Threadcount: A4 B8 C4\nColours: A=101010; B=FFFFFF; C=808080;\n\nOr hex pairs: #2d1f3d 8, #e8b4c8 4'
            }
            className="min-h-[84px] font-mono text-xs rounded-lg"
          />
          {parsedImport.warnings && parsedImport.warnings.length > 0 && (
            <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 space-y-1 text-[11px] text-amber-800 dark:text-amber-200">
              {parsedImport.warnings.map((warn, i) => (
                <p key={i}>{warn}</p>
              ))}
              {parsedImport.pivotDetected && repeatMode !== 'pivot' && (
                <button
                  type="button"
                  onClick={() => onRepeatModeChange('pivot')}
                  className="font-semibold underline hover:opacity-80 bg-transparent border-0 p-0 cursor-pointer"
                >
                  Switch Repeat Mode to Pivot (tartan)
                </button>
              )}
            </div>
          )}
          {parsedImport.errors.length > 0 && (
            <div className="space-y-0.5 text-[11px] text-destructive">
              {parsedImport.errors.slice(0, 4).map((err, i) => (
                <p key={i}>{err}</p>
              ))}
              {parsedImport.errors.length > 4 && (
                <p>+{parsedImport.errors.length - 4} more error(s)</p>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {parsedImport.entries.length > 0
                ? `${parsedImport.entries.length} valid stripe${parsedImport.entries.length === 1 ? '' : 's'} ready${
                    parsedImport.format === 'tartan_sett' ? ' (Tartan Sett)' : ''
                  }`
                : 'Accepts Tartan Sett (Threadcount: + Colours:) or "#hex count"'}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!parsedImport.entries.length}
                onClick={() => applyImport('append')}
                className="h-7 rounded-full text-xs"
              >
                Append
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!parsedImport.entries.length}
                onClick={() => applyImport('replace')}
                className="h-7 rounded-full text-xs"
              >
                Replace list
              </Button>
            </div>
          </div>
        </div>
      )}

      <SettSwatchStrip entries={entries} repeatMode={repeatMode} heightClass="h-6" />

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
          No stripes yet — click <strong>Add stripe</strong> or <strong>Paste / Import</strong> to build your color sett.
        </div>
      ) : (
        <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
          {entries.map((entry, idx) => {
            const draftHex = hexDrafts[entry.id];
            const isInvalidHex = draftHex !== undefined && !normalizeHexColor(draftHex);
            return (
              <div
                key={entry.id}
                className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border/70 bg-muted/20 px-2 py-1.5"
              >
                <span className="w-5 text-center font-mono text-[10px] text-muted-foreground tabular-nums">
                  {idx + 1}
                </span>
                <input
                  type="color"
                  aria-label={`Stripe ${idx + 1} color picker`}
                  value={entry.color}
                  onChange={(e) => {
                    const normalized = normalizeHexColor(e.target.value);
                    if (normalized) {
                      updateEntry(entry.id, { color: normalized });
                      setHexDrafts((prev) => {
                        const next = { ...prev };
                        delete next[entry.id];
                        return next;
                      });
                    }
                  }}
                  className="h-7 w-7 cursor-pointer rounded border border-border bg-transparent p-0"
                />
                <Input
                  aria-label={`Stripe ${idx + 1} hex code`}
                  value={draftHex !== undefined ? draftHex : entry.color}
                  onChange={(e) => handleHexInput(entry.id, e.target.value)}
                  onBlur={() => handleHexBlur(entry)}
                  placeholder="#2d1f3d"
                  className={`h-7 w-24 rounded-md font-mono text-xs ${
                    isInvalidHex ? 'border-destructive focus-visible:ring-destructive' : ''
                  }`}
                />
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-muted-foreground">×</span>
                  <Input
                    type="number"
                    min={1}
                    max={MAX_DRAFT_SIZE}
                    aria-label={`Stripe ${idx + 1} repeat count`}
                    value={entry.count}
                    onChange={(e) => {
                      const num = parseInt(e.target.value, 10);
                      if (!Number.isFinite(num)) return;
                      updateEntry(entry.id, {
                        count: Math.min(MAX_DRAFT_SIZE, Math.max(1, num)),
                      });
                    }}
                    className="h-7 w-16 rounded-md text-xs tabular-nums"
                  />
                </div>
                <Input
                  aria-label={`Stripe ${idx + 1} optional label`}
                  value={entry.name}
                  onChange={(e) => updateEntry(entry.id, { name: e.target.value })}
                  placeholder="Label (opt.)"
                  className="h-7 flex-1 min-w-[90px] rounded-md text-xs"
                />
                <div className="ml-auto flex items-center gap-0.5 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === 0}
                    aria-label="Move stripe up"
                    onClick={() => moveEntry(idx, -1)}
                    className="h-6 w-6 rounded-full"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === entries.length - 1}
                    aria-label="Move stripe down"
                    onClick={() => moveEntry(idx, 1)}
                    className="h-6 w-6 rounded-full"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Duplicate stripe"
                    onClick={() => duplicateEntry(idx)}
                    className="h-6 w-6 rounded-full"
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete stripe"
                    onClick={() => deleteEntry(entry.id)}
                    className="h-6 w-6 rounded-full text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function summarizeAxisFit(label, axisType, targeted, meta, currentCount, applyMode) {
  if (!targeted) {
    return `${label}: unchanged (${currentCount} ${axisType === 'warp' ? 'ends' : 'picks'})`;
  }
  if (!meta.rawLength) return `${label}: unchanged (${currentCount})`;
  if (applyMode === 'resize') {
    if (meta.clampedToMax) {
      return `${label}: ${meta.rawLength} → clamped to ${meta.finalLength} (trimmed ${meta.truncatedCount})`;
    }
    if (meta.clampedToMin) {
      return `${label}: ${meta.rawLength} → padded to minimum ${meta.finalLength}`;
    }
    if (meta.finalLength === currentCount) {
      return `${label}: ${meta.finalLength} (matches current draft)`;
    }
    return `${label}: resizes ${currentCount} → ${meta.finalLength}`;
  }
  if (applyMode === 'tile') {
    if (meta.rawLength === currentCount) return `${label}: exact fit (${currentCount})`;
    if (meta.rawLength > currentCount) {
      return `${label}: keeps first ${currentCount} of ${meta.rawLength}`;
    }
    const repeats = Number.isInteger(meta.tiledRepeats)
      ? `${meta.tiledRepeats}×`
      : `${meta.tiledRepeats.toFixed(1)}×`;
    return `${label}: tiled ${repeats} to fill ${currentCount}`;
  }
  if (applyMode === 'add_start_left') {
    return `${label}: keeps existing ${currentCount}, appends ${meta.addedCount} on left-most side (→ ${meta.finalLength})${
      meta.truncatedCount ? ` · capped at ${MAX_DRAFT_SIZE}` : ''
    }`;
  }
  if (applyMode === 'add_start_right') {
    return `${label}: shifts existing ${currentCount} left, starts sett at right-most side (→ ${meta.finalLength})${
      meta.truncatedCount ? ` · capped at ${MAX_DRAFT_SIZE}` : ''
    }`;
  }
  if (applyMode === 'add_top') {
    return `${label}: shifts existing ${currentCount} down, starts sett at top (→ ${meta.finalLength})${
      meta.truncatedCount ? ` · capped at ${MAX_DRAFT_SIZE}` : ''
    }`;
  }
  // add_bottom
  return `${label}: keeps existing ${currentCount}, appends ${meta.addedCount} at bottom (→ ${meta.finalLength})${
    meta.truncatedCount ? ` · capped at ${MAX_DRAFT_SIZE}` : ''
  }`;
}

export default function TartanSettModal({
  open,
  onOpenChange,
  initialConfig,
  initialPresetId = '',
  warpEnds = 24,
  weftPicks = 24,
  warpColors = [],
  weftColors = [],
  fallbackWarpColor = '#2d1f3d',
  fallbackWeftColor = '#e8b4c8',
  presets = [],
  demoMode = false,
  onApplySett,
  onSavePreset,
  onRenamePreset,
  onDeletePreset,
}) {
  const [warpSett, setWarpSett] = useState([]);
  const [weftSett, setWeftSett] = useState([]);
  const [warpMode, setWarpMode] = useState('exact');
  const [weftMode, setWeftMode] = useState('exact');
  const [targetAxis, setTargetAxis] = useState('both'); // 'both' | 'warp' | 'weft'
  const [activePresetId, setActivePresetId] = useState('');
  const [applyMode, setApplyMode] = useState('resize');
  const [keepPattern, setKeepPattern] = useState(true);

  // Inline preset save / rename / delete states (zero browser prompts/confirms)
  const [presetAction, setPresetAction] = useState(null); // null | 'save_new' | 'rename' | 'confirm_delete'
  const [presetNameInput, setPresetNameInput] = useState('');

  useEffect(() => {
    if (!open) return;
    const presetMatch = initialPresetId
      ? presets.find((p) => p.id === initialPresetId)
      : null;

    if (presetMatch) {
      setWarpSett(presetMatch.warpSett.map((e) => ({ ...e })));
      setWeftSett(
        (presetMatch.weftSett?.length ? presetMatch.weftSett : presetMatch.warpSett).map((e) => ({ ...e }))
      );
      setWarpMode(presetMatch.warpMode || 'exact');
      setWeftMode(presetMatch.weftMode || presetMatch.warpMode || 'exact');
      setActivePresetId(presetMatch.id);
    } else {
      const cfg = normalizeSettConfig(initialConfig);
      if (cfg.warpSett.length > 0 || cfg.weftSett.length > 0) {
        setWarpSett(cfg.warpSett.map((e) => ({ ...e })));
        setWeftSett(
          (cfg.weftSett?.length ? cfg.weftSett : cfg.warpSett).map((e) => ({ ...e }))
        );
        setWarpMode(cfg.warpMode);
        setWeftMode(cfg.weftMode);
        setActivePresetId(cfg.activePresetId || '');
      } else {
        const starter = [
          createSettEntry({ color: fallbackWarpColor, count: 6, name: 'Main' }),
          createSettEntry({ color: fallbackWeftColor, count: 2, name: 'Accent' }),
        ];
        setWarpSett(starter);
        setWeftSett(starter.map((e) => ({ ...e })));
        setWarpMode('exact');
        setWeftMode('exact');
        setActivePresetId('');
      }
    }
    setTargetAxis('both');
    setApplyMode('resize');
    setKeepPattern(true);
    setPresetAction(null);
    setPresetNameInput('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPresetId]);

  // When "Both (Warp & Weft)" is selected, automatically mirror/sync warp & weft so they always match.
  const isSyncedBoth = targetAxis === 'both';
  const effectiveWeftSett = isSyncedBoth ? warpSett : weftSett;
  const effectiveWeftMode = isSyncedBoth ? warpMode : weftMode;

  const expandedWarp = useMemo(
    () => expandSettSequence(warpSett, warpMode),
    [warpSett, warpMode]
  );
  const expandedWeft = useMemo(
    () => expandSettSequence(effectiveWeftSett, effectiveWeftMode),
    [effectiveWeftSett, effectiveWeftMode]
  );

  const applyWarp = targetAxis === 'both' || targetAxis === 'warp';
  const applyWeft = targetAxis === 'both' || targetAxis === 'weft';

  // Only show "Tile/repeat sett to match draft" when the current draft is larger than the expanded sett length
  // for at least one selected axis.
  const showTileOption =
    (applyWarp && expandedWarp.length > 0 && warpEnds > expandedWarp.length) ||
    (applyWeft && expandedWeft.length > 0 && weftPicks > expandedWeft.length);

  const availableApplyModes = useMemo(() => {
    const modes = ['resize'];
    if (showTileOption) modes.push('tile');
    if (targetAxis === 'weft') {
      modes.push('add_top', 'add_bottom');
    } else {
      modes.push('add_start_left', 'add_start_right');
    }
    return modes;
  }, [showTileOption, targetAxis]);

  // Keep applyMode valid when switching target axis or when sett length grows past draft size.
  useEffect(() => {
    if (availableApplyModes.includes(applyMode)) return;
    if (targetAxis === 'weft' && applyMode === 'add_start_right') {
      setApplyMode('add_top');
    } else if (targetAxis === 'weft' && applyMode === 'add_start_left') {
      setApplyMode('add_bottom');
    } else if (targetAxis !== 'weft' && applyMode === 'add_top') {
      setApplyMode('add_start_right');
    } else if (targetAxis !== 'weft' && applyMode === 'add_bottom') {
      setApplyMode('add_start_left');
    } else {
      setApplyMode('resize');
    }
  }, [availableApplyModes, applyMode, targetAxis]);

  const handleTargetAxisChange = (axis) => {
    if (axis === 'weft' && weftSett.length === 0 && warpSett.length > 0) {
      setWeftSett(warpSett.map((e) => ({ ...e })));
      setWeftMode(warpMode);
    }
    setTargetAxis(axis);
  };

  const currentWarpColors = useMemo(
    () => (warpColors.length ? warpColors : Array(warpEnds).fill(fallbackWarpColor)),
    [warpColors, warpEnds, fallbackWarpColor]
  );
  const currentWeftColors = useMemo(
    () => (weftColors.length ? weftColors : Array(weftPicks).fill(fallbackWeftColor)),
    [weftColors, weftPicks, fallbackWeftColor]
  );

  const warpFit = useMemo(
    () => applyWarpSequence(currentWarpColors, expandedWarp, applyMode, fallbackWarpColor),
    [currentWarpColors, expandedWarp, applyMode, fallbackWarpColor]
  );
  const weftFit = useMemo(
    () => applyWeftSequence(currentWeftColors, expandedWeft, applyMode, fallbackWeftColor),
    [currentWeftColors, expandedWeft, applyMode, fallbackWeftColor]
  );

  const selectedPreset = presets.find((p) => p.id === activePresetId) || null;

  const handleLoadPreset = (id) => {
    if (id === '__none__') {
      setActivePresetId('');
      return;
    }
    const preset = presets.find((p) => p.id === id);
    if (!preset) return;
    setWarpSett(preset.warpSett.map((e) => ({ ...e })));
    setWeftSett(
      (preset.weftSett?.length ? preset.weftSett : preset.warpSett).map((e) => ({ ...e }))
    );
    setWarpMode(preset.warpMode || 'exact');
    setWeftMode(preset.weftMode || preset.warpMode || 'exact');
    setActivePresetId(preset.id);
    setPresetAction(null);
  };

  const buildPresetPayload = (overrides = {}) => {
    const syncedWeftSett = targetAxis === 'weft' ? weftSett : isSyncedBoth ? warpSett : weftSett;
    const syncedWeftMode = targetAxis === 'weft' ? weftMode : isSyncedBoth ? warpMode : weftMode;
    return {
      warpSett: targetAxis === 'weft' ? weftSett : warpSett,
      weftSett: syncedWeftSett,
      warpMode: targetAxis === 'weft' ? weftMode : warpMode,
      weftMode: syncedWeftMode,
      mirrorWeft: isSyncedBoth,
      ...overrides,
    };
  };

  const handleCommitSaveNew = () => {
    if (demoMode) return;
    const trimmed = presetNameInput.trim();
    if (!trimmed) return;
    const savedId = onSavePreset?.(buildPresetPayload({ name: trimmed }));
    if (savedId) setActivePresetId(savedId);
    setPresetAction(null);
    setPresetNameInput('');
  };

  const handleUpdateSelectedPreset = () => {
    if (demoMode || !selectedPreset) return;
    onSavePreset?.(buildPresetPayload({ id: selectedPreset.id, name: selectedPreset.name }));
  };

  const handleCommitRename = () => {
    if (demoMode) return;
    const trimmed = presetNameInput.trim();
    if (!selectedPreset || !trimmed) return;
    onRenamePreset?.(selectedPreset.id, trimmed);
    setPresetAction(null);
    setPresetNameInput('');
  };

  const handleConfirmDelete = () => {
    if (demoMode || !selectedPreset) return;
    onDeletePreset?.(selectedPreset.id);
    setActivePresetId('');
    setPresetAction(null);
  };

  const handleApply = () => {
    onApplySett?.({
      warpSett,
      weftSett: effectiveWeftSett,
      warpMode,
      weftMode: effectiveWeftMode,
      mirrorWeft: isSyncedBoth,
      targetAxis,
      activePresetId,
      applyMode,
      keepPattern,
    });
    onOpenChange(false);
  };

  const canApply =
    (applyWarp && expandedWarp.length > 0) ||
    (applyWeft && expandedWeft.length > 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col gap-0 p-0">
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-border space-y-0.5">
          <DialogTitle className="font-heading text-xl text-foreground">
            Warp &amp; Weft Color Sett
          </DialogTitle>
          <p className="font-body text-xs text-muted-foreground">
            Build stripe sequences for warp and weft colors only — threading, tie-up, and treadling stay intact by default. Applied colors are counted automatically in Yarns Used.
            {demoMode ? ' Saving, renaming, and deleting sett presets are disabled in Try It Out mode — sign in to save presets.' : ''}
          </p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Preset Picker & Management */}
          <div className="rounded-xl border border-border bg-muted/25 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                <Label htmlFor="sett-preset-select" className="text-xs font-semibold shrink-0">
                  {demoMode ? 'Sample Presets' : 'Saved Presets'}
                </Label>
                <Select
                  value={activePresetId || '__none__'}
                  onValueChange={handleLoadPreset}
                >
                  <SelectTrigger id="sett-preset-select" className="h-8 w-[220px] rounded-lg text-xs bg-card">
                    <SelectValue placeholder="Choose a preset..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__" className="text-xs">
                      Custom (unsaved)
                    </SelectItem>
                    {presets.map((preset) => (
                      <SelectItem key={preset.id} value={preset.id} className="text-xs">
                        {preset.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {demoMode ? (
                <span className="text-[11px] text-muted-foreground">
                  Preset saving is disabled in Try It Out mode.
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedPreset && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canApply}
                      onClick={handleUpdateSelectedPreset}
                      className="h-7 rounded-full gap-1 text-xs"
                    >
                      <Save className="h-3 w-3" /> Update
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!canApply}
                    onClick={() => {
                      setPresetAction('save_new');
                      setPresetNameInput('');
                    }}
                    className="h-7 rounded-full gap-1 text-xs border-primary/40 text-primary hover:bg-primary/10"
                  >
                    <Plus className="h-3 w-3" /> Save as New
                  </Button>
                  {selectedPreset && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Rename preset"
                        title="Rename preset"
                        onClick={() => {
                          setPresetAction('rename');
                          setPresetNameInput(selectedPreset.name);
                        }}
                        className="h-7 w-7 rounded-full"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Delete preset"
                        title="Delete preset"
                        onClick={() => setPresetAction('confirm_delete')}
                        className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            {!demoMode && presetAction === 'save_new' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Input
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCommitSaveNew()}
                  placeholder="Preset name (e.g., Highland Green Plaid)"
                  autoFocus
                  className="h-8 flex-1 min-w-[200px] rounded-lg text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={!presetNameInput.trim()}
                  onClick={handleCommitSaveNew}
                  className="h-8 rounded-full gap-1 text-xs"
                >
                  <Check className="h-3.5 w-3.5" /> Save
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPresetAction(null)}
                  className="h-8 rounded-full text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {!demoMode && presetAction === 'rename' && selectedPreset && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Input
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCommitRename()}
                  placeholder="New preset name"
                  autoFocus
                  className="h-8 flex-1 min-w-[200px] rounded-lg text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={!presetNameInput.trim()}
                  onClick={handleCommitRename}
                  className="h-8 rounded-full gap-1 text-xs"
                >
                  <Check className="h-3.5 w-3.5" /> Rename
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPresetAction(null)}
                  className="h-8 rounded-full text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {!demoMode && presetAction === 'confirm_delete' && selectedPreset && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs">
                <span className="text-destructive">
                  Delete saved preset &ldquo;{selectedPreset.name}&rdquo;?
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPresetAction(null)}
                    className="h-7 rounded-full text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={handleConfirmDelete}
                    className="h-7 rounded-full text-xs"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Target Axis Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/20 px-3 py-2.5">
            <div>
              <p className="text-xs font-semibold text-foreground">Apply color sett to</p>
              <p className="text-[11px] text-muted-foreground">
                {targetAxis === 'warp'
                  ? 'Weft picks and weft colors remain completely unchanged.'
                  : targetAxis === 'weft'
                    ? 'Warp ends and warp colors remain completely unchanged.'
                    : 'Automatically syncs warp and weft so both match.'}
              </p>
            </div>
            <div className="inline-flex items-center rounded-full border border-border bg-card p-0.5">
              {SETT_TARGET_AXES.map((axis) => (
                <button
                  key={axis}
                  type="button"
                  onClick={() => handleTargetAxisChange(axis)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    targetAxis === axis
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {SETT_TARGET_AXIS_LABELS[axis]}
                </button>
              ))}
            </div>
          </div>

          {/* Live Combined Preview */}
          <div className="flex flex-wrap sm:flex-nowrap items-start gap-4 rounded-xl border border-border bg-muted/15 p-3">
            <PlaidMiniPreview
              warpSeq={applyWarp ? expandedWarp : currentWarpColors}
              weftSeq={applyWeft ? expandedWeft : currentWeftColors}
              targetAxis={targetAxis}
            />
            <div className="flex-1 min-w-[220px] space-y-2.5">
              <SettSwatchStrip
                entries={warpSett}
                repeatMode={warpMode}
                label={
                  !applyWarp
                    ? 'Warp Sett (not applied)'
                    : isSyncedBoth
                      ? 'Warp Sett (Synced)'
                      : 'Warp Sett'
                }
                heightClass="h-5"
                className={applyWarp ? '' : 'opacity-50'}
              />
              <SettSwatchStrip
                entries={effectiveWeftSett}
                repeatMode={effectiveWeftMode}
                label={
                  !applyWeft
                    ? 'Weft Sett (not applied)'
                    : isSyncedBoth
                      ? 'Weft Sett (Synced to Warp)'
                      : 'Weft Sett'
                }
                heightClass="h-5"
                className={applyWeft ? '' : 'opacity-50'}
              />
            </div>
          </div>

          {/* Single Unified List Editor (synced in Both mode, or axis-specific in Warp/Weft only) */}
          {targetAxis === 'weft' ? (
            <SettListEditor
              title="Weft Sett (Top-to-Bottom from Pick 1)"
              entries={weftSett}
              repeatMode={weftMode}
              onRepeatModeChange={setWeftMode}
              onEntriesChange={setWeftSett}
            />
          ) : (
            <SettListEditor
              title={
                isSyncedBoth
                  ? 'Color Sett (Synced to Warp & Weft)'
                  : 'Warp Sett (Right-to-Left from Warp End 1)'
              }
              entries={warpSett}
              repeatMode={warpMode}
              onRepeatModeChange={setWarpMode}
              onEntriesChange={setWarpSett}
            />
          )}

          {/* Application Options + Directional Edge Insertion */}
          <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="sett-apply-mode" className="text-xs font-semibold">
                How to apply warp/weft color changes ({warpEnds} ends × {weftPicks} picks)
              </Label>
              <Select value={applyMode} onValueChange={setApplyMode}>
                <SelectTrigger id="sett-apply-mode" className="h-8 w-full sm:w-[360px] rounded-lg text-xs bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableApplyModes.map((mode) => (
                    <SelectItem key={mode} value={mode} className="text-xs">
                      {SETT_APPLY_MODE_LABELS[mode]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5 sm:grid-cols-2 text-[11px] tabular-nums text-muted-foreground">
              <p>{summarizeAxisFit('Warp', 'warp', applyWarp, warpFit, warpEnds, applyMode)}</p>
              <p>{summarizeAxisFit('Weft', 'weft', applyWeft, weftFit, weftPicks, applyMode)}</p>
            </div>

            <p className="text-[11px] text-muted-foreground">
              Editor size limits: {MIN_DRAFT_SIZE}–{MAX_DRAFT_SIZE} ends/picks.
              {targetAxis === 'weft'
                ? ' Weft runs top-to-bottom starting at Pick 1.'
                : ' Threading and warp colors read right-to-left starting at Warp End 1.'}
            </p>

            <label className="flex cursor-pointer items-start gap-2 text-xs text-foreground pt-1 border-t border-border/60">
              <Checkbox
                checked={keepPattern}
                onCheckedChange={(checked) => setKeepPattern(Boolean(checked))}
                className="mt-0.5"
              />
              <span>
                Keep existing threading, tie-up, and treadling{' '}
                <span className="text-muted-foreground">
                  {keepPattern
                    ? '(on by default — preserves your current draft structure while updating colors)'
                    : '(off — clears threading, tie-up, treadling, and repeat brackets cleanly for the new size)'}
                </span>
              </span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 px-5 py-3">
          <span className="text-[11px] text-muted-foreground">
            Fully undoable with Ctrl/Cmd+Z after applying.
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!canApply}
              onClick={handleApply}
              className="rounded-full"
            >
              Apply Sett to Draft
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
