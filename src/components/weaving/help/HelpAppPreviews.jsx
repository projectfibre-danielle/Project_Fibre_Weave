import React from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  FlipHorizontal2,
  History,
  House,
  Layers,
  Play,
  Plus,
  Save,
  Sparkles,
  StickyNote,
  Upload,
} from 'lucide-react';
import YarnBallIcon from '@/components/icons/YarnBallIcon';
import { marledColor, ombreColor } from '@/lib/yarnEffects';
import HelpDraftPreview from './HelpDraftPreview';

function ProjectNotesPreview() {
  return (
    <div className="manila-folder rounded-2xl border border-border bg-card p-3.5 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
        <div className="flex items-center gap-1.5">
          <StickyNote className="h-3.5 w-3.5 text-primary" />
          <span className="font-heading text-sm text-foreground">Project Notes</span>
        </div>
        <div className="inline-flex rounded-full border border-border bg-muted/40 p-0.5 text-[10px] font-body font-medium">
          <span className="rounded-full bg-primary px-2 py-0.5 text-primary-foreground">in</span>
          <span className="px-2 py-0.5 text-muted-foreground">cm</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-body">
        {[
          { label: 'EPI (ends/in)', value: '12' },
          { label: 'PPI (picks/in)', value: '12' },
          { label: 'Reed DPI (dents/in)', value: '10' },
          { label: 'Length Needed', value: '88.0 in', calc: true },
          { label: 'Total Ends', value: '240 ends', calc: true, highlight: true },
          { label: 'Treadling repeats', value: '26.4x', calc: true },
        ].map((item) => (
          <div key={item.label} className="space-y-0.5">
            <span className="block text-[10px] font-medium text-muted-foreground">{item.label}</span>
            <div
              className={`rounded-lg border px-2 py-1 text-xs font-medium tabular-nums ${
                item.highlight
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : item.calc
                    ? 'border-border bg-muted/40 text-foreground'
                    : 'border-border bg-background text-foreground'
              }`}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-body text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Reed Sley Plan
            </span>
            <span className="rounded bg-primary/15 px-1.5 py-0.5 font-body text-[9px] font-semibold text-primary">
              Double Width Ready
            </span>
          </div>
          <p className="font-heading text-sm text-foreground">Sley 1-1-1-1-2 ends per dent</p>
          <p className="font-body text-[10px] text-muted-foreground">Doubles automatically when Double Width is on</p>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="font-body text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Yarns Used · Stash Check
            </span>
            <span className="font-body text-[10px] font-semibold text-primary">On shelf ✓</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span
              className="h-4 w-4 shrink-0 rounded border border-border"
              style={{ background: ombreColor('#2d1f3d', '#e8b4c8') }}
            />
            <div className="min-w-0 font-body text-[11px]">
              <p className="font-semibold text-foreground truncate">2/16 Wool · Rosewood Ombré</p>
              <p className="text-[10px] tabular-nums text-muted-foreground">Need ≈ 380 yd · Stash 448 yd</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CompanionsPreview() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="manila-folder rounded-2xl border border-border bg-card p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-primary" />
            <span className="font-heading text-sm text-foreground">Warping companion</span>
          </div>
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-body text-[10px] font-medium text-primary tabular-nums">
            End 4 of 24
          </span>
        </div>

        <div className="rounded-xl border border-primary/25 bg-primary/5 p-2.5 text-center space-y-1">
          <span className="block font-body text-[10px] uppercase tracking-wider text-muted-foreground">
            Thread this end on
          </span>
          <p className="font-heading text-xl text-primary">Shaft 4</p>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 font-body text-[10px]">
            <span className="h-2.5 w-2.5 rounded-full border border-border" style={{ background: '#2d1f3d' }} />
            Plum warp
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 font-body text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-1 text-muted-foreground">
            <ChevronLeft className="h-3 w-3" /> Prev
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 font-medium text-primary-foreground">
            Next end <ChevronRight className="h-3 w-3" />
          </span>
        </div>
      </div>

      <div className="manila-folder rounded-2xl border border-border bg-card p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
          <div className="flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5 text-primary" />
            <span className="font-heading text-sm text-foreground">Weaving companion</span>
          </div>
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-body text-[10px] font-medium text-primary tabular-nums">
            Pick 3 of 24
          </span>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-heading text-base text-foreground">Treadle 3</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 font-body text-[10px]">
              <span className="h-2.5 w-2.5 rounded-full border border-border" style={{ background: '#e8b4c8' }} />
              Rose weft
            </span>
          </div>
          <p className="font-body text-[10px] text-muted-foreground">
            Shafts lifted: <strong className="text-foreground">3, 4</strong>
          </p>
        </div>

        <div className="space-y-1 font-body text-[10px]">
          {[
            { pick: 'Pick 2', treadle: 'Treadle 2', active: false },
            { pick: 'Pick 3', treadle: 'Treadle 3', active: true },
            { pick: 'Pick 4', treadle: 'Treadle 4', active: false },
          ].map((row) => (
            <div
              key={row.pick}
              className={`flex items-center justify-between rounded-lg px-2 py-1 ${
                row.active ? 'bg-primary/15 font-semibold text-primary' : 'bg-muted/30 text-muted-foreground'
              }`}
            >
              <span>{row.pick}</span>
              <span>{row.treadle}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LibraryStashPreview() {
  return (
    <div className="manila-folder rounded-2xl border border-border bg-card p-3.5 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2.5">
        <span className="font-heading text-sm text-foreground">Your weaving library</span>
        <div className="flex flex-wrap items-center gap-1.5 font-body text-[10px]">
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 font-medium text-primary">
            <Upload className="h-2.5 w-2.5" /> upload from .wif
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 font-medium text-primary">
            <YarnBallIcon className="h-2.5 w-2.5" /> Yarn stash
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground">
            <Plus className="h-2.5 w-2.5" /> New draft
          </span>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-1.5">
          <p className="font-heading text-xs text-foreground truncate">2/2 Twill Scarf</p>
          <p className="font-body text-[10px] text-muted-foreground">4 shafts · 6 treadles · 24 × 24</p>
          <div className="flex flex-col gap-1 pt-0.5 font-body text-[10px]">
            <span className="inline-flex items-center justify-center gap-1 rounded-full bg-primary py-0.5 font-medium text-primary-foreground">
              <ArrowUpRight className="h-2.5 w-2.5" /> Open Draft
            </span>
            <span className="inline-flex items-center justify-center gap-1 rounded-full border border-primary/30 py-0.5 text-primary">
              <Copy className="h-2.5 w-2.5" /> Make a Copy of Draft
            </span>
            <span className="inline-flex items-center justify-center gap-1 rounded-full border border-primary/30 py-0.5 text-primary">
              <Layers className="h-2.5 w-2.5" /> Warping Companion
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-1.5">
          <p className="font-heading text-xs text-foreground truncate">8-Shaft Countermarch</p>
          <p className="font-body text-[10px] text-muted-foreground">8 shafts · 10 treadles</p>
          <div className="flex flex-wrap gap-1 font-body text-[9px]">
            <span className="rounded bg-primary/15 px-1.5 py-0.5 font-medium text-primary">Countermarch Loom</span>
            <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">Sinking Shaft</span>
          </div>
          <span className="mt-1 inline-flex w-full items-center justify-center gap-1 rounded-full bg-primary py-0.5 font-body text-[10px] font-medium text-primary-foreground">
            Use in editor
          </span>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <span
              className="h-4 w-4 shrink-0 rounded border border-border"
              style={{ background: marledColor('#2d1f3d', '#e8b4c8') }}
            />
            <p className="font-heading text-xs text-foreground truncate">2/16 Wool · Marled</p>
          </div>
          <p className="font-body text-[10px] tabular-nums text-muted-foreground">100 g · 448 yd</p>
          <span className="inline-block rounded-md bg-primary/10 px-1.5 py-0.5 font-body text-[9px] font-medium text-primary">
            Auto-syncs &ldquo;stash&rdquo; palette
          </span>
        </div>
      </div>
    </div>
  );
}

function ExportsPreview() {
  return (
    <div className="manila-folder rounded-2xl border border-border bg-card p-3.5 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border/70 pb-2.5 font-body text-[10px]">
        <span className="font-heading text-sm text-foreground">Editor toolbars &amp; PNG sheet</span>
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 text-primary" title="Home → Draft Library">
            <House className="h-2.5 w-2.5" /> Home → Library
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 text-primary">
            <FlipHorizontal2 className="h-2.5 w-2.5" /> Mirror / Flip
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 text-primary">
            <FileCode2 className="h-2.5 w-2.5" /> File (.wif / Liftplan)
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 text-primary">
            <History className="h-2.5 w-2.5" /> History
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 text-primary">
            <Save className="h-2.5 w-2.5" /> Save
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground">
            <Download className="h-2.5 w-2.5" /> Export
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-[#e8d5e0] bg-white p-3 space-y-2 text-[#2d1f3d]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-heading text-sm font-bold text-[#2d1f3d]">2/2 Twill Scarf</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1">
              <span className="inline-block rounded-full border border-[#e8b4c8] bg-white px-2 py-0.5 font-body text-[9px] font-semibold text-[#8a4a68]">
                Sinking Shaft Loom
              </span>
              <span className="inline-block rounded-full border border-[#e8b4c8] bg-white px-2 py-0.5 font-body text-[9px] font-semibold text-[#8a4a68]">
                Double Width
              </span>
            </div>
          </div>
          <span className="font-body text-[10px] text-[#8a7080]">EPI 12 · PPI 12 · Total Ends 240</span>
        </div>

        <div className="overflow-x-auto bg-white">
          <HelpDraftPreview highlight="doubleWidth" paper />
        </div>

        <div className="border-t border-[#e8d5e0] pt-1.5 text-center font-body text-[9px] tracking-wide text-[#8a7080]">
          Project Fibre: Weave · &copy; {new Date().getFullYear()} Project Fibre. All rights reserved.
        </div>
      </div>
    </div>
  );
}

function ProjectCompletePreview() {
  return (
    <div className="manila-folder rounded-2xl border border-border bg-card p-3.5 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="font-heading text-sm text-foreground">Completed Project</span>
        </div>
        <div className="flex items-center gap-1.5 font-body text-[10px]">
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-2 py-0.5 text-primary">
            <Download className="h-2.5 w-2.5" /> Download PNG
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground">
            <Save className="h-2.5 w-2.5" /> Save Note Card
          </span>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 font-body">
        <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-0.5 tabular-nums">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Take-Up (%) · On-Loom → Off-the-Loom
          </span>
          <p className="font-heading text-sm text-foreground">10.0% take-up · 90.0% retained</p>
          <p className="text-[10px] text-muted-foreground">(On-loom − Off-the-loom) ÷ On-loom</p>
        </div>
        <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-0.5 tabular-nums">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Wet-Finishing Shrinkage (%)
          </span>
          <p className="font-heading text-sm text-foreground">8.5% loss · 91.5% retained</p>
          <p className="text-[10px] text-muted-foreground">(Off-the-loom − Wet finished) ÷ Off-the-loom</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 font-body text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <YarnBallIcon className="h-3.5 w-3.5 text-primary" /> Yarn Stash Deduction
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
          <CheckCircle2 className="h-3 w-3" /> Subtract Used Yarn from Stash
        </span>
      </div>
    </div>
  );
}

export default function HelpAppPreviews({ kind }) {
  if (kind === 'notes') return <ProjectNotesPreview />;
  if (kind === 'companions') return <CompanionsPreview />;
  if (kind === 'completed') return <ProjectCompletePreview />;
  if (kind === 'library') return <LibraryStashPreview />;
  if (kind === 'exports') return <ExportsPreview />;
  return null;
}
