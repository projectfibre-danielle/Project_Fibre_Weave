import { requireSupabase } from '@/lib/supabaseClient';

export const FREE_DRAFT_LIMIT = 10;

export class DraftLimitError extends Error {
  constructor(
    message = `Free accounts can save up to ${FREE_DRAFT_LIMIT} drafts. Delete an existing draft or upgrade to Pro to create more.`
  ) {
    super(message);
    this.name = 'DraftLimitError';
    this.code = 'FREE_DRAFT_LIMIT';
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

export async function fetchUserProfile(userId) {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('profiles')
    .select('id, email, full_name, role, is_pro, created_date, updated_date')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function ensureUserProfile(authUser) {
  const sb = requireSupabase();
  const existing = await fetchUserProfile(authUser.id);
  if (existing) return existing;

  const fullName =
    authUser.user_metadata?.full_name ||
    authUser.email?.split('@')[0] ||
    'Weaver';

  const { data, error } = await sb
    .from('profiles')
    .insert({
      id: authUser.id,
      email: authUser.email || '',
      full_name: fullName,
      role: 'user',
      is_pro: false,
    })
    .select('id, email, full_name, role, is_pro, created_date, updated_date')
    .single();

  if (error) {
    if (error.code === '23505') {
      const refetched = await fetchUserProfile(authUser.id);
      if (refetched) return refetched;
    }
    throw error;
  }
  return data;
}

export async function updateProfileName(userId, fullName) {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('profiles')
    .update({ full_name: fullName })
    .eq('id', userId)
    .select('id, email, full_name, role, is_pro, created_date, updated_date')
    .single();

  if (error) throw error;
  return data;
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
    return data || [];
  },

  async get(id) {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('weaving_drafts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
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

  async create(payload, { isPro = false } = {}) {
    const sb = requireSupabase();
    const userId = await currentUserId();

    if (isPro !== true) {
      const profile = await fetchUserProfile(userId);
      const userIsPro = profile?.is_pro === true;
      if (!userIsPro) {
        const existingCount = await this.count();
        if (existingCount >= FREE_DRAFT_LIMIT) {
          throw new DraftLimitError();
        }
      }
    }

    const { data, error } = await sb
      .from('weaving_drafts')
      .insert({
        ...payload,
        user_id: userId,
      })
      .select('*')
      .single();

    if (error) {
      if (
        error.code === 'P0001' ||
        /10\s*saved?\s*drafts|free\s*(plan|limit)/i.test(error.message || '')
      ) {
        throw new DraftLimitError();
      }
      throw error;
    }
    return data;
  },

  async update(id, payload) {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('weaving_drafts')
      .update({
        ...payload,
        updated_date: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id) {
    const sb = requireSupabase();
    const { error } = await sb
      .from('weaving_drafts')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { ok: true };
  },
};

export const draftRevisionsApi = {
  async listForDraft(draftId, limit = 30) {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('draft_revisions')
      .select('*')
      .eq('draft_id', draftId)
      .order('created_date', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  async create(payload) {
    const sb = requireSupabase();
    const userId = await currentUserId();
    const { data, error } = await sb
      .from('draft_revisions')
      .insert({
        ...payload,
        user_id: userId,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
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
    const { error } = await sb
      .from('loom_settings')
      .delete()
      .eq('id', id);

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
    const { data, error } = await sb
      .from('yarn_stash')
      .update({
        ...payload,
        updated_date: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id) {
    const sb = requireSupabase();
    const { error } = await sb
      .from('yarn_stash')
      .delete()
      .eq('id', id);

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
    const { data, error } = await sb
      .from('color_palettes')
      .update({
        ...payload,
        updated_date: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id) {
    const sb = requireSupabase();
    const { error } = await sb
      .from('color_palettes')
      .delete()
      .eq('id', id);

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
    const { data, error } = await sb
      .from('companion_sessions')
      .select('*')
      .eq('draft_id', draftId)
      .eq('kind', kind)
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
    const { data, error } = await sb
      .from('companion_sessions')
      .update({
        ...payload,
        updated_date: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },
};
