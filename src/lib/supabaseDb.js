import { requireSupabase } from '@/lib/supabaseClient';
import { migrateLegacyProjectNotes, normalizeCellDisplayMode } from '@/lib/projectMath';

export const MAX_DRAFTS = 40;
export const FREE_DRAFT_LIMIT = MAX_DRAFTS;

export class DraftLimitError extends Error {
  constructor(
    message = `You can save up to ${MAX_DRAFTS} drafts. Delete an existing draft to make room for a new one.`
  ) {
    super(message);
    this.name = 'DraftLimitError';
    this.code = 'DRAFT_LIMIT_REACHED';
  }
}

async function currentUserId() {
  const sb = requireSupabase();
  const { data: sessionData } = await sb.auth.getSession();
  if (sessionData?.session?.user?.id) {
    return sessionData.session.user.id;
  }
  const { data, error } = await sb.auth.getUser();
  if (error || !data?.user) {
    throw new Error('Please sign in to continue.');
  }
  return data.user.id;
}

function extractMissingColumn(error) {
  const msg = String(error?.message || '');
  const pgrstMatch = msg.match(/Could not find the '([^']+)' column/i);
  if (pgrstMatch) return pgrstMatch[1];
  const pgMatch = msg.match(/column "?([a-zA-Z0-9_.]+)"?(?: of relation "[^"]+")? does not exist/i);
  if (pgMatch) {
    const raw = pgMatch[1];
    return raw.includes('.') ? raw.split('.').pop() : raw;
  }
  return null;
}

const DOUBLE_WIDTH_STORAGE_PREFIX = 'pfw:double-width:';
const TREADLE_LAYERS_STORAGE_PREFIX = 'pfw:treadle-layers:';
const FOLD_SIDE_STORAGE_PREFIX = 'pfw:fold-side:';
const CELL_DISPLAY_MODE_STORAGE_PREFIX = 'pfw:cell-display-mode:';
const CUSTOM_THREADING_EXTRAS_PREFIX = 'pfw:custom-threading-extras:';
const MULTI_PROJECT_STORAGE_PREFIX = 'pfw:multi-project:';
const MULTI_PROJECT_KEYS = [
  'multi_project_enabled',
  'outer_fringe_start',
  'outer_fringe_end',
  'divider_mode',
  'divider_length',
  'warp_projects',
  'sett_config',
];

function readCachedDoubleWidth(draftId) {
  if (!draftId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${DOUBLE_WIDTH_STORAGE_PREFIX}${draftId}`);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeCachedDoubleWidth(draftId, value) {
  if (!draftId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${DOUBLE_WIDTH_STORAGE_PREFIX}${draftId}`, value ? 'true' : 'false');
  } catch {
    // Ignore storage access errors
  }
}

function readCachedTreadleLayers(draftId) {
  if (!draftId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${TREADLE_LAYERS_STORAGE_PREFIX}${draftId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((v) => (v === 'B' ? 'B' : 'T')) : null;
  } catch {
    return null;
  }
}

function writeCachedTreadleLayers(draftId, layers) {
  if (!draftId || typeof window === 'undefined' || !Array.isArray(layers)) return;
  try {
    window.localStorage.setItem(
      `${TREADLE_LAYERS_STORAGE_PREFIX}${draftId}`,
      JSON.stringify(layers.map((v) => (v === 'B' ? 'B' : 'T')))
    );
  } catch {
    // Ignore storage access errors
  }
}

function readCachedFoldSide(draftId) {
  if (!draftId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${FOLD_SIDE_STORAGE_PREFIX}${draftId}`);
    if (raw === 'right') return 'right';
    if (raw === 'left') return 'left';
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeCachedFoldSide(draftId, foldSide) {
  if (!draftId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${FOLD_SIDE_STORAGE_PREFIX}${draftId}`, foldSide === 'right' ? 'right' : 'left');
  } catch {
    // Ignore storage access errors
  }
}

