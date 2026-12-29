import { useCallback, useEffect, useState } from 'react';

const COLLAPSE_PREFIX = 'pfw:companion-collapse:';

/**
 * Single source of truth for companion box collapsibility:
 * A companion box is non-collapsible IF AND ONLY IF it supports pinning
 * to scroll with the weaver. Every other box is collapsible.
 */
export function canCollapseCompanionBox({ pinnable = false } = {}) {
  return !pinnable;
}

function storageKeyFor(kind, scopeKey) {
  if (!kind || !scopeKey) return '';
  return `${COLLAPSE_PREFIX}${kind}:${scopeKey}`;
}

function readCollapseState(key) {
  if (!key || typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCollapseState(key, state) {
  if (!key || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Ignore sessionStorage restrictions or quota errors
  }
}

/**
 * Session-scoped collapse state for companion sections.
 * Uses sessionStorage only so collapse toggles persist across in-tab navigation
 * without writing anything to user accounts or permanent localStorage.
 */
export default function useSessionCollapse(kind, scopeKey) {
  const storageKey = storageKeyFor(kind, scopeKey);
  const [collapsedMap, setCollapsedMap] = useState(() => readCollapseState(storageKey));

  useEffect(() => {
    setCollapsedMap(readCollapseState(storageKey));
  }, [storageKey]);

  const isCollapsed = useCallback(
    (sectionId, options = {}) => {
      if (!canCollapseCompanionBox(options)) return false;
      return Boolean(collapsedMap?.[sectionId]);
    },
    [collapsedMap]
  );

  const toggleSection = useCallback(
    (sectionId, options = {}) => {
      if (!sectionId || !canCollapseCompanionBox(options)) return;
      setCollapsedMap((prev) => {
        const next = { ...prev, [sectionId]: !prev?.[sectionId] };
        writeCollapseState(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  return { isCollapsed, toggleSection };
}
