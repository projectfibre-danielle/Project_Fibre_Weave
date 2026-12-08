import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Globe, Heart, Info, Mail, ShieldCheck } from 'lucide-react';

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 border-t border-border bg-card/70 px-4 py-4 font-body text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <p className="text-center sm:text-left">
          &copy; {year}{' '}
          <a
            href="https://projectfibre.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground transition-colors"
          >
            Project Fibre
          </a>
          . All rights reserved.
        </p>

        <nav
          aria-label="Footer links"
          className="flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <a
            href="https://projectfibre.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap"
          >
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Project Fibre</span>
          </a>
          <a
            href="https://blog.projectfibre.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Tutorials</span>
          </a>
          <a
            href="https://ko-fi.com/projectfibre"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap"
          >
            <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Giving Fibre</span>
          </a>
          <Link
            to="/about"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap"
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>About</span>
          </Link>
          <Link
            to="/contact"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Contact</span>
          </Link>
          <Link
            to="/privacy"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Privacy Policy</span>
          </Link>
        </nav>
      </div>
    </footer>
  );
}
