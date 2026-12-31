import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { draftRevisionsApi, DraftLimitError, MAX_DRAFTS, weavingDraftsApi, yarnStashApi } from '@/lib/supabaseDb';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { toast } from 'sonner';
import useUndoRedo from '@/lib/useUndoRedo';
import useCopyPaste from '@/lib/useCopyPaste';
import DraftToolbar from '@/components/weaving/DraftToolbar';
import DraftLayout from '@/components/weaving/DraftLayout';
import pasteDraftPattern from '@/lib/pasteDraftPattern';
import { draftFromText } from '@/lib/draftFile';
import { exportDraftPng } from '@/lib/exportDraftPng';
import { normalizeTreadleLayers } from '@/lib/drawdown';
import EditorToolsBar from '@/components/weaving/EditorToolsBar';
import { ombreColors, marledColors, parseYarnEffect, normalizeYarnColor } from '@/lib/yarnEffects';
import ProjectNotesPanel from '@/components/weaving/ProjectNotesPanel';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Button } from '@/components/ui/button';
import { RotateCw, RotateCcw, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { buildDemoDraft } from '@/lib/demoDraft';
import { useTryDraft } from '@/lib/TryDraftContext';
import RepeatDialog from '@/components/weaving/RepeatDialog';
import MirrorDraftDialog from '@/components/weaving/MirrorDraftDialog';
import TartanSettModal from '@/components/weaving/TartanSettModal';
import {
  DEFAULT_DEMO_SETT_PRESETS,
  applySettToDraft,
  loadSavedSettPresets,
  normalizeSettConfig,
  normalizeSettPreset,
  saveSettPresets,
} from '@/lib/tartanSett';
import { previewTurnedDimensions, turnDraftState } from '@/lib/turnDraft';
import { mirrorDraftParts } from '@/lib/mirrorDraft';
import { resizeDraftState, resizeWarpCount } from '@/lib/resizeDraft';
import {
  computeMultiProjectPlan,
  lengthNeeded,
  migrateLegacyProjectNotes,
  normalizeCellDisplayMode,
  normalizeWarpProjects,
  treadlingRepeatPlan,
} from '@/lib/projectMath';
import { createBracketId, threadingRepeatPlan } from '@/lib/threadingRepeats';
import NewDraftModal from '@/components/weaving/NewDraftModal';
import ExportPngDialog from '@/components/weaving/ExportPngDialog';
import ManilaFolderTab from '@/components/ui/ManilaFolderTab';
import { usePublishDiagnostics } from '@/lib/DiagnosticContext';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';

const DEFAULT_WARP_COLOR = '#2d1f3d';
const DEFAULT_WEFT_COLOR = '#e8b4c8';

const EMPTY_PROJECT_NOTES = {
  epi: '',
  ppi: '',
  reed_dpi: '',
  reed_length: '',
  double_width: false,
  fold_side: 'left',
  planned_width: '',
  planned_length: '',
  fringe: '',
  loom_waste: '',
  take_up: '',
  threading_repeats: '',
  threading_repeat_mode: 'auto',
  custom_threading_repeat: '',
  non_repeated_warp_ends: '',
  treadling_repeats: '',
  treadling_repeat_mode: 'auto',
  units: 'in',
  take_up_mode: 'percent',
  multi_project_enabled: false,
  outer_fringe_start: '',
  outer_fringe_end: '',
  divider_mode: 'fixed',
  divider_length: '',
  warp_projects: [],
  sett_config: null,
  cell_display_mode: 'box',
  yarn_details: [],
};

function moveArrayItem(list, fromIndex, toIndex) {
  const next = list.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function projectNotesFromDraft(d) {
  const migrated = migrateLegacyProjectNotes(d || {});
  return {
    epi: migrated.epi || '',
    ppi: migrated.ppi || '',
    reed_dpi: migrated.reed_dpi || '',
    reed_length: migrated.reed_length != null ? String(migrated.reed_length) : '',
    double_width: Boolean(migrated.double_width),
    fold_side: migrated.fold_side === 'right' ? 'right' : 'left',
    planned_width: migrated.planned_width || '',
    planned_length: migrated.planned_length || '',
    fringe: '',
    loom_waste: migrated.loom_waste || '',
    take_up: migrated.take_up || '',
    threading_repeats: migrated.threading_repeats || '',
    threading_repeat_mode: migrated.threading_repeat_mode || 'auto',
    custom_threading_repeat: migrated.custom_threading_repeat || '',
    non_repeated_warp_ends: migrated.non_repeated_warp_ends != null ? String(migrated.non_repeated_warp_ends) : '',
    treadling_repeats: migrated.treadling_repeats || '',
    treadling_repeat_mode: migrated.treadling_repeat_mode || 'auto',
    units: migrated.units || 'in',
    take_up_mode: migrated.take_up_mode || 'percent',
    multi_project_enabled: Boolean(migrated.multi_project_enabled),
    outer_fringe_start: migrated.outer_fringe_start != null ? String(migrated.outer_fringe_start) : '',
    outer_fringe_end: migrated.outer_fringe_end != null ? String(migrated.outer_fringe_end) : '',
    divider_mode: 'fixed',
    divider_length: migrated.divider_length != null ? String(migrated.divider_length) : '',
    warp_projects: normalizeWarpProjects(migrated.warp_projects),
    sett_config: migrated.sett_config && typeof migrated.sett_config === 'object' ? normalizeSettConfig(migrated.sett_config) : null,
    cell_display_mode: normalizeCellDisplayMode(migrated.cell_display_mode),
    yarn_details: migrated.yarn_details || [],
  };
}
const ZOOM_LEVELS = [0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.25, 1.5, 1.75, 2];

function createEmptyGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

function createColorArray(count, color) {
  return Array(count).fill(color);
}

// The threading is drawn right to left, so selecting and pasting work on a mirrored copy of warp ends.
function mirrorThreading(grid, ends, shafts) {
  return Array.from({ length: ends }, (_, col) => {
    const sourceRow = grid?.[ends - 1 - col] || [];
    const rowLength = shafts ?? sourceRow.length;
    return Array.from({ length: rowLength }, (_, shaft) => !!sourceRow[shaft]);
  });
}

// A countermarch cell holds 0 (blank), 1 (lifted) or 2 (sunk).
function createEmptyNumberGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

// Point draw sequence across n positions: e.g. n=4 → 0,1,2,3,2,1 (period 6)
function pointSequence(total) {
  if (total <= 1) return [0];
  const seq = [];
  for (let i = 0; i < total; i++) seq.push(i);
  for (let i = total - 2; i >= 1; i--) seq.push(i);
  return seq;
}

function buildInitialState(shafts = 4, treadles = 6, warpEnds = 24, weftPicks = 24, doubleWidth = false) {
  return {
    shafts,
    treadles,
    warpEnds,
    weftPicks,
    doubleWidth: Boolean(doubleWidth),
    threading: createEmptyGrid(warpEnds, shafts),
    tieUp: createEmptyGrid(treadles, shafts),
    tieUpStates: createEmptyNumberGrid(treadles, shafts),
    treadling: createEmptyGrid(weftPicks, treadles),
    treadleLayers: Array(treadles).fill('T'),
    warpColors: createColorArray(warpEnds, DEFAULT_WARP_COLOR),
    weftColors: createColorArray(weftPicks, DEFAULT_WEFT_COLOR),
    threadingBrackets: [],
    treadlingBrackets: [],
  };
}

export default function DraftEditor({ demoMode = false }) {
  const tryDraft = useTryDraft();
  const [initialDemo] = useState(() => (demoMode ? tryDraft.snapshot : null));
  const {
    state: draft,
    pushState,
    replaceState,
    commitHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    setState: setDraft,
  } = useUndoRedo(
    initialDemo
      ? {
          ...initialDemo.state,
          doubleWidth: Boolean(
            initialDemo.projectNotes?.double_width ?? initialDemo.state?.doubleWidth
          ),
        }
      : buildInitialState()
  );
  const [title, setTitle] = useState(initialDemo ? initialDemo.title : 'Untitled Draft');
  const [notes, setNotes] = useState(initialDemo ? initialDemo.notes : '');
  const [projectNotes, setProjectNotes] = useState(
    initialDemo ? initialDemo.projectNotes : EMPTY_PROJECT_NOTES
  );
  const [sinkingShaft, setSinkingShaft] = useState(Boolean(initialDemo?.sinkingShaft));
  const [countermarch, setCountermarch] = useState(Boolean(initialDemo?.countermarch));
  const [multipleTreadles, setMultipleTreadles] = useState(Boolean(initialDemo?.multipleTreadles));
  const [demoResetKey, setDemoResetKey] = useState(0);
  const [activeWarpColor, setActiveWarpColor] = useState(
    initialDemo?.activeWarpColor || initialDemo?.state?.warpColors?.[0] || DEFAULT_WARP_COLOR
  );
  const [activeWeftColor, setActiveWeftColor] = useState(
    initialDemo?.activeWeftColor || initialDemo?.state?.weftColors?.[0] || DEFAULT_WEFT_COLOR
  );
  // A picked palette replaces the swatches shown inside the colour pickers
  const [activePalette, setActivePalette] = useState(null);
  const [eraserMode, setEraserMode] = useState(false);
  const [yarnBrush, setYarnBrush] = useState(null); // { target, mode, colorA, colorB }
  const [toolbarDock, setToolbarDock] = useState(() => {
    if (demoMode || typeof window === 'undefined') return 'top';
    try {
      const saved = window.localStorage.getItem('pfw:editorToolbarDock');
      return saved === 'left' || saved === 'right' ? saved : 'top';
    } catch {
      return 'top';
    }
  });
  const [toolbarPinned, setToolbarPinned] = useState(() => {
    if (demoMode || typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('pfw:editorToolbarPinned') === 'true';
    } catch {
      return false;
    }
  });
  const [zoom, setZoom] = useState(1);
  const cp = useCopyPaste();
  const [draftId, setDraftId] = useState(null);

  const handleDockChange = useCallback(
    (nextDock) => {
      const safeDock = nextDock === 'left' || nextDock === 'right' ? nextDock : 'top';
      setToolbarDock(safeDock);
      if (!demoMode && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('pfw:editorToolbarDock', safeDock);
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    [demoMode]
  );

  const handlePinnedChange = useCallback(
    (nextPinned) => {
      const boolVal = Boolean(nextPinned);
      setToolbarPinned(boolVal);
      if (!demoMode && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('pfw:editorToolbarPinned', String(boolVal));
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    [demoMode]
  );

  usePublishDiagnostics({
    viewLabel: demoMode ? 'Draft Editor (Try It Out)' : 'Draft Editor',
    shafts: draft.shafts,
    treadles: draft.treadles,
    warpEnds: draft.warpEnds,
    weftPicks: draft.weftPicks,
    doubleWidth: Boolean(projectNotes.double_width),
    demoMode,
  });
  const [newDraftOpen, setNewDraftOpen] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [turnDraftOpen, setTurnDraftOpen] = useState(false);
  const [mirrorDraftOpen, setMirrorDraftOpen] = useState(false);
  const [settModalOpen, setSettModalOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [settPresets, setSettPresets] = useState(() =>
    demoMode
      ? DEFAULT_DEMO_SETT_PRESETS.map((p) => normalizeSettPreset(p)).filter(Boolean)
      : loadSavedSettPresets()
  );
  const [limitMessage, setLimitMessage] = useState('');
  const [draftNatSize, setDraftNatSize] = useState({ w: 0, h: 0 });
  const draftRef = useRef(null);
  const prevZoomRef = useRef(1);
  const strokeDirtyRef = useRef(false);
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoadStash = !demoMode && authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);
  const { data: stashItems = [] } = useQuery({
    queryKey: ['yarn-stash', user?.id],
    queryFn: () => yarnStashApi.list(),
    enabled: canLoadStash,
  });
  // Saved drafts and .wif imports hold the editor on a loading screen until laid out
  const [loadingDraft, setLoadingDraft] = useState(
    demoMode
      ? null
      : location.state?.draft
        ? location.state.draft.title || 'Untitled Draft'
        : location.state?.loadingLabel || (location.state?.importedDraft ? location.state.importedDraft.title || 'Imported Draft' : null)
  );

  // Pinch-to-zoom
  const lastPinchDist = useRef(null);
  const scrollRef = useRef(null);

  const stepZoom = useCallback((prev, direction) => {
    const safePrev = Number.isFinite(prev) ? prev : 1;
    let idx = ZOOM_LEVELS.indexOf(safePrev);
    if (idx < 0) {
      idx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < ZOOM_LEVELS.length; i += 1) {
        const d = Math.abs(ZOOM_LEVELS[i] - safePrev);
        if (d < bestDist) {
          bestDist = d;
          idx = i;
        }
      }
    }
    const nextIdx = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, idx + direction));
    return ZOOM_LEVELS[nextIdx];
  }, []);

  // Measure the unscaled natural draft size so the scroll wrapper matches zoomed visual bounds.
  useEffect(() => {
    const el = draftRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let rafId = 0;
    const updateSize = () => {
      rafId = 0;
      const node = draftRef.current;
      if (!node) return;
      const w = Math.ceil(node.offsetWidth || 0);
      const h = Math.ceil(node.offsetHeight || 0);
      if (w <= 0 || h <= 0) return;
      setDraftNatSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateSize);
    };
    updateSize();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [loadingDraft, draft.warpEnds, draft.weftPicks, draft.shafts, draft.treadles]);

  // Keep scroll offset proportionally anchored when zooming so zooming out never strands the draft off-screen.
  useEffect(() => {
    const safeZoom = Number.isFinite(zoom) ? Math.min(2, Math.max(0.25, zoom)) : 1;
    const prevZoom = prevZoomRef.current;
    prevZoomRef.current = safeZoom;
    if (prevZoom <= 0 || safeZoom === prevZoom) return;
    const scroller = scrollRef.current;
    if (!scroller) return;
    const ratio = safeZoom / prevZoom;
    const maxScrollX = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const maxScrollY = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    scroller.scrollLeft = Math.min(maxScrollX, Math.max(0, scroller.scrollLeft * ratio));
    scroller.scrollTop = Math.min(maxScrollY, Math.max(0, scroller.scrollTop * ratio));
  }, [zoom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onTouchMove = (e) => {
      if (e.touches.length !== 2) return;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (lastPinchDist.current !== null) {
        const delta = dist - lastPinchDist.current;
        if (Math.abs(delta) > 2) {
          setZoom((prev) => stepZoom(prev, delta > 0 ? 1 : -1));
        }
      }
      lastPinchDist.current = dist;
    };
    const onTouchEnd = () => { lastPinchDist.current = null; };
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
    // The grid container only exists once the loading screen is gone
  }, [loadingDraft, stepZoom]);

  const safeZoom = Number.isFinite(zoom) ? Math.min(2, Math.max(0.25, zoom)) : 1;
  const zoomIn = () => setZoom((prev) => stepZoom(prev, 1));
  const zoomOut = () => setZoom((prev) => stepZoom(prev, -1));

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const saved = draftId
        ? await weavingDraftsApi.update(draftId, data)
        : await weavingDraftsApi.create(data);
      // Snapshot every save into the draft's revision history (non-fatal if revision columns differ)
      try {
        await draftRevisionsApi.create({
          draft_id: saved.id,
          title: data.title,
          shafts: data.shafts,
          treadles: data.treadles,
          warp_ends: data.warp_ends,
          weft_picks: data.weft_picks,
          threading: data.threading,
          tie_up: data.tie_up,
          countermarch_tie_up: data.countermarch_tie_up,
          treadling: data.treadling,
          warp_colors: data.warp_colors,
          weft_colors: data.weft_colors,
          notes: data.notes,
          threading_brackets: data.threading_brackets,
          treadling_brackets: data.treadling_brackets,
          ...projectNotesFromDraft(data),
          sinking_shaft: data.sinking_shaft,
          countermarch: data.countermarch,
          multiple_treadles: data.multiple_treadles,
          treadle_layers: data.treadle_layers,
        });
      } catch {
        // Primary draft save succeeded; skip blocking on optional revision logging
      }
      return saved;
    },
    onSuccess: (result) => {
      setLimitMessage('');
      if (result?.id) {
        if (!draftId) setDraftId(result.id);
        queryClient.setQueryData(['draft', result.id], result);
        queryClient.invalidateQueries({ queryKey: ['draft', result.id] });
        queryClient.invalidateQueries({ queryKey: ['draft-revisions', result.id] });
      }
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
      toast.success('Draft saved! ✨');
    },
    onError: (err) => {
      if (err instanceof DraftLimitError || err?.code === 'DRAFT_LIMIT_REACHED' || err?.code === 'FREE_DRAFT_LIMIT') {
        const msg = err?.message || `You can save up to ${MAX_DRAFTS} drafts. Delete an existing draft to make room for a new one.`;
        setLimitMessage(msg);
        toast.error(msg, { duration: 6000 });
        return;
      }
      toast.error('Save failed: ' + (err?.message || 'Unknown error'));
    },
  });

  const handleSave = useCallback(() => {
    if (demoMode) {
      toast.info('Demo mode runs locally — sign in to save or export drafts.');
      return;
    }
    saveMutation.mutate({
      title,
      shafts: draft.shafts,
      treadles: draft.treadles,
      warp_ends: draft.warpEnds,
      weft_picks: draft.weftPicks,
      threading: draft.threading,
      tie_up: draft.tieUp,
      countermarch_tie_up: draft.tieUpStates,
      treadling: draft.treadling,
      warp_colors: draft.warpColors,
      weft_colors: draft.weftColors,
      color_palette: [...new Set([...draft.warpColors, ...draft.weftColors])],
      notes,
      ...projectNotes,
      threading_brackets: draft.threadingBrackets || [],
      treadling_brackets: draft.treadlingBrackets || [],
      treadle_layers: normalizeTreadleLayers(draft.treadleLayers, draft.treadles),
      sinking_shaft: sinkingShaft,
      countermarch,
      multiple_treadles: multipleTreadles,
    });
  }, [demoMode, title, draft, notes, projectNotes, draftId, sinkingShaft, countermarch, multipleTreadles]);

  useEffect(() => {
    if (!demoMode) return;
    tryDraft.updateSnapshot({
      title,
      notes,
      state: draft,
      projectNotes,
      sinkingShaft,
      countermarch,
      multipleTreadles,
      activeWarpColor,
      activeWeftColor,
    });
  }, [
    demoMode,
    tryDraft.updateSnapshot,
    title,
    notes,
    draft,
    projectNotes,
    sinkingShaft,
    countermarch,
    multipleTreadles,
    activeWarpColor,
    activeWeftColor,
  ]);

  const handleResetDemo = useCallback(() => {
    tryDraft.resetTryDraft();
    const fresh = buildDemoDraft();
    cp.cancel();
    setTitle(fresh.title);
    setNotes(fresh.notes);
    setProjectNotes(fresh.projectNotes);
    setSinkingShaft(false);
    setCountermarch(false);
    setMultipleTreadles(false);
    setActiveWarpColor(fresh.state.warpColors[0] || DEFAULT_WARP_COLOR);
    setActiveWeftColor(fresh.state.weftColors[0] || DEFAULT_WEFT_COLOR);
    setSettPresets(DEFAULT_DEMO_SETT_PRESETS.map((p) => normalizeSettPreset(p)).filter(Boolean));
    setSettModalOpen(false);
    setDemoResetKey((k) => k + 1);
    setDraft({
      ...fresh.state,
      doubleWidth: Boolean(fresh.projectNotes?.double_width),
    });
    toast.success('Demo sample reset');
  }, [cp, setDraft, tryDraft]);

  const persistSettPresets = useCallback(
    (nextList) => {
      if (demoMode) return;
      setSettPresets(nextList);
      saveSettPresets(nextList);
    },
    [demoMode]
  );

  const handleSaveSettPreset = useCallback(
    (payload) => {
      if (demoMode) {
        toast.info('Saving sett presets is disabled in Try It Out mode — sign in to save presets.');
        return '';
      }
      const normalized = normalizeSettPreset({
        ...payload,
        id: payload.id || `sp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: new Date().toISOString(),
      });
      if (!normalized) return '';
      const exists = settPresets.some((p) => p.id === normalized.id);
      const nextList = exists
        ? settPresets.map((p) => (p.id === normalized.id ? normalized : p))
        : [normalized, ...settPresets];
      persistSettPresets(nextList);
      toast.success(exists ? `Updated preset "${normalized.name}"` : `Saved preset "${normalized.name}"`);
      return normalized.id;
    },
    [demoMode, settPresets, persistSettPresets]
  );

  const handleRenameSettPreset = useCallback(
    (id, newName) => {
      if (demoMode) return;
      const trimmed = String(newName || '').trim();
      if (!id || !trimmed) return;
      const nextList = settPresets.map((p) =>
        p.id === id ? { ...p, name: trimmed, updatedAt: new Date().toISOString() } : p
      );
      persistSettPresets(nextList);
      toast.success(`Renamed preset to "${trimmed}"`);
    },
    [demoMode, settPresets, persistSettPresets]
  );

  const handleDeleteSettPreset = useCallback(
    (id) => {
      if (demoMode || !id) return;
      const target = settPresets.find((p) => p.id === id);
      const nextList = settPresets.filter((p) => p.id !== id);
      persistSettPresets(nextList);
      setProjectNotes((prev) => ({
        ...prev,
        sett_config:
          prev.sett_config?.activePresetId === id
            ? { ...prev.sett_config, activePresetId: '' }
            : prev.sett_config,
        warp_projects: (prev.warp_projects || []).map((proj) =>
          proj.sett_preset_id === id
            ? { ...proj, sett_preset_id: '', sett_source: proj.sett_source === 'preset' ? 'none' : proj.sett_source }
            : proj
        ),
      }));
      toast.success(target ? `Deleted preset "${target.name}"` : 'Preset deleted');
    },
    [demoMode, settPresets, persistSettPresets]
  );

  const handleApplySett = useCallback(
    ({
      warpSett,
      weftSett,
      warpMode,
      weftMode,
      mirrorWeft,
      targetAxis = 'both',
      activePresetId,
      applyMode,
      keepPattern = true,
    }) => {
      const { nextState, warpMeta, weftMeta, warpEndsChanged, weftPicksChanged, clearedPattern } = applySettToDraft(
        draft,
        {
          warpSett,
          weftSett,
          warpMode,
          weftMode,
          targetAxis,
          applyMode,
          keepPattern,
          fallbackWarpColor: activeWarpColor || DEFAULT_WARP_COLOR,
          fallbackWeftColor: activeWeftColor || DEFAULT_WEFT_COLOR,
        }
      );
      if (cp.mode !== null) cp.cancel();
      pushState(nextState);
      setProjectNotes((prev) => ({
        ...prev,
        sett_config: normalizeSettConfig({
          warpSett,
          weftSett,
          warpMode,
          weftMode,
          mirrorWeft,
          activePresetId,
        }),
      }));
      const notesList = [];
      if (targetAxis === 'warp') notesList.push('warp only');
      if (targetAxis === 'weft') notesList.push('weft only');
      if (warpEndsChanged) notesList.push(`warp ${draft.warpEnds}→${nextState.warpEnds} ends`);
      if (weftPicksChanged) notesList.push(`weft ${draft.weftPicks}→${nextState.weftPicks} picks`);
      if (warpMeta.truncatedCount > 0 && applyMode !== 'tile') {
        notesList.push(`${warpMeta.truncatedCount} warp trimmed`);
      }
      if (weftMeta.truncatedCount > 0 && applyMode !== 'tile') {
        notesList.push(`${weftMeta.truncatedCount} weft trimmed`);
      }
      if (clearedPattern) notesList.push('threading, tie-up & treadling cleared');
      toast.success(
        notesList.length > 0
          ? `Color sett applied (${notesList.join(', ')})`
          : 'Color sett applied to draft'
      );
    },
    [draft, activeWarpColor, activeWeftColor, cp, pushState]
  );

  // Fast native Canvas 2D export so Firefox on Linux Mint & iOS tablets stay responsive
  const handleOpenExportDialog = () => {
    if (demoMode) {
      toast.info('Exports are disabled in demo mode — sign in to export PNG or .wif files.');
      return;
    }
    setExportDialogOpen(true);
  };

  const handleDownload = async ({ exportMode = 'draft_and_notes', noteSections } = {}) => {
    if (demoMode) {
      toast.info('Exports are disabled in demo mode — sign in to export PNG or .wif files.');
      return;
    }
    setIsExportingPng(true);
    try {
      const blob = await exportDraftPng({
        draft,
        title,
        notes,
        projectNotes,
        stash: stashItems,
        sinkingShaft,
        countermarch,
        multipleTreadles,
        doubleWidth: Boolean(projectNotes.double_width),
        foldSide: projectNotes.fold_side === 'right' ? 'right' : 'left',
        threadingBrackets,
        treadlingBrackets: draft.treadlingBrackets || [],
        treadlingRepeatParts: treadlingParts,
        exportMode,
        noteSections,
      });
      const safeName = (title || 'draft').trim().replace(/[^\w-]+/g, '_') || 'draft';
      const filename = `${safeName}.png`;

      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: filename });
          setExportDialogOpen(false);
          toast.success('PNG exported');
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = filename;
      link.href = url;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setExportDialogOpen(false);
      toast.success('PNG exported');
    } catch {
      toast.error('Could not export PNG.');
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleSettingsChange = ({ shafts, treadles, warpEnds, weftPicks }) => {
    const onlyWarpChanged =
      shafts === draft.shafts &&
      treadles === draft.treadles &&
      weftPicks === draft.weftPicks;
    const newState = onlyWarpChanged
      ? resizeWarpCount(draft, warpEnds, { defaultWarpColor: DEFAULT_WARP_COLOR })
      : resizeDraftState(
          draft,
          { shafts, treadles, warpEnds, weftPicks },
          { defaultWarpColor: DEFAULT_WARP_COLOR, defaultWeftColor: DEFAULT_WEFT_COLOR }
        );
    if (cp.mode !== null) cp.cancel();
    pushState(newState);
  };

  const handleStrokeStart = useCallback(() => {
    strokeDirtyRef.current = false;
  }, []);

  const handleStrokeEnd = useCallback(() => {
    if (!strokeDirtyRef.current) return;
    strokeDirtyRef.current = false;
    commitHistory();
  }, [commitHistory]);

  const handleThreadingToggle = useCallback(
    (end, shaft, value, opts) => {
      const updater = (prev) => {
        const existingRow = prev.threading[end];
        if (!existingRow) return prev;
        const shouldSet = !eraserMode && Boolean(value);
        if (
          shouldSet &&
          existingRow[shaft] === true &&
          existingRow.every((v, idx) => (idx === shaft ? v : !v))
        ) {
          return prev;
        }
        if (!shouldSet && existingRow.every((v) => !v)) {
          return prev;
        }
        const nextThreading = prev.threading.slice();
        const newRow = Array(prev.shafts).fill(false);
        if (shouldSet) newRow[shaft] = true;
        nextThreading[end] = newRow;
        return { ...prev, threading: nextThreading };
      };
      if (opts?.batch) {
        strokeDirtyRef.current = true;
        replaceState(updater);
      } else {
        pushState(updater);
      }
    },
    [pushState, replaceState, eraserMode]
  );

  // In countermarch mode the value is 0/1/2; otherwise it stays a boolean.
  const handleTieUpToggle = useCallback(
    (treadle, shaft, value, opts) => {
      const lifted = value === true || value === 1;
      const state = typeof value === 'number' ? value : lifted ? 1 : 0;
      const updater = (prev) => {
        const nextTieUp = prev.tieUp.slice();
        const prevRow = prev.tieUp[treadle] || Array(prev.shafts).fill(false);
        const newRow = prevRow.slice();
        newRow[shaft] = lifted;
        nextTieUp[treadle] = newRow;

        const baseStates =
          prev.tieUpStates || createEmptyNumberGrid(prev.treadles, prev.shafts);
        const nextStates = baseStates.slice();
        const prevStateRow = baseStates[treadle] || Array(prev.shafts).fill(0);
        const newStateRow = prevStateRow.slice();
        newStateRow[shaft] = state;
        nextStates[treadle] = newStateRow;

        return { ...prev, tieUp: nextTieUp, tieUpStates: nextStates };
      };
      if (opts?.batch) {
        strokeDirtyRef.current = true;
        replaceState(updater);
      } else {
        pushState(updater);
      }
    },
    [pushState, replaceState]
  );

  const handleTreadlingToggle = useCallback(
    (pick, treadle, value, opts) => {
      const updater = (prev) => {
        const existingRow = prev.treadling[pick];
        if (!existingRow) return prev;
        if (multipleTreadles) {
          const nextVal = eraserMode ? false : Boolean(value);
          if (existingRow[treadle] === nextVal) return prev;
          const nextTreadling = prev.treadling.slice();
          const multiRow = existingRow.slice();
          multiRow[treadle] = nextVal;
          nextTreadling[pick] = multiRow;
          return { ...prev, treadling: nextTreadling };
        }
        const shouldSet = !eraserMode && Boolean(value);
        if (
          shouldSet &&
          existingRow[treadle] === true &&
          existingRow.every((v, idx) => (idx === treadle ? v : !v))
        ) {
          return prev;
        }
        if (!shouldSet && existingRow.every((v) => !v)) {
          return prev;
        }
        const nextTreadling = prev.treadling.slice();
        const newRow = Array(prev.treadles).fill(false);
        if (shouldSet) newRow[treadle] = true;
        nextTreadling[pick] = newRow;
        return { ...prev, treadling: nextTreadling };
      };
      if (opts?.batch) {
        strokeDirtyRef.current = true;
        replaceState(updater);
      } else {
        pushState(updater);
      }
    },
    [pushState, replaceState, eraserMode, multipleTreadles]
  );

  const handleToggleTreadleLayer = useCallback((treadle) => {
    pushState((prev) => {
      const count = prev.treadles || 0;
      if (treadle < 0 || treadle >= count) return prev;
      const nextLayers = normalizeTreadleLayers(prev.treadleLayers, count);
      nextLayers[treadle] = nextLayers[treadle] === 'B' ? 'T' : 'B';
      return { ...prev, treadleLayers: nextLayers };
    });
  }, [pushState]);

  const handleReorderTreadles = useCallback((fromIndex, toIndex) => {
    if (fromIndex === toIndex) return;
    if (cp.mode !== null) cp.cancel();
    pushState((prev) => {
      const count = prev.treadles || 0;
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= count || toIndex >= count) return prev;
      const normalizedTieUp = Array.from(
        { length: count },
        (_, t) => Array.from({ length: prev.shafts }, (_, s) => Boolean(prev.tieUp?.[t]?.[s]))
      );
      const normalizedStates = Array.from(
        { length: count },
        (_, t) => Array.from({ length: prev.shafts }, (_, s) => prev.tieUpStates?.[t]?.[s] || 0)
      );
      const normalizedLayers = normalizeTreadleLayers(prev.treadleLayers, count);
      const nextTreadling = (prev.treadling || []).map((row) =>
        moveArrayItem(
          Array.from({ length: count }, (_, t) => Boolean(row?.[t])),
          fromIndex,
          toIndex
        )
      );
      return {
        ...prev,
        tieUp: moveArrayItem(normalizedTieUp, fromIndex, toIndex),
        tieUpStates: moveArrayItem(normalizedStates, fromIndex, toIndex),
        treadleLayers: moveArrayItem(normalizedLayers, fromIndex, toIndex),
        treadling: nextTreadling,
      };
    });
  }, [cp, pushState]);

  const handleCellDisplayModeChange = useCallback((nextMode) => {
    const normalized = normalizeCellDisplayMode(nextMode);
    setProjectNotes((prev) =>
      normalizeCellDisplayMode(prev.cell_display_mode) === normalized
        ? prev
        : { ...prev, cell_display_mode: normalized }
    );
  }, []);

  const handleToggleDoubleWidth = useCallback(() => {
    const nextDw = !Boolean(projectNotes.double_width);
    setProjectNotes((prev) => ({ ...prev, double_width: nextDw }));
    pushState((prev) => ({ ...prev, doubleWidth: nextDw }));
  }, [projectNotes.double_width, pushState]);

  const handleUndo = useCallback(() => {
    const restored = undo();
    if (!restored) return;
    if (typeof restored.doubleWidth === 'boolean') {
      setProjectNotes((prev) =>
        Boolean(prev.double_width) === restored.doubleWidth
          ? prev
          : { ...prev, double_width: restored.doubleWidth }
      );
    }
  }, [undo]);

  const handleRedo = useCallback(() => {
    const restored = redo();
    if (!restored) return;
    if (typeof restored.doubleWidth === 'boolean') {
      setProjectNotes((prev) =>
        Boolean(prev.double_width) === restored.doubleWidth
          ? prev
          : { ...prev, double_width: restored.doubleWidth }
      );
    }
  }, [redo]);

  const handleChangeFoldSide = useCallback((side) => {
    setProjectNotes((prev) => ({ ...prev, fold_side: side === 'right' ? 'right' : 'left' }));
  }, []);

  const handleFillAll = (target, effectOverride = null) => {
    const key = target === 'warp' ? 'warpColors' : 'weftColors';
    const count = target === 'warp' ? draft.warpEnds : draft.weftPicks;
    const color = target === 'warp' ? activeWarpColor : activeWeftColor;
    const effect =
      effectOverride && effectOverride.mode && effectOverride.mode !== 'solid'
        ? effectOverride
        : parseYarnEffect(color);
    let nextColors;
    if (effect.mode === 'ombre') {
      const grad = ombreColors(effect.colorA, effect.colorB, count);
      nextColors = target === 'warp' ? [...grad].reverse() : grad;
    } else if (effect.mode === 'marled') {
      nextColors = marledColors(effect.colorA, effect.colorB, count);
    } else {
      nextColors = Array(count).fill(color);
    }
    pushState({ ...draft, [key]: nextColors });
  };

  const handleCopyColorsToBoth = (source) => {
    if (source === 'warp') {
      setActiveWeftColor(activeWarpColor);
      toast.success('Weft paint color matched to Warp');
    } else {
      setActiveWarpColor(activeWeftColor);
      toast.success('Warp paint color matched to Weft');
    }
  };

  const copyColorSequence = (sourceColors, targetCount, fallbackColor) => {
    if (!targetCount) return [];
    if (!sourceColors?.length) return Array(targetCount).fill(fallbackColor);
    return Array.from(
      { length: targetCount },
      (_, i) => sourceColors[i % sourceColors.length] || fallbackColor
    );
  };

  const handleCopyColorSequence = (source) => {
    if (source === 'warp') {
      const nextWeftColors = copyColorSequence(draft.warpColors, draft.weftPicks, DEFAULT_WEFT_COLOR);
      pushState({ ...draft, weftColors: nextWeftColors });
      toast.success('Copied all warp colors to weft');
    } else {
      const nextWarpColors = copyColorSequence(draft.weftColors, draft.warpEnds, DEFAULT_WARP_COLOR);
      pushState({ ...draft, warpColors: nextWarpColors });
      toast.success('Copied all weft colors to warp');
    }
  };

  // Paint the active color (solid, ombré, or marled) — or the armed brush — on the dragged span
  const handlePaintRange = (target, from, to) => {
    const key = target === 'warp' ? 'warpColors' : 'weftColors';
    const count = to - from + 1;
    const usesYarn = yarnBrush && yarnBrush.target === target;
    let generated;
    if (usesYarn) {
      generated = yarnBrush.mode === 'ombre'
        ? ombreColors(yarnBrush.colorA, yarnBrush.colorB, count)
        : marledColors(yarnBrush.colorA, yarnBrush.colorB, count);
    } else {
      const active = target === 'warp' ? activeWarpColor : activeWeftColor;
      const effect = parseYarnEffect(active);
      if (effect.mode === 'ombre') {
        generated = ombreColors(effect.colorA, effect.colorB, count);
      } else if (effect.mode === 'marled') {
        generated = marledColors(effect.colorA, effect.colorB, count);
      } else {
        generated = Array(count).fill(active);
      }
    }
    // The warp is drawn right to left, so its gradient is laid out in the same direction.
    const ordered = target === 'warp' ? [...generated].reverse() : generated;
    const next = draft[key].map((c, i) => (i >= from && i <= to ? ordered[i - from] : c));
    pushState({ ...draft, [key]: next });
  };

  // Copy: called after selection is made — copying arms pasting itself
  const handleCopyThreading = () => {
    // Copied from the mirrored view so the pattern and warp colors keep their place on screen.
    const ends = draft.warpEnds;
    const mirroredWarpColors = Array.from(
      { length: ends },
      (_, col) => draft.warpColors?.[ends - 1 - col] || DEFAULT_WARP_COLOR
    );
    cp.copySelection(mirrorThreading(draft.threading, ends, draft.shafts), 'threading', mirroredWarpColors);
    toast.success('Copied threading & warp colors — tap the starting warp end to paste left');
  };
  const handleCopyTreadling = () => {
    const picks = draft.weftPicks;
    const weftColors = Array.from(
      { length: picks },
      (_, pick) => draft.weftColors?.[pick] || DEFAULT_WEFT_COLOR
    );
    cp.copySelection(draft.treadling, 'treadling', weftColors);
    toast.success('Copied treadling & weft colors — tap the starting weft pick to paste down');
  };
  const handleCopyTieUp = () => {
    cp.copySelection(draft.tieUp, 'tieup');
    toast.success('Copied — tap the starting treadle to paste right');
  };

  const handleCopyWarpColors = () => {
    const ends = draft.warpEnds;
    const mirroredWarpColors = Array.from(
      { length: ends },
      (_, col) => draft.warpColors?.[ends - 1 - col] || DEFAULT_WARP_COLOR
    );
    cp.copySelection(null, 'warpColors', mirroredWarpColors);
    toast.success('Copied warp colors — tap a starting warp end or weft pick to paste');
  };

  const handleCopyWeftColors = () => {
    const picks = draft.weftPicks;
    const weftColors = Array.from(
      { length: picks },
      (_, pick) => draft.weftColors?.[pick] || DEFAULT_WEFT_COLOR
    );
    cp.copySelection(null, 'weftColors', weftColors);
    toast.success('Copied weft colors — tap a starting weft pick or warp end to paste');
  };

  const handleWarpColorsPaste = useCallback(
    (colIndex) => {
      const copiedColors = cp.clipboard?.colors;
      if (!Array.isArray(copiedColors) || !copiedColors.length) {
        toast.error('Copy warp or weft colors first.');
        return;
      }
      const ends = draft.warpEnds;
      const startEnd = ends - 1 - colIndex;
      if (!Number.isInteger(startEnd) || startEnd < 0 || startEnd >= ends) return;
      const nextWarpColors = Array.from(
        { length: ends },
        (_, e) => draft.warpColors?.[e] || DEFAULT_WARP_COLOR
      );
      let applied = 0;
      let clamped = false;
      for (let offset = 0; offset < copiedColors.length; offset++) {
        const targetEnd = startEnd + offset;
        if (targetEnd < 0 || targetEnd >= ends) {
          clamped = true;
          continue;
        }
        if (copiedColors[offset]) {
          nextWarpColors[targetEnd] = copiedColors[offset];
        }
        applied += 1;
      }
      pushState({ ...draft, warpColors: nextWarpColors });
      toast.success(
        clamped
          ? `Pasted ${applied} of ${copiedColors.length} colors (clipped at edge)`
          : `Pasted ${applied} ${applied === 1 ? 'color' : 'colors'}`,
        { duration: 1000 }
      );
    },
    [cp.clipboard, draft, pushState]
  );

  const handleWeftColorsPaste = useCallback(
    (pickIndex) => {
      const copiedColors = cp.clipboard?.colors;
      if (!Array.isArray(copiedColors) || !copiedColors.length) {
        toast.error('Copy warp or weft colors first.');
        return;
      }
      const picks = draft.weftPicks;
      if (!Number.isInteger(pickIndex) || pickIndex < 0 || pickIndex >= picks) return;
      const nextWeftColors = Array.from(
        { length: picks },
        (_, p) => draft.weftColors?.[p] || DEFAULT_WEFT_COLOR
      );
      let applied = 0;
      let clamped = false;
      for (let offset = 0; offset < copiedColors.length; offset++) {
        const targetPick = pickIndex + offset;
        if (targetPick < 0 || targetPick >= picks) {
          clamped = true;
          continue;
        }
        if (copiedColors[offset]) {
          nextWeftColors[targetPick] = copiedColors[offset];
        }
        applied += 1;
      }
      pushState({ ...draft, weftColors: nextWeftColors });
      toast.success(
        clamped
          ? `Pasted ${applied} of ${copiedColors.length} colors (clipped at edge)`
          : `Pasted ${applied} ${applied === 1 ? 'color' : 'colors'}`,
        { duration: 1000 }
      );
    },
    [cp.clipboard, draft, pushState]
  );

  // The tapped end/pick/treadle starts the sequence; copied assignments and colors stay unchanged.
  const handleThreadingPaste = useCallback((row, col) => {
    if (!cp.clipboard) return;
    const ends = draft.warpEnds;
    const mirroredWarpColors = Array.from(
      { length: ends },
      (_, c) => draft.warpColors?.[ends - 1 - c] || DEFAULT_WARP_COLOR
    );
    const result = pasteDraftPattern({
      grid: mirrorThreading(draft.threading, ends, draft.shafts),
      colors: mirroredWarpColors,
      clipboard: cp.clipboard,
      row,
      col,
      horizontal: true,
      direction: -1,
    });
    if (result.error) { toast.error(result.error); return; }
    const nextWarpColors = Array.from(
      { length: ends },
      (_, e) => result.colors?.[ends - 1 - e] || draft.warpColors?.[e] || DEFAULT_WARP_COLOR
    );
    pushState({
      ...draft,
      threading: mirrorThreading(result.grid, ends, draft.shafts),
      warpColors: nextWarpColors,
    });
    toast.success(result.clamped ? 'Pasted (clipped at grid edge)' : 'Pasted', { duration: 1000 });
  }, [cp.clipboard, draft, pushState]);

  const handleTreadlingPaste = useCallback((row, col) => {
    if (!cp.clipboard) return;
    const picks = draft.weftPicks;
    const weftColors = Array.from(
      { length: picks },
      (_, p) => draft.weftColors?.[p] || DEFAULT_WEFT_COLOR
    );
    // With the multiple-peddle toggle off, a paste keeps one treadle per pick.
    const clipboard = !multipleTreadles && cp.clipboard.source === 'treadling'
      ? {
        ...cp.clipboard,
        assignments: cp.clipboard.assignments.map((a) => (Array.isArray(a) ? a.slice(0, 1) : a)),
      }
      : cp.clipboard;
    const result = pasteDraftPattern({
      grid: draft.treadling,
      colors: weftColors,
      clipboard,
      row,
      col,
    });
    if (result.error) { toast.error(result.error); return; }
    pushState({
      ...draft,
      treadling: result.grid,
      weftColors: Array.isArray(result.colors) ? result.colors : weftColors,
    });
    toast.success(result.clamped ? 'Pasted (clipped at grid edge)' : 'Pasted', { duration: 800 });
  }, [cp.clipboard, draft, pushState, multipleTreadles]);

  // Tie-up reads left to right, so its treadles continue to the right of the tap.
  const handleTieUpPaste = useCallback((row, col) => {
    if (!cp.clipboard) return;
    const result = pasteDraftPattern({ grid: draft.tieUp, clipboard: cp.clipboard, row, col, horizontal: true });
    if (result.error) { toast.error(result.error); return; }
    pushState({ ...draft, tieUp: result.grid });
    toast.success('Pasted', { duration: 800 });
  }, [cp.clipboard, draft, pushState]);

  // The pickers follow the draft that was just loaded, so the color shown is the yarn in use.
  const syncActiveColors = (state) => {
    if (state.warpColors?.length) setActiveWarpColor(state.warpColors[0]);
    if (state.weftColors?.length) setActiveWeftColor(state.weftColors[0]);
  };

  const handleLoadDraft = (d) => {
    setLimitMessage('');
    setTitle(d.title || 'Untitled Draft');
    setNotes(d.notes || '');
    const nextNotes = projectNotesFromDraft(d);
    setProjectNotes(nextNotes);
    setSinkingShaft(!!d.sinking_shaft);
    setCountermarch(!!d.countermarch);
    setMultipleTreadles(!!d.multiple_treadles && !d.countermarch);
    setDraftId(d.id);
    const loaded = {
      shafts: d.shafts || 4,
      treadles: d.treadles || 6,
      warpEnds: d.warp_ends || 24,
      weftPicks: d.weft_picks || 24,
      doubleWidth: Boolean(nextNotes.double_width),
      threading: d.threading || createEmptyGrid(d.warp_ends || 24, d.shafts || 4),
      tieUp: d.tie_up || createEmptyGrid(d.treadles || 6, d.shafts || 4),
      tieUpStates: d.countermarch_tie_up || createEmptyNumberGrid(d.treadles || 6, d.shafts || 4),
      treadling: d.treadling || createEmptyGrid(d.weft_picks || 24, d.treadles || 6),
      treadleLayers: normalizeTreadleLayers(d.treadle_layers, d.treadles || 6),
      warpColors: d.warp_colors || createColorArray(d.warp_ends || 24, DEFAULT_WARP_COLOR),
      weftColors: d.weft_colors || createColorArray(d.weft_picks || 24, DEFAULT_WEFT_COLOR),
      threadingBrackets: d.threading_brackets || [],
      treadlingBrackets: d.treadling_brackets || [],
    };
    pushState(loaded);
    syncActiveColors(loaded);
  };

  const handleCreateDraft = ({ shafts, treadles, warpEnds, weftPicks, sinkingShaft, countermarch, multipleTreadles }) => {
    setLimitMessage('');
    setDraftId(null);
    setTitle('Untitled Draft');
    setNotes('');
    setProjectNotes(EMPTY_PROJECT_NOTES);
    setSinkingShaft(!!sinkingShaft);
    setCountermarch(!!countermarch);
    setMultipleTreadles(!!multipleTreadles && !countermarch);
    setActiveWarpColor(DEFAULT_WARP_COLOR);
    setActiveWeftColor(DEFAULT_WEFT_COLOR);
    setDraft(buildInitialState(shafts, treadles, warpEnds, weftPicks));
  };

  // Opening a .wif file shows the loading screen while reading and laying out the draft
  const handleOpenDraftFile = async (file) => {
    setLoadingDraft(file.name || 'Imported Draft');
    try {
      await new Promise((r) => setTimeout(r, 80));
      const parsed = draftFromText(await file.text(), file.name);
      handleImport(parsed);
      toast.success('Draft file opened! ✨');
    } catch {
      toast.error('Could not read that file.');
    } finally {
      setLoadingDraft(null);
    }
  };

  const handleImport = ({
    title: t,
    notes: n,
    state,
    sinkingShaft: importedSinking = false,
    countermarch: importedCountermarch = false,
    multipleTreadles: multi = false,
    doubleWidth: importedDw = false,
    foldSide: importedFold = 'left',
    projectNotes: importedProjectNotes = null,
  }) => {
    const nextCountermarch = Boolean(importedCountermarch);
    const nextSinking = nextCountermarch ? false : Boolean(importedSinking);
    const nextMulti = nextCountermarch ? false : Boolean(multi);
    const normalizedTieUpStates = Array.isArray(state?.tieUpStates)
      ? state.tieUpStates
      : (state?.tieUp || []).map((row) => row.map((v) => (v ? 1 : 0)));

    setLimitMessage('');
    setDraftId(null);
    setTitle(t || 'Imported Draft');
    setNotes(n || '');
    const nextDw = Boolean(importedDw ?? importedProjectNotes?.double_width);
    setProjectNotes({
      ...EMPTY_PROJECT_NOTES,
      ...(importedProjectNotes && typeof importedProjectNotes === 'object' ? importedProjectNotes : {}),
      double_width: nextDw,
      fold_side: (importedFold ?? importedProjectNotes?.fold_side) === 'right' ? 'right' : 'left',
      cell_display_mode: normalizeCellDisplayMode(importedProjectNotes?.cell_display_mode),
    });
    setSinkingShaft(nextSinking);
    setCountermarch(nextCountermarch);
    setMultipleTreadles(nextMulti);
    pushState({
      ...state,
      doubleWidth: nextDw,
      tieUpStates: normalizedTieUpStates,
      treadleLayers: normalizeTreadleLayers(state.treadleLayers, state.treadles),
      threadingBrackets: Array.isArray(state.threadingBrackets) ? state.threadingBrackets : [],
      treadlingBrackets: Array.isArray(state.treadlingBrackets) ? state.treadlingBrackets : [],
    });
    syncActiveColors(state);
  };

  const handleRestoreRevision = (rev) => {
    setTitle(rev.title || 'Untitled Draft');
    setNotes(rev.notes || '');
    const nextNotes = projectNotesFromDraft(rev);
    setProjectNotes(nextNotes);
    setSinkingShaft(!!rev.sinking_shaft);
    setCountermarch(!!rev.countermarch);
    setMultipleTreadles(!!rev.multiple_treadles && !rev.countermarch);
    const restored = {
      shafts: rev.shafts || 4,
      treadles: rev.treadles || 4,
      warpEnds: rev.warp_ends || 24,
      weftPicks: rev.weft_picks || 24,
      doubleWidth: Boolean(nextNotes.double_width),
      threading: rev.threading || createEmptyGrid(rev.warp_ends || 24, rev.shafts || 4),
      tieUp: rev.tie_up || createEmptyGrid(rev.treadles || 4, rev.shafts || 4),
      tieUpStates: rev.countermarch_tie_up || createEmptyNumberGrid(rev.treadles || 4, rev.shafts || 4),
      treadling: rev.treadling || createEmptyGrid(rev.weft_picks || 24, rev.treadles || 4),
      treadleLayers: normalizeTreadleLayers(rev.treadle_layers, rev.treadles || 4),
      warpColors: rev.warp_colors || createColorArray(rev.warp_ends || 24, DEFAULT_WARP_COLOR),
      weftColors: rev.weft_colors || createColorArray(rev.weft_picks || 24, DEFAULT_WEFT_COLOR),
      threadingBrackets: rev.threading_brackets || [],
      treadlingBrackets: rev.treadling_brackets || [],
    };
    pushState(restored);
    syncActiveColors(restored);
    toast.success('Revision restored ✨');
  };

  // A draft, imported .wif file, or loom setting opened from the library arrives with navigation.
  useEffect(() => {
    if (demoMode) return;
    const incomingDraft = location.state?.draft;
    const incomingLoom = location.state?.loomSetting;
    const incomingImport = location.state?.importedDraft;
    if (!incomingDraft && !incomingLoom && !incomingImport) return;
    if (incomingDraft) handleLoadDraft(incomingDraft);
    if (incomingImport) {
      handleImport(incomingImport);
      toast.success('Draft opened from .wif');
    }
    if (incomingImport || incomingDraft) {
      setTimeout(() => setLoadingDraft(null), 140);
    } else {
      setLoadingDraft(null);
    }
    if (incomingLoom) {
      handleSettingsChange({
        shafts: incomingLoom.shafts || 4,
        treadles: incomingLoom.treadles || 6,
        warpEnds: draft.warpEnds,
        weftPicks: draft.weftPicks,
      });
      setSinkingShaft(!!incomingLoom.sinking_shaft);
      setCountermarch(!!incomingLoom.countermarch);
      setMultipleTreadles(!!incomingLoom.multiple_treadles && !incomingLoom.countermarch);
      toast.success(`Loom setting "${incomingLoom.name}" applied`);
    }
    navigate('/editor', { replace: true });
  }, [demoMode, location.state]);

  // "Start weaving" from the landing page asks about the loom first, the same as New Draft.
  useEffect(() => {
    if (demoMode) return;
    if (!location.state?.newDraft) return;
    setNewDraftOpen(true);
    navigate('/editor', { replace: true });
  }, [demoMode, location.state]);

  // Defer Quick Draw one frame so the dropdown menu closes immediately with zero lag on large drafts.
  const runQuickDraw = useCallback(
    (builder) => {
      window.requestAnimationFrame(() => {
        pushState((prev) => builder(prev));
      });
    },
    [pushState]
  );

  const applyThreadingStraight = () => {
    runQuickDraw((prev) => {
      const threading = new Array(prev.warpEnds);
      for (let e = 0; e < prev.warpEnds; e += 1) {
        const row = Array(prev.shafts).fill(false);
        row[e % prev.shafts] = true;
        threading[e] = row;
      }
      return { ...prev, threading };
    });
  };

  const applyThreadingPoint = () => {
    runQuickDraw((prev) => {
      const seq = pointSequence(prev.shafts);
      const len = seq.length;
      const threading = new Array(prev.warpEnds);
      for (let e = 0; e < prev.warpEnds; e += 1) {
        const row = Array(prev.shafts).fill(false);
        row[seq[e % len]] = true;
        threading[e] = row;
      }
      return { ...prev, threading };
    });
  };

  const applyTreadlingStraight = () => {
    runQuickDraw((prev) => {
      const treadling = new Array(prev.weftPicks);
      for (let p = 0; p < prev.weftPicks; p += 1) {
        const row = Array(prev.treadles).fill(false);
        row[p % prev.treadles] = true;
        treadling[p] = row;
      }
      return { ...prev, treadling };
    });
  };

  const applyTreadlingPoint = () => {
    runQuickDraw((prev) => {
      const seq = pointSequence(prev.treadles);
      const len = seq.length;
      const treadling = new Array(prev.weftPicks);
      for (let p = 0; p < prev.weftPicks; p += 1) {
        const row = Array(prev.treadles).fill(false);
        row[seq[p % len]] = true;
        treadling[p] = row;
      }
      return { ...prev, treadling };
    });
  };

  // A selected run of ends or picks can be marked as a repeat, shown as [#x] on the draft.
  const repeatRange = (() => {
    if (!cp.selection) return null;
    const { r1, r2, c1, c2 } = cp.selection;
    if (cp.source === 'threading') {
      // Columns are shown right to left, so the selection maps back onto end numbers.
      return {
        axis: 'threading',
        start: draft.warpEnds - 1 - Math.max(c1, c2),
        end: draft.warpEnds - 1 - Math.min(c1, c2),
        label: 'Warp ends',
      };
    }
    if (cp.source === 'treadling') {
      return { axis: 'treadling', start: Math.min(r1, r2), end: Math.max(r1, r2), label: 'Weft picks' };
    }
    return null;
  })();

  const handleApplyRepeat = (count) => {
    const repeatCount = Math.round(Number(count));
    if (!repeatRange || !Number.isFinite(repeatCount) || repeatCount < 2) {
      toast.error('Enter a repeat count of 2 or more');
      return;
    }
    const start = Math.min(Number(repeatRange.start), Number(repeatRange.end));
    const end = Math.max(Number(repeatRange.start), Number(repeatRange.end));
    const key = repeatRange.axis === 'threading' ? 'threadingBrackets' : 'treadlingBrackets';
    const existing = draft[key] || [];
    const nextOrder =
      existing.reduce(
        (max, b, idx) => Math.max(max, Number.isFinite(Number(b.order)) ? Number(b.order) : idx),
        -1
      ) + 1;
    // Append a standalone bracket with a unique ID and immutable numeric bounds
    // so identical or overlapping ranges coexist without replacing earlier brackets.
    const nextBracket = {
      id: createBracketId(),
      start,
      end,
      count: repeatCount,
      order: nextOrder,
    };
    pushState({
      ...draft,
      [key]: [...existing, nextBracket],
    });
    setRepeatOpen(false);
    cp.exitPaste();
  };

  const handleRemoveBracket = (axis, index, bracket = null) => {
    if (bracket?.auto) return;
    const key = axis === 'threading' ? 'threadingBrackets' : 'treadlingBrackets';
    const list = draft[key] || [];
    const nextList = bracket?.id
      ? list.filter((b) => b.id !== bracket.id)
      : list.filter((_, i) => i !== index);
    pushState({ ...draft, [key]: nextList });
  };

  const turnedPreview = previewTurnedDimensions(draft);

  const handleConfirmTurnDraft = () => {
    const turned = turnDraftState(draft, { countermarch, sinkingShaft });
    cp.cancel();
    setTurnDraftOpen(false);
    pushState({
      ...turned,
      doubleWidth: Boolean(projectNotes.double_width),
    });
    syncActiveColors(turned);
    if (turnedPreview.exceedsMaxShafts) {
      toast.warning('Turned draft exceeded 16 shafts and was capped at 16 shafts.');
    } else {
      toast.success(`Draft turned (${turned.shafts} shafts · ${turned.treadles} treadles)`);
    }
  };

  const handleApplyMirror = (selection) => {
    const mirrored = mirrorDraftParts(draft, selection);
    if (cp.mode !== null) cp.cancel();
    pushState(mirrored);
    toast.success('Mirror applied');
  };

  const handleSelectPalette = (colors, name, id = null) => {
    const safeColors = Array.isArray(colors) ? colors : [];
    if (safeColors.length > 0) {
      setActiveWarpColor(safeColors[0]);
      if (safeColors.length > 1) setActiveWeftColor(safeColors[1]);
    }
    if (!id || id === '__default__' || name === 'Default colors') {
      setActivePalette(null);
      return;
    }
    setActivePalette({ id, name: name || 'Palette', colors: safeColors });
    if (String(name || '').trim().toLowerCase() === 'stash') {
      setProjectNotes((prev) => {
        const list = prev.yarn_details || [];
        if (!list.some((entry) => entry.stash_opt_out)) return prev;
        return {
          ...prev,
          yarn_details: list.map((entry) =>
            entry.stash_opt_out ? { ...entry, stash_opt_out: false } : entry
          ),
        };
      });
    }
  };

  const usingStashPalette = String(activePalette?.name || '').trim().toLowerCase() === 'stash';

  const handleAutoLinkStash = useCallback((yarnRows, stashItems) => {
    if (!stashItems?.length || !yarnRows?.length) return;
    setProjectNotes((prev) => {
      const currentList = [...(prev.yarn_details || [])];
      let changed = false;

      for (const row of yarnRows) {
        const targetKey = normalizeYarnColor(row.color);
        if (!targetKey) continue;
        const matches = stashItems.filter(
          (item) => normalizeYarnColor(item.color_hex) === targetKey
        );
        if (!matches.length) continue;

        const existingIndex = currentList.findIndex(
          (item) => normalizeYarnColor(item.color) === targetKey
        );
        const existing = existingIndex >= 0 ? currentList[existingIndex] : null;

        if (existing?.stash_opt_out) continue;
        if (existing?.stash_id && matches.some((item) => item.id === existing.stash_id)) {
          continue;
        }

        const chosen = matches[0];
        const nextEntry = {
          ...(existing || {}),
          color: row.color,
          stash_id: chosen.id,
          stash_grams: chosen.grams ?? '',
          stash_yards: chosen.yards ?? '',
          name: chosen.name || '',
          wpi: chosen.wpi || '',
          fiber: chosen.fiber || '',
          construction: chosen.construction || '',
          stash_opt_out: false,
        };

        if (existingIndex >= 0) {
          currentList[existingIndex] = nextEntry;
        } else {
          currentList.push(nextEntry);
        }
        changed = true;
      }

      return changed ? { ...prev, yarn_details: currentList } : prev;
    });
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); handleUndo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); handleRedo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); handleSave(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleUndo, handleRedo, handleSave]);

  // Threading display: transposed (rows=shafts, cols=warpEnds), flipped vertically
  const threadingDisplay = useMemo(() => {
    const display = createEmptyGrid(draft.shafts, draft.warpEnds);
    for (let e = 0; e < draft.warpEnds; e++) {
      for (let s = 0; s < draft.shafts; s++) {
        display[draft.shafts - 1 - s][e] = draft.threading[e]?.[s] || false;
      }
    }
    return display;
  }, [draft.shafts, draft.warpEnds, draft.threading]);

  const tieUpDisplay = useMemo(() => {
    const display = createEmptyGrid(draft.shafts, draft.treadles);
    for (let t = 0; t < draft.treadles; t++) {
      for (let s = 0; s < draft.shafts; s++) {
        display[draft.shafts - 1 - s][t] = draft.tieUp[t]?.[s] || false;
      }
    }
    return display;
  }, [draft.shafts, draft.treadles, draft.tieUp]);

  const countermarchDisplay = useMemo(() => {
    const display = createEmptyNumberGrid(draft.shafts, draft.treadles);
    for (let t = 0; t < draft.treadles; t++) {
      for (let s = 0; s < draft.shafts; s++) {
        display[draft.shafts - 1 - s][t] = draft.tieUpStates?.[t]?.[s] || 0;
      }
    }
    return display;
  }, [draft.shafts, draft.treadles, draft.tieUpStates]);

  // Turning countermarch on keeps whatever tie-up already exists as lifted shafts.
  const handleToggleCountermarch = () => {
    const next = !countermarch;
    if (next) {
      setSinkingShaft(false);
      // A countermarch loom uses one treadle peddle per pick, so the multi-peddle option goes off.
      setMultipleTreadles(false);
      const states = draft.tieUpStates || createEmptyNumberGrid(draft.treadles, draft.shafts);
      const blank = states.every((row) => row.every((v) => !v));
      if (blank) {
        pushState({ ...draft, tieUpStates: draft.tieUp.map((row) => row.map((v) => (v ? 1 : 0))) });
      }
    }
    setCountermarch(next);
  };

  // Keep the layout component stable so selection updates do not unmount the
  // grids and discard their captured pointer halfway through a drag.
  // The length the warp has to be, then how many treadling repeats fill it.
  const singleLengthInfo = useMemo(
    () =>
      lengthNeeded({
        plannedLength: projectNotes.planned_length,
        startFringe: projectNotes.outer_fringe_start,
        endFringe: projectNotes.outer_fringe_end,
        fringe: projectNotes.fringe,
        loomWaste: projectNotes.loom_waste,
        takeUp: projectNotes.take_up,
        takeUpMode: projectNotes.take_up_mode,
        units: projectNotes.units,
      }),
    [
      projectNotes.planned_length,
      projectNotes.outer_fringe_start,
      projectNotes.outer_fringe_end,
      projectNotes.fringe,
      projectNotes.loom_waste,
      projectNotes.take_up,
      projectNotes.take_up_mode,
      projectNotes.units,
    ]
  );
  const lengthInfo = useMemo(
    () =>
      projectNotes.multi_project_enabled
        ? computeMultiProjectPlan({ projectNotes, weftPicks: draft.weftPicks, units: projectNotes.units }).lengthInfo
        : singleLengthInfo,
    [projectNotes, draft.weftPicks, singleLengthInfo]
  );
  const treadlingParts = useMemo(
    () =>
      treadlingRepeatPlan({
        ppi: projectNotes.ppi,
        lengthValue: lengthInfo?.wovenWithTakeUp,
        lengthInches: lengthInfo?.wovenWithTakeUpInches,
        weftPicks: draft.weftPicks,
        customCount: projectNotes.treadling_repeats,
        mode: projectNotes.treadling_repeat_mode,
      }),
    [
      projectNotes.ppi,
      lengthInfo?.wovenWithTakeUp,
      lengthInfo?.wovenWithTakeUpInches,
      draft.weftPicks,
      projectNotes.treadling_repeats,
      projectNotes.treadling_repeat_mode,
    ]
  );

  // The threading repeats come from EPI and planned width, custom sequence/count, or manual brackets.
  const threadingPlan = useMemo(
    () =>
      threadingRepeatPlan({
        epi: projectNotes.epi,
        plannedWidth: projectNotes.planned_width,
        units: projectNotes.units,
        threadCount: draft.warpEnds,
        customCount: projectNotes.threading_repeats,
        customRepeatSequence: projectNotes.custom_threading_repeat,
        nonRepeatedEndsInput: projectNotes.non_repeated_warp_ends,
        manualBrackets: draft.threadingBrackets,
        warpColors: draft.warpColors,
        mode: projectNotes.threading_repeat_mode,
      }),
    [
      projectNotes.epi,
      projectNotes.planned_width,
      projectNotes.units,
      draft.warpEnds,
      projectNotes.threading_repeats,
      projectNotes.custom_threading_repeat,
      projectNotes.non_repeated_warp_ends,
      draft.threadingBrackets,
      draft.warpColors,
      projectNotes.threading_repeat_mode,
    ]
  );
  const autoThreadingBrackets = useMemo(
    () => (threadingPlan?.fromBrackets ? [] : threadingPlan?.brackets || []),
    [threadingPlan]
  );
  const manualThreadingBrackets = draft.threadingBrackets || [];
  const threadingBrackets = useMemo(
    () => [...autoThreadingBrackets, ...manualThreadingBrackets],
    [autoThreadingBrackets, manualThreadingBrackets]
  );
  const normalizedTreadleLayers = useMemo(
    () => normalizeTreadleLayers(draft.treadleLayers, draft.treadles),
    [draft.treadleLayers, draft.treadles]
  );

  const currentPalette = useMemo(
    () => [...new Set([...draft.warpColors, ...draft.weftColors])],
    [draft.warpColors, draft.weftColors]
  );

  const cellDisplayMode = normalizeCellDisplayMode(projectNotes.cell_display_mode);

  const layoutProps = {
    draft, threadingDisplay, tieUpDisplay, countermarchDisplay, cp, eraserMode, zoom: safeZoom,
    cellDisplayMode,
    threadingBrackets,
    treadlingBrackets: draft.treadlingBrackets || [],
    treadlingRepeatParts: treadlingParts,
    // Calculated threading repeats stay read-only; manual brackets remove cleanly by unique ID or offset index.
    onRemoveBracket: (axis, index, bracket = null) => {
      if (bracket?.auto) return;
      if (axis === 'threading') {
        const manualIndex = index - autoThreadingBrackets.length;
        if (!bracket?.id && manualIndex < 0) return;
        handleRemoveBracket('threading', manualIndex, bracket);
        return;
      }
      handleRemoveBracket(axis, index, bracket);
    },
    sinkingShaft,
    onToggleSinkingShaft: () => {
      const next = !sinkingShaft;
      if (next) setCountermarch(false);
      setSinkingShaft(next);
    },
    countermarch,
    onToggleCountermarch: handleToggleCountermarch,
    multipleTreadles,
    onToggleMultipleTreadles: () => setMultipleTreadles((v) => !v),
    doubleWidth: Boolean(projectNotes.double_width),
    onToggleDoubleWidth: handleToggleDoubleWidth,
    foldSide: projectNotes.fold_side === 'right' ? 'right' : 'left',
    treadleLayers: normalizedTreadleLayers,
    onToggleTreadleLayer: handleToggleTreadleLayer,
    onReorderTreadles: handleReorderTreadles,
    onThreadingToggle: handleThreadingToggle,
    onTieUpToggle: handleTieUpToggle,
    onTreadlingToggle: handleTreadlingToggle,
    onStrokeStart: handleStrokeStart,
    onStrokeEnd: handleStrokeEnd,
    onThreadingPaste: handleThreadingPaste,
    onTieUpPaste: handleTieUpPaste,
    onTreadlingPaste: handleTreadlingPaste,
    onWarpColorsPaste: handleWarpColorsPaste,
    onWeftColorsPaste: handleWeftColorsPaste,
    onPaintRange: handlePaintRange,
  };

  const copyAction = {
    threading: handleCopyThreading,
    treadling: handleCopyTreadling,
    tieup: handleCopyTieUp,
    warpColors: handleCopyWarpColors,
    weftColors: handleCopyWeftColors,
  }[cp.source];

  // While a saved draft is being laid out, the blank starting draft is never shown
  if (loadingDraft !== null) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <LoomSquirrelLoader
          size="lg"
          label={`Opening ${loadingDraft}`}
          subtitle="Laying out your threading, tie-up and treadling…"
        />
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background p-3 md:p-6">
      <NewDraftModal
        open={newDraftOpen}
        onOpenChange={setNewDraftOpen}
        onCreate={handleCreateDraft}
        onOpenFile={demoMode ? undefined : handleOpenDraftFile}
        demoMode={demoMode}
      />

      <RepeatDialog
        open={repeatOpen}
        onOpenChange={setRepeatOpen}
        range={repeatRange}
        onApply={handleApplyRepeat}
      />

      <Dialog open={turnDraftOpen} onOpenChange={setTurnDraftOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-foreground">Turn Draft?</DialogTitle>
            <DialogDescription className="font-body text-sm text-muted-foreground pt-1">
              Turning a draft mirrors it, rotates it counterclockwise three times so warp and weft swap places, and inverts the tie-up / shaft lifts (lifted becomes sunk and sunk becomes lifted).
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-primary/30 bg-primary/10 p-3.5 space-y-2 text-xs font-body text-foreground">
            <p className="font-semibold">
              Warning: Turning a draft can change the number of shafts and treadles used.
            </p>
            <p className="text-muted-foreground tabular-nums">
              Current: {draft.shafts} shafts · {draft.treadles} treadles · {draft.warpEnds} × {draft.weftPicks}
              <br />
              Result: {turnedPreview.shafts} shafts · {turnedPreview.treadles} treadles · {turnedPreview.warpEnds} × {turnedPreview.weftPicks}
            </p>
            {turnedPreview.exceedsMaxShafts && (
              <p className="font-semibold text-destructive">
                This turned draft needs more than 16 shafts and will be capped at 16 shafts.
              </p>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTurnDraftOpen(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmTurnDraft}
              className="rounded-full gap-1.5"
            >
              <RotateCw className="w-3.5 h-3.5" /> Proceed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MirrorDraftDialog
        open={mirrorDraftOpen}
        onOpenChange={setMirrorDraftOpen}
        onApply={handleApplyMirror}
      />

      <TartanSettModal
        open={settModalOpen}
        onOpenChange={setSettModalOpen}
        initialConfig={projectNotes.sett_config}
        warpEnds={draft.warpEnds}
        weftPicks={draft.weftPicks}
        warpColors={draft.warpColors}
        weftColors={draft.weftColors}
        fallbackWarpColor={activeWarpColor || DEFAULT_WARP_COLOR}
        fallbackWeftColor={activeWeftColor || DEFAULT_WEFT_COLOR}
        presets={settPresets}
        demoMode={demoMode}
        onApplySett={handleApplySett}
        onSavePreset={demoMode ? undefined : handleSaveSettPreset}
        onRenamePreset={demoMode ? undefined : handleRenameSettPreset}
        onDeletePreset={demoMode ? undefined : handleDeleteSettPreset}
      />

      <ExportPngDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        onExport={handleDownload}
        isExporting={isExportingPng}
      />

      <div className="max-w-7xl mx-auto space-y-4">
        <h1 className="sr-only">Project Fibre: Weave — Multi-Shaft Weaving Draft Editor</h1>
        {/* Header Bar */}
        <DraftToolbar
          title={title}
          onTitleChange={setTitle}
          shafts={draft.shafts}
          treadles={draft.treadles}
          warpEnds={draft.warpEnds}
          weftPicks={draft.weftPicks}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
          onSave={handleSave}
          onDownload={handleOpenExportDialog}
          isSaving={saveMutation.isPending}
          draftId={demoMode ? null : draftId}
          demoMode={demoMode}
        />

        {demoMode && (
          <div className="manila-folder-compact flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
            <div className="space-y-0.5 min-w-0">
              <p className="font-heading text-sm font-semibold text-foreground">
                Local Demo Mode — Nothing is saved or sent to our servers
              </p>
              <p className="font-body text-xs text-muted-foreground">
                Edit the sample draft, explore Warping &amp; Weaving Companions from the toolbar, or scroll down to Project Notes to try the live Reed Sley Plan, Yardage Calculator, Warp &amp; Weft Color Sett, &ldquo;Multiple projects on one warp&rdquo; toggle (pre-loaded with Hand Towels + Tea Towels), and read-only Plan Preview. Saving, PDF/PNG/.wif exports, printing, sett preset saving, Yarn Stash, and Weave Complete saving are disabled in Try It Out mode — sign in to unlock them.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetDemo}
                className="rounded-full gap-1.5 border-primary/30 bg-card/80 text-primary hover:bg-card"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset sample
              </Button>
              <Button asChild size="sm" className="rounded-full">
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        )}

        {limitMessage && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <span>{limitMessage}</span>
            <div className="flex items-center gap-2 shrink-0">
              <Button asChild variant="outline" size="sm" className="h-7 rounded-full border-destructive/40 text-destructive hover:bg-destructive/10">
                <Link to="/library">Manage drafts</Link>
              </Button>
              <button
                type="button"
                aria-label="Dismiss limit notice"
                onClick={() => setLimitMessage('')}
                className="p-1 hover:opacity-75"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Movable & Pinnable Editor Toolbar + Draft Canvas */}
        <div
          className={
            toolbarDock === 'left'
              ? 'flex flex-col md:flex-row md:items-start gap-4'
              : toolbarDock === 'right'
                ? 'flex flex-col md:flex-row-reverse md:items-start gap-4'
                : 'flex flex-col gap-4'
          }
        >
          <EditorToolsBar
            dock={toolbarDock}
            onDockChange={handleDockChange}
            pinned={toolbarPinned}
            onPinnedChange={handlePinnedChange}
            demoMode={demoMode}
            draft={draft}
            title={title}
            notes={notes}
            user={user}
            projectNotes={projectNotes}
            draftId={draftId}
            sinkingShaft={sinkingShaft}
            countermarch={countermarch}
            multipleTreadles={multipleTreadles}
            onToggleSinkingShaft={() => {
              const next = !sinkingShaft;
              if (next) setCountermarch(false);
              setSinkingShaft(next);
            }}
            onToggleCountermarch={handleToggleCountermarch}
            onToggleMultipleTreadles={() => setMultipleTreadles((v) => !v)}
            cellDisplayMode={cellDisplayMode}
            onCellDisplayModeChange={handleCellDisplayModeChange}
            onSettingsChange={handleSettingsChange}
            activeWarpColor={activeWarpColor}
            onWarpColorChange={setActiveWarpColor}
            activeWeftColor={activeWeftColor}
            onWeftColorChange={setActiveWeftColor}
            yarnBrush={yarnBrush}
            onArmYarnBrush={setYarnBrush}
            onCancelYarnBrush={() => setYarnBrush(null)}
            onFillAll={handleFillAll}
            onCopyColorsToBoth={handleCopyColorsToBoth}
            onCopyColorSequence={handleCopyColorSequence}
            activePalette={activePalette}
            onClearSwatches={() => setActivePalette(null)}
            currentPalette={currentPalette}
            onSelectPalette={handleSelectPalette}
            onOpenSettModal={() => setSettModalOpen(true)}
            onToggleDoubleWidth={handleToggleDoubleWidth}
            onChangeFoldSide={handleChangeFoldSide}
            eraserMode={eraserMode}
            onToggleDrawOrErase={() => {
              if (cp.mode !== null) {
                cp.exitPaste();
                setEraserMode(false);
                return;
              }
              setEraserMode((e) => !e);
            }}
            cp={cp}
            onStartSelect={() => {
              setEraserMode(false);
              cp.startSelect(null);
            }}
            onStartPaste={() => {
              setEraserMode(false);
              cp.startPaste();
            }}
            copyAction={copyAction}
            repeatRange={repeatRange}
            onOpenRepeat={() => setRepeatOpen(true)}
            safeZoom={safeZoom}
            minZoom={ZOOM_LEVELS[0]}
            maxZoom={ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onStraightThreading={applyThreadingStraight}
            onPointThreading={applyThreadingPoint}
            onStraightTreadling={applyTreadlingStraight}
            onPointTreadling={applyTreadlingPoint}
            onOpenTurnDraft={() => setTurnDraftOpen(true)}
            onOpenMirrorDraft={() => setMirrorDraftOpen(true)}
            onLoadDraft={handleLoadDraft}
            onImport={handleImport}
            onOpenDraftFile={handleOpenDraftFile}
            onRestoreRevision={handleRestoreRevision}
          />

          {/* Draft area — scrollable + layout-accurate zoom wrapper so zooming out never clips or hides the draft */}
          <div className="manila-folder manila-folder-titled bg-card rounded-2xl border border-border shadow-sm min-w-0 flex-1">
            <ManilaFolderTab>Draft pattern</ManilaFolderTab>
            <div
              ref={scrollRef}
              className="overflow-auto rounded-2xl"
              style={{ touchAction: 'pan-x pan-y' }}
            >
              <div
                style={{
                  width: draftNatSize.w > 0 ? Math.max(1, Math.ceil(draftNatSize.w * safeZoom)) : undefined,
                  height: draftNatSize.h > 0 ? Math.max(1, Math.ceil(draftNatSize.h * safeZoom)) : undefined,
                  minHeight: '100px',
                  position: 'relative',
                }}
              >
                <div
                  ref={draftRef}
                  style={{
                    transform: `scale(${safeZoom})`,
                    transformOrigin: 'top left',
                    padding: '24px',
                    width: 'max-content',
                    position: 'relative',
                  }}
                >
                  <DraftLayout {...layoutProps} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <ErrorBoundary
          title="Could not display Project Notes"
          description="Your draft and notes are still intact. Click Try again to reload the Project Notes panel."
        >
          <ProjectNotesPanel
            title={title}
            projectNotes={projectNotes}
            onChange={(key, value) => {
              setProjectNotes((prev) => ({
                ...prev,
                [key]: value,
                ...(key === 'outer_fringe_start' || key === 'outer_fringe_end' ? { fringe: '' } : {}),
              }));
              if (key === 'double_width') {
                const boolVal = Boolean(value);
                pushState((prev) =>
                  Boolean(prev.doubleWidth) === boolVal ? prev : { ...prev, doubleWidth: boolVal }
                );
              }
            }}
            onYarnChange={(color, key, value) => setProjectNotes((prev) => {
              const list = [...(prev.yarn_details || [])];
              const target = normalizeYarnColor(color);
              const index = list.findIndex((item) => normalizeYarnColor(item.color) === target);
              if (index < 0) list.push({ color, [key]: value });
              else list[index] = { ...list[index], [key]: value };
              return { ...prev, yarn_details: list };
            })}
            usingStashPalette={usingStashPalette}
            onAutoLinkStash={handleAutoLinkStash}
            warpColors={draft.warpColors}
            weftColors={draft.weftColors}
            warpEnds={draft.warpEnds}
            weftPicks={draft.weftPicks}
            threadingBrackets={draft.threadingBrackets || []}
            notes={notes}
            onNotesChange={setNotes}
            demoMode={demoMode}
            demoResetKey={demoResetKey}
            settPresets={settPresets}
          />
        </ErrorBoundary>

        {/* Footer */}
        <div className="text-center text-xs text-muted-foreground py-2 font-body">
          Project Fibre: Weave · Draw or erase to edit · Select to copy, paste, or mark repeats · Pinch or use ± to zoom
        </div>
      </div>
    </div>
  );
}
