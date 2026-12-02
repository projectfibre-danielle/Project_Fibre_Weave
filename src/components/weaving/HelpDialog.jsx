import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';
import HelpDraftPreview from '@/components/weaving/help/HelpDraftPreview';

const STEPS = [
  {
    figure: 'overview',
    title: 'Reading your draft',
    tips: [
      'Threading (top left) — which shaft each warp end goes through.',
      'Tie-up (top right) — which shafts each treadle lifts.',
      'Treadling (right) — which treadle you press for each weft pick.',
      'Drawdown (middle) — the woven cloth your draft produces. It updates as you draw.',
    ],
  },
  {
    figure: 'bars',
    title: 'Drawing and colouring',
    tips: [
      'Draw is on by default — tap or drag across a grid to fill squares.',
      'Switch to Erasing to clear squares instead of filling them.',
      'Drag across the warp or weft colour bar to paint those ends with the active yarn colour.',
      'Use Fill all to paint every end at once, or Picker to tap a single end and give it its own colour.',
    ],
  },
  {
    figure: 'yarn',
    title: 'Ombré and marled yarns',
    tips: [
      'Open the Warp or Weft colour picker and switch from Solid to Ombré or Marled.',
      'Ombré fades smoothly from one colour to the other across the span you paint.',
      'Marled splits every end or pick on the diagonal between the two colours.',
      'Tap Place, then drag across the colour bar — it fills exactly that span, and the drawdown shows the yarn straight away.',
    ],
  },
  {
    figure: 'copy',
    title: 'Copy, paste and zoom',
    tips: [
      'Click or tap Select first — the grids switch to selecting, so tapping no longer draws.',
      'Drag across ends on Threading, picks on Treadling, or treadles on Tie-up. The highlight includes each selected end, pick or treadle’s full assignment, even if you drag along just one row or column.',
      'Click Copy — the copy arms itself, so the very next tap drops the pattern.',
      'Threading: tap the starting warp end. The rightmost copied end lands on that end, and the remaining ends continue to the left with their original shaft numbers.',
      'Treadling: tap the starting weft pick. The top copied pick lands on that pick, and the remaining picks continue downward with their original treadle numbers.',
      'Tie-up: tap the starting treadle. The leftmost copied treadle lands on that treadle, and the remaining treadles continue to the right with their original shaft numbers.',
      'Pasting replaces exactly the selected number of ends, picks or treadles, including blanks, without changing the surrounding pattern. Choose a starting end, pick or treadle with room for the whole copy.',
      'Paste as often as you like, then ✕ (or Draw) to stop.',
      'Undo and redo live in the toolbar (⇢ works with ⌘Z / Ctrl+Z too).',
      'Pinch on the draft, or use the ± buttons, to zoom in and out.',
    ],
  },
  {
    figure: 'overview',
    title: 'Saving your work',
    tips: [
      'Save keeps the draft in your library — find it again under Saved.',
      'File → Save as .wif downloads a standard WIF file; on iPad it opens the share sheet so you can save to Files.',
      'File → Open .wif file brings any WIF draft back for editing.',
      'Export downloads a picture of the whole draft.',
    ],
  },
];

export default function HelpDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
          <HelpCircle className="w-3.5 h-3.5" /> Help
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-primary text-xl">How to weave here 🧶</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {STEPS.map((step) => (
            <div key={step.title} className="space-y-2">
              <div className="flex justify-center">
                <HelpDraftPreview highlight={step.figure} />
              </div>
              <h3 className="font-heading font-bold text-sm text-foreground">{step.title}</h3>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {step.tips.map((tip) => (
                  <li key={tip} className="flex gap-1.5">
                    <span className="text-primary">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-muted-foreground text-center italic pt-1">
          Need a hand? Every draft can be saved, exported and reopened — nothing gets lost.
        </p>
      </DialogContent>
    </Dialog>
  );
}
