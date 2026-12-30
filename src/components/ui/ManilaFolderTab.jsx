import React from 'react';

/**
 * Title tab anchored flush to the top-left of a `.manila-folder-titled` card.
 * Scales smoothly from compact viewports up through iPad and desktop without clipping.
 */
export default function ManilaFolderTab({
  icon = null,
  as = 'h2',
  className = '',
  compact = false,
  children,
}) {
  const Tag = as;
  return (
    <div
      className={`manila-folder-tab ${compact ? 'manila-folder-tab-compact' : ''} ${className}`}
    >
      {icon ? <span className="inline-flex shrink-0 items-center text-primary">{icon}</span> : null}
      <Tag className="font-heading text-sm sm:text-[15px] font-bold leading-tight text-foreground truncate">
        {children}
      </Tag>
    </div>
  );
}
