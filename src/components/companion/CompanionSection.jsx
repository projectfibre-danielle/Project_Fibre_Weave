import React from 'react';
import { Pin } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import CollapseToggleButton from '@/components/companion/CollapseToggleButton';
import ManilaFolderTab from '@/components/ui/ManilaFolderTab';
import { canCollapseCompanionBox } from '@/hooks/useSessionCollapse';

export { canCollapseCompanionBox };

/**
 * Shared section wrapper for all boxes in the Warping and Weaving Companions.
 * Single source of truth rule:
 * - A box is non-collapsible IF AND ONLY IF `pinnable` is true (supports pinning to scroll).
 * - All non-pinnable boxes render a CollapseToggleButton and honor `collapsed`.
 */
export default function CompanionSection({
  title,
  subtitle = null,
  keepSubtitleWhenPinned = false,
  collapsedSummary = null,
  pinnable = false,
  pinned = false,
  onPinnedChange,
  pinId = 'companion-pin-switch',
  pinAriaLabel,
  collapsed = false,
  onToggleCollapse,
  bodyId,
  headerExtra = null,
  ariaLabel,
  className = '',
  bodyClassName = '',
  stickyTopClassName = 'top-9',
  wrapSticky = true,
  children,
}) {
  const collapsible = canCollapseCompanionBox({ pinnable });
  const isCollapsed = collapsible ? Boolean(collapsed) : false;
  const isPinned = Boolean(pinnable && pinned);
  const titleText = typeof title === 'string' ? title : ariaLabel || 'section';
  const hasHeaderMeta =
    (isCollapsed && collapsedSummary) ||
    (!isCollapsed && (!isPinned || keepSubtitleWhenPinned) && subtitle);

  const sectionNode = (
    <section
      aria-label={ariaLabel || (typeof title === 'string' ? title : undefined)}
      className={`manila-folder manila-folder-titled min-w-0 rounded-2xl border bg-card transition-shadow ${
        isPinned
          ? 'companion-pinned relative z-30 border-primary/45 p-3 shadow-md ring-1 ring-primary/20 md:p-3.5'
          : 'relative z-0 border-border p-4 shadow-sm'
      } ${className}`}
    >
      <ManilaFolderTab>{title}</ManilaFolderTab>

      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          isCollapsed ? '' : isPinned ? 'mb-2' : 'mb-3'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          {hasHeaderMeta ? (
            <>
              {isCollapsed && collapsedSummary && (
                <span className="font-body text-xs font-medium text-muted-foreground tabular-nums">
                  {collapsedSummary}
                </span>
              )}
              {!isCollapsed && (!isPinned || keepSubtitleWhenPinned) && subtitle && (
                <div className="text-xs text-muted-foreground">{subtitle}</div>
              )}
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0 ml-auto">
          {!isCollapsed && headerExtra}

          {pinnable && onPinnedChange ? (
            <label
              htmlFor={pinId}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground select-none hover:border-primary/40 whitespace-nowrap"
            >
              <Pin className={`h-3.5 w-3.5 ${pinned ? 'text-primary' : 'text-muted-foreground'}`} />
              <span>Pin while scrolling</span>
              <Switch
                id={pinId}
                checked={Boolean(pinned)}
                onCheckedChange={(next) => onPinnedChange(Boolean(next))}
                aria-label={pinAriaLabel || `Pin ${titleText} while scrolling`}
              />
            </label>
          ) : collapsible ? (
            <CollapseToggleButton
              collapsed={isCollapsed}
              onToggle={onToggleCollapse}
              label={titleText}
              controlsId={bodyId}
            />
          ) : null}
        </div>
      </div>

      {!isCollapsed && (
        <div id={bodyId} className={bodyClassName}>
          {children}
        </div>
      )}
    </section>
  );

  if (isPinned && wrapSticky) {
    return <div className={`sticky ${stickyTopClassName} z-30 min-w-0`}>{sectionNode}</div>;
  }

  return sectionNode;
}
