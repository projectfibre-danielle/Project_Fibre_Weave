import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Download, FileText, Grid2X2, Layers, Loader2 } from 'lucide-react';
import { DEFAULT_PNG_NOTE_SECTIONS } from '@/lib/exportDraftPng';

const EXPORT_MODE_OPTIONS = [
  {
    id: 'draft_and_notes',
    label: 'Draft & notes',
    desc: 'Draft grids + selected notes',
    icon: Layers,
  },
  {
    id: 'draft_only',
    label: 'Draft only',
    desc: 'Threading, tie-up, drawdown & treadling',
    icon: Grid2X2,
  },
  {
    id: 'notes_only',
    label: 'Notes only',
    desc: 'Selected project notes without grids',
    icon: FileText,
  },
];

const NOTE_SECTION_ITEMS = [
  {
    key: 'specs',
    label: 'Sett, dimensions & loom waste',
    detail: 'EPI/EPC, PPI/PPC, Reed, width, finished length, fringe, take-up & warp length',
  },
  {
    key: 'reedSley',
    label: 'Reed sley plan',
    detail: 'Ends per dent, double-width sleying & centering empty dents',
  },
  {
    key: 'repeatsTotals',
    label: 'Repeats & thread totals',
    detail: 'Threading & treadling repeats, custom repeat length, Total Ends & Total Picks',
  },
  {
    key: 'projects',
    label: 'Project types & fixed gaps',
    detail: 'Multi-project warp list & fixed gap length between projects',
  },
  {
    key: 'yarnsUsed',
    label: 'Yarns used & warp/weft yardage',
    detail: 'Per-color yarn summary with highlighted Warp & Weft yardage/meterage',
  },
  {
    key: 'freeNotes',
    label: 'More notes',
    detail: 'Written project notes or warp-wide & general notes',
  },
];

export default function ExportPngDialog({
  open,
  onOpenChange,
  onExport,
  isExporting = false,
}) {
  const [exportMode, setExportMode] = useState('draft_and_notes');
  const [noteSections, setNoteSections] = useState({ ...DEFAULT_PNG_NOTE_SECTIONS });

  const includesNotes = exportMode !== 'draft_only';
  const anyNoteChecked = Object.values(noteSections).some(Boolean);
  const canSubmit = !isExporting && (exportMode !== 'notes_only' || anyNoteChecked);

  const toggleNoteSection = (key) => {
    setNoteSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setAllNotes = (checked) => {
    setNoteSections({
      specs: checked,
      reedSley: checked,
      repeatsTotals: checked,
      projects: checked,
      yarnsUsed: checked,
      freeNotes: checked,
    });
  };

  const handleConfirm = async () => {
    if (!canSubmit) return;
    await onExport?.({ exportMode, noteSections });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl text-foreground">
            Export to PNG
          </DialogTitle>
          <DialogDescription className="font-body text-xs text-muted-foreground">
            Choose what to include on your PNG sheet. Draft-only sheets skip Project Notes completely.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="space-y-2">
            <span className="block font-body text-xs font-semibold text-foreground">
              What to export
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="PNG export content">
              {EXPORT_MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = exportMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setExportMode(opt.id)}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30'
                        : 'border-border bg-muted/20 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-body text-xs font-semibold text-foreground">
                      <Icon className={`h-3.5 w-3.5 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                      {opt.label}
                    </span>
                    <span className="font-body text-[11px] leading-snug text-muted-foreground">
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {includesNotes && (
            <div className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-body text-xs font-semibold text-foreground">
                  Notes to include
                </span>
                <div className="flex items-center gap-1.5 font-body text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAllNotes(true)}
                    className="rounded-full border border-border bg-card px-2 py-0.5 text-primary hover:bg-primary/10 whitespace-nowrap"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllNotes(false)}
                    className="rounded-full border border-border bg-card px-2 py-0.5 text-muted-foreground hover:text-foreground whitespace-nowrap"
                  >
                    Clear all
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {NOTE_SECTION_ITEMS.map((item) => {
                  const id = `export-png-note-${item.key}`;
                  const checked = Boolean(noteSections[item.key]);
                  return (
                    <label
                      key={item.key}
                      htmlFor={id}
                      className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-transparent px-1.5 py-1 hover:border-border/60 hover:bg-card/60"
                    >
                      <Checkbox
                        id={id}
                        checked={checked}
                        onCheckedChange={() => toggleNoteSection(item.key)}
                        className="mt-0.5"
                      />
                      <span className="min-w-0 space-y-0.5">
                        <span className="block font-body text-xs font-medium text-foreground">
                          {item.label}
                        </span>
                        <span className="block font-body text-[11px] leading-snug text-muted-foreground">
                          {item.detail}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>

              {exportMode === 'notes_only' && !anyNoteChecked && (
                <p className="text-[11px] font-medium text-destructive">
                  Select at least one note section above to export a Notes-only PNG.
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange?.(false)}
            disabled={isExporting}
            className="rounded-full"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={!canSubmit}
            className="rounded-full gap-1.5 whitespace-nowrap"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Exporting…
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" /> Download PNG
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
