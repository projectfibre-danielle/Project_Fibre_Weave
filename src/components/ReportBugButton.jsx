import React, { Suspense, lazy, useState } from 'react';
import { Bug } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ReportBugModal = lazy(() => import('@/components/ReportBugModal'));

export default function ReportBugButton({
  label = 'Report Bug',
  variant = 'outline',
  size = 'sm',
  className = '',
  iconOnly = false,
  asTextLink = false,
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const handleOpen = () => {
    setMounted(true);
    setOpen(true);
  };

  return (
    <>
      {asTextLink ? (
        <button
          type="button"
          onClick={handleOpen}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-sm py-0.5 font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap ${className}`}
        >
          <Bug className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </button>
      ) : (
        <Button
          type="button"
          variant={variant}
          size={size}
          title={label}
          aria-label={label}
          onClick={handleOpen}
          className={`rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10 ${className}`}
        >
          <Bug className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {!iconOnly && <span>{label}</span>}
        </Button>
      )}
      {mounted && (
        <Suspense fallback={null}>
          <ReportBugModal open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  );
}
