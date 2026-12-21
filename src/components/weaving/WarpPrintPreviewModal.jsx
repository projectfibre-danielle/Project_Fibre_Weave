import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import WarpPrintLayout from '@/components/weaving/WarpPrintLayout';
import { computeMultiProjectPlan } from '@/lib/projectMath';

export default function WarpPrintPreviewModal({
  open,
  onOpenChange,
  title = 'Untitled Draft',
  projectNotes = {},
  notes = '',
  warpColors = [],
  weftColors = [],
  warpEnds = 0,
  weftPicks = 0,
  threadingBrackets = [],
  stash = [],
  demoMode = false,
}) {
  const multiEnabled = Boolean(projectNotes.multi_project_enabled);
  const multiPlan = computeMultiProjectPlan({
    projectNotes,
    weftPicks,
    units: projectNotes.units || 'in',
  });
  const projectCount = multiEnabled ? multiPlan.projectCount : 1;
  const totalPages = multiEnabled ? 1 + projectCount : 1;

  useEffect(() => {
    const cleanup = () => {
      document.body.classList.remove('pfw-printing');
    };
    window.addEventListener('afterprint', cleanup);
    return () => {
      window.removeEventListener('afterprint', cleanup);
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      document.body.classList.remove('pfw-printing');
    }
  }, [open]);

  const handlePrint = () => {
    document.body.classList.add('pfw-printing');
    // Let the portal paint cleanly before opening the browser print dialog
    requestAnimationFrame(() => {
      window.print();
    });
  };

  const sharedProps = {
    title,
    projectNotes,
    notes,
    warpColors,
    weftColors,
    warpEnds,
    weftPicks,
    threadingBrackets,
    stash,
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[88vh] overflow-hidden flex flex-col gap-0 p-0">
          <DialogHeader className="no-print px-5 pt-5 pb-3 border-b border-border flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <div className="space-y-0.5 min-w-0">
              <DialogTitle className="font-heading text-lg text-foreground">
                Print Preview · {multiEnabled ? 'Multi-Project Warp' : 'Project Planning Sheet'}
              </DialogTitle>
              <p className="font-body text-xs text-muted-foreground">
                {multiEnabled
                  ? `${totalPages} printable pages: Master Sheet + ${projectCount} project sheet${projectCount === 1 ? '' : 's'} (each starts on a new page).`
                  : '1 printable page with your specs, reed sley plan, yarn estimates, and loom notes.'}
                {demoMode ? ' Printing runs locally in your browser — nothing is saved.' : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 pr-6">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="rounded-full"
              >
                Close
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handlePrint}
                className="rounded-full gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" />
                Print {totalPages} {totalPages === 1 ? 'Page' : 'Pages'}
              </Button>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto bg-muted/45 p-4 sm:p-6">
            <div className="mx-auto max-w-[780px]">
              <WarpPrintLayout {...sharedProps} previewMode />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="pfw-print-root" aria-hidden="true">
            <WarpPrintLayout {...sharedProps} previewMode={false} />
          </div>,
          document.body
        )}
    </>
  );
}