function readCachedCellDisplayMode(draftId) {
  if (!draftId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${CELL_DISPLAY_MODE_STORAGE_PREFIX}${draftId}`);
    if (raw === 'box' || raw === 'number' || raw === 'x') return raw;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeCachedCellDisplayMode(draftId, mode) {
  if (!draftId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CELL_DISPLAY_MODE_STORAGE_PREFIX}${draftId}`, normalizeCellDisplayMode(mode));
  } catch {
    // Ignore storage access errors
  }
}

function readCachedCustomThreadingExtras(draftId) {
  if (!draftId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${CUSTOM_THREADING_EXTRAS_PREFIX}${draftId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedCustomThreadingExtras(draftId, extras) {
  if (!draftId || typeof window === 'undefined' || !extras) return;
  try {
    window.localStorage.setItem(
      `${CUSTOM_THREADING_EXTRAS_PREFIX}${draftId}`,
      JSON.stringify({
        custom_threading_repeat: String(extras.custom_threading_repeat || ''),
        non_repeated_warp_ends: String(extras.non_repeated_warp_ends ?? ''),
      })
    );
  } catch {
    // Ignore storage access errors
  }
}

function readCachedMultiProject(draftId) {
  if (!draftId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${MULTI_PROJECT_STORAGE_PREFIX}${draftId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedMultiProject(draftId, extras) {
  if (!draftId || typeof window === 'undefined' || !extras) return;
  try {
    const migrated = migrateLegacyProjectNotes(extras);
    window.localStorage.setItem(
      `${MULTI_PROJECT_STORAGE_PREFIX}${draftId}`,
      JSON.stringify({
        multi_project_enabled: Boolean(migrated.multi_project_enabled),
        outer_fringe_start: migrated.outer_fringe_start ?? '',
        outer_fringe_end: migrated.outer_fringe_end ?? '',
        divider_mode: 'fixed',
        divider_length: migrated.divider_length ?? '',
        warp_projects: Array.isArray(migrated.warp_projects) ? migrated.warp_projects : [],
        sett_config: migrated.sett_config && typeof migrated.sett_config === 'object' ? migrated.sett_config : null,
      })
    );
  } catch {
    // Ignore storage access errors
  }
}

function hydrateDraftExtras(
  row,
  explicitDoubleWidth,
  explicitTreadleLayers,
  explicitFoldSide,
  explicitThreadingExtras,
  explicitMultiProject,
  explicitCellDisplayMode
) {
  if (!row || typeof row !== 'object') return row;
  let next = row;

  if (typeof next.double_width === 'boolean') {
    writeCachedDoubleWidth(next.id, next.double_width);
  } else if (typeof explicitDoubleWidth === 'boolean') {
    writeCachedDoubleWidth(next.id, explicitDoubleWidth);
    next = { ...next, double_width: explicitDoubleWidth };
  } else {
    const cached = readCachedDoubleWidth(next.id);
    if (cached !== null) next = { ...next, double_width: cached };
  }

  if (Array.isArray(next.treadle_layers) && next.treadle_layers.length > 0) {
    const normalized = next.treadle_layers.map((v) => (v === 'B' ? 'B' : 'T'));
    writeCachedTreadleLayers(next.id, normalized);
    next = { ...next, treadle_layers: normalized };
  } else if (Array.isArray(explicitTreadleLayers)) {
    const normalized = explicitTreadleLayers.map((v) => (v === 'B' ? 'B' : 'T'));
    writeCachedTreadleLayers(next.id, normalized);
    next = { ...next, treadle_layers: normalized };
  } else {
    const cachedLayers = readCachedTreadleLayers(next.id);
    if (cachedLayers !== null) next = { ...next, treadle_layers: cachedLayers };
  }

  if (next.fold_side === 'left' || next.fold_side === 'right') {
    writeCachedFoldSide(next.id, next.fold_side);
  } else if (explicitFoldSide === 'left' || explicitFoldSide === 'right') {
    writeCachedFoldSide(next.id, explicitFoldSide);
    next = { ...next, fold_side: explicitFoldSide };
  } else {
    const cachedFoldSide = readCachedFoldSide(next.id);
    if (cachedFoldSide !== null) next = { ...next, fold_side: cachedFoldSide };
  }

  if (next.cell_display_mode === 'box' || next.cell_display_mode === 'number' || next.cell_display_mode === 'x') {
    writeCachedCellDisplayMode(next.id, next.cell_display_mode);
  } else if (
    explicitCellDisplayMode === 'box' ||
    explicitCellDisplayMode === 'number' ||
    explicitCellDisplayMode === 'x'
  ) {
    writeCachedCellDisplayMode(next.id, explicitCellDisplayMode);
    next = { ...next, cell_display_mode: explicitCellDisplayMode };
  } else {
    const cachedMode = readCachedCellDisplayMode(next.id);
    if (cachedMode !== null) next = { ...next, cell_display_mode: cachedMode };
  }

  const cachedExtras = readCachedCustomThreadingExtras(next.id);
  const hasDbRepeat = typeof next.custom_threading_repeat === 'string';
  const hasDbNonRep = next.non_repeated_warp_ends !== undefined && next.non_repeated_warp_ends !== null;
  if (hasDbRepeat || hasDbNonRep) {
    writeCachedCustomThreadingExtras(next.id, {
      custom_threading_repeat: next.custom_threading_repeat || '',
      non_repeated_warp_ends: next.non_repeated_warp_ends ?? '',
    });
  } else if (explicitThreadingExtras) {
    writeCachedCustomThreadingExtras(next.id, explicitThreadingExtras);
    next = {
      ...next,
      custom_threading_repeat: explicitThreadingExtras.custom_threading_repeat || '',
      non_repeated_warp_ends: explicitThreadingExtras.non_repeated_warp_ends ?? '',
    };
  } else if (cachedExtras) {
    next = {
      ...next,
      custom_threading_repeat: cachedExtras.custom_threading_repeat || '',
      non_repeated_warp_ends: cachedExtras.non_repeated_warp_ends ?? '',
    };
  }

  const hasDbMulti =
    MULTI_PROJECT_KEYS.some((key) => row[key] !== undefined && row[key] !== null) ||
    row.divider_multiplier !== undefined;
  if (hasDbMulti) {
    const mergedMulti = migrateLegacyProjectNotes({
      multi_project_enabled: Boolean(next.multi_project_enabled),
      fringe: next.fringe,
      outer_fringe_start: next.outer_fringe_start ?? '',
      outer_fringe_end: next.outer_fringe_end ?? '',
      divider_mode: next.divider_mode,
      divider_length: next.divider_length ?? '',
      divider_multiplier: next.divider_multiplier,
      warp_projects: Array.isArray(next.warp_projects) ? next.warp_projects : [],
      sett_config: next.sett_config && typeof next.sett_config === 'object' ? next.sett_config : null,
    });
    writeCachedMultiProject(next.id, mergedMulti);
    next = { ...next, ...mergedMulti };
  } else if (explicitMultiProject) {
    const migratedExplicit = migrateLegacyProjectNotes(explicitMultiProject);
    writeCachedMultiProject(next.id, migratedExplicit);
    next = { ...next, ...migratedExplicit };
  } else {
    const cachedMulti = readCachedMultiProject(next.id);
    if (cachedMulti) {
      next = { ...next, ...migrateLegacyProjectNotes({ fringe: next.fringe, ...cachedMulti }) };
    } else if (next.fringe !== undefined && next.fringe !== null && next.fringe !== '') {
      next = migrateLegacyProjectNotes(next);
    }
  }

  return next;
}

function sanitizeDraftPayload(payload = {}) {
  const next = migrateLegacyProjectNotes(payload);
  if ('fringe' in next && (next.fringe === '' || next.fringe === undefined)) {
    next.fringe = null;
  }
  if ('reed_length' in next && (next.reed_length === '' || next.reed_length === undefined)) {
    next.reed_length = null;
  }
  if ('double_width' in next) {
    next.double_width = Boolean(next.double_width);
  }
  if ('fold_side' in next) {
    next.fold_side = next.fold_side === 'right' ? 'right' : 'left';
  }
  if ('cell_display_mode' in next) {
    next.cell_display_mode = normalizeCellDisplayMode(next.cell_display_mode);
  }
  if ('treadle_layers' in next) {
    next.treadle_layers = Array.isArray(next.treadle_layers)
      ? next.treadle_layers.map((v) => (v === 'B' ? 'B' : 'T'))
      : [];
  }
  if ('custom_threading_repeat' in next) {
    next.custom_threading_repeat = String(next.custom_threading_repeat || '');
  }
  if ('non_repeated_warp_ends' in next) {
    next.non_repeated_warp_ends = next.non_repeated_warp_ends == null ? '' : String(next.non_repeated_warp_ends);
  }
  if ('multi_project_enabled' in next) {
    next.multi_project_enabled = Boolean(next.multi_project_enabled);
  }
  if ('outer_fringe_start' in next) {
    next.outer_fringe_start = next.outer_fringe_start == null ? '' : String(next.outer_fringe_start);
  }
  if ('outer_fringe_end' in next) {
    next.outer_fringe_end = next.outer_fringe_end == null ? '' : String(next.outer_fringe_end);
  }
  if ('divider_mode' in next) {
    next.divider_mode = 'fixed';
  }
  if ('divider_length' in next) {
    next.divider_length = next.divider_length == null ? '' : String(next.divider_length);
  }
  delete next.divider_multiplier;
  if ('warp_projects' in next) {
    next.warp_projects = Array.isArray(next.warp_projects) ? next.warp_projects : [];
  }
  if ('sett_config' in next) {
    next.sett_config = next.sett_config && typeof next.sett_config === 'object' ? next.sett_config : null;
  }
  return next;
}

async function mutateWithColumnFallback(payload, runner) {
  let candidate = { ...payload };
  for (let attempt = 0; attempt < 10; attempt++) {
    const { data, error } = await runner(candidate);
    if (!error) return data;
    const missing = extractMissingColumn(error);
    if (missing && Object.prototype.hasOwnProperty.call(candidate, missing)) {
      const { [missing]: _omitted, ...rest } = candidate;
      candidate = rest;
      continue;
    }
    throw error;
  }
  const { data, error } = await runner(candidate);
  if (error) throw error;
  return data;
}

export async function fetchUserProfile(userId) {
  const sb = requireSupabase();
  const authedUserId = await currentUserId();
  if (userId && userId !== authedUserId) {
    throw new Error('Not authorized to access this profile.');
  }
  const { data, error } = await sb
    .from('profiles')
    .select('id, email, full_name, role, is_pro, created_date, updated_date')
    .eq('id', authedUserId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function ensureUserProfile(authUser) {
  const sb = requireSupabase();
  const authedUserId = await currentUserId();
  if (!authUser?.id || authUser.id !== authedUserId) {
    throw new Error('Please sign in to continue.');
  }
  const existing = await fetchUserProfile(authedUserId);
  if (existing) return existing;

  const rawName =
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    authUser.email?.split('@')[0] ||
    'Weaver';
  const fullName = String(rawName).trim().slice(0, 120) || 'Weaver';

  // Store only the minimal fields required for the workspace (no avatar URLs or raw OAuth metadata).
  const { data, error } = await sb
    .from('profiles')
    .insert({
      id: authedUserId,
      email: authUser.email || '',
      full_name: fullName,
      role: 'user',
      is_pro: false,
    })
    .select('id, email, full_name, role, is_pro, created_date, updated_date')
    .single();

  if (error) {
    if (error.code === '23505') {
      const refetched = await fetchUserProfile(authedUserId);
      if (refetched) return refetched;
    }
    throw error;
  }
  return data;
}

export async function updateProfileName(userId, fullName) {
  const sb = requireSupabase();
  const authedUserId = await currentUserId();
  if (userId && userId !== authedUserId) {
    throw new Error('Not authorized to update this profile.');
  }
  const cleaned = String(fullName || '').trim().slice(0, 120);
  if (!cleaned) {
    throw new Error('Please enter your name.');
  }
  const { data, error } = await sb
    .from('profiles')
    .update({ full_name: cleaned })
    .eq('id', authedUserId)
    .select('id, email, full_name, role, is_pro, created_date, updated_date')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteMyAccount() {
  const sb = requireSupabase();
  await currentUserId();
  const { error } = await sb.rpc('delete_my_account');
  if (error) {
    const msg = String(error?.message || '');
    if (/delete_my_account|does not exist|schema cache/i.test(msg)) {
      const setupErr = new Error(
        'Self-service account deletion is not enabled yet on this database. Please email danielle@projectfibre.com and we will delete your account promptly.'
      );
      setupErr.code = 'DELETE_RPC_MISSING';
      throw setupErr;
    }
    throw error;
  }
  return { ok: true };
}

export async function cancelPendingEmailChange() {
  const sb = requireSupabase();
  await currentUserId();
  const { error } = await sb.rpc('cancel_my_pending_email_change');
  if (error) {
    const msg = String(error?.message || '');
    if (/cancel_my_pending_email_change|does not exist|schema cache/i.test(msg)) {
      const setupErr = new Error(
        'Canceling a pending email change directly is not enabled on this database yet. Simply ignore the confirmation link (it expires automatically), or enter a different email below.'
      );
      setupErr.code = 'CANCEL_EMAIL_RPC_MISSING';
      throw setupErr;
    }
    throw error;
  }
  return { ok: true };
}

export const weavingDraftsApi = {
  async list() {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('weaving_drafts')
      .select('*')
      .eq('user_id', userId)
      .order('updated_date', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => hydrateDraftExtras(row));
  },

  async get(id) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('weaving_drafts')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return hydrateDraftExtras(data);
  },

  async count() {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { count, error } = await sb
      .from('weaving_drafts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (error) throw error;
    return count ?? 0;
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();

    const existingCount = await this.count();
    if (existingCount >= MAX_DRAFTS) {
      throw new DraftLimitError();
    }

    const clean = sanitizeDraftPayload(payload);
    const hasDoubleWidth = 'double_width' in clean;
    const hasTreadleLayers = 'treadle_layers' in clean;
    const hasFoldSide = 'fold_side' in clean;
    const hasCellDisplayMode = 'cell_display_mode' in clean;
    const hasThreadingExtras = 'custom_threading_repeat' in clean || 'non_repeated_warp_ends' in clean;
    const hasMultiProject = MULTI_PROJECT_KEYS.some((key) => key in clean);
    try {
      const created = await mutateWithColumnFallback(
        { ...clean, user_id: userId },
        (row) => sb.from('weaving_drafts').insert(row).select('*').single()
      );
      return hydrateDraftExtras(
        created,
        hasDoubleWidth ? clean.double_width : undefined,
        hasTreadleLayers ? clean.treadle_layers : undefined,
        hasFoldSide ? clean.fold_side : undefined,
        hasThreadingExtras
          ? {
              custom_threading_repeat: clean.custom_threading_repeat || '',
              non_repeated_warp_ends: clean.non_repeated_warp_ends ?? '',
            }
          : undefined,
        hasMultiProject
          ? {
              multi_project_enabled: Boolean(clean.multi_project_enabled),
              outer_fringe_start: clean.outer_fringe_start ?? '',
              outer_fringe_end: clean.outer_fringe_end ?? '',
              divider_mode: 'fixed',
              divider_length: clean.divider_length ?? '',
              warp_projects: Array.isArray(clean.warp_projects) ? clean.warp_projects : [],
              sett_config: clean.sett_config && typeof clean.sett_config === 'object' ? clean.sett_config : null,
            }
          : undefined,
        hasCellDisplayMode ? clean.cell_display_mode : undefined
      );
    } catch (error) {
      const msg = String(error?.message || '');
      const mentions40 = /\b40\b/.test(msg);
      const isTriggerOrRlsLimit =
        error?.code === 'P0001' ||
        error?.code === '42501' ||
        /draft\s*limit|can_create_weaving_draft|row-level security/i.test(msg);

      if (mentions40) {
        throw new DraftLimitError();
      }
      if (isTriggerOrRlsLimit && existingCount < MAX_DRAFTS) {
        const dbErr = new Error(
          `Your Supabase database blocked saving at ${existingCount} drafts because a database trigger or RLS policy still enforces the old 10-draft limit. Update can_create_weaving_draft and enforce_free_draft_limit to 40 in your Supabase SQL Editor.`
        );
        dbErr.code = 'DB_DRAFT_LIMIT_OUTDATED';
        throw dbErr;
      }
      throw error;
    }
  },

  async update(id, payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const clean = sanitizeDraftPayload(payload);
    const hasDoubleWidth = 'double_width' in clean;
    const hasTreadleLayers = 'treadle_layers' in clean;
    const hasFoldSide = 'fold_side' in clean;
    const hasCellDisplayMode = 'cell_display_mode' in clean;
    const hasThreadingExtras = 'custom_threading_repeat' in clean || 'non_repeated_warp_ends' in clean;
    const hasMultiProject = MULTI_PROJECT_KEYS.some((key) => key in clean);
    const updated = await mutateWithColumnFallback(
      { ...clean, updated_date: new Date().toISOString() },
      (row) =>
        sb
          .from('weaving_drafts')
          .update(row)
          .eq('id', id)
          .eq('user_id', userId)
          .select('*')
          .single()
    );
    return hydrateDraftExtras(
      updated,
      hasDoubleWidth ? clean.double_width : undefined,
      hasTreadleLayers ? clean.treadle_layers : undefined,
      hasFoldSide ? clean.fold_side : undefined,
      hasThreadingExtras
        ? {
            custom_threading_repeat: clean.custom_threading_repeat || '',
            non_repeated_warp_ends: clean.non_repeated_warp_ends ?? '',
          }
        : undefined,
      hasMultiProject
        ? {
            multi_project_enabled: Boolean(clean.multi_project_enabled),
            outer_fringe_start: clean.outer_fringe_start ?? '',
            outer_fringe_end: clean.outer_fringe_end ?? '',
            divider_mode: 'fixed',
            divider_length: clean.divider_length ?? '',
            warp_projects: Array.isArray(clean.warp_projects) ? clean.warp_projects : [],
            sett_config: clean.sett_config && typeof clean.sett_config === 'object' ? clean.sett_config : null,
          }
        : undefined,
      hasCellDisplayMode ? clean.cell_display_mode : undefined
    );
  },

  async delete(id) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { error } = await sb
      .from('weaving_drafts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return { ok: true };
  },
};

export const draftRevisionsApi = {
  async listForDraft(draftId, limit = 30) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('draft_revisions')
      .select('*')
      .eq('draft_id', draftId)
      .eq('user_id', userId)
      .order('created_date', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const clean = sanitizeDraftPayload(payload);
    return mutateWithColumnFallback(
      { ...clean, user_id: userId },
      (row) => sb.from('draft_revisions').insert(row).select('*').single()
    );
  },
};

export const loomSettingsApi = {
  async list() {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('loom_settings')
      .select('*')
      .eq('user_id', userId)
      .order('updated_date', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('loom_settings')
      .insert({
        ...payload,
        user_id: userId,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { error } = await sb
      .from('loom_settings')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return { ok: true };
  },
};

export const yarnStashApi = {
  async list() {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('yarn_stash')
      .select('*')
      .eq('user_id', userId)
      .order('updated_date', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('yarn_stash')
      .insert({
        ...payload,
        user_id: userId,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async update(id, payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('yarn_stash')
      .update({
        ...payload,
        updated_date: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { error } = await sb
      .from('yarn_stash')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return { ok: true };
  },
};

export const colorPalettesApi = {
  async list() {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('color_palettes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_date', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('color_palettes')
      .insert({
        ...payload,
        user_id: userId,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async update(id, payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('color_palettes')
      .update({
        ...payload,
        updated_date: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { error } = await sb
      .from('color_palettes')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return { ok: true };
  },

  async syncStash(stashItems) {
    return syncStashPalette(stashItems);
  },
};

export async function syncStashPalette(stashItems) {
  const sb = requireSupabase();
  const userId = await currentUserId();
  const items = Array.isArray(stashItems) ? stashItems : [];
  const colors = [];
  const seen = new Set();

  for (const item of items) {
    const color = String(item?.color_hex || '').trim();
    if (!color || seen.has(color)) continue;
    seen.add(color);
    colors.push(color);
  }

  const { data: existingList, error: listErr } = await sb
    .from('color_palettes')
    .select('*')
    .eq('user_id', userId)
    .order('updated_date', { ascending: false });

  if (listErr) throw listErr;

  const stashPalette = (existingList || []).find(
    (p) => p.user_id === userId && String(p.name || '').trim().toLowerCase() === 'stash'
  );

  if (!stashPalette) {
    const { data, error } = await sb
      .from('color_palettes')
      .insert({
        user_id: userId,
        name: 'stash',
        colors,
      })
      .select('*')
      .single();

    if (error) throw error;
    return { palette: data, changed: true };
  }

  const existingColors = Array.isArray(stashPalette.colors) ? stashPalette.colors : [];
  const same =
    stashPalette.name === 'stash' &&
    existingColors.length === colors.length &&
    existingColors.every((val, idx) => val === colors[idx]);

  if (same) {
    return { palette: stashPalette, changed: false };
  }

  const { data, error } = await sb
    .from('color_palettes')
    .update({
      name: 'stash',
      colors,
      updated_date: new Date().toISOString(),
    })
    .eq('id', stashPalette.id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return { palette: data, changed: true };
}

export const companionSessionsApi = {
  async listForDraft(draftId, kind) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('companion_sessions')
      .select('*')
      .eq('draft_id', draftId)
      .eq('kind', kind)
      .eq('user_id', userId)
      .order('updated_date', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('companion_sessions')
      .insert({
        ...payload,
        user_id: userId,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async update(id, payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('companion_sessions')
      .update({
        ...payload,
        updated_date: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },
};

const COMPLETED_OFF_LOOM_PREFIX = 'pfw:completed-off-loom:';
const COMPLETED_EXTRA_KEYS = [
  'off_loom_width',
  'off_loom_length',
  'actual_epi',
  'actual_ppi',
  'actual_yarn_usage',
  'stash_deduction_log',
];

function readCachedOffLoom(projectId) {
  if (!projectId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${COMPLETED_OFF_LOOM_PREFIX}${projectId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedOffLoom(projectId, values) {
  if (!projectId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${COMPLETED_OFF_LOOM_PREFIX}${projectId}`, JSON.stringify(values));
  } catch {
    // Ignore storage access errors
  }
}

function hydrateCompletedOffLoom(row, explicitPayload) {
  if (!row || typeof row !== 'object') return row;
  const cached = readCachedOffLoom(row.id) || {};
  const snapshotExtras =
    row.draft_snapshot &&
    typeof row.draft_snapshot === 'object' &&
    row.draft_snapshot._completed_extras &&
    typeof row.draft_snapshot._completed_extras === 'object'
      ? row.draft_snapshot._completed_extras
      : {};

  const resolved = {};
  let hasUpdate = false;

  for (const key of COMPLETED_EXTRA_KEYS) {
    const hasExplicit =
      explicitPayload && Object.prototype.hasOwnProperty.call(explicitPayload, key);
    const hasDb = row[key] !== undefined;
    const hasSnap = Object.prototype.hasOwnProperty.call(snapshotExtras, key);

    if (hasExplicit) {
      resolved[key] = explicitPayload[key] ?? null;
      hasUpdate = true;
    } else if (hasDb) {
      resolved[key] = row[key] ?? null;
      hasUpdate = true;
    } else if (hasSnap) {
      resolved[key] = snapshotExtras[key] ?? null;
      hasUpdate = true;
    } else {
      resolved[key] = cached[key] ?? null;
    }
  }

  if (hasUpdate) {
    writeCachedOffLoom(row.id, resolved);
  }

  return {
    ...row,
    ...resolved,
  };
}

function sanitizeCompletedPayload(payload = {}) {
  const next = { ...payload };
  for (const key of [
    'off_loom_width',
    'off_loom_length',
    'actual_epi',
    'actual_ppi',
    'width_after_finishing',
    'length_after_finishing',
    'shrinkage_pct',
    'take_up_pct',
  ]) {
    if (key in next && (next[key] === '' || next[key] === undefined)) {
      next[key] = null;
    }
  }
  return next;
}

function completedTimestampMs(row) {
  const raw = row?.updated_at || row?.completed_at || row?.created_at;
  if (!raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

export const completedProjectsApi = {
  async list() {
    const sb = requireSupabase();
    const userId = await currentUserId();
    for (const orderCol of ['updated_at', 'completed_at', 'created_at', null]) {
      let query = sb.from('completed_projects').select('*').eq('user_id', userId);
      if (orderCol) query = query.order(orderCol, { ascending: false, nullsFirst: false });
      const { data, error } = await query;
      if (!error) {
        return [...(data || [])]
          .sort((a, b) => completedTimestampMs(b) - completedTimestampMs(a))
          .map((row) => hydrateCompletedOffLoom(row));
      }
      if (!extractMissingColumn(error)) throw error;
    }
    return [];
  },

  async get(id) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('completed_projects')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return hydrateCompletedOffLoom(data);
  },

  async getByDraftId(draftId) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    for (const orderCol of ['updated_at', 'completed_at', 'created_at', null]) {
      let query = sb
        .from('completed_projects')
        .select('*')
        .eq('user_id', userId)
        .eq('draft_id', draftId);
      if (orderCol) query = query.order(orderCol, { ascending: false, nullsFirst: false });
      const { data, error } = await query.limit(1).maybeSingle();
      if (!error) return data ? hydrateCompletedOffLoom(data) : null;
      if (!extractMissingColumn(error)) throw error;
    }
    return null;
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const now = new Date().toISOString();
    const clean = sanitizeCompletedPayload(payload);
    const created = await mutateWithColumnFallback(
      { ...clean, user_id: userId, completed_at: now, updated_at: now },
      (row) => sb.from('completed_projects').insert(row).select('*').single()
    );
    return hydrateCompletedOffLoom(created, clean);
  },

  async update(id, payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const clean = sanitizeCompletedPayload(payload);
    const updated = await mutateWithColumnFallback(
      { ...clean, updated_at: new Date().toISOString() },
      (row) =>
        sb
          .from('completed_projects')
          .update(row)
          .eq('id', id)
          .eq('user_id', userId)
          .select('*')
          .single()
    );
    return hydrateCompletedOffLoom(updated, clean);
  },

  async delete(id) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { error } = await sb
      .from('completed_projects')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return { ok: true };
  },
};

