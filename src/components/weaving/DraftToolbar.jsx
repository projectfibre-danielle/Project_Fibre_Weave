import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Undo2, Redo2, Save, Download, Settings, House, Layers, Play, Check, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';
import ReportBugButton from '@/components/ReportBugButton';
import { MAX_DRAFT_SIZE, MIN_DRAFT_SIZE } from '@/lib/tartanSett';

function LoomModeButton({ on, disabled = false, onClick, title, children }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-body font-medium transition-colors ${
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

export default function DraftToolbar({
  title, onTitleChange,
  shafts, treadles, warpEnds, weftPicks,
  sinkingShaft, countermarch, multipleTreadles,
  onToggleSinkingShaft, onToggleCountermarch, onToggleMultipleTreadles,
  onSettingsChange,
  onUndo, onRedo, canUndo, canRedo,
  onSave, onDownload, isSaving, draftId,
  demoMode = false,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempSettings, setTempSettings] = useState({ shafts, treadles, warpEnds, weftPicks });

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
    <div className="manila-folder flex flex-wrap items-center gap-2 p-3 bg-card rounded-2xl border border-border shadow-sm">
      <div className="flex items-center gap-2.5 mr-auto min-w-0">
        <Button
          asChild
          variant="ghost"
          size="icon"
          title={demoMode ? 'Back to home' : 'Draft Library'}
          className="rounded-full h-8 w-8 shrink-0 text-primary hover:bg-primary/10"
        >
          <Link to={demoMode ? '/' : '/library'} aria-label={demoMode ? 'Back to home' : 'Home — Draft Library'}>
            <House className="w-4 h-4" />
          </Link>
        </Button>
        <div className="min-w-0">
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-label="Draft title"
            className="text-lg font-heading font-bold tracking-tight bg-transparent border-b border-transparent hover:border-border focus:border-primary outline-none text-foreground placeholder:text-muted-foreground w-44 sm:w-56 transition-colors"
            placeholder="Untitled Draft"
          />
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {shafts}S · {treadles}T · {warpEnds}×{weftPicks}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" aria-label="Undo" onClick={onUndo} disabled={!canUndo} title="Undo" className="rounded-full h-8 w-8">
          <Undo2 className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Redo" onClick={onRedo} disabled={!canRedo} title="Redo" className="rounded-full h-8 w-8">
          <Redo2 className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Dialog
          open={settingsOpen}
          onOpenChange={(open) => {
            if (open) setTempSettings({ shafts, treadles, warpEnds, weftPicks });
            setSettingsOpen(open);
          }}
        >
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10" onClick={handleOpenSettings}>
              <Settings className="w-3.5 h-3.5" /> Loom
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xs">
            <DialogHeader className="flex flex-row items-center justify-between gap-2 pr-6">
              <DialogTitle className="font-heading text-primary">Loom Settings</DialogTitle>
              <HelpDialog defaultTab="drafting" iconOnly label="Loom settings help" />
            </DialogHeader>
            <div className="space-y-1.5">
              <span className="block font-body text-[11px] font-medium text-muted-foreground">
                Tap to toggle loom behavior on this draft:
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
                  Multi-peddle
                </LoomModeButton>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Shafts <span className="text-muted-foreground">(2–16)</span></Label>
                <Input type="number" min={2} max={16} value={tempSettings.shafts}
                  onChange={(e) => setTempSettings(s => ({ ...s, shafts: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Treadles <span className="text-muted-foreground">(2–18)</span></Label>
                <Input type="number" min={2} max={18} value={tempSettings.treadles}
                  onChange={(e) => setTempSettings(s => ({ ...s, treadles: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Warp Ends <span className="text-muted-foreground">({MIN_DRAFT_SIZE}–{MAX_DRAFT_SIZE})</span></Label>
                <Input type="number" min={MIN_DRAFT_SIZE} max={MAX_DRAFT_SIZE} value={tempSettings.warpEnds}
                  onChange={(e) => setTempSettings(s => ({ ...s, warpEnds: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Weft Picks <span className="text-muted-foreground">({MIN_DRAFT_SIZE}–{MAX_DRAFT_SIZE})</span></Label>
                <Input type="number" min={MIN_DRAFT_SIZE} max={MAX_DRAFT_SIZE} value={tempSettings.weftPicks}
                  onChange={(e) => setTempSettings(s => ({ ...s, weftPicks: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
            </div>
            <Button onClick={handleApply} className="rounded-full mt-2">Apply</Button>
          </DialogContent>
        </Dialog>

        {demoMode ? (
          <>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10">
              <Link to="/try/warping">
                <Layers className="w-3.5 h-3.5" /> Warping
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10">
              <Link to="/try/weaving">
                <Play className="w-3.5 h-3.5" /> Weaving
              </Link>
            </Button>
            <Button asChild size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 bg-primary hover:bg-primary/90">
              <Link to="/login">
                <LogIn className="w-3.5 h-3.5" /> Sign in to save
              </Link>
            </Button>
            <HelpDialog defaultTab="drafting" iconOnly label="Drafting help" />
            <ReportBugButton iconOnly label="Report a bug" />
          </>
        ) : (
          <>
            {draftId ? (
              <>
                <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10">
                  <Link to={`/companion/warping/${draftId}`}>
                    <Layers className="w-3.5 h-3.5" /> Warping
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10">
                  <Link to={`/companion/weaving/${draftId}`}>
                    <Play className="w-3.5 h-3.5" /> Weaving
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" disabled title="Save the draft first" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary">
                  <Layers className="w-3.5 h-3.5" /> Warping
                </Button>
                <Button variant="outline" size="sm" disabled title="Save the draft first" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary">
                  <Play className="w-3.5 h-3.5" /> Weaving
                </Button>
              </>
            )}

            <Button variant="outline" size="sm" onClick={onSave} disabled={isSaving} className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10">
              <Save className="w-3.5 h-3.5" /> {isSaving ? 'Saving...' : 'Save'}
            </Button>
            <Button size="sm" onClick={onDownload} className="rounded-full gap-1.5 whitespace-nowrap shrink-0 bg-primary hover:bg-primary/90">
              <Download className="w-3.5 h-3.5" /> Export
            </Button>
            <HelpDialog defaultTab="exports" iconOnly label="Save & export help" />
            <ReportBugButton iconOnly label="Report a bug" />
          </>
        )}
        <ProfileMenu />
      </div>
    </div>
  );
}
