import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Undo2, Redo2, Save, Download, Settings, Sparkles, House, Layers, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProfileMenu from '@/components/account/ProfileMenu';

function LoomBadge({ on, children }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-heading font-semibold ${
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
      <div className="flex items-center gap-2 mr-auto">
        <Button asChild variant="ghost" size="icon" title="Home" className="rounded-full h-8 w-8 text-primary hover:bg-primary/10">
          <Link to="/">
            <House className="w-4 h-4" />
          </Link>
        </Button>
        <Sparkles className="w-5 h-5 text-primary" />
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className="text-lg font-heading font-bold bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground w-48"
          placeholder="Draft name..."
        />
      </div>

      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={onUndo} disabled={!canUndo} className="rounded-full h-8 w-8">
          <Undo2 className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onRedo} disabled={!canRedo} className="rounded-full h-8 w-8">
          <Redo2 className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex items-center gap-1.5">
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="rounded-full gap-1 border-primary/30 text-primary hover:bg-primary/10" onClick={handleOpenSettings}>
              <Settings className="w-3.5 h-3.5" /> Loom
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xs">
            <DialogHeader>
              <DialogTitle className="font-heading text-primary">Loom Settings ⚙️</DialogTitle>
            </DialogHeader>
            <div className="flex flex-wrap gap-1">
              <LoomBadge on={sinkingShaft}>Sinking Shaft Loom</LoomBadge>
              <LoomBadge on={countermarch}>Countermarch Loom</LoomBadge>
              <LoomBadge on={multipleTreadles && !countermarch}>Tabletop/multiple peddles</LoomBadge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Shafts <span className="text-muted-foreground">(2–16)</span></Label>
                <Input type="number" min={2} max={16} value={tempSettings.shafts}
                  onChange={(e) => setTempSettings(s => ({ ...s, shafts: e.target.value }))}
                  className="rounded-xl" />
              </div>
              <div>
                <Label className="text-xs">Treadles <span className="text-muted-foreground">(2–16)</span></Label>
                <Input type="number" min={2} max={16} value={tempSettings.treadles}
                  onChange={(e) => setTempSettings(s => ({ ...s, treadles: e.target.value }))}
                  className="rounded-xl" />
              </div>
              <div>
                <Label className="text-xs">Warp Ends <span className="text-muted-foreground">(4–200)</span></Label>
                <Input type="number" min={4} max={200} value={tempSettings.warpEnds}
                  onChange={(e) => setTempSettings(s => ({ ...s, warpEnds: e.target.value }))}
                  className="rounded-xl" />
              </div>
              <div>
                <Label className="text-xs">Weft Picks <span className="text-muted-foreground">(4–200)</span></Label>
                <Input type="number" min={4} max={200} value={tempSettings.weftPicks}
                  onChange={(e) => setTempSettings(s => ({ ...s, weftPicks: e.target.value }))}
                  className="rounded-xl" />
              </div>
            </div>
            <Button onClick={handleApply} className="rounded-full mt-2">Apply ✨</Button>
          </DialogContent>
        </Dialog>

        {draftId ? (
          <>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1 border-primary/30 text-primary hover:bg-primary/10">
              <Link to={`/companion/warping/${draftId}`}>
                <Layers className="w-3.5 h-3.5" /> Warping
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1 border-primary/30 text-primary hover:bg-primary/10">
              <Link to={`/companion/weaving/${draftId}`}>
                <Play className="w-3.5 h-3.5" /> Weaving
              </Link>
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" disabled title="Save the draft first" className="rounded-full gap-1 border-primary/30 text-primary">
              <Layers className="w-3.5 h-3.5" /> Warping
            </Button>
            <Button variant="outline" size="sm" disabled title="Save the draft first" className="rounded-full gap-1 border-primary/30 text-primary">
              <Play className="w-3.5 h-3.5" /> Weaving
            </Button>
          </>
        )}

        <Button variant="outline" size="sm" onClick={onSave} disabled={isSaving} className="rounded-full gap-1 border-primary/30 text-primary hover:bg-primary/10">
          <Save className="w-3.5 h-3.5" /> {isSaving ? 'Saving...' : 'Save'}
        </Button>
        <Button size="sm" onClick={onDownload} className="rounded-full gap-1 bg-primary hover:bg-primary/90">
          <Download className="w-3.5 h-3.5" /> Export
        </Button>
        <ProfileMenu />
      </div>
    </div>
  );
}
