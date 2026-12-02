import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sparkles, ArrowRight } from 'lucide-react';
import SampleDraftPreview from '@/components/landing/SampleDraftPreview';
import { useAuth } from '@/lib/AuthContext';
import ProfileMenu from '@/components/account/ProfileMenu';

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5">
        <span className="flex items-center gap-2 font-heading text-base font-bold text-primary">
          <Sparkles className="h-4 w-4" /> Project Fibre: Weave
        </span>
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <Button asChild variant="ghost" size="sm" className="rounded-full font-heading text-primary hover:bg-primary/10">
                <Link to="/library">My library</Link>
              </Button>
              <ProfileMenu />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="rounded-full font-heading text-primary hover:bg-primary/10">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm" className="rounded-full font-heading gap-1.5">
                <Link to="/editor">
                  Open the editor <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-14">
        <section className="pb-10 pt-6 text-center md:pt-14">
          <h1 className="font-heading text-4xl font-extrabold tracking-tight text-foreground md:text-6xl">
            Project Fibre: Weave
          </h1>
          <p className="mx-auto mt-5 max-w-2xl font-body text-base leading-relaxed text-muted-foreground md:text-lg">
            A Weaving Draft making application made by a weaver for weavers.
          </p>
          <p className="mt-2 font-heading text-lg font-semibold text-primary md:text-2xl">
            Make your draft your way.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="rounded-full font-heading gap-2 px-7">
              <Link to="/editor" state={{ newDraft: true }}>
                Start weaving <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            {isAuthenticated ? (
              <Button asChild variant="outline" size="lg" className="rounded-full font-heading border-primary/30 text-primary hover:bg-primary/10">
                <Link to="/library">My library</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" size="lg" className="rounded-full font-heading border-primary/30 text-primary hover:bg-primary/10">
                <Link to="/login">Sign in</Link>
              </Button>
            )}
          </div>
        </section>

        <section className="rounded-[2rem] border border-border bg-card p-4 shadow-sm md:p-8">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-heading text-sm font-semibold text-muted-foreground">
              An example draft, drawn by the editor
            </p>
            <p className="font-body text-xs text-muted-foreground">
              Threading, tie-up, treadling and drawdown together
            </p>
          </div>
          <div className="overflow-auto">
            <div className="pointer-events-none inline-block select-none">
              <SampleDraftPreview />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center font-heading text-xs text-muted-foreground">
        Project Fibre: Weave; by a weaver for weavers
      </footer>
    </div>
  );
}
