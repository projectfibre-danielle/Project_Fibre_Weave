import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';

export default function PrivacyPolicy() {
  const { isAuthenticated } = useAuth();
  const year = new Date().getFullYear();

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
          <span className="font-heading text-sm text-foreground">Project Fibre: Weave</span>
        </div>

        <article className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6 md:p-8">
          <header className="space-y-2 border-b border-border/70 pb-4">
            <div className="inline-flex items-center gap-2 text-primary">
              <ShieldCheck className="h-5 w-5" />
              <span className="font-body text-xs font-semibold uppercase tracking-wider">
                Privacy Policy
              </span>
            </div>
            <h1 className="font-heading text-2xl md:text-3xl text-foreground">
              Your drafts and personal information stay yours
            </h1>
            <p className="font-body text-xs text-muted-foreground">
              Effective {year} · Project Fibre
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              1. We do not share or sell your data
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Project Fibre does not sell, rent, trade, or share your personal information, email address,
              weaving drafts, yarn stash, palettes, or project notes with other companies, advertisers,
              or data brokers. Your creative work and account details are never used for third-party
              marketing or ad targeting.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              2. Information we store to run the app
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 font-body text-sm leading-relaxed text-muted-foreground">
              <li>
                <strong className="text-foreground">Account information:</strong> When you create an
                account or sign in with Google, we store your email address, display name, and
                authentication identifier solely to keep your library private and accessible to you.
              </li>
              <li>
                <strong className="text-foreground">Drafts and workspace data:</strong> Weaving
                drafts, revision history, loom presets, color palettes, yarn stash entries, project
                notes, and warping/weaving companion progress that you choose to save are stored
                under your account so they sync across your devices.
              </li>
              <li>
                <strong className="text-foreground">Local preferences:</strong> Interface style
                (&ldquo;Classic&rdquo; or &ldquo;Let&apos;s Get Kraken&rdquo;) and Day/Night theme
                choices are saved locally in your browser.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              3. Infrastructure &amp; security
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Account authentication and database storage are hosted through our cloud database
              provider using encrypted connections and per-user access controls, so only your
              signed-in account can access or modify your saved records. We do not embed third-party
              advertising trackers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              4. Your control, exports &amp; deletion
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              You can export your patterns at any time as standard <code>.wif</code> files or
              printable <code>.png</code> sheets, and you can delete drafts, loom settings,
              palettes, or yarn stash entries directly from your workspace. To request full deletion
              of your account and stored data, reach out through{' '}
              <a
                href="https://ko-fi.com/projectfibre"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary hover:underline"
              >
                Giving Fibre on Ko-fi
              </a>
              .
            </p>
          </section>

          <footer className="border-t border-border/70 pt-4 font-body text-xs text-muted-foreground">
            &copy; {year} Project Fibre. All rights reserved.
          </footer>
        </article>
      </div>
    </div>
  );
}
