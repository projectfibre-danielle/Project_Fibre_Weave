import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Check, Settings } from 'lucide-react';
import HelpDialog from '@/components/weaving/HelpDialog';
import FoldSideToggle from '@/components/weaving/FoldSideToggle';
import { MAX_DRAFT_SIZE, MIN_DRAFT_SIZE } from '@/lib/tartanSett';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

const CELL_DISPLAY_OPTIONS = [
  {
    value: 'box',
    label: 'Filled box',
    title: 'Solid colored block (default)',
  },
  {
    value: 'number',
    label: 'Numbers',
    title: 'Show shaft numbers in Threading & Tie-up and treadle numbers in Treadling',
  },
  {
    value: 'x',
    label: '"X" mark',
    title: 'Show an "x" inside filled cells',
  },
];

function LoomModeButton({ on, disabled = false, onClick, title, children }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-body font-medium transition-colors whitespace-nowrap shrink-0 ${
        disabled
          ? 'cursor-not-allowed border-border text-muted-foreground opacity-50'
          : on
            ? 'border-primary bg-primary text-primary-foreground shadow-sm'
            : 'border-primary/30 bg-background text-foreground hover:bg-primary/10'
      }`}
    >
      <span
        className={`flex h-3 w-3 items-center justify-center rounded-[3px] border ${
          on && !disabled ? 'border-primary-foreground bg-primary-foreground/20' : 'border-muted-foreground/50'
        }`}
      >
        {on && !disabled && <Check className="h-2.5 w-2.5" />}
      </span>
      {children}
    </button>
  );
}

export default function DraftSettingsDialog({
  shafts,
  treadles,
  warpEnds,
  weftPicks,
  sinkingShaft,
  countermarch,
  multipleTreadles,
  doubleWidth = false,
  foldSide = 'left',
  onToggleSinkingShaft,
  onToggleCountermarch,
  onToggleMultipleTreadles,
  onToggleDoubleWidth,
  onChangeFoldSide,
  cellDisplayMode = 'box',
  onCellDisplayModeChange,
  onSettingsChange,
  className = '',
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempSettings, setTempSettings] = useState({ shafts, treadles, warpEnds, weftPicks });
  const normalizedCellDisplay = normalizeCellDisplayMode(cellDisplayMode);

  const handleOpenSettings = () => {
    setTempSettings({ shafts, treadles, warpEnds, weftPicks });
    setSettingsOpen(true);
  };

  const handleApply = () => {
    onSettingsChange({
      shafts: Math.min(16, Math.max(2, parseInt(tempSettings.shafts) || 4)),
      treadles: Math.min(18, Math.max(2, parseInt(tempSettings.treadles) || 6)),
      warpEnds: Math.min(MAX_DRAFT_SIZE, Math.max(MIN_DRAFT_SIZE, parseInt(tempSettings.warpEnds) || 24)),
      weftPicks: Math.min(MAX_DRAFT_SIZE, Math.max(MIN_DRAFT_SIZE, parseInt(tempSettings.weftPicks) || 24)),
    });
    setSettingsOpen(false);
  };

  return (
    <Dialog
      open={settingsOpen}
      onOpenChange={(open) => {
        if (open) setTempSettings({ shafts, treadles, warpEnds, weftPicks });
        setSettingsOpen(open);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Draft settings"
          title="Draft settings"
          className={`rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10 ${className}`}
          onClick={handleOpenSettings}
        >
          <Settings className="w-3.5 h-3.5" /> Draft settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 pr-6">
          <DialogTitle className="font-heading text-primary">Draft Settings</DialogTitle>
          <HelpDialog defaultTab="drafting" iconOnly label="Draft settings help" />
        </DialogHeader>
        <div className="space-y-2">
          <span className="block font-body text-[11px] font-medium text-muted-foreground">
            Tap to toggle loom &amp; weaving options on this draft:
          </span>
          <div className="flex flex-wrap gap-1.5">
            <LoomModeButton
              on={sinkingShaft}
              onClick={onToggleSinkingShaft}
              title="Sinking shaft loom — drawdown lifts untied shafts"
            >
              Sinking Shaft
            </LoomModeButton>
            <LoomModeButton
              on={countermarch}
              onClick={onToggleCountermarch}
              title="Countermarch loom — lifted (O) and sunk (X) tie-up"
            >
              Countermarch
            </LoomModeButton>
            <LoomModeButton
              on={multipleTreadles && !countermarch}
              disabled={countermarch}
              onClick={onToggleMultipleTreadles}
              title={countermarch ? 'Not available on a countermarch loom' : 'Allow pressing multiple treadles on one pick'}
            >
              Tabletop / multiple treadles
            </LoomModeButton>
            <LoomModeButton
              on={Boolean(doubleWidth)}
              onClick={onToggleDoubleWidth}
              title="Double width — fold cloth to weave twice as wide as your reed (enables Fold side and T / B treadle toggles)"
            >
              Double width
            </LoomModeButton>
          </div>
          {Boolean(doubleWidth) && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <FoldSideToggle
                foldSide={foldSide === 'right' ? 'right' : 'left'}
                onChange={onChangeFoldSide}
              />
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <span className="block font-body text-[11px] font-medium text-muted-foreground">
            Filled cell display:
          </span>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Filled cell display">
            {CELL_DISPLAY_OPTIONS.map((option) => {
              const active = normalizedCellDisplay === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onCellDisplayModeChange?.(option.value)}
                  aria-pressed={active}
                  title={option.title}
                  className={`inline-flex items-center justify-center rounded-full border px-2 py-1 text-[11px] font-body font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                      : 'border-primary/30 bg-background text-foreground hover:bg-primary/10'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] leading-snug text-muted-foreground">
            Numbers show shaft # in Threading &amp; Tie-up and treadle # in Treadling. Drawdown always shows yarn colors.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Shafts <span className="text-muted-foreground">(2–16)</span></Label>
            <Input
              type="number"
              min={2}
              max={16}
              value={tempSettings.shafts}
              onChange={(e) => setTempSettings((s) => ({ ...s, shafts: e.target.value }))}
              className="rounded-xl tabular-nums"
            />
          </div>
          <div>
            <Label className="text-xs">Treadles <span className="text-muted-foreground">(2–18)</span></Label>
            <Input
              type="number"
              min={2}
              max={18}
              value={tempSettings.treadles}
              onChange={(e) => setTempSettings((s) => ({ ...s, treadles: e.target.value }))}
              className="rounded-xl tabular-nums"
            />
          </div>
          <div>
            <Label className="text-xs">Warp Ends <span className="text-muted-foreground">({MIN_DRAFT_SIZE}–{MAX_DRAFT_SIZE})</span></Label>
            <Input
              type="number"
              min={MIN_DRAFT_SIZE}
              max={MAX_DRAFT_SIZE}
              value={tempSettings.warpEnds}
              onChange={(e) => setTempSettings((s) => ({ ...s, warpEnds: e.target.value }))}
              className="rounded-xl tabular-nums"
            />
          </div>
          <div>
            <Label className="text-xs">Weft Picks <span className="text-muted-foreground">({MIN_DRAFT_SIZE}–{MAX_DRAFT_SIZE})</span></Label>
            <Input
              type="number"
              min={MIN_DRAFT_SIZE}
              max={MAX_DRAFT_SIZE}
              value={tempSettings.weftPicks}
              onChange={(e) => setTempSettings((s) => ({ ...s, weftPicks: e.target.value }))}
              className="rounded-xl tabular-nums"
            />
          </div>
        </div>
        <Button onClick={handleApply} className="rounded-full mt-2">Apply</Button>
      </DialogContent>
    </Dialog>
  );
}
