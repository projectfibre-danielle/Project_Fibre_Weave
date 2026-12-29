import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { APP_BUILD_LABEL, APP_VERSION, CHANGELOG_RELEASES } from '@/lib/appVersion';

export default function WhatsNewModal({
  open,
  onOpenChange,
  onDismiss,
  isTryMode = false,
}) {
  const handleDismiss = () => {
    if (typeof onDismiss === 'function') {
      onDismiss();
    } else if (typeof onOpenChange === 'function') {
      onOpenChange(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          handleDismiss();
        } else if (typeof onOpenChange === 'function') {
          onOpenChange(true);
        }
      }}
    >
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader className="space-y-1 text-left">
          <p className="font-body text-xs font-medium tabular-nums text-muted-foreground">
            v{APP_VERSION} &middot; {APP_BUILD_LABEL}
          </p>
          <DialogTitle className="font-heading text-xl text-foreground">
            What&rsquo;s New in Project Fibre: Weave
          </DialogTitle>
          <DialogDescription className="font-body text-xs text-muted-foreground">
            Recent improvements to drafting, color setts, and loom planning.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {CHANGELOG_RELEASES.map((release, idx) => (
            <section
              key={release.version}
              className={idx > 0 ? 'border-t border-border/70 pt-4 space-y-2.5' : 'space-y-2.5'}
            >
              <div className="space-y-0.5">
                <p className="font-body text-[11px] font-semibold uppercase tracking-wider tabular-nums text-primary">
                  Version {release.version} &middot; {release.date}
                </p>
                <h3 className="font-heading text-base text-foreground">
                  {release.title}
                </h3>
              </div>

              <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground font-body">
                {release.highlights.map((item) => (
                  <li key={item.heading} className="flex gap-2">
                    <span className="text-primary font-semibold" aria-hidden="true">
                      &middot;
                    </span>
                    <span>
                      <strong className="font-medium text-foreground">{item.heading}:</strong>{' '}
                      {item.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
          <span className="font-body text-[11px] text-muted-foreground tabular-nums">
            {isTryMode
              ? `v${APP_VERSION} · Try It Out (local dismissal only)`
              : `v${APP_VERSION} · Built ${APP_BUILD_LABEL}`}
          </span>
          <Button type="button" size="sm" onClick={handleDismiss}>
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
