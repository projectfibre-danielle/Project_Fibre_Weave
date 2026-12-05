import React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FolderOpen, Trash2, FileText } from 'lucide-react';
import { weavingDraftsApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HelpDialog from '@/components/weaving/HelpDialog';

export default function SavedDrafts({ onLoad }) {
  const [open, setOpen] = React.useState(false);
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoad = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const { data: drafts = [], isError, error } = useQuery({
    queryKey: ['drafts', user?.id],
    queryFn: () => weavingDraftsApi.list(),
    enabled: canLoad,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => weavingDraftsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drafts', user?.id] }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10">
          <FolderOpen className="w-3.5 h-3.5" /> Open
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 pr-6">
          <DialogTitle className="font-heading text-primary">Saved Drafts</DialogTitle>
          <HelpDialog defaultTab="library" label="Library help" />
        </DialogHeader>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {isError ? (
            <p className="text-xs text-destructive text-center py-4">
              {error?.message || 'Could not load saved drafts.'}
            </p>
          ) : drafts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No saved drafts yet</p>
          ) : null}
          {drafts.map((d) => (
            <div key={d.id} className="flex items-center gap-2 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
              <FileText className="w-4 h-4 text-primary/60 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{d.title || 'Untitled Draft'}</p>
                <p className="text-[11px] font-mono tabular-nums text-muted-foreground">{d.shafts}S / {d.treadles}T · {d.warp_ends}×{d.weft_picks}</p>
              </div>
              <Button size="sm" variant="ghost" className="rounded-full text-xs h-7" onClick={() => { onLoad(d); setOpen(false); }}>
                Open
              </Button>
              <Button size="icon" variant="ghost" aria-label={`Delete ${d.title || 'draft'}`} title="Delete draft" className="h-7 w-7" onClick={() => deleteMutation.mutate(d.id)}>
                <Trash2 className="w-3 h-3 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
