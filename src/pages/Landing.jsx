import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Heart } from 'lucide-react';
import SampleDraftPreview from '@/components/landing/SampleDraftPreview';
import { useAuth } from '@/lib/AuthContext';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex-1 bg-background">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
        <div className="flex flex-wrap items-center gap-5">
          <Link
            to="/"
            className="font-heading text-base tracking-tight text-foreground whitespace-nowrap shrink-0 hover:text-primary transition-colors"
          >
            Project Fibre: Weave
          </Link>
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4">
            <a
              href="https://projectfibre.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Project Fibre
            </a>
            <a
              href="https://blog.projectfibre.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Blog
            </a>
            <Link
              to="/about"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              About
            </Link>
            <Link
              to="/contact"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Contact
            </Link>
            <Link
              to="/privacy"
              className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Privacy Policy
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full font-body font-semibold gap-1.5 border-primary/40 bg-card/90 text-foreground hover:bg-card whitespace-nowrap shrink-0"
          >
            <a href="https://ko-fi.com/projectfibre" target="_blank" rel="noopener noreferrer">
              <Heart className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
              Giving Fibre
            </a>
          </Button>
          {isAuthenticated ? (
            <>
              <Link
                to="/library"
                className="font-body text-sm font-medium text-foreground/80 hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors px-1"
              >
                My library
              </Link>
              <Button asChild size="sm" className="rounded-full font-body font-medium gap-1.5 whitespace-nowrap shrink-0">
                <Link to="/editor" state={{ newDraft: true }}>
                  New Draft <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <ProfileMenu />
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="font-body text-sm font-medium text-foreground/80 hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors px-1"
              >
                Sign in
              </Link>
              <Button asChild size="sm" className="rounded-full font-body font-medium gap-1.5 whitespace-nowrap shrink-0">
                <Link to="/try">
                  Try Editor <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-16">
        <section className="pb-10 pt-8 text-center md:pt-14">
          <h1 className="mx-auto max-w-3xl font-heading text-4xl tracking-tight text-foreground md:text-6xl">
            Project Fibre: Weave
          </h1>
          <p className="mx-auto mt-5 max-w-2xl font-body text-base leading-relaxed text-muted-foreground md:text-lg">
            A weaving draft workspace made by a weaver, for weavers.
          </p>
          <p className="mt-2 font-heading text-xl text-primary md:text-2xl">
            Make your draft your way.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {isAuthenticated ? (
              <>
                <Button asChild size="lg" className="rounded-full font-body font-medium gap-2 px-7 whitespace-nowrap">
                  <Link to="/editor" state={{ newDraft: true }}>
                    Start weaving <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-full font-body font-medium border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap">
                  <Link to="/library">My library</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="lg" className="rounded-full font-body font-medium gap-2 px-7 whitespace-nowrap">
                  <Link to="/try">
                    Try the Editor <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-full font-body font-medium border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap">
                  <Link to="/login">Sign in</Link>
                </Button>
              </>
            )}
          </div>
          {!isAuthenticated && (
            <p className="mt-3 font-body text-xs text-muted-foreground">
              No account required — runs locally in your browser with live Reed Sley Plan &amp; Yardage calculations. Sign in to save or export.
            </p>
          )}
        </section>

        <section className="manila-folder rounded-[2rem] border border-border bg-card p-5 shadow-sm md:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div>
              <h2 className="font-heading text-base text-foreground">
                Sample multi-shaft draft
              </h2>
              <p className="font-body text-xs text-muted-foreground">
                Threading, tie-up, treadling, and drawdown together
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isAuthenticated && (
                <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
                  <Link to="/try">
                    Try interactively <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
              <HelpDialog defaultTab="drafting" label="Weaving guide" />
            </div>
          </div>
          <div className="overflow-auto pt-1">
            <div className="pointer-events-none inline-block select-none">
              <SampleDraftPreview />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="workspace-guide-heading"
          className="mt-10 grid gap-5 md:grid-cols-3"
        >
          <h2 id="workspace-guide-heading" className="sr-only">
            Multi-shaft weaving draft tools and loom companions
          </h2>

          <article className="manila-folder rounded-2xl border border-border bg-card p-5 shadow-sm space-y-2">
            <h3 className="font-heading text-lg text-foreground">
              Interactive Draft Editor
            </h3>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Draft 2 to 16 shafts and 2 to 18 treadles with right-to-left threading, rising or sinking shaft looms, countermarch tie-ups, nested repeat brackets, Turn Draft, and live drawdown previews.
            </p>
          </article>

          <article className="manila-folder rounded-2xl border border-border bg-card p-5 shadow-sm space-y-2">
            <h3 className="font-heading text-lg text-foreground">
              Project Notes, WIF &amp; PNG
            </h3>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Calculate EPI/PPI sett, centered reed sleying plans, warp and weft yardage, and link solid, ombr&eacute;, or marled Yarn Stash colors. Import or export standard <code>.wif</code> and printable PNG sheets anytime.
            </p>
          </article>

          <article className="manila-folder rounded-2xl border border-border bg-card p-5 shadow-sm space-y-2">
            <h3 className="font-heading text-lg text-foreground">
              Warping &amp; Weaving Companions
            </h3>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Step through warp color repeat sets on your warping board, track every pick and treadle at the loom, and record wet-finishing shrinkage and take-up on Completed Project note cards.
            </p>
          </article>
        </section>

        <section className="manila-folder mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-heading text-lg text-foreground">
                New to reading weaving drafts?
              </h2>
              <p className="font-body text-sm leading-relaxed text-muted-foreground">
                <a
                  href="https://blog.projectfibre.com/#/post/how-to-read-a-weaving-draft"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
                >
                  Do you need help learning how to read a weaving draft? Try reading this post and interacting with our interactive learning draft! Happy learning, weavers!
                </a>
              </p>
            </div>
            <HelpDialog defaultTab="drafting" label="Open drafting help" />
          </div>
        </section>
      </main>
    </div>
  );
}
