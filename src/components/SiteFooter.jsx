import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Globe, Heart, History, Info, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import {
  APP_BUILD_LABEL,
  APP_VERSION,
  getLastSeenVersion,
  markVersionSeen,
} from '@/lib/appVersion';
import WhatsNewModal from '@/components/WhatsNewModal';
import ReportBugButton from '@/components/ReportBugButton';

const WORKSPACE_ROUTE_PREFIXES = ['/editor', '/library', '/stash', '/companion', '/completed'];

export default function SiteFooter() {
  const year = new Date().getFullYear();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const isTryMode = location.pathname === '/try' || location.pathname.startsWith('/try/');
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);

  useEffect(() => {
    const isWorkspaceRoute = WORKSPACE_ROUTE_PREFIXES.some((prefix) =>
      location.pathname.startsWith(prefix),
    );
    if (!isAuthenticated || !isWorkspaceRoute || isTryMode) return;
    if (getLastSeenVersion({ isTryMode: false }) !== APP_VERSION) {
      setWhatsNewOpen(true);
    }
  }, [isAuthenticated, isTryMode, location.pathname]);

  const handleDismissWhatsNew = () => {
    markVersionSeen(APP_VERSION, { isTryMode });
    setWhatsNewOpen(false);
  };

  return (
    <>
      <footer className="relative z-10 border-t border-border bg-card/70 px-4 py-4 font-body text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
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
            <span aria-hidden="true" className="text-border">&middot;</span>
            <span
              className="tabular-nums text-muted-foreground whitespace-nowrap"
              title={`Build date: ${APP_BUILD_LABEL}`}
            >
              v{APP_VERSION}
            </span>
            <span aria-hidden="true" className="text-border">&middot;</span>
            <button
              type="button"
              onClick={() => setWhatsNewOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-sm py-0.5 font-medium text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors whitespace-nowrap"
            >
              <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>What&rsquo;s New</span>
            </button>
            <span aria-hidden="true" className="text-border">&middot;</span>
            <ReportBugButton asTextLink label="Report Bug" />
          </div>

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
            <span>Blog</span>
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
    <WhatsNewModal
      open={whatsNewOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          handleDismissWhatsNew();
        } else {
          setWhatsNewOpen(true);
        }
      }}
      onDismiss={handleDismissWhatsNew}
      isTryMode={isTryMode}
    />
  </>
  );
}
