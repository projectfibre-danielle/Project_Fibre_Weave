import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import HelpDraftPreview from '@/components/weaving/help/HelpDraftPreview';
import HelpAppPreviews from '@/components/weaving/help/HelpAppPreviews';
import WhatsNewModal from '@/components/WhatsNewModal';
import ReportBugButton from '@/components/ReportBugButton';
import { APP_BUILD_LABEL, APP_VERSION, markVersionSeen } from '@/lib/appVersion';

const SECTIONS = [
  {
    id: 'drafting',
    label: 'Drafting',
    figure: 'overview',
    secondaryFigure: 'doubleWidth',
    appPreview: 'draftSettings',
    caption: 'Standard draft workspace (top left), Double Width mode (top right), and Draft settings cell display & numbered Tie-up treadle headers (bottom): choose Filled box, Numbers, or "X" mark and drag treadle numbers 1..N above the Tie-up to reorder treadles without altering the drawdown.',
    groups: [
      {
        title: 'Reading the four draft grids',
        tips: [
          'Threading (top left) shows which shaft carries each warp end, read from right to left starting at warp end 1, with the Warp colors bar and repeat brackets directly above.',
          'Tie-up (top right) connects each treadle column to the shafts it raises or lowers, with Sinking Shaft Loom, Countermarch Loom, Tabletop / multiple treadles, and Double width stacked directly above the Tie-up label (keeping the Tie-up grid bottom-aligned with Threading and aligned with Treadling), numbered treadle headers (1, 2, 3...) directly over the grid (plus T / B layer toggles in Double Width mode), and optional cell numbers or "x" marks.',
          'Treadling (bottom right) shows which treadle is pressed for each weft pick from top to bottom, flanked by the vertical Weft bar and repeat brackets.',
          'Drawdown (bottom left) previews the woven cloth in real time using your yarn colors as you edit threading, tie-up, treadling, or yarn colors.',
        ],
      },
      {
        title: 'Reordering treadles & Double Width (Fold, T / B & shuttle path)',
        tips: [
          'Drag any treadle number (1, 2, 3...) in the bar directly above the Tie-up columns left or right — or focus a treadle number and press the Left / Right arrow keys — to reorder treadles in place. Tie-up columns, Double-Width T / B layer assignments, and all Treadling picks shift together automatically so your woven Drawdown stays identical, with one-step Undo / Redo.',
          'Toggle Double width directly below Tabletop / multiple treadles above the Tie-up — or inside Draft settings (and Project Notes) — to reveal the Fold: Left | Right control inside Draft settings and T / B layer toggles above the numbered Tie-up headers. Choosing Fold: Left automatically sets the Right edge as Selvedge; choosing Fold: Right sets the Left edge as Selvedge.',
          'Tap any T / B button above the numbered treadle row to assign that treadle to the Top layer (T) or Bottom layer (B). When at least one treadle is set to B, the Drawdown places the Top (T) layer in the top-right and the Bottom (B) layer in the bottom-left with clear Fold and Selvedge edge labels.',
          'Picks map strictly to their assigned layer and trace sequential shuttle travel relative to Fold: Left | Right: in a T, B, B, T sequence, Pick 1 reads Top Selvedge → Fold, Pick 2 reads Bottom Fold → Selvedge, Pick 3 reads Bottom Selvedge → Fold, and Pick 4 reads Top Fold → Selvedge.',
          'In a B, T, T, B sequence, Pick 1 reads Bottom Selvedge → Fold, Pick 2 reads Top Fold → Selvedge, Pick 3 reads Top Selvedge → Fold, and Pick 4 reads Bottom Fold → Selvedge.',
          'Bottom (B) layer across every loom mode: Rising Shaft evaluates only bottom-layer ends (lifted bottom shafts = warp-up, inactive/resting = weft-up, top clearing lifts excluded); Sinking Shaft renders actively sunk bottom shafts as weft-up and non-sunk/resting shafts as warp-up; and Countermarch evaluates lifted (O) and sunk (X) bottom shafts independently.',
          'Click Double width again (above the Tie-up or inside Draft settings) to turn it off, hide the Fold and T / B controls, and restore the full single-grid drawdown without losing any threading, tie-up, treadling, Fold side, or T / B assignments (supports Undo / Redo, save/load, and Try It Out mode).',
        ],
      },
      {
        title: 'Draft settings, movable/pinnable toolbar, quick draws, turn & mirror/flip',
        tips: [
          'Click the Home icon in the top-left of the Editor header anytime to return directly to your Draft Library (click New Draft in your Library to start a fresh blank pattern).',
          'Open Draft settings in the Editor tools bar to change shafts (2–16), treadles (2–18), warp ends, and weft picks (4–600), toggle Sinking Shaft, Countermarch, Tabletop / multiple treadles, and Double width (with Fold: Left | Right), or choose your Filled cell display.',
          'Dock & Pin the editor toolbar: Switch between Top, Left, and Right in Editor tools to dock your controls along your preferred edge, and toggle Pin so tools stay visible as you scroll in any dock position.',
          'Choose how filled squares look under Filled cell display in Draft settings: Filled box (solid blocks, default), Numbers (shaft numbers in Threading & Tie-up and treadle numbers in Treadling), or "X" mark ("x" markers inside filled cells). Drawdown always renders yarn colors, and your chosen display carries into Companions and PNG pattern sheets.',
          'Use Sinking Shaft Loom, Countermarch Loom, Tabletop / multiple treadles, and Double width stacked cleanly above the Tie-up without shifting the Tie-up grid away from Threading or Treadling.',
          'Use Quick Draw to fill Straight or Point threading and treadling sequences in one click.',
          'Click Turn Draft in the editor toolbar to mirror the draft, rotate it counterclockwise three times (turning warp into weft and weft into warp), and invert the tie-up / shaft lifts (lifted becomes sunk and sunk becomes lifted) — accurately handling rising-shed, sinking-shed, countermarch (O/X), and multi-treadle combination picks. Because turning a draft can change the number of shafts and treadles used, a confirmation warning lets you review the new counts and choose Proceed or Cancel.',
          'Click Mirror / Flip in the editor toolbar to open the selection modal and reverse Warp Colors, Threading, Weft Colors, and/or Treadling independently in place (with Select All and Clear shortcuts). Mirror / Flip leaves shaft assignments, tie-ups, and countermarch raised/sunk mappings intact and supports Undo / Redo.',
          'Try the Editor & Companions without an account: Visit /try from the home page to experiment with a pre-loaded Point Twill sample, Draft settings & cell display modes, toolbar docking & pinning, treadle drag-reordering, Warp & Weft Color Sett, crisp Canvas rendering for drafts up to 600×600 ends/picks, live Project Notes (Reed Sley Plan, Yardage Calculator, "Multiple projects on one warp" pre-seeded with 2× Hand Towels + 4× Tea Towels, and read-only Preview Plan), plus interactive Warping Companion (/try/warping) and Weaving Companion (/try/weaving) right from the top bar. All save, export, and print actions (Save, Save as PDF, Print, sett preset saving, .wif / Liftplan / PNG exports, and Weave Complete saving) stay disabled in Try It Out mode until you sign in.',
        ],
      },
    ],
  },
  {
    id: 'editing',
    label: 'Editing',
    figure: 'copy',
    caption: 'Drag across warp ends, weft picks, tie-up treadles, or Warp/Weft color bars in Select mode to Copy, Paste, or add bracketed repeat counts (such as 2x).',
    groups: [
      {
        title: 'Drawing, erasing, undo & zoom',
        tips: [
          'Draw mode is active by default — tap or drag across any grid to mark squares. Click Draw again to toggle Erasing.',
          'Use Undo and Redo in the top header (or ⌘Z / Ctrl+Z and ⌘Y / Ctrl+Shift+Z) to step smoothly through edits.',
          'Pinch on touch screens or use the ± zoom controls in the editor toolbar to scale the draft from 25% to 200%.',
        ],
      },
      {
        title: 'Selecting, copying, pasting & repeat brackets',
        tips: [
          'Click Select (copy/paste/repeat), then drag across warp ends on Threading, weft picks on Treadling, treadles on the Tie-up, or color swatches along the Warp colors and Weft bars.',
          'Click Copy, then tap a starting square or swatch to paste: Threading pastes right-to-left from your tap (carrying its matching warp colors), Treadling pastes downward (carrying its matching weft colors), Tie-up pastes to the right, and copied Warp or Weft colors paste onto either color bar in weave order (clipping cleanly at the grid edge if longer than the remaining ends or picks, with Undo / Redo).',
          'While warp ends or weft picks are selected on Threading or Treadling, click Repeat to mark a bracketed repeat count (such as 2x) directly on the draft. Tap an existing bracket to remove it.',
        ],
      },
    ],
  },
  {
    id: 'colors',
    label: 'Colors',
    figure: 'yarn',
    secondaryFigure: 'bars',
    appPreview: 'sett',
    caption: 'Paint solid, ombré, or marled yarns directly onto the Warp colors bar and vertical Weft bar, or open Warp & Weft Color Sett to apply stripe sequences with synced Warp/Weft targeting, custom scaling, and safe structure preservation.',
    groups: [
      {
        title: 'Painting, copying & pasting warp & weft colors',
        tips: [
          'Pick active Warp and Weft colors in the editor toolbar, then tap a single end/pick or drag across the horizontal Warp colors bar or vertical Weft bar to paint.',
          'Click Select (copy/paste/repeat), drag across Warp colors or Weft swatches, and click Copy to paste any color span onto Warp colors (right-to-left) or Weft colors (top-to-bottom) in one tap, with Undo / Redo support.',
          'Open the Warp or Weft paint box and click Copy to Both Warp & Weft to match the other paint box’s active brush color without overwriting any already-painted warp ends or weft picks.',
          'To build balanced plaids, checks, or color-and-weave effects quickly, open the Warp or Weft color picker and click Copy All Warp Colors to Weft (or Copy All Weft Colors to Warp). Matching lengths copy 1-for-1; shorter sequences repeat cleanly to fill and longer ones copy the first ends/picks without resizing, with full Undo / Redo support.',
          'Use Fill all inside a color picker to recolor the entire warp or weft at once.',
        ],
      },
      {
        title: 'Warp & Weft Color Sett',
        tips: [
          'Open Warp & Weft Color Sett from the Editor toolbar. It opens pre-loaded with your current draft’s warp or weft colors (or the sample Tartan preset on a new blank draft), edits warp and weft yarn colors (and draft size when chosen) without altering threading, tie-up, or treadling structure unless cleared, and counts applied colors automatically in Yarns Used.',
          'Choose a target axis: Both (Warp & Weft) automatically mirrors warp and weft so both axes always match, while Warp only and Weft only update just the selected axis and keep the untouched axis and its colors intact.',
          'Paste / Import starts empty every time you open it. Paste hex color pairs (#hex count) or Tartan Sett text (Threadcount: A4 B8 C4 / Colours: A=101010; B=FFFFFF; C=808080;). Pivot slashes (such as A/8) show a non-blocking note with a one-click switch to Pivot (tartan); unrecognized tokens or missing color codes show warnings while valid stripes still load.',
          'Choose a repeat mode: Exact sequence shows on your draft exactly as listed, Pivot (tartan) turns cleanly on the first and last color blocks without doubling seams, and Mirror (double end) repeats the full sequence in reverse including the ends.',
          'Scale sett uses a custom multiplier input (0.1 step, 0.1–20): enter or nudge the factor with the box controls and click Apply to scale every color block’s threads/picks count with a live length preview, minimum 1 thread/pick, maximum 600 cap, and automatic warp/weft mirroring in Both (Warp & Weft) mode.',
          'Under How to apply warp/weft color changes, choose Resize draft to match sett (leaves the untouched axis at its current size for Warp only / Weft only), or Tile/repeat sett to match draft (shown only when the current draft is larger than the expanded sett length).',
          'Directional insertion matches weaving direction: Warp / Both reads right-to-left from warp end 1 — "Add starting on the left-most side of the current draft" appends on the left edge, and "Add starting on the right-most side of the current draft" shifts existing warp left so the new sett starts on the right edge. Weft only runs top-to-bottom from pick 1 with "Add to top" (shifts existing picks down) or "Add to bottom" (appends below).',
          'Keep existing threading, tie-up, and treadling is ON by default so your draft structure stays intact as colors change. Turning it OFF cleanly clears threading, tie-up (including countermarch O/X states), treadling, and repeat brackets for the new dimensions while keeping untouched axis colors and supporting Undo / Redo (⌘Z / Ctrl+Z).',
          'Save, update, rename, or delete reusable sett presets right inside the modal when signed in. In Try It Out mode (/try), you can load sample presets and apply custom setts to your temporary draft, while saving, renaming, and deleting sett presets are disabled until you sign in.',
        ],
      },
      {
        title: 'Palettes, New Palette, stash colors, ombré & marled yarns',
        tips: [
          'Open Palettes to switch swatch sets across both Warp and Weft pickers — including your automatic "stash" palette synced with your Yarn Stash.',
          'Click New Palette inside Palettes to start with a completely empty 0-color palette and add colors from scratch.',
          'Solid, ombré, and marled yarns saved in your Yarn Stash appear right in your "stash" palette so you can paint or Fill all with them in one click.',
          'Inside the Warp or Weft color picker, you can also switch from Solid to Ombré or Marled, click Place, and drag across the color bar.',
        ],
      },
    ],
  },
  {
    id: 'notes',
    label: 'Project Notes',
    appPreview: 'notes',
    caption: 'Project Notes panel inside the Editor: single-project defaults with an optional "Multiple projects on one warp" toggle, Start/End fringe, Fixed gap length between projects, roll-up totals, Reed Sley Plan, Yarns Used, and Print Plan.',
    groups: [
      {
        title: 'Sett, dimensions, fringe, waste & take-up',
        tips: [
          'Choose inches (in) or centimeters (cm) at the top right of Project Notes. Selecting in uses EPI, PPI, Reed DPI, and Yardage (inches ÷ 36 = yards); selecting cm switches to EPC, PPC, Reed DPC, and Meterage (centimeters ÷ 100 = meters).',
          'Single-project mode is the default: enter Planned Weaving Width, Needed Finished Length, Start fringe, End fringe, Reed Length, Estimated Loom Waste, and Estimated Take Up to calculate Length Needed, Total Ends, and Total Picks.',
          'Once sett, reed dents, and Reed Length are entered, the Reed Sley Plan tells you ends per dent and centers your warp with equal empty dents on the left and right.',
        ],
      },
      {
        title: 'Multiple projects on one warp',
        tips: [
          'Toggle "Multiple projects on one warp" ON at the top of Project Notes to plan towels, scarves, runners, or samples sharing the same warp. Single-project drafts stay backwards-compatible — toggling ON seeds your first project type along with Start fringe and End fringe from your existing fields without losing data.',
          'Shared warp specs stay at the top: EPI/EPC, Reed DPI/DPC, Reed Length, Planned Weaving Width, Estimated Loom Waste, optional Default PPI/PPC, Threading repeats (Auto/Custom), Total Ends, and Reed Sley Plan.',
          'Add, remove, and reorder entries under "Project types on this warp" using the Up / Down controls to match the order on your loom. Each project type supports a name, quantity, finished length per piece, optional PPI/PPC override, optional take-up override (% / in / cm), Auto/Custom treadling repeats, calculated picks, and per-project finishing notes.',
          'Set Start fringe (outer), End fringe (outer), and Fixed gap length between projects. Fixed gaps are applied strictly between consecutive items ((N − 1) × fixed gap for N total items — for example, 5 items use 4 gaps) with zero fixed gap added at the very start or very end of the warp.',
          'Roll-up totals sum woven length, per-project take-up, Start & End fringe, fixed gaps between projects, and single-warp loom waste into Total Warp Length and Grand Total Picks. Yarns Used tracks warp-wide totals alongside a Per-Project Weft Share summary, while More notes holds warp-wide instructions separately from each project’s finishing notes.',
          'Click Print Plan inside Project Notes to preview and print a Warp Summary / Master Sheet on page 1 followed by each project type on its own separate sheet.',
        ],
      },
      {
        title: 'Double-Width Weaving',
        tips: [
          'Toggle Double Width anytime from Draft settings in the editor toolbar or via the checkbox inside the reed-width warning in Project Notes — both stay synced automatically.',
          'Enter your single-layer cloth EPI and full unfolded width: Enter the actual finished single-layer EPI (or EPC) of your cloth and the full unfolded width (for example, 60" wide at 8 EPI), rather than manually doubling the EPI in Project Notes.',
          'Why the app keeps single-layer EPI: Keeping your single-layer EPI ensures total warp ends, winding counts, and yarn yardage/meterage remain accurate for the full unfolded cloth.',
          'What Double Width does: It halves the on-loom reed width (width ÷ 2), doubles ends per dent in your Reed Sley Plan, reveals Fold: Left | Right inside Draft settings plus T / B toggles above the Tie-up, labels the active Fold and opposite Selvedge edges, splits the Drawdown into Top (T) top-right and Bottom (B) bottom-left, and shows directional shuttle travel (Selvedge → Fold / Fold → Selvedge) for sequences like T, B, B, T or B, T, T, B.',
        ],
      },
      {
        title: 'Repeats, yarns used, stash check & more notes',
        tips: [
          'Threading repeats and Treadling repeats start in Auto mode (calculated from your width/length and sett) or switch to Custom to enter your own repeat count, paste a custom threading sequence, and add any non-repeated border/lead-in warp ends — or bracket a repeat directly on the grid leaving edge threads outside.',
          'Yarns Used highlights Warp and Weft yardage (or meterage in cm mode) alongside Total yardage for each draft color and in the Total Yardage / Meterage Breakdown; grams are calculated automatically for yarns linked from your Yarn Stash using their length-to-grams ratio.',
          'Using the "stash" palette automatically links matching yarns in Yarns Used to your Yarn Stash; if multiple stash yarns share the same color, the dropdown filters to just those matching yarns.',
          'Use More notes (or Warp-wide & general notes in multi-project mode) at the bottom for wet-finishing steps, loom notes, or weaving reminders — everything saves with the draft and appears on your prints and PNG export.',
        ],
      },
    ],
  },
  {
    id: 'companions',
    label: 'Companions',
    appPreview: 'companions',
      caption: 'Warping Companion and Weaving Companion views feature collapsible session cards, pinned draft/treadling views, Total Heddles per Shaft calculations, and live progress tracking at the loom.',
    groups: [
      {
        title: 'Warping Companion (dressing the loom)',
        tips: [
          'Save a draft and click Warping in the Editor toolbar (or Warping Companion in your Library) — or click Warping directly from the /try toolbar in Try It Out mode.',
          'Pin the top Threading and tie-up box with "Pin while scrolling" so it stays visible as you move down the page; this pinned box always stays open.',
          'Follow Warp color order through every full, partial, and nested threading repeat (right-to-left, bottom-to-top) and track Total heddles per shaft right below it — combining drafted threading grid ends and active repeat counts into a clean per-shaft total and grand total, with optional "Currently on Shaft" / "Uniform on each shaft" inputs showing how many heddles to add or remove.',
          'Step through warp ends one by one in Now Threading and Threading controls & progress, inspect Threading order, center your warp in Reed sleying plan (supporting Double Width), and review Tie-up plan and Project details.',
          'Collapse or expand any section card below the pinned Threading and tie-up box using the chevron button in its header — collapse choices stay saved for your current browser session.',
        ],
      },
      {
        title: 'Weaving Companion, sticky Treadling column & Weave Complete',
        tips: [
          'Open Weaving in the Editor toolbar (or Weaving Companion in your Library) — or try it in the sandbox from the /try Editor toolbar.',
          'Toggle Treadling & Weft Column in the companion header to pin a live, scrollable side panel showing pick numbers, treadling squares, Double-Width T/B layer headers, weft color swatches, and nested repeat brackets while scrolling; this pinned panel stays open whenever enabled.',
          'Every main card in Weaving Companion (Now weaving, Weaving controls & progress, Treadling sequence, Drawdown and treadling, Weft & treadling repeat sets, Tie-up plan, Draft notes, and Finished weaving?) can be collapsed or expanded per session with the chevron button in its header.',
          'Click Weave Complete at the bottom of the Weaving Companion when weaving signed-in drafts to celebrate with confetti and open your Project Complete note card (saving completed projects, exporting, and printing remain disabled in Try It Out mode).',
          'User Settings (theme, UI style, and account controls) and Report Bug live in the header bar of both companions while keeping your active counters intact.',
        ],
      },
    ],
  },
  {
    id: 'completed',
    label: 'Project Complete',
    appPreview: 'completed',
    caption: 'Completed Project note card with on-demand Canvas draft preview from compact saved draft JSON, lazy Download PNG export, off-the-loom take-up and wet-finishing shrinkage metrics, finishing notes, and Yarn Stash deduction.',
    groups: [
      {
        title: 'Completing a weave & on-demand Library cards',
        tips: [
          'Click Weave Complete at the bottom of the Weaving Companion when you finish a project to save a Completed Project note card.',
          'Instead of storing bulky preview PNG images, Completed Projects store lightweight compact draft JSON and render crisp HTML5 Canvas previews on demand as cards enter your screen (older records with legacy previews upgrade automatically the next time you click Save Note Card).',
          'Completed projects appear at the top of the Completed projects section in your Library with newest completions listed first.',
          'Click Download PNG on any Completed Project note card to generate and save a full printable Draft Pattern Sheet PNG on demand.',
        ],
      },
      {
        title: 'Off-the-loom take-up, wet-finishing shrinkage & Yarn Stash deduction',
        tips: [
          'Enter Off-the-Loom Width and Off-the-Loom Length (measured off tension, prior to wet finishing) to calculate relaxation Take-Up (%) between On-Loom and Off-the-Loom dimensions.',
          'Enter Width After Wet Finishing and Length After Wet Finishing below those to calculate Wet-Finishing Shrinkage (%) strictly from your Off-the-Loom dimensions to your Wet-Finished dimensions.',
          'Add washing, fulling, or pressing reminders under Finishing Notes and click Save Note Card to keep them in your Library.',
          'Click Subtract Used Yarn from Stash to automatically deduct warp and weft yardage (plus proportional grams for linked stash yarns) from your Yarn Stash.',
        ],
      },
    ],
  },
  {
    id: 'library',
    label: 'Library & Stash',
    appPreview: 'library',
    caption: 'Library header with upload from .wif, saved draft cards (including Make a Copy of Draft), Completed Project cards rendered cleanly via on-demand Canvas previews, reusable loom settings, and Yarn Stash cards synced to your "stash" palette.',
    groups: [
      {
        title: 'Saved drafts, completed cards, duplicating & uploading .wif files',
        tips: [
          'Your Library shows every saved draft along with shaft/treadle counts and quick buttons to Open Draft, Make a Copy of Draft, or launch either Companion (use the Home icon in the Editor header to return to your Library anytime), plus Completed project cards with crisp on-demand Canvas previews.',
          'Click Make a Copy of Draft on any saved draft card to create an independent duplicate named "[Original Draft Name] (Copy)" preserving all threading, treadling, tie-ups, colors, notes, double-width settings, sinking-shaft state, treadle T / B toggles, and countermarch raised/sunk shaft assignments, then open it right in the Editor.',
          'Click upload from .wif in the Library header to load a .wif (or draft .json) file straight into the Editor for editing, notes, or saving.',
          'Your library holds up to 40 saved drafts at a time; delete older drafts or export .wif files anytime to make room for new patterns.',
        ],
      },
      {
        title: 'Loom settings & Yarn Stash',
        tips: [
          'Save your looms under Loom settings in the Library (shafts, treadles, Sinking Shaft Loom, Countermarch Loom, Tabletop/multiple peddles) and click Use in editor whenever starting a project.',
          'Include your stash to see if you have enough yardage for a project and to make your own custom color palette.',
          'Pick Solid, Ombré, or Marled yarn colors when adding items to Yarn Stash — every yarn color automatically builds your "stash" color palette in the Editor.',
        ],
      },
      {
        title: 'User Settings, version updates, bug reporting & privacy',
        tips: [
          'The User Settings menu sits in the upper-right corner on every page (Library, Draft Editor, Yarn Stash, Warping & Weaving Companions, About, Contact, and Privacy Policy) for quick access to Day/Night theme, UI style, and account settings.',
          'Change Email Address inside User Settings: Password accounts must confirm their current password first, and your existing email remains active until the confirmation link(s) from Supabase Auth are completed. Your profile email syncs automatically once verified.',
          'Self-service Account Deletion: Inside User Settings, scroll to Delete account and type DELETE to permanently remove your sign-in account and all saved drafts, revisions, yarn stash, color palettes, loom settings, companion sessions, and completed projects.',
          'Check the app version indicator and What’s New changelog from the footer or bottom of this Help guide to review recent updates; dismissing What’s New stores your last seen version locally (session-only in Try It Out mode).',
          'Row Level Security (RLS) isolates each signed-in user’s database records, and you can review data collection, third-party services, and exports anytime on the Privacy Policy page (/privacy). Use Report Bug (from the toolbar, companion header, User Settings, Help modal, or footer) to review toggleable non-sensitive diagnostics, click Copy Diagnostic Summary for plain-text/Markdown output, or submit directly — or reach out on the Contact page (/contact).',
        ],
      },
    ],
  },
  {
    id: 'exports',
    label: 'Exports',
    appPreview: 'exports',
    caption: 'Editor toolbar (Home → Library, Mirror / Flip, File (.wif / Liftplan .wif), History, Save, Export), Project Notes Print Plan preview, and the printable PNG pattern sheet.',
    groups: [
      {
        title: 'Saving drafts & Revision History',
        tips: [
          'Click Save (or press ⌘S / Ctrl+S) to save your draft, Project Notes (including any multi-project warp setup), and repeats to your Library.',
          'Every save records a timestamped snapshot under History in the Editor toolbar so you can restore an earlier version anytime.',
        ],
      },
      {
        title: 'Separate printable pages (Print Plan)',
        tips: [
          'Click Print Plan in Project Notes to preview your sheets, save as a PDF, or print (in Try It Out mode, Preview Plan is read-only — printing and Save as PDF are disabled until you sign in).',
          'For single-project drafts, Print Plan outputs one clean project sheet with sett, reed sley plan, yardage/meterage, notes, and ruled lines for handwritten loom notes.',
          'For multi-project warps, Print Plan outputs a Warp Summary / Master Sheet on Page 1 (shared warp specs, reed sley plan, spacing formula, sequence strip, roll-up totals, overview table, and warp-wide yarns), followed by each project on its own separate printable page with math breakdown, repeats/picks, spacing before/after, estimated weft share, finishing notes, piece check-off boxes, and loom note lines.',
        ],
      },
      {
        title: 'WIF 1.1 exchange (Tie-up & Liftplan) & printable PNG sheets',
        tips: [
          'Choose File → Save as .wif to download a standards-compliant WIF 1.1 file ([WEAVING], [COLOR TABLE], [THREADING], [TIEUP], [TREADLING], [TEXT], and [NOTES]) that opens cleanly across desktop and tablet weaving software. Tabletop / multiple treadles picks are written as comma-separated treadle lists (for example, 1=1,3).',
          'Choose File → Save as Liftplan (.wif) to export a standards-compliant WIF 1.1 Liftplan file (*_liftplan.wif) using [LIFTPLAN] and Rising Shed=1 (omitting [TIEUP] and [TREADLING]). Each pick explicitly lists the lifted shafts — automatically combining multi-treadle picks and converting sinking-shaft and countermarch (O/X) drafts for dobby and table looms.',
          'Both WIF 1.1 exports also store Project Fibre: Weave state (double-width mode, Fold side, T / B treadle toggles, filled cell display mode, marled/ombré colors, repeat brackets, Project Notes including multi-project warp fields, and full multiline notes) so re-importing restores everything cleanly. Liftplan exports re-import as rising-shed drafts so the woven cloth matches identically.',
          'Import standard WIF 1.1 files — including external [LIFTPLAN] drafts — from File → Open .wif file, inside the New draft modal, or using upload from .wif in your Library. External liftplan drafts with up to 18 unique lifts map to treadles; larger ones switch to direct tie-up + Tabletop / multiple treadles automatically.',
          'Click Export in the top toolbar to open Export to PNG options: choose Draft & notes, Draft only, or Notes only, and toggle individual Project Note checkboxes (Sett & dimensions, Reed sley plan, Repeats & thread totals, Project types & fixed gaps, Yarns used & warp/weft yardage, and More notes). Exported pattern sheets preserve numbered Tie-up treadle headers, active cell display mode, Double Width split drawdown / Fold & Selvedge labels / shuttle arrows, yarn colors, repeat brackets, loom badges, and highlighted Warp & Weft yardage.',
          'In Try It Out mode (/try), open Preview Plan inside Project Notes to inspect single- and multi-project layouts without leaving the sandbox. All saving, exporting, and printing actions — Save, Save as PDF, Print, sett preset saving, .wif / Liftplan export, and PNG export — are disabled until you sign in.',
        ],
      },
    ],
  },
];

