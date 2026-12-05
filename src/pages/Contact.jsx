import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Heart, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import { toast } from 'sonner';

const CONTACT_EMAIL = 'danielle@projectfibre.com';

export default function Contact() {
  const { isAuthenticated } = useAuth();
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      toast.success('Email address copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Please copy the email address manually.');
    }
  };

  return (
    <div className="flex-1 bg-background p-4 md:p-8">
      <div className="mx-auto max-w-2xl space-y-6">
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
          <Link
            to="/"
            className="font-heading text-sm text-foreground hover:text-primary transition-colors"
          >
            Project Fibre: Weave
          </Link>
        </div>

        <section className="manila-folder rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5 md:p-8">
          <header className="space-y-2 border-b border-border/70 pb-4">
            <p className="font-body text-xs font-semibold uppercase tracking-wider text-primary">
              Get in touch
            </p>
            <h1 className="font-heading text-2xl md:text-3xl text-foreground">
              Contact Project Fibre: Weave
            </h1>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Have questions, feedback, feature suggestions, or an account data request? Reach out directly by email anytime.
            </p>
          </header>

          <div className="manila-folder-compact rounded-xl border border-border bg-muted/30 p-4 space-y-3">
            <p className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Email
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 font-body text-base font-semibold text-primary hover:underline underline-offset-4"
              >
                <Mail className="h-4 w-4 shrink-0" />
                <span>{CONTACT_EMAIL}</span>
              </a>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyEmail}
                  className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy email'}
                </Button>
                <Button asChild size="sm" className="rounded-full gap-1.5">
                  <a href={`mailto:${CONTACT_EMAIL}`}>Send email</a>
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4 font-body text-xs text-muted-foreground">
            <span>Looking to support Project Fibre: Weave?</span>
            <a
              href="https://ko-fi.com/projectfibre"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-4"
            >
              <Heart className="h-3.5 w-3.5" /> Giving Fibre on Ko-fi
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
