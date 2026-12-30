import React from 'react';
import { Button } from '@/components/ui/button';
import { Undo2, Redo2, Save, Download, House, Layers, Play, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';
import ReportBugButton from '@/components/ReportBugButton';

export default function DraftToolbar({
  title, onTitleChange,
  shafts, treadles, warpEnds, weftPicks,
  onUndo, onRedo, canUndo, canRedo,
  onSave, onDownload, isSaving, draftId,
  demoMode = false,
}) {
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
