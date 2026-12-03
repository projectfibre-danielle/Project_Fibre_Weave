import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';
import HelpDraftPreview from '@/components/weaving/help/HelpDraftPreview';
import helpDraftAnatomyImg from '@/assets/images/help_draft_anatomy_1796322194461.jpg';
import helpCompanionsLoomImg from '@/assets/images/help_companions_loom_1796322195392.jpg';
import helpProjectNotesImg from '@/assets/images/help_project_notes_1796322195440.jpg';
import helpLibraryExportsImg from '@/assets/images/help_library_exports_1796322196290.jpg';

const SECTIONS = [
  {
    id: 'drafting',
    label: 'Drafting',
    image: helpDraftAnatomyImg,
    imageAlt: 'Four-part multi-shaft weaving draft showing threading, tie-up, warp and weft color strips, drawdown, and treadling',
    imageCaption: 'Threading (top left), tie-up (top right), warp & weft color bars, drawdown (bottom left), and treadling (bottom right).',
    figure: 'overview',
    groups: [
      {
        title: 'Reading the four draft grids',
        tips: [
          'Threading (top left) shows which shaft carries each warp end, read from right to left starting at warp end 1.',
          'Tie-up (top right) connects each treadle column to the shafts it raises or lowers.',
          'Treadling (bottom right) shows which treadle is pressed for each weft pick, read from top to bottom.',
          'Drawdown (bottom left) previews the woven cloth in real time as you edit threading, tie-up, treadling, or yarn colors.',
        ],
      },
      {
        title: 'Loom setup & quick draws',
        tips: [
          'Open Loom in the top toolbar to change shafts (2–16), treadles (2–16), warp ends, and weft picks (4–200).',
          'Use the toggles beside the tie-up for Sinking Shaft (shedding down instead of rising) or Countermarch (tap tie-up squares to cycle lifted O, sunk X, and blank).',
          'Turn on Multiple peddles in the toolbar when weaving on a table loom or pressing more than one treadle per pick.',
          'Use Quick Draw to fill Straight or Point threading and treadling sequences in one click.',
        ],
      },
    ],
  },
  {
    id: 'editing',
    label: 'Editing',
    figure: 'copy',
    groups: [
      {
        title: 'Drawing, erasing, undo & zoom',
        tips: [
          'Draw mode is active by default — tap or drag across any grid to mark squares. Click Draw again to toggle Erasing.',
          'Use Undo and Redo in the toolbar (or ⌘Z / Ctrl+Z and ⌘Y / Ctrl+Shift+Z) to step smoothly through edits.',
          'Pinch on touch screens or use the ± zoom controls in the toolbar to scale the draft from 25% to 200%.',
        ],
      },
      {
        title: 'Selecting, copying, pasting & repeat brackets',
        tips: [
          'Click Select (copy/paste/repeat), then drag across warp ends on Threading, weft picks on Treadling, or treadles on the Tie-up.',
          'Click Copy, then tap a starting square to paste: Threading pastes right-to-left from your tap, Treadling pastes downward, and Tie-up pastes to the right.',
          'While warp ends or weft picks are selected, click Repeat to mark a bracketed repeat count (such as 2x) directly on the draft. Tap an existing bracket to remove it.',
        ],
      },
    ],
  },
  {
    id: 'colors',
    label: 'Colors',
    figure: 'yarn',
    secondaryFigure: 'bars',
    groups: [
      {
        title: 'Painting warp & weft colors',
        tips: [
          'Pick active Warp and Weft colors in the toolbar, then drag across the horizontal warp bar or vertical weft bar in Paint mode.',
          'Use Fill all inside a color picker to recolor the entire warp or weft at once.',
          'Switch the bar toggle from Paint to Picker when you want to tap an individual warp end or weft pick and assign its own color.',
        ],
      },
      {
        title: 'Palettes, ombré & marled yarns',
        tips: [
          'Open Palettes to switch swatch sets across both Warp and Weft pickers, save the colors currently in your draft as a named palette, or edit custom palettes.',
          'Inside the Warp or Weft color picker, switch from Solid to Ombré (smooth two-color gradient) or Marled (diagonal two-color twist), click Place, and drag across the color bar.',
        ],
      },
    ],
  },
  {
    id: 'notes',
    label: 'Project Notes',
    image: helpProjectNotesImg,
    imageAlt: 'Weaving project planning desk with a reed hook, measuring tape, yarn cones, and project notebook',
    imageCaption: 'Plan EPI, PPI, reed sleying, loom waste, take-up, repeat counts, and yarn quantities in one place.',
    groups: [
      {
        title: 'Sett, dimensions, waste & take-up',
        tips: [
          'Choose inches (in) or centimeters (cm) at the top right of Project Notes. EPI, PPI, and Reed DPI always stay per inch.',
          'Enter Planned Weaving Width, Needed Woven Length, Estimated Loom Waste, and Estimated Take Up (either % or a length in in/cm) to calculate Length Needed and Total Ends.',
          'Once EPI and Reed DPI are entered, the Reed Sley Plan tells you exactly how many ends to sley per dent (including alternating repeats like 1-2 ends per dent).',
        ],
      },
      {
        title: 'Repeats, yarns used, stash check & more notes',
        tips: [
          'Threading repeats and Treadling repeats start in Auto mode (calculated from your width/length and EPI/PPI) or switch to Custom to enter your own repeat count.',
          'Yarns Used lists every color in your draft with separate Warp, Weft, and Total yardage. Add WPI, Fiber, and Ply to calculate yarn count and estimated grams.',
          'Link any row in Yarns Used to an item in your Yarn Stash to see how much is on your shelf and spot shortages before warping.',
          'Use More notes at the bottom for wet-finishing steps, loom notes, or weaving reminders — everything saves with the draft and prints on your PNG export.',
        ],
      },
    ],
  },
  {
    id: 'companions',
    label: 'Companions',
    image: helpCompanionsLoomImg,
    imageAlt: 'Wooden multi-shaft loom threaded with plum and rose warp alongside a shuttle and companion tablet',
    imageCaption: 'Take saved drafts to the loom with step-by-step Warping and Weaving Companions.',
    groups: [
      {
        title: 'Warping Companion (dressing the loom)',
        tips: [
          'Save your draft first, then click Warping in the Editor toolbar or Warping Companion on any card in your Library.',
          'Step through warp ends one by one with Previous / Next end, view the active shaft and yarn color, and track overall progress.',
          'Review Warp Color Runs, full Threading Order with bracketed repeats, Tie-up chart, and an editable Reed Sleying Plan that saves your reed size.',
        ],
      },
      {
        title: 'Weaving Companion (loom-side pick tracker)',
        tips: [
          'Open Weaving in the Editor toolbar or Weaving Companion from your Library to follow picks at the loom.',
          'Each step highlights which treadles to press, which shafts lift or sink, and which weft color to throw — your progress saves automatically as you advance.',
          'Tap any row in the Pick Sequence list to jump straight to that pick, or view Weft Color Runs and repeat totals for your planned woven length.',
        ],
      },
    ],
  },
  {
    id: 'library',
    label: 'Library & Stash',
    image: helpLibraryExportsImg,
    imageAlt: 'Handwoven swatches, color palette cards, and printed weaving draft card on a studio table',
    imageCaption: 'Organize saved drafts, import .wif files, store loom presets, and track yarn stash.',
    groups: [
      {
        title: 'Saved drafts & uploading .wif files',
        tips: [
          'Your Library shows every saved draft along with shaft/treadle counts and quick buttons to open in the Editor or launch either Companion.',
          'Click upload from .wif in the Library header to load a .wif (or draft .json) file straight into the Editor for editing, notes, or saving.',
          'Free accounts hold up to 10 saved drafts at a time; delete older drafts anytime or upgrade to Pro for unlimited drafts.',
        ],
      },
      {
        title: 'Loom settings & Yarn Stash',
        tips: [
          'Save your looms under Loom settings in the Library (shafts, treadles, Sinking Shaft, Countermarch, Tabletop/multiple peddles) and click Use in editor whenever starting a project.',
          'Open Yarn Stash to log each yarn color you own with grams, yards, WPI, fiber, and ply so Project Notes can check your inventory automatically.',
        ],
      },
    ],
  },
  {
    id: 'exports',
    label: 'Exports',
    image: helpLibraryExportsImg,
    imageAlt: 'Handwoven swatches, color palette cards, and printed weaving draft card on a studio table',
    imageCaption: 'Keep revision history, exchange standard .wif files, and export printable PNG pattern sheets.',
    groups: [
      {
        title: 'Saving drafts & Revision History',
        tips: [
          'Click Save (or press ⌘S / Ctrl+S) to save your draft, Project Notes, and repeats to your Library.',
          'Every save records a timestamped snapshot under History in the Editor toolbar so you can restore an earlier version anytime.',
        ],
      },
      {
        title: '.wif exchange & printable PNG sheets',
        tips: [
          'Choose File → Save as .wif to download a standard Weaving Interchange Format file for sharing or opening in other weaving apps.',
          'Import .wif files from File → Open .wif file, inside the New draft modal, or using upload from .wif in your Library.',
          'Click Export in the top toolbar to download a clean, high-resolution PNG sheet containing your draft grids, yarn colors, repeat brackets, loom badges, and Project Notes.',
        ],
      },
    ],
  },
];

