import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BookOpen, Layers, Play } from 'lucide-react';
import HelpDialog from '@/components/weaving/HelpDialog';
import ReportBugButton from '@/components/ReportBugButton';
import ProfileMenu from '@/components/account/ProfileMenu';

const OTHER = {
  weaving: { kind: 'warping', label: 'Warping companion', Icon: Layers },
  warping: { kind: 'weaving', label: 'Weaving companion', Icon: Play },
};

export default function CompanionHeader({
  kind,
  draftId,
  draftTitle,
  draft,
  extraControl = null,
  demoMode = false,
}) {
  const other = OTHER[kind];
  const OtherIcon = other.Icon;
  const homeTo = demoMode ? '/' : '/library';
  const homeLabel = demoMode ? 'Home' : 'Library';
  const draftTo = demoMode ? '/try' : '/editor';
  const otherTo = demoMode ? `/try/${other.kind}` : `/companion/${other.kind}/${draftId}`;

  return (
    <header className="manila-folder relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="min-w-0 pr-10 sm:pr-0">
        <h1 className="font-heading text-2xl text-foreground">
          {kind === 'weaving' ? 'Weaving companion' : 'Warping companion'}
        </h1>
        <p className="truncate text-xs text-muted-foreground">{draftTitle || 'Untitled Draft'}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {extraControl}
        <Button
          asChild
          variant="outline"
          size="sm"
          className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10"
        >
          <Link to={homeTo}>
            <ArrowLeft className="h-3.5 w-3.5" /> {homeLabel}
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10"
        >
          <Link to={draftTo} state={!demoMode && draft ? { draft } : undefined}>
            <BookOpen className="h-3.5 w-3.5" /> Draft
          </Link>
        </Button>
        <Button asChild size="sm" className="rounded-full gap-1.5 whitespace-nowrap">
          <Link to={otherTo}>
            <OtherIcon className="h-3.5 w-3.5" /> {other.label}
          </Link>
        </Button>
        <HelpDialog defaultTab="companions" />
        <ReportBugButton iconOnly label="Report a bug" />
        <ProfileMenu className="max-sm:absolute max-sm:right-4 max-sm:top-4" />
      </div>
    </header>
  );
}
