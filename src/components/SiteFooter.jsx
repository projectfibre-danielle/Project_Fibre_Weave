import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShieldCheck } from 'lucide-react';

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card/50 px-4 py-4 font-body text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <p className="text-center sm:text-left">
          &copy; {year} Project Fibre. All rights reserved.
        </p>

        <nav
          aria-label="Footer links"
          className="flex flex-wrap items-center gap-4"
        >
          <a
            href="https://ko-fi.com/projectfibre"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline underline-offset-4 transition-colors"
          >
            <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Giving Fibre</span>
          </a>
          <Link
            to="/privacy"
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 transition-colors"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Privacy Policy</span>
          </Link>
        </nav>
      </div>
    </footer>
  );
}
