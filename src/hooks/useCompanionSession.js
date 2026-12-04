import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { companionSessionsApi } from '@/lib/supabaseDb';

// Keeps a companion's place in the draft so a weaver can pick up where they left off.
export default function useCompanionSession({ draftId, kind, draftTitle }) {
  const queryClient = useQueryClient();
  const queryKey = ['companion-session', draftId, kind];

  const { data: sessions = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => companionSessionsApi.listForDraft(draftId, kind),
    enabled: !!draftId,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const existing = sessions[0] || null;
  const [position, setPosition] = useState(0);
  const [reedSize, setReedSize] = useState(null);
  const [recordId, setRecordId] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    setPosition(0);
    setReedSize(null);
    setRecordId(null);
  }, [draftId, kind]);

  useEffect(() => {
    if (isLoading || ready) return;
    setPosition(existing?.position || 0);
    setReedSize(existing?.reed_size || null);
    setRecordId(existing?.id || null);
    setReady(true);
  }, [isLoading, existing, ready]);

  const save = useCallback(
    async (patch) => {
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
    [draftId, draftTitle, kind, recordId, queryClient]
  );

  const moveTo = useCallback(
    (next) => {
      setPosition(next);
      save({ position: next });
    },
    [save]
  );

  return { position, reedSize, ready, isLoading, moveTo, save };
}
