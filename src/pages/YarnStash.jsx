import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { yarnStashApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, Plus, Warehouse } from 'lucide-react';
import StashCard from '@/components/stash/StashCard';
import StashFormDialog from '@/components/stash/StashFormDialog';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';

export default function YarnStash() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoadUserData = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const { data: stash = [], isLoading } = useQuery({
    queryKey: ['yarn-stash', user?.id],
    queryFn: () => yarnStashApi.list(),
    enabled: canLoadUserData,
  });

  const saveMutation = useMutation({
    mutationFn: (data) => (editing
      ? yarnStashApi.update(editing.id, data)
      : yarnStashApi.create(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn-stash', user?.id] });
      setDialogOpen(false);
      setEditing(null);
      toast.success('Yarn saved to your stash');
    },
    onError: (error) => toast.error('Could not save: ' + (error?.message || 'Unknown error')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => yarnStashApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn-stash', user?.id] });
      toast.success('Yarn removed');
    },
    onError: (error) => toast.error('Could not remove: ' + (error?.message || 'Unknown error')),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-background p-3 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="min-w-0">
            <h1 className="font-heading text-2xl text-foreground">Your yarn stash</h1>
            <p className="text-xs text-muted-foreground">
              Each color of each yarn you have, with how much is left.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10">
              <Link to="/library">
                <ArrowLeft className="h-3.5 w-3.5" /> Library
              </Link>
            </Button>
            <Button asChild size="sm" className="rounded-full gap-1.5 whitespace-nowrap">
              <Link to="/editor">Editor</Link>
            </Button>
            <HelpDialog defaultTab="library" label="Stash help" />
            <ProfileMenu />
          </div>
        </header>

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg text-foreground">On your shelf</h2>
              <p className="text-xs text-muted-foreground">
                Pick one of these in Yarns Used and the draft checks it has enough.
              </p>
            </div>
            <Button size="sm" onClick={openNew} className="rounded-full gap-1.5 whitespace-nowrap">
              <Plus className="h-3.5 w-3.5" /> Add yarn
            </Button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading your stash...
            </div>
          ) : stash.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-8 text-center">
              <Warehouse className="mx-auto mb-2 h-5 w-5 text-primary/50" />
              <p className="font-heading text-sm font-semibold">Nothing in your stash yet</p>
              <p className="text-xs text-muted-foreground">
                Add a yarn color with its grams and yards to start tracking what you have.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stash.map((item) => (
                <StashCard
                  key={item.id}
                  item={item}
                  onEdit={() => openEdit(item)}
                  onDelete={() => deleteMutation.mutate(item.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <StashFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        initial={editing}
        onSave={(data) => saveMutation.mutate(data)}
        isSaving={saveMutation.isPending}
      />
    </div>
  );
}
