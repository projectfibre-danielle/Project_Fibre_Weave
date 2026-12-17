import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import ProfileMenu from '@/components/account/ProfileMenu';

// Clean section structure so copy updates are easy to adjust anytime.
const ABOUT_PARAGRAPHS = [
  'Project Fibre: Weave is more than just a weaving draft making application, it’s a companion there with you every step of the way. What begins as either a draft or your yarns stash also has the notes weavers need to make a draft become a pattern.',
  'Project Fibre: Weave uses EPI and DPI to calculate a reed sleying plan for you. Enter your loom waste, projected take-up, fringe length, and length needed and it will calculate the total yardage needed for your warp. In notes you can enter in the weaving width and it will calculate the yardage you need based on PPI, weaving width, length needed, and projected take-up (that is the shrinking in length once taken off the loom).',
  'Based on your weaving width and EPI Project Fibre: Weave will calculate for you your total ends and also how many threading repeats will be needed. Based on your needed weaving length (once wet finished), projected take up, and PPI (picks per inch) Project Fibre: Weave will calculate for you how many treadling repeats you’ll need to do. That being said you can also choose to do custom threading and treadling repeats, either by entering it in notes or by selecting it in the draft.',
  'There in your notes the warp and weft colors you chose creates “Yarns Used.” There you can enter the yarn you’ll be using for the project and Project Fibre: Weave will tell you the yardage needed for warp and for weft and also grand total. If you already included your yarn stash in Project Fibre: Weave you can choose your yarn stash’s colors as your color palette by going to palettes and selecting “use” on the “Stash” palette generated from your yarn stash. If you’ve chosen yarns from your stash Project Fibre: Weave will helpfully tell you if you have enough yardage for your project.',
  'Once your draft is made and you have your yarn prepared, you can use the warping companion to help you keep track of the thread color order, and also the threading order as you’re threading the warp. There in the warping companion is also your reed sleying plan and your tie-up plan. If you have a countermarch loom the countermarch setting will keep track of what you need to lift and what you need to sink.',
  'Once you’re done with warping, threading, sleying the reed, and tying up your treadle peddles you can use the Weaving Companion of Project Fibre: Weave. The weaving companion is with you each pick, helpfully tell you which yarn and which treadle is needed for each pick, and also how many treadling repeats will be needed for your weave. If you have a tabletop loom you can choose to select “tabletop loom/multiple treadle peddles” and do a direct tie up (treadle one to shaft one, treadle two to shaft two, etc) and fill out your treadling as you would usually do the tie up of the draft, this way the Project Fibre: Weave will tell you which shafts need to be lifted pick by pick in larger print for ease of reading as your weaving. If you chose to do a tie-up and treadling the way it would be drafted ordinarily for a multishaft loom with the assumption of rising shafts with treadle peddles the great news is that each pick does say which shafts are lifted with the corresponding treadle peddle.',
  'Project Fibre: Weave also supports Double Width weaving (two layers woven at once with one folded edge and one open selvedge edge). Toggle Double Width in the main toolbar—or inside the reed-width warning in Project Notes—to halve your on-loom reed width while keeping your single-layer EPI/EPC and full unfolded width intact for accurate total ends and yarn yardage or meterage, and automatically double the ends per dent in your Reed Sley Plan. Double Width also reveals a segmented Fold: Left | Right control (automatically marking the opposite edge as Selvedge) and a T / B layer toggle directly above each tie-up column so you can assign pedals to the Top layer (T) or Bottom layer (B), preview Top (T) in the top-right and Bottom (B) in the bottom-left with sequential Selvedge → Fold / Fold → Selvedge shuttle travel (such as T, B, B, T or B, T, T, B) across Rising Shaft, Sinking Shaft, Countermarch, and Multi-Treadle looms, while preserving all underlying draft data and exporting cleanly to PNG.',
];

export default function About() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex-1 bg-background p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
          >
            <Link to={isAuthenticated ? '/library' : '/'}>
              <ArrowLeft className="h-3.5 w-3.5" />
              {isAuthenticated ? 'Back to library' : 'Back to home'}
            </Link>
          </Button>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="font-heading text-sm text-foreground hover:text-primary transition-colors"
            >
              Project Fibre: Weave
            </Link>
            <ProfileMenu />
          </div>
        </div>

        <article className="manila-folder rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6 md:p-8">
          <header className="space-y-2 border-b border-border/70 pb-4">
            <p className="font-body text-xs font-semibold uppercase tracking-wider text-primary">
              Made by a weaver, for weavers
            </p>
            <h1 className="font-heading text-2xl md:text-3xl text-foreground">
              About Project Fibre: Weave
            </h1>
          </header>

          <div className="space-y-4 font-body text-sm leading-relaxed text-muted-foreground">
            {ABOUT_PARAGRAPHS.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border/70 pt-5">
            <Button asChild size="sm" className="rounded-full gap-1.5">
              <Link to={isAuthenticated ? '/editor' : '/login'} state={isAuthenticated ? { newDraft: true } : undefined}>
                {isAuthenticated ? 'Start a New Draft' : 'Sign in to Start Weaving'}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
            >
              <a href="https://ko-fi.com/projectfibre" target="_blank" rel="noopener noreferrer">
                <Heart className="h-3.5 w-3.5" /> Giving Fibre
              </a>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              <a href="https://projectfibre.com" target="_blank" rel="noopener noreferrer">
                Project Fibre Overview
              </a>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              <a href="https://blog.projectfibre.com" target="_blank" rel="noopener noreferrer">
                Blog
              </a>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              <Link to="/contact">Contact</Link>
            </Button>
          </div>
        </article>
      </div>
    </div>
  );
}
