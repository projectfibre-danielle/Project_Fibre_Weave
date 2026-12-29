import { useEffect, useState } from 'react';

function isScrollableOverflow(value) {
  return value === 'auto' || value === 'scroll' || value === 'overlay';
}

function findScrollContainers(node) {
  const containers = [];
  let el = node?.parentElement || null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    if (
      isScrollableOverflow(style.overflowX) ||
      isScrollableOverflow(style.overflowY) ||
      isScrollableOverflow(style.overflow)
    ) {
      containers.push(el);
    }
    el = el.parentElement;
  }
  return containers;
}

const DEFAULT_OVERSCAN = 10;
const HYSTERESIS_STEP = 6;

function quantizeStart(raw, step) {
  if (raw <= 0) return 0;
  return Math.floor(raw / step) * step;
}

function quantizeEnd(raw, max, step) {
  if (raw >= max) return max;
  return Math.min(max, Math.ceil(raw / step) * step);
}

/**
 * Tracks the visible [startRow..endRow, startCol..endCol] cell window of a large grid
 * relative to ALL scrollable ancestors AND the browser viewport.
 *
 * Uses getBoundingClientRect() ratios so it remains exact under CSS transform zoom
 * (25%-200%), Double Width offsets, and touch/pinch scrolling. Intersecting with the
 * browser viewport ensures tall overflow:auto containers without a fixed height never
 * allocate full-height 10,000px canvases, and coalescing via requestAnimationFrame keeps
 * scrolling and zooming smooth.
 */
export default function useViewportWindow(
  containerRef,
  totalRows,
  totalCols,
  { overscan = DEFAULT_OVERSCAN, step = HYSTERESIS_STEP, enabled = true, zoom = 1 } = {}
) {
  const [windowState, setWindowState] = useState(() => ({
    startRow: 0,
    endRow: Math.min(totalRows, 120),
    startCol: 0,
    endCol: Math.min(totalCols, 120),
  }));

  useEffect(() => {
    if (!enabled || totalRows <= 0 || totalCols <= 0) {
      setWindowState((prev) =>
        prev.startRow === 0 && prev.endRow === 0 && prev.startCol === 0 && prev.endCol === 0
          ? prev
          : { startRow: 0, endRow: 0, startCol: 0, endCol: 0 }
      );
      return undefined;
    }

    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return undefined;

    const scrollParents = findScrollContainers(el);
    let rafId = 0;
    let disposed = false;

    const measure = () => {
      rafId = 0;
      if (disposed || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      if (
        !Number.isFinite(rect.width) ||
        !Number.isFinite(rect.height) ||
        rect.width <= 0 ||
        rect.height <= 0
      ) {
        return;
      }

      let viewLeft = 0;
      let viewTop = 0;
      let viewRight = window.innerWidth;
      let viewBottom = window.innerHeight;

      for (let i = 0; i < scrollParents.length; i += 1) {
        const pr = scrollParents[i].getBoundingClientRect();
        if (!Number.isFinite(pr.width) || !Number.isFinite(pr.height)) continue;
        viewLeft = Math.max(viewLeft, pr.left);
        viewTop = Math.max(viewTop, pr.top);
        viewRight = Math.min(viewRight, pr.right);
        viewBottom = Math.min(viewBottom, pr.bottom);
      }

      const interLeft = Math.max(rect.left, viewLeft);
      const interTop = Math.max(rect.top, viewTop);
      const interRight = Math.min(rect.right, viewRight);
      const interBottom = Math.min(rect.bottom, viewBottom);

      if (interRight <= interLeft || interBottom <= interTop) {
        // Off-screen: keep a zero-sized window so GPU canvas memory is freed.
        setWindowState((prev) =>
          prev.endRow === prev.startRow && prev.endCol === prev.startCol
            ? prev
            : { startRow: 0, endRow: 0, startCol: 0, endCol: 0 }
        );
        return;
      }

      const rawStartCol = Math.floor(((interLeft - rect.left) / rect.width) * totalCols) - overscan;
      const rawEndCol = Math.ceil(((interRight - rect.left) / rect.width) * totalCols) + overscan;
      const rawStartRow = Math.floor(((interTop - rect.top) / rect.height) * totalRows) - overscan;
      const rawEndRow = Math.ceil(((interBottom - rect.top) / rect.height) * totalRows) + overscan;

      const startCol = Math.max(0, Math.min(totalCols, quantizeStart(rawStartCol, step)));
      const endCol = Math.max(startCol, Math.min(totalCols, quantizeEnd(rawEndCol, totalCols, step)));
      const startRow = Math.max(0, Math.min(totalRows, quantizeStart(rawStartRow, step)));
      const endRow = Math.max(startRow, Math.min(totalRows, quantizeEnd(rawEndRow, totalRows, step)));

      setWindowState((prev) => {
        if (
          prev.startRow === startRow &&
          prev.endRow === endRow &&
          prev.startCol === startCol &&
          prev.endCol === endCol
        ) {
          return prev;
        }
        return { startRow, endRow, startCol, endCol };
      });
    };

    const schedule = () => {
      if (rafId || disposed) return;
      rafId = window.requestAnimationFrame(measure);
    };

    // Initial measurement immediately, plus one rAF pass after layout settles for zoom changes
    measure();
    schedule();

    for (let i = 0; i < scrollParents.length; i += 1) {
      scrollParents[i].addEventListener('scroll', schedule, { passive: true });
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(schedule);
      for (let i = 0; i < scrollParents.length; i += 1) {
        resizeObserver.observe(scrollParents[i]);
      }
      resizeObserver.observe(el);
    }

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      for (let i = 0; i < scrollParents.length; i += 1) {
        scrollParents[i].removeEventListener('scroll', schedule);
      }
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      resizeObserver?.disconnect();
    };
  }, [containerRef, totalRows, totalCols, overscan, step, enabled, zoom]);

  // Clamp returned indices immediately when totalRows/totalCols shrink so canvas never reads OOB
  return {
    startRow: Math.max(0, Math.min(windowState.startRow, totalRows)),
    endRow: Math.max(0, Math.min(windowState.endRow, totalRows)),
    startCol: Math.max(0, Math.min(windowState.startCol, totalCols)),
    endCol: Math.max(0, Math.min(windowState.endCol, totalCols)),
  };
}
