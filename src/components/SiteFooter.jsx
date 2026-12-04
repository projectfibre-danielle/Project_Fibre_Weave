import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Info, Mail, ShieldCheck } from 'lucide-react';

export default function SiteFooter() {
  const year = new Date().getFullYear();
  const { pathname } = useLocation();
  // Home and Library feature Giving Fibre prominently in their top headers; all other pages show it here.
  const hasTopGivingFibre = pathname === '/' || pathname === '/library';

  return (
    <footer className="border-t border-border bg-card/70 px-4 py-4 font-body text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <p className="text-center sm:text-left">
          &copy; {year} Project Fibre. All rights reserved.
        </p>

        <nav
          aria-label="Footer links"
          className="flex flex-wrap items-center gap-4"
        >
          {!hasTopGivingFibre && (
            <a
              href="https://ko-fi.com/projectfibre"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Giving Fibre</span>
            </a>
          )}
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 transition-colors whitespace-nowrap"
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>About</span>
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 transition-colors whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Contact</span>
          </Link>
          <Link
            to="/privacy"
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Privacy Policy</span>
          </Link>
        </nav>
      </div>
    </footer>
  );
}
