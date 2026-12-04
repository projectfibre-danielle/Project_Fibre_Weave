import React, { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { completedProjectsApi, MAX_DRAFTS, weavingDraftsApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { draftFromText } from '@/lib/draftFile';
import { Button } from '@/components/ui/button';
import { BookOpen, CheckCircle2, Heart, Loader2, Plus, Upload } from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import DraftCard from '@/components/library/DraftCard';
import CompletedProjectCard from '@/components/library/CompletedProjectCard';
import LoomSettingsSection from '@/components/library/LoomSettingsSection';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';

export default function Library() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const wifInputRef = useRef(null);
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoadUserData = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const {
    data: drafts = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['drafts', user?.id],
    queryFn: () => weavingDraftsApi.list(),
    enabled: canLoadUserData,
  });

  const {
    data: completedProjects = [],
    isLoading: loadingCompleted,
  } = useQuery({
    queryKey: ['completed-projects', user?.id],
    queryFn: () => completedProjectsApi.list(),
    enabled: canLoadUserData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => weavingDraftsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drafts', user?.id] });
      toast.success('Draft deleted');
    },
    onError: (err) => toast.error('Could not delete draft: ' + (err?.message || 'Unknown error')),
  });

  const deleteCompletedMutation = useMutation({
    mutationFn: (id) => completedProjectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['completed-projects'] });
      toast.success('Completed project removed');
    },
    onError: (err) => toast.error('Could not remove completed project: ' + (err?.message || 'Unknown error')),
  });

  const handleOpenDraft = (draft) => {
    navigate('/editor', { state: { draft } });
  };

  const handleUseLoom = (loomSetting) => {
    navigate('/editor', { state: { loomSetting } });
  };

  const handleUploadWif = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = draftFromText(await file.text(), file.name);
      navigate('/editor', {
        state: {
          importedDraft: parsed,
          loadingLabel: parsed.title || file.name,
        },
      });
    } catch {
      toast.error('Could not read that .wif file. Make sure it is a valid .wif or draft file.');
    }
  };

  const atDraftLimit = drafts.length >= MAX_DRAFTS;

  return (
    <div className="flex-1 bg-background p-3 md:p-6">
      <input
        ref={wifInputRef}
        type="file"
        accept=".wif,.json,text/plain,application/json"
        className="hidden"
        onChange={handleUploadWif}
      />
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="min-w-0">
            <h1 className="font-heading text-2xl text-foreground">Your weaving library</h1>
            <p className="text-xs text-muted-foreground tabular-nums">
              Saved drafts, companions, completed projects, loom settings, and yarn stash · {drafts.length} of {MAX_DRAFTS} drafts saved
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5 whitespace-nowrap border-primary/40 text-foreground hover:bg-primary/10 font-semibold"
            >
              <a href="https://ko-fi.com/projectfibre" target="_blank" rel="noopener noreferrer">
                <Heart className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Giving Fibre
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => wifInputRef.current?.click()}
              className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10"
            >
              <Upload className="h-3.5 w-3.5" /> upload from .wif
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10">
              <Link to="/stash">
                <YarnBallIcon className="h-3.5 w-3.5" /> Yarn stash
              </Link>
            </Button>
            <Button asChild size="sm" className="rounded-full gap-1.5 whitespace-nowrap">
              <Link to="/editor" state={{ newDraft: true }}>
                <Plus className="h-3.5 w-3.5" /> New Draft
              </Link>
            </Button>
            <HelpDialog defaultTab="library" />
            <ProfileMenu />
          </div>
        </header>

        {atDraftLimit && (
          <div className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-foreground">
            You have reached the <strong>{MAX_DRAFTS}-draft limit</strong>. You can still edit existing drafts or export PNG / .wif files, or delete a saved draft to make room for a new one.
          </div>
        )}

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg text-foreground">Saved drafts</h2>
              <p className="text-xs text-muted-foreground">
                Open a draft in the editor, upload a .wif file, or launch a warping or weaving companion.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <HelpDialog defaultTab="companions" label="Companions help" />
              <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10">
                <Link to="/editor" state={{ newDraft: true }}>
                  <Plus className="h-3.5 w-3.5" /> New Draft
                </Link>
              </Button>
            </div>
          </div>

          {isLoading || !canLoadUserData ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading your drafts...
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-center">
              <p className="font-heading text-base text-destructive">
                Could not load your saved drafts
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {error?.message || 'Check your connection and try again.'}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="mt-3 rounded-full">
                Try again
              </Button>
            </div>
          ) : drafts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-8 text-center">
              <BookOpen className="mx-auto mb-2 h-5 w-5 text-primary/50" />
              <p className="font-heading text-base text-foreground">No saved drafts yet</p>
              <p className="text-xs text-muted-foreground">
                Start a new draft in the editor, or upload from .wif to import an existing pattern.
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

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg text-foreground">Completed projects</h2>
              <p className="text-xs text-muted-foreground">
                Finished weaves with wet-finishing note cards, shrinkage, total take-up, and yarn stash deductions.
              </p>
            </div>
          </div>

          {loadingCompleted || !canLoadUserData ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading completed projects...
            </div>
          ) : completedProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-6 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-primary/50" />
              <p className="font-heading text-base text-foreground">No completed projects yet</p>
              <p className="text-xs text-muted-foreground">
                Finish weaving a draft in your Weaving Companion and click Weave Complete to save a note card here.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {completedProjects.map((project) => (
                <CompletedProjectCard
                  key={project.id}
                  project={project}
                  onDelete={(item) => deleteCompletedMutation.mutate(item.id)}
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
