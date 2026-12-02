import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { History } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import moment from 'moment';

export default function DraftHistory({ draftId, onRestore }) {
  const { data: revisions = [] } = useQuery({
    queryKey: ['draft-revisions', draftId],
    queryFn: async () => {
      const page = await base44.entities.DraftRevision.filter(
        { draft_id: draftId },
        { sort: '-created_date', limit: 30 }
      );
      return page.items;
    },
    enabled: !!draftId,
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={!draftId}
          title={!draftId ? 'Save the draft to start a history' : undefined}
          className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
        >
          <History className="w-3.5 h-3.5" /> History
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60 max-h-80 overflow-y-auto">
        <DropdownMenuLabel>Revision history</DropdownMenuLabel>
        {revisions.length === 0 && (
          <div className="px-2 py-1.5 text-xs text-muted-foreground">No revisions yet</div>
        )}
        {revisions.map((rev) => (
          <DropdownMenuItem
            key={rev.id}
            onClick={() => onRestore(rev)}
            className="flex flex-col items-start gap-0.5"
          >
            <span className="text-xs">{moment(rev.created_date).format('MMM D, YYYY · h:mm a')}</span>
            <span className="text-[10px] text-muted-foreground">
              {rev.shafts}S / {rev.treadles}T · {rev.warp_ends}×{rev.weft_picks}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