function HelpIllustration({ src, alt, caption }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;

  return (
    <figure className="overflow-hidden rounded-2xl border border-border bg-muted/30">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-44 sm:h-52 object-cover object-center"
      />
      {caption && (
        <figcaption className="border-t border-border/70 bg-card/80 px-3 py-2 text-[11px] leading-snug text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export default function HelpDialog({
  defaultTab = 'drafting',
  label = 'Help',
  variant = 'outline',
  size = 'sm',
  className = '',
  iconOnly = false,
}) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(defaultTab);

  const handleOpenChange = (nextOpen) => {
    if (nextOpen) {
      setActiveTab(defaultTab);
    }
    setOpen(nextOpen);
  };

  const current = SECTIONS.find((s) => s.id === activeTab) || SECTIONS[0];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant={variant}
          size={size}
          title={label}
          aria-label={label}
          className={`rounded-full gap-1.5 whitespace-nowrap shrink-0 border-primary/30 text-primary hover:bg-primary/10 ${className}`}
        >
          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          {!iconOnly && <span>{label}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader className="space-y-1">
          <DialogTitle className="font-heading text-xl text-foreground">
            Project Fiber Weave Guide
          </DialogTitle>
          <p className="text-xs text-muted-foreground font-body">
            Practical guides for drafting, notes, companions, library tools, and exports.
          </p>
        </DialogHeader>

        <div
          className="flex flex-wrap gap-1 rounded-xl border border-border bg-muted/40 p-1"
          role="tablist"
          aria-label="Help topics"
        >
          {SECTIONS.map((section) => {
            const active = section.id === current.id;
            return (
              <button
                key={section.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(section.id)}
                className={`flex-1 min-w-fit rounded-lg px-2.5 py-1.5 text-xs font-body font-medium whitespace-nowrap transition-colors ${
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
          {current.image && (
            <HelpIllustration
              src={current.image}
              alt={current.imageAlt}
              caption={current.imageCaption}
            />
          )}

          {current.figure && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <HelpDraftPreview highlight={current.figure} />
              {current.secondaryFigure && (
                <HelpDraftPreview highlight={current.secondaryFigure} />
              )}
            </div>
          )}

          {current.groups.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="font-heading text-base text-foreground">{group.title}</h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground font-body">
                {group.tips.map((tip) => (
                  <li key={tip} className="flex gap-2">
                    <span className="text-primary font-semibold" aria-hidden="true">·</span>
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
