import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import SampleDraftPreview from '@/components/landing/SampleDraftPreview';
import { useAuth } from '@/lib/AuthContext';
import ProfileMenu from '@/components/account/ProfileMenu';
import HelpDialog from '@/components/weaving/HelpDialog';

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 py-5">
        <Link
          to="/"
          className="font-heading text-base tracking-tight text-foreground whitespace-nowrap shrink-0 hover:text-primary transition-colors"
        >
          Project Fibre: Weave
        </Link>
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <>
              <Link
                to="/library"
                className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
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
                className="font-body text-sm font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
              >
                Sign in
              </Link>
              <Button asChild size="sm" className="rounded-full font-body font-medium gap-1.5 whitespace-nowrap shrink-0">
                <Link to="/editor" state={{ newDraft: true }}>
                  New Draft <ArrowRight className="h-3.5 w-3.5" />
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
            <Button asChild size="lg" className="rounded-full font-body font-medium gap-2 px-7 whitespace-nowrap">
              <Link to="/editor" state={{ newDraft: true }}>
                Start weaving <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            {isAuthenticated ? (
              <Button asChild variant="outline" size="lg" className="rounded-full font-body font-medium border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap">
                <Link to="/library">My library</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" size="lg" className="rounded-full font-body font-medium border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap">
                <Link to="/login">Sign in</Link>
              </Button>
            )}
          </div>
        </section>

        <section className="rounded-[2rem] border border-border bg-card p-5 shadow-sm md:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div>
              <h2 className="font-heading text-base text-foreground">
                Sample multi-shaft draft
              </h2>
              <p className="font-body text-xs text-muted-foreground">
                Threading, tie-up, treadling, and drawdown together
              </p>
            </div>
            <HelpDialog defaultTab="drafting" label="Weaving guide" />
          </div>
          <div className="overflow-auto pt-1">
            <div className="pointer-events-none inline-block select-none">
              <SampleDraftPreview />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center font-body text-xs text-muted-foreground">
        Project Fibre: Weave — by a weaver, for weavers
      </footer>
    </div>
  );
}
