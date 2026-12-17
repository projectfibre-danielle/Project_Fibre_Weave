import React, { Suspense, lazy, useState } from 'react';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';

const HelpDialogModal = lazy(() => import('@/components/weaving/HelpDialogModal'));

export default function HelpDialog({
  defaultTab = 'drafting',
  label = 'Help',
  variant = 'outline',
  size = 'sm',
  className = '',
  iconOnly = false,
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const handleOpen = () => {
    setMounted(true);
    setOpen(true);
  };

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        title={label}
        aria-label={label}
        onClick={handleOpen}
        className={`rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10 ${className}`}
      >
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
        {!iconOnly && <span>{label}</span>}
      </Button>
      {mounted && (
        <Suspense fallback={null}>
          <HelpDialogModal
            open={open}
            onOpenChange={setOpen}
            defaultTab={defaultTab}
          />
        </Suspense>
      )}
    </>
  );
}
