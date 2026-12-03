import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Undo2, Redo2, Save, Download, Settings, House, Layers, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';

function LoomBadge({ on, children }) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-[11px] font-body font-medium ${
        on ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
      }`}
    >
      {children}
    </span>
  );
}

export default function DraftToolbar({
  title, onTitleChange,
  shafts, treadles, warpEnds, weftPicks,
  sinkingShaft, countermarch, multipleTreadles,
  onSettingsChange,
  onUndo, onRedo, canUndo, canRedo,
  onSave, onDownload, isSaving, draftId,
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
      treadles: Math.min(16, Math.max(2, parseInt(tempSettings.treadles) || 6)),
      warpEnds: Math.min(200, Math.max(4, parseInt(tempSettings.warpEnds) || 24)),
      weftPicks: Math.min(200, Math.max(4, parseInt(tempSettings.weftPicks) || 24)),
    });
    setSettingsOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 p-3 bg-card rounded-2xl border border-border shadow-sm">
      <div className="flex items-center gap-2.5 mr-auto min-w-0">
        <Button asChild variant="ghost" size="icon" title="Home" className="rounded-full h-8 w-8 shrink-0 text-primary hover:bg-primary/10">
          <Link to="/">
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
        <Button variant="ghost" size="icon" onClick={onUndo} disabled={!canUndo} title="Undo" className="rounded-full h-8 w-8">
          <Undo2 className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onRedo} disabled={!canRedo} title="Redo" className="rounded-full h-8 w-8">
          <Redo2 className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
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
            <div className="flex flex-wrap gap-1.5">
              <LoomBadge on={sinkingShaft}>Sinking Shaft</LoomBadge>
              <LoomBadge on={countermarch}>Countermarch</LoomBadge>
              <LoomBadge on={multipleTreadles && !countermarch}>Multi-peddle</LoomBadge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Shafts <span className="text-muted-foreground">(2–16)</span></Label>
                <Input type="number" min={2} max={16} value={tempSettings.shafts}
                  onChange={(e) => setTempSettings(s => ({ ...s, shafts: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Treadles <span className="text-muted-foreground">(2–16)</span></Label>
                <Input type="number" min={2} max={16} value={tempSettings.treadles}
                  onChange={(e) => setTempSettings(s => ({ ...s, treadles: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Warp Ends <span className="text-muted-foreground">(4–200)</span></Label>
                <Input type="number" min={4} max={200} value={tempSettings.warpEnds}
                  onChange={(e) => setTempSettings(s => ({ ...s, warpEnds: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Weft Picks <span className="text-muted-foreground">(4–200)</span></Label>
                <Input type="number" min={4} max={200} value={tempSettings.weftPicks}
                  onChange={(e) => setTempSettings(s => ({ ...s, weftPicks: e.target.value }))}
                  className="rounded-xl tabular-nums" />
              </div>
            </div>
            <Button onClick={handleApply} className="rounded-full mt-2">Apply</Button>
          </DialogContent>
        </Dialog>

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
        <ProfileMenu />
      </div>
    </div>
  );
}
