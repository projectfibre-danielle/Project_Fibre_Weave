import React, { Suspense, lazy, useState } from 'react';
import { loomSettingsApi } from '@/lib/supabaseDb';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, ArrowUpRight, Layers } from 'lucide-react';
import HelpDialog from '@/components/weaving/HelpDialog';
import ManilaFolderTab from '@/components/ui/ManilaFolderTab';

const LoomSettingForm = lazy(() => import('@/components/library/LoomSettingForm'));

export default function LoomSettingsSection({ onUse }) {
  const [formOpen, setFormOpen] = useState(false);
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoadUserData = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const {
    data: settings = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['loom-settings', user?.id],
    queryFn: () => loomSettingsApi.list(),
    enabled: canLoadUserData,
    staleTime: 30_000,
  });

  const createMutation = useMutation({
    mutationFn: (data) => loomSettingsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loom-settings', user?.id] });
      setFormOpen(false);
      toast.success('Loom setting saved');
    },
    onError: (err) => toast.error('Could not save the loom setting: ' + (err?.message || 'Unknown error')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => loomSettingsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['loom-settings', user?.id] }),
  });

  return (
    <section className="manila-folder manila-folder-titled rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
      <ManilaFolderTab>Loom settings</ManilaFolderTab>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Save a loom once, then use it on any draft.</p>
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <HelpDialog defaultTab="drafting" label="Loom help" />
          <Button size="sm" className="rounded-full gap-1.5 whitespace-nowrap" onClick={() => setFormOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New loom setting
          </Button>
        </div>
      </div>

      {isLoading || !canLoadUserData ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-busy="true" aria-label="Loading your looms">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-border/60 bg-muted/40"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-center">
          <p className="font-heading text-base text-destructive">
            Could not load your loom settings
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {error?.message || 'Check your connection and try again.'}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="mt-3 rounded-full">
            Try again
          </Button>
        </div>
      ) : settings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-8 text-center">
          <Layers className="mx-auto mb-2 h-5 w-5 text-primary/50" />
          <p className="font-heading text-base">No loom settings yet</p>
          <p className="text-xs text-muted-foreground">Save your loom's shafts, treadles and peddle options here.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {settings.map((s) => (
            <div key={s.id} className="manila-folder-compact flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3">
              <div className="min-w-0">
                <p className="truncate font-heading text-base">{s.name || 'My loom'}</p>
                <p className="text-[11px] tabular-nums text-muted-foreground">
                  {s.shafts || 4} shafts · {s.treadles || 6} treadles
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-body font-medium ${
                    s.sinking_shaft ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  Sinking Shaft Loom
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-body font-medium ${
                    s.countermarch ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  Countermarch Loom
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-body font-medium ${
                    s.multiple_treadles ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  Tabletop/multiple peddles
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" className="h-7 flex-1 rounded-full gap-1 text-xs" onClick={() => onUse(s)}>
                  <ArrowUpRight className="h-3 w-3" /> Use in editor
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  title="Delete loom setting"
                  aria-label={`Delete ${s.name || 'loom setting'}`}
                  onClick={() => deleteMutation.mutate(s.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <Suspense fallback={null}>
          <LoomSettingForm
            open={formOpen}
            onOpenChange={setFormOpen}
            onSave={(data) => createMutation.mutate(data)}
            saving={createMutation.isPending}
          />
        </Suspense>
      )}
    </section>
  );
}
