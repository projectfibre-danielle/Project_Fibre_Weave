import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FREE_DRAFT_LIMIT, weavingDraftsApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { BookOpen, Loader2, Plus, Warehouse } from 'lucide-react';
import DraftCard from '@/components/library/DraftCard';
import LoomSettingsSection from '@/components/library/LoomSettingsSection';
import ProfileMenu from '@/components/account/ProfileMenu';

export default function Library() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isPro } = useAuth();

  const { data: drafts = [], isLoading } = useQuery({
    queryKey: ['drafts'],
    queryFn: () => weavingDraftsApi.list(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => weavingDraftsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
      toast.success('Draft deleted');
    },
    onError: (err) => toast.error('Could not delete draft: ' + (err?.message || 'Unknown error')),
  });

  const handleOpenDraft = (draft) => {
    navigate('/editor', { state: { draft } });
  };

  const handleUseLoom = (loomSetting) => {
    navigate('/editor', { state: { loomSetting } });
  };

  const atFreeLimit = !isPro && drafts.length >= FREE_DRAFT_LIMIT;

  return (
    <div className="min-h-screen bg-background p-3 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="min-w-0">
            <h1 className="font-heading text-2xl font-bold text-foreground">Your weaving library</h1>
            <p className="text-xs text-muted-foreground">
              Saved drafts, companions, loom settings, and yarn stash.
              {!isPro && ` · ${drafts.length} of ${FREE_DRAFT_LIMIT} free drafts used`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
              <Link to="/stash">
                <Warehouse className="h-3.5 w-3.5" /> Yarn stash
              </Link>
            </Button>
            <Button asChild size="sm" className="rounded-full gap-1.5">
              <Link to="/editor" state={{ newDraft: true }}>
                <Plus className="h-3.5 w-3.5" /> New draft
              </Link>
            </Button>
            <ProfileMenu />
          </div>
        </header>

        {atFreeLimit && (
          <div className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-foreground">
            You have reached the <strong>{FREE_DRAFT_LIMIT}-draft limit</strong> on the free plan. You can still edit existing drafts or export PNG / .wif files, or delete a saved draft to make room for a new one.
          </div>
        )}

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">Saved drafts</h2>
              <p className="text-xs text-muted-foreground">
                Open a draft in the editor or launch a warping or weaving companion.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
              <Link to="/editor">Open editor</Link>
            </Button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading your drafts...
            </div>
          ) : drafts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-8 text-center">
              <BookOpen className="mx-auto mb-2 h-5 w-5 text-primary/50" />
              <p className="font-heading text-sm font-semibold">No saved drafts yet</p>
              <p className="text-xs text-muted-foreground">
                Start a new draft in the editor and click Save to keep it here.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {drafts.map((draft) => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  onOpen={handleOpenDraft}
                  onDelete={(item) => deleteMutation.mutate(item.id)}
                />
              ))}
            </div>
          )}
        </section>

        <LoomSettingsSection onUse={handleUseLoom} />
      </div>
    </div>
  );
}
