import React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FolderOpen, Trash2, FileText } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export default function SavedDrafts({ onLoad }) {
  const [open, setOpen] = React.useState(false);
  const queryClient = useQueryClient();

  const { data: drafts = [] } = useQuery({
    queryKey: ['drafts'],
    queryFn: () => base44.entities.WeavingDraft.list('-updated_date'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.WeavingDraft.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drafts'] }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
          <FolderOpen className="w-3.5 h-3.5" /> Open
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-primary">Saved Drafts 📁</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {drafts.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">No saved drafts yet ✨</p>
          )}
          {drafts.map((d) => (
            <div key={d.id} className="flex items-center gap-2 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
              <FileText className="w-4 h-4 text-primary/60 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{d.title || 'Untitled'}</p>
                <p className="text-[10px] text-muted-foreground">{d.shafts}S / {d.treadles}T • {d.warp_ends}×{d.weft_picks}</p>
              </div>
              <Button size="sm" variant="ghost" className="rounded-full text-xs h-7" onClick={() => { onLoad(d); setOpen(false); }}>
                Open
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteMutation.mutate(d.id)}>
                <Trash2 className="w-3 h-3 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
