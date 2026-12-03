import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';
import HelpDraftPreview from '@/components/weaving/help/HelpDraftPreview';

const SECTIONS = [
  {
    id: 'drafting',
    label: 'Drafting & Looms',
    figure: 'overview',
    groups: [
      {
        title: 'How the four draft grids work together',
        tips: [
          'Threading (top left) shows which shaft carries each warp end, read from right to left starting at warp end 1.',
          'Tie-up (top right) connects each treadle column to the shafts it raises or lowers.',
          'Treadling (bottom right) shows which treadle is pressed for each weft pick, read from top to bottom.',
          'Drawdown (bottom left) previews the woven cloth in real time as you edit threading, tie-up, treadling, or yarn colors.',
        ],
      },
      {
        title: 'Setting up your loom & quick draws',
        tips: [
          'Open Loom in the top toolbar to change shafts (2–16), treadles (2–16), warp ends, and weft picks (4–200).',
          'Use the toggles beside the tie-up for Sinking Shaft (shedding down instead of rising) or Countermarch (click tie-up squares to cycle lifted O, sunk X, and blank).',
          'Turn on Multiple peddles in the toolbar when weaving on a table loom or pressing more than one treadle per pick.',
          'Use Quick Draw to fill Straight or Point threading and treadling sequences in one click.',
        ],
      },
    ],
  },
  {
    id: 'editing',
    label: 'Editing & Repeats',
    figure: 'copy',
    groups: [
      {
        title: 'Drawing, erasing, undo & zoom',
        tips: [
          'Draw mode is active by default — tap or drag across any grid to mark squares. Click Draw again to switch to Erasing.',
          'Use Undo and Redo in the toolbar (or ⌘Z / Ctrl+Z and ⌘Y / Ctrl+Shift+Z) to step through edits.',
          'Pinch on touch screens or use the ± zoom buttons in the toolbar to zoom from 25% to 200%.',
        ],
      },
      {
        title: 'Selecting, copying, pasting & repeat brackets',
        tips: [
          'Click Select, then drag across warp ends on Threading, weft picks on Treadling, or treadles on the Tie-up.',
          'Click Copy, then tap a starting square to paste: Threading pastes right-to-left from your tap, Treadling pastes downward, and Tie-up pastes to the right.',
          'While warp ends or weft picks are selected, click Repeat to mark a bracketed repeat count (such as 2x) directly on the draft.',
        ],
      },
    ],
  },
  {
    id: 'colors',
    label: 'Colors & Palettes',
    figure: 'yarn',
    groups: [
      {
        title: 'Painting warp & weft colors',
        tips: [
          'Choose active Warp and Weft colors with the toolbar pickers, then drag across the horizontal warp color bar or vertical weft color bar in Paint mode.',
          'Use Fill all inside a color picker to recolor the entire warp or weft at once.',
          'Switch the bar toggle from Paint to Picker when you want to tap an individual warp end or weft pick and assign its own color.',
        ],
      },
      {
        title: 'Color palettes & ombré / marled yarns',
        tips: [
          'Open Palettes to switch swatch sets across both Warp and Weft pickers, save the colors currently in your draft as a named palette, or edit custom palettes.',
          'Inside the Warp or Weft color picker, switch from Solid to Ombré (smooth two-color gradient) or Marled (diagonal two-color twist), click Place, and drag across the color bar.',
        ],
      },
    ],
  },
  {
    id: 'exports',
    label: 'Notes & Exports',
    figure: 'bars',
    groups: [
      {
        title: 'Project notes & loom-side companions',
        tips: [
          'Enter EPI, PPI, Reed DPI, planned dimensions, loom waste, and take-up in Project Notes to calculate warp length, reed sleying order, repeat counts, and estimated yarn yardage or grams.',
          'Link colors in Yarns Used to items in your Yarn Stash to check whether you have enough yarn on hand.',
          'Once a draft is saved, open Warping or Weaving in the top bar for step-by-step threading and treadling progress tracking.',
        ],
      },
      {
        title: 'Saving drafts, .wif files & PNG images',
        tips: [
          'Click Save (or press ⌘S / Ctrl+S) to store your draft in your Library and record a snapshot in History so you can restore earlier versions anytime.',
          'Choose File → Save as .wif to download a standard Weaving Interchange Format file for sharing or opening in other weaving programs, or File → Open .wif file to import one.',
          'Click Export to download a printable PNG draft sheet containing your grids, yarn colors, repeat brackets, loom settings, and Project Notes.',
        ],
      },
    ],
  },
];

export default function HelpDialog() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(SECTIONS[0].id);

  const current = SECTIONS.find((s) => s.id === activeTab) || SECTIONS[0];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10">
          <HelpCircle className="w-3.5 h-3.5" /> Help
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="space-y-1">
          <DialogTitle className="font-heading text-xl font-bold text-foreground">
            Project Fiber Weave Guide
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Practical tips for drafting, threading, color palettes, and exporting your patterns.
          </p>
        </DialogHeader>

        <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-muted/40 p-1" role="tablist" aria-label="Help topics">
          {SECTIONS.map((section) => {
            const active = section.id === current.id;
            return (
              <button
                key={section.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(section.id)}
                className={`flex-1 min-w-fit rounded-lg px-2.5 py-1.5 text-xs font-heading font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {section.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          <div className="flex justify-center">
            <HelpDraftPreview highlight={current.figure} />
          </div>

          {current.groups.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="font-heading font-bold text-sm text-foreground">{group.title}</h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                {group.tips.map((tip) => (
                  <li key={tip} className="flex gap-2">
                    <span className="text-primary font-bold" aria-hidden="true">·</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