export default function HelpDialogModal({ open, onOpenChange, defaultTab = 'drafting' }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const location = useLocation();
  const isTryMode =
    location.pathname === '/try' || location.pathname.startsWith('/try/');

  useEffect(() => {
    if (open) {
      setActiveTab(defaultTab);
    }
  }, [open, defaultTab]);

  const current = SECTIONS.find((s) => s.id === activeTab) || SECTIONS[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader className="space-y-1">
          <DialogTitle className="font-heading text-xl text-foreground">
            Project Fibre: Weave Guide
          </DialogTitle>
          <p className="text-xs text-muted-foreground font-body">
            Practical guides for drafting, Warp &amp; Weft Color Sett, local demo mode, notes, companions, project complete, library tools, yarn stash, account settings, and WIF 1.1 exports.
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
          {(current.figure || current.appPreview) && (
            <figure className="space-y-2 rounded-2xl border border-border bg-muted/20 p-3">
              {current.figure && (
                <div className="flex flex-wrap items-center justify-center gap-3 overflow-x-auto">
                  <HelpDraftPreview highlight={current.figure} />
                  {current.secondaryFigure && (
                    <HelpDraftPreview highlight={current.secondaryFigure} />
                  )}
                </div>
              )}
              {current.appPreview && <HelpAppPreviews kind={current.appPreview} />}
              {current.caption && (
                <figcaption className="px-1 font-body text-[11px] leading-snug text-muted-foreground">
                  {current.caption}
                </figcaption>
              )}
            </figure>
          )}

          {current.id === 'drafting' && (
            <div className="manila-folder-compact rounded-xl border border-primary/35 bg-primary/5 p-3.5">
              <a
                href="https://blog.projectfibre.com/#/post/how-to-read-a-weaving-draft"
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-xs leading-relaxed font-bold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary block"
              >
                <strong>
                  Do you need help learning how to read a weaving draft? Try reading this post and interacting with our interactive learning draft! Happy learning, weavers!
                </strong>
              </a>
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

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs font-body text-muted-foreground">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums">
                Version {APP_VERSION} ({APP_BUILD_LABEL})
              </span>
              <span aria-hidden="true" className="text-border">&middot;</span>
              <button
                type="button"
                onClick={() => setWhatsNewOpen(true)}
                className="font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary cursor-pointer"
              >
                What&rsquo;s New
              </button>
              <span aria-hidden="true" className="text-border">&middot;</span>
              <ReportBugButton
                asTextLink
                label="Report Bug"
                className="text-primary decoration-primary/40 hover:decoration-primary"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://projectfibre.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
              >
                Project Fibre Overview
              </a>
              <a
                href="https://blog.projectfibre.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
              >
                Project Fibre Blog
              </a>
            </div>
          </div>
        </div>
      </DialogContent>
      <WhatsNewModal
        open={whatsNewOpen}
        onOpenChange={setWhatsNewOpen}
        isTryMode={isTryMode}
        onDismiss={() => {
          markVersionSeen(APP_VERSION, { isTryMode });
          setWhatsNewOpen(false);
        }}
      />
    </Dialog>
  );
}
