import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { companionSessionsApi } from '@/lib/supabaseDb';
import { useTryDraft } from '@/lib/TryDraftContext';

// Keeps a companion's place in the draft so a weaver can pick up where they left off.
// In demoMode (Try It Out), progress is strictly memory-only with zero Supabase calls.
export default function useCompanionSession({ draftId, kind, draftTitle, demoMode = false }) {
  const queryClient = useQueryClient();
  const tryDraft = useTryDraft();
  const queryKey = ['companion-session', draftId, kind];

  const { data: sessions = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => companionSessionsApi.listForDraft(draftId, kind),
    enabled: !demoMode && !!draftId,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const existing = sessions[0] || null;
  const [position, setPosition] = useState(0);
  const [reedSize, setReedSize] = useState(null);
  const [recordId, setRecordId] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (demoMode) {
      const mem = tryDraft.companionState?.[kind] || {};
      setPosition(mem.position || 0);
      setReedSize(mem.reedSize || null);
      setRecordId(null);
      setReady(true);
      return;
    }
    setReady(false);
    setPosition(0);
    setReedSize(null);
    setRecordId(null);
  }, [demoMode, draftId, kind]);

  useEffect(() => {
    if (demoMode || isLoading || ready) return;
    setPosition(existing?.position || 0);
    setReedSize(existing?.reed_size || null);
    setRecordId(existing?.id || null);
    setReady(true);
  }, [demoMode, isLoading, existing, ready]);

  const save = useCallback(
    async (patch) => {
      if (demoMode) {
        const nextPatch = {};
        if (patch.position !== undefined) {
          setPosition(patch.position);
          nextPatch.position = patch.position;
        }
        if (patch.reed_size !== undefined) {
          setReedSize(patch.reed_size);
          nextPatch.reedSize = patch.reed_size;
        }
        tryDraft.updateCompanionSession(kind, nextPatch);
        return null;
      }

      const payload = {
        draft_id: draftId,
        draft_title: draftTitle || 'Untitled Draft',
        kind,
        ...patch,
      };
      const saved = recordId
        ? await companionSessionsApi.update(recordId, payload)
        : await companionSessionsApi.create(payload);
      if (saved?.id) setRecordId(saved.id);
      if (patch.reed_size !== undefined) setReedSize(patch.reed_size);
      queryClient.invalidateQueries({ queryKey: ['companion-session', draftId, kind] });
      return saved;
    },
    [demoMode, draftId, draftTitle, kind, recordId, queryClient, tryDraft]
  );

  const moveTo = useCallback(
    (next) => {
      setPosition(next);
      if (demoMode) {
        tryDraft.updateCompanionSession(kind, { position: next });
        return;
      }
      save({ position: next });
    },
    [demoMode, kind, save, tryDraft]
  );

  if (demoMode) {
    const mem = tryDraft.companionState?.[kind] || {};
    return {
      position: mem.position ?? position,
      reedSize: mem.reedSize ?? reedSize,
      ready: true,
      isLoading: false,
      moveTo,
      save,
    };
  }

  return { position, reedSize, ready, isLoading, moveTo, save };
}
