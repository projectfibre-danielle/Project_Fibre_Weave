import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BookOpen, Copy, Trash2, ArrowUpRight, Layers, Play } from 'lucide-react';
import { formatRelativeTime } from '@/lib/timeFormat';

function DraftCard({ draft, onOpen, onDuplicate, duplicating = false, onDelete }) {
  return (
    <div className="manila-folder-compact flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3 transition-colors hover:bg-muted/50">
      <div className="flex items-start gap-2">
        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary/60" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-sm font-semibold">{draft.title || 'Untitled Draft'}</p>
          <p className="text-[11px] text-muted-foreground">
            {draft.shafts || 4} shafts · {draft.treadles || 6} treadles · {draft.warp_ends || 24} × {draft.weft_picks || 24}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Saved {formatRelativeTime(draft.updated_date, 'just now')}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Button size="sm" className="h-8 w-full rounded-full gap-1 text-xs" onClick={() => onOpen(draft)}>
          <ArrowUpRight className="h-3 w-3" /> Open Draft
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={duplicating}
          className="h-8 w-full rounded-full gap-1 text-xs border-primary/30 text-primary hover:bg-primary/10"
          onClick={() => onDuplicate?.(draft)}
        >
          <Copy className="h-3 w-3" /> {duplicating ? 'Copying…' : 'Make a Copy of Draft'}
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-8 w-full rounded-full gap-1 text-xs border-primary/30 text-primary hover:bg-primary/10"
        >
          <Link to={`/companion/warping/${draft.id}`}>
            <Layers className="h-3 w-3" /> Warping Companion
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-8 w-full rounded-full gap-1 text-xs border-primary/30 text-primary hover:bg-primary/10"
        >
          <Link to={`/companion/weaving/${draft.id}`}>
            <Play className="h-3 w-3" /> Weaving Companion
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-full rounded-full gap-1 text-[11px] text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(draft)}
        >
          <Trash2 className="h-3 w-3" /> Delete
        </Button>
      </div>
    </div>
  );
}

export default memo(DraftCard);
