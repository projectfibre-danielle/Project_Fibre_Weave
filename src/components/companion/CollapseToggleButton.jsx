import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function CollapseToggleButton({
  collapsed = false,
  onToggle,
  label = 'section',
  controlsId,
}) {
  if (!onToggle) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onToggle}
      aria-expanded={!collapsed}
      aria-controls={controlsId}
      aria-label={collapsed ? `Expand ${label}` : `Collapse ${label}`}
      title={collapsed ? `Expand ${label}` : `Collapse ${label}`}
      className="h-7 w-7 shrink-0 rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground"
    >
      {collapsed ? (
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      ) : (
        <ChevronUp className="h-4 w-4" aria-hidden="true" />
      )}
    </Button>
  );
}
