import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { normalizeCellDisplayMode } from '@/lib/projectMath';
import { completedProjectsApi, DraftLimitError, MAX_DRAFTS, weavingDraftsApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowRight, BookOpen, CheckCircle2, Heart, Plus, Upload } from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import DraftCard from '@/components/library/DraftCard';
import CompletedProjectCard from '@/components/library/CompletedProjectCard';
import LoomSettingsSection from '@/components/library/LoomSettingsSection';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';
import ManilaFolderTab from '@/components/ui/ManilaFolderTab';

const INITIAL_DRAFTS_BATCH = 9;
const INITIAL_COMPLETED_BATCH = 6;

function DraftsSkeletonGrid({ count = 3 }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-52 animate-pulse rounded-xl border border-border/60 bg-muted/40 p-3"
        />
      ))}
    </div>
  );
}

export default function Library() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const wifInputRef = useRef(null);
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoadUserData = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const [showAllDrafts, setShowAllDrafts] = useState(false);
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [mountBelowFold, setMountBelowFold] = useState(false);

  // Paint above-the-fold heading & initial drafts first before mounting lower sections
  useEffect(() => {
    let cancelled = false;
    const rafId =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(() => {
            if (!cancelled) setMountBelowFold(true);
          })
        : setTimeout(() => {
            if (!cancelled) setMountBelowFold(true);
          }, 0);

    return () => {
      cancelled = true;
      if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      } else {
        clearTimeout(rafId);
      }
    };
  }, []);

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
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const {
    data: completedProjects = [],
    isLoading: loadingCompleted,
  } = useQuery({
    queryKey: ['completed-projects', user?.id],
    queryFn: () => completedProjectsApi.list(),
    enabled: canLoadUserData && mountBelowFold,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => weavingDraftsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drafts', user?.id] });
      toast.success('Draft deleted');
    },
    onError: (err) => toast.error('Could not delete draft: ' + (err?.message || 'Unknown error')),
  });

  const cloneValue = (val) => (val == null ? val : JSON.parse(JSON.stringify(val)));

  const buildDuplicateDraftPayload = (source) => {
    const baseTitle = String(source?.title || 'Untitled Draft').trim() || 'Untitled Draft';
    return {
      title: `${baseTitle} (Copy)`,
      shafts: source.shafts || 4,
      treadles: source.treadles || 6,
      warp_ends: source.warp_ends || 24,
      weft_picks: source.weft_picks || 24,
      threading: cloneValue(source.threading || []),
      tie_up: cloneValue(source.tie_up || []),
      countermarch_tie_up: cloneValue(source.countermarch_tie_up || []),
      treadling: cloneValue(source.treadling || []),
      warp_colors: cloneValue(source.warp_colors || []),
      weft_colors: cloneValue(source.weft_colors || []),
      color_palette: cloneValue(source.color_palette || []),
      notes: source.notes || '',
      epi: source.epi || '',
      ppi: source.ppi || '',
      reed_dpi: source.reed_dpi || '',
      reed_length: source.reed_length ?? null,
      double_width: Boolean(source.double_width),
      fold_side: source.fold_side === 'right' ? 'right' : 'left',
      cell_display_mode: normalizeCellDisplayMode(source.cell_display_mode),
      planned_width: source.planned_width || '',
      planned_length: source.planned_length || '',
      fringe: source.fringe ?? null,
      outer_fringe_start: source.outer_fringe_start ?? '',
      outer_fringe_end: source.outer_fringe_end ?? '',
      multi_project_enabled: Boolean(source.multi_project_enabled),
      divider_mode: 'fixed',
      divider_length: source.divider_length ?? '',
      warp_projects: cloneValue(source.warp_projects || []),
      sett_config: cloneValue(source.sett_config || null),
      loom_waste: source.loom_waste || '',
      take_up: source.take_up || '',
      threading_repeats: source.threading_repeats || '',
      threading_repeat_mode: source.threading_repeat_mode || 'auto',
      custom_threading_repeat: source.custom_threading_repeat || '',
      non_repeated_warp_ends: source.non_repeated_warp_ends ?? '',
      treadling_repeats: source.treadling_repeats || '',
      treadling_repeat_mode: source.treadling_repeat_mode || 'auto',
      units: source.units || 'in',
      take_up_mode: source.take_up_mode || 'percent',
      yarn_details: cloneValue(source.yarn_details || []),
      threading_brackets: cloneValue(source.threading_brackets || []),
      treadling_brackets: cloneValue(source.treadling_brackets || []),
      treadle_layers: cloneValue(source.treadle_layers || []),
      sinking_shaft: Boolean(source.sinking_shaft),
      countermarch: Boolean(source.countermarch),
      multiple_treadles: Boolean(source.multiple_treadles) && !Boolean(source.countermarch),
    };
  };

  const duplicateMutation = useMutation({
    mutationFn: (source) => weavingDraftsApi.create(buildDuplicateDraftPayload(source)),
    onSuccess: (copiedDraft) => {
      queryClient.invalidateQueries({ queryKey: ['drafts', user?.id] });
      toast.success(`Created "${copiedDraft?.title || 'Draft Copy'}"`);
      navigate('/editor', { state: { draft: copiedDraft } });
    },
    onError: (err) => {
      if (err instanceof DraftLimitError || err?.code === 'DRAFT_LIMIT_REACHED' || err?.code === 'FREE_DRAFT_LIMIT') {
        toast.error(err?.message || `You can save up to ${MAX_DRAFTS} drafts. Delete a saved draft first.`);
        return;
      }
      toast.error('Could not duplicate draft: ' + (err?.message || 'Unknown error'));
    },
  });

  const deleteCompletedMutation = useMutation({
    mutationFn: (id) => completedProjectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['completed-projects'] });
      toast.success('Completed project removed');
    },
    onError: (err) => toast.error('Could not remove completed project: ' + (err?.message || 'Unknown error')),
  });

  const handleOpenDraft = useCallback(
    (draft) => {
      navigate('/editor', { state: { draft } });
    },
    [navigate]
  );

  const handleDuplicateDraft = useCallback(
    (item) => {
      duplicateMutation.mutate(item);
    },
    [duplicateMutation]
  );

  const handleDeleteDraft = useCallback(
    (item) => {
      deleteMutation.mutate(item.id);
    },
    [deleteMutation]
  );

  const handleDeleteCompleted = useCallback(
    (item) => {
      deleteCompletedMutation.mutate(item.id);
    },
    [deleteCompletedMutation]
  );

  const handleUseLoom = useCallback(
    (loomSetting) => {
      navigate('/editor', { state: { loomSetting } });
    },
    [navigate]
  );

  const handleUploadWif = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { draftFromText } = await import('@/lib/draftFile');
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
  const visibleDrafts = useMemo(
    () => (showAllDrafts ? drafts : drafts.slice(0, INITIAL_DRAFTS_BATCH)),
    [drafts, showAllDrafts]
  );
  const visibleCompletedProjects = useMemo(
    () =>
      showAllCompleted
        ? completedProjects
        : completedProjects.slice(0, INITIAL_COMPLETED_BATCH),
    [completedProjects, showAllCompleted]
  );

  const draftsById = useMemo(() => {
    const map = new Map();
    for (const d of drafts) {
      map.set(d.id, d);
    }
    return map;
  }, [drafts]);

  return (
    <div className="flex-1 bg-background">
      <input
        ref={wifInputRef}
        type="file"
        accept=".wif,.json,text/plain,application/json"
        className="hidden"
        onChange={handleUploadWif}
      />

      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
        <div className="flex flex-wrap items-center gap-5">
          <Link
            to="/"
            className="font-heading text-base tracking-tight text-foreground whitespace-nowrap shrink-0 hover:text-primary transition-colors"
          >
            Project Fibre: Weave
          </Link>
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4">
            <Link
              to="/about"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              About
            </Link>
            <Link
              to="/contact"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Contact
            </Link>
            <Link
              to="/privacy"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Privacy Policy
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full font-body font-semibold gap-1.5 border-primary/40 bg-card/90 text-foreground hover:bg-card whitespace-nowrap shrink-0"
          >
            <a href="https://ko-fi.com/projectfibre" target="_blank" rel="noopener noreferrer">
              <Heart className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
              Giving Fibre
            </a>
          </Button>
          <Button asChild size="sm" className="rounded-full font-body font-medium gap-1.5 whitespace-nowrap shrink-0">
            <Link to="/editor" state={{ newDraft: true }}>
              New Draft <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <ProfileMenu />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-16 space-y-6">
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5 pt-2">
          <div className="min-w-0 space-y-1">
            <h1 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
              Your weaving library
            </h1>
            <p className="font-body text-sm text-muted-foreground tabular-nums">
              Saved drafts, companions, completed projects, loom settings, and yarn stash · {drafts.length} of {MAX_DRAFTS} drafts saved
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => wifInputRef.current?.click()}
              className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10"
            >
              <Upload className="h-3.5 w-3.5" /> upload from .wif
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10"
            >
              <Link to="/stash">
                <YarnBallIcon className="h-3.5 w-3.5" /> Yarn stash
              </Link>
            </Button>
            <HelpDialog defaultTab="library" />
          </div>
        </section>

        {atDraftLimit && (
          <div className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-foreground">
            You have reached the <strong>{MAX_DRAFTS}-draft limit</strong>. You can still edit existing drafts or export PNG / .wif files, or delete a saved draft to make room for a new one.
          </div>
        )}

        <section className="manila-folder manila-folder-titled rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
          <ManilaFolderTab>Saved drafts</ManilaFolderTab>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Open a draft in the editor, upload a .wif file, or launch a warping or weaving companion.
            </p>
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <HelpDialog defaultTab="companions" label="Companions help" />
              <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10">
                <Link to="/editor" state={{ newDraft: true }}>
                  <Plus className="h-3.5 w-3.5" /> New Draft
                </Link>
              </Button>
            </div>
          </div>

          {isLoading || !canLoadUserData ? (
            <DraftsSkeletonGrid count={3} />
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
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleDrafts.map((draft) => (
                  <DraftCard
                    key={draft.id}
                    draft={draft}
                    onOpen={handleOpenDraft}
                    onDuplicate={handleDuplicateDraft}
                    duplicating={duplicateMutation.isPending && duplicateMutation.variables?.id === draft.id}
                    onDelete={handleDeleteDraft}
                  />
                ))}
              </div>
              {drafts.length > INITIAL_DRAFTS_BATCH && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllDrafts((prev) => !prev)}
                    className="rounded-full border-primary/30 text-primary hover:bg-primary/10"
                  >
                    {showAllDrafts
                      ? `Show recent ${INITIAL_DRAFTS_BATCH} drafts`
                      : `Show all ${drafts.length} saved drafts (${drafts.length - INITIAL_DRAFTS_BATCH} more)`}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>

        <section
          className="manila-folder manila-folder-titled rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6 [content-visibility:auto] [contain-intrinsic-size:auto_280px]"
        >
          <ManilaFolderTab>Completed projects</ManilaFolderTab>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Finished weaves with wet-finishing note cards, shrinkage, total take-up, and yarn stash deductions.
            </p>
          </div>

          {!mountBelowFold || loadingCompleted || !canLoadUserData ? (
            <DraftsSkeletonGrid count={3} />
          ) : completedProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-6 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-primary/50" />
              <p className="font-heading text-base text-foreground">No completed projects yet</p>
              <p className="text-xs text-muted-foreground">
                Finish weaving a draft in your Weaving Companion and click Weave Complete to save a note card here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleCompletedProjects.map((project) => (
                  <CompletedProjectCard
                    key={project.id}
                    project={project}
                    draft={draftsById.get(project.draft_id) || null}
                    onDelete={handleDeleteCompleted}
                  />
                ))}
              </div>
              {completedProjects.length > INITIAL_COMPLETED_BATCH && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllCompleted((prev) => !prev)}
                    className="rounded-full border-primary/30 text-primary hover:bg-primary/10"
                  >
                    {showAllCompleted
                      ? `Show recent ${INITIAL_COMPLETED_BATCH} projects`
                      : `Show all ${completedProjects.length} completed projects (${completedProjects.length - INITIAL_COMPLETED_BATCH} more)`}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="[content-visibility:auto] [contain-intrinsic-size:auto_240px]">
          {mountBelowFold && <LoomSettingsSection onUse={handleUseLoom} />}
        </div>
      </main>
    </div>
  );
}
