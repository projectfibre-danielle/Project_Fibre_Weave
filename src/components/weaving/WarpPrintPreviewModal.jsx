import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileDown, Loader2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import WarpPrintLayout from '@/components/weaving/WarpPrintLayout';
import { computeMultiProjectPlan } from '@/lib/projectMath';
import { APP_VERSION } from '@/lib/appVersion';

function toSafePdfFilename(rawTitle) {
  const slug = String(rawTitle || 'draft')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'draft'}-plan.pdf`;
}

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
  settPresets = [],
}) {
  const previewContainerRef = useRef(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);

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
    if (!open || demoMode) {
      document.body.classList.remove('pfw-printing');
    }
    if (!open) {
      setIsSavingPdf(false);
    }
  }, [open, demoMode]);

  const handlePrint = () => {
    if (demoMode) return;
    document.body.classList.add('pfw-printing');
    // Let the portal paint cleanly before opening the browser print dialog
    requestAnimationFrame(() => {
      window.print();
    });
  };

  const handleSavePdf = async () => {
    if (demoMode || isSavingPdf) return;
    const container = previewContainerRef.current;
    if (!container) return;

    const pageNodes = Array.from(container.querySelectorAll('.pfw-print-page'));
    if (!pageNodes.length) {
      toast.error('No plan pages found to export.');
      return;
    }

    setIsSavingPdf(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'letter',
        compress: true,
      });
      pdf.setProperties({
        title: title || 'Project Fibre: Weave Plan',
        creator: `Project Fibre: Weave v${APP_VERSION}`,
      });

      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 28;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;

      for (let i = 0; i < pageNodes.length; i += 1) {
        const node = pageNodes[i];
        const canvas = await html2canvas(node, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          logging: false,
          onclone: (doc) => {
            doc.querySelectorAll('.pfw-print-page').forEach((el) => {
              el.style.boxShadow = 'none';
              el.style.borderRadius = '0';
              el.style.border = 'none';
            });
          },
        });

        const imgData = canvas.toDataURL('image/png');
        const imgW = canvas.width;
        const imgH = canvas.height;
        const ratio = Math.min(maxW / imgW, maxH / imgH);
        const renderW = imgW * ratio;
        const renderH = imgH * ratio;
        const offsetX = (pageW - renderW) / 2;
        const offsetY = margin;

        if (i > 0) pdf.addPage('letter', 'portrait');
        pdf.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
      }

      pdf.save(toSafePdfFilename(title));
      toast.success(
        `Saved ${pageNodes.length} ${pageNodes.length === 1 ? 'page' : 'pages'} as PDF`
      );
    } catch {
      toast.error('Could not save PDF. Please try again.');
    } finally {
      setIsSavingPdf(false);
    }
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
    settPresets,
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[88vh] overflow-hidden flex flex-col gap-0 p-0">
          <DialogHeader className="no-print px-5 pt-5 pb-3 border-b border-border flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <div className="space-y-0.5 min-w-0">
              <DialogTitle className="font-heading text-lg text-foreground">
                {demoMode ? 'Plan Preview' : 'Print Preview'} ·{' '}
                {multiEnabled ? 'Multi-Project Warp' : 'Project Planning Sheet'}
              </DialogTitle>
              <p className="font-body text-xs text-muted-foreground">
                {multiEnabled
                  ? `${totalPages} pages: Master Sheet + ${projectCount} project type sheet${projectCount === 1 ? '' : 's'} (each starts on a new page).`
                  : '1 page with your specs, reed sley plan, yarn estimates, and loom notes.'}
                {demoMode
                  ? ' Read-only preview — saving as PDF, printing, and exports are disabled in Try It Out mode.'
                  : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 pr-6">
              <Button
                type="button"
                variant={demoMode ? 'default' : 'outline'}
                size="sm"
                onClick={() => onOpenChange(false)}
                className="rounded-full"
              >
                Close
              </Button>
              {!demoMode && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSavingPdf}
                    onClick={handleSavePdf}
                    className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                  >
                    {isSavingPdf ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5" />
                    )}
                    {isSavingPdf ? 'Saving PDF...' : 'Save as PDF'}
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
                </>
              )}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto bg-muted/45 p-4 sm:p-6">
            <div ref={previewContainerRef} className="mx-auto max-w-[780px]">
              <WarpPrintLayout {...sharedProps} previewMode />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {open &&
        !demoMode &&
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
