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
              Privacy Policy
            </h1>
            <p className="font-body text-xs text-muted-foreground">
              Last Updated: December 4, 2026
            </p>
            <p className="font-body text-sm leading-relaxed text-muted-foreground pt-1">
              <strong className="text-foreground">Project Fibre: Weave</strong> (&ldquo;we,&rdquo;
              &ldquo;our,&rdquo; or &ldquo;us&rdquo;) respects your privacy and is committed to protecting
              the information you share when using <strong className="text-foreground">Project Fibre: Weave</strong>{' '}
              (the &ldquo;Service&rdquo;).
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              1. We Do Not Sell Your Personal Information
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We <strong className="text-foreground">do not</strong> sell, rent, or trade your personal
              information, account details, or user-created content to data brokers, advertisers, or third
              parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              2. Information We Collect
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Depending on how you use the Service, we may collect:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 font-body text-sm leading-relaxed text-muted-foreground">
              <li>
                <strong className="text-foreground">Account Information:</strong> When you sign in
                (for example, via OAuth/email authentication), we receive basic account identifiers such as
                your email address, display name, or user ID needed to manage your account and session.
              </li>
              <li>
                <strong className="text-foreground">User Content &amp; App Data:</strong> Information you
                create, save, or upload within the Service—such as weaving drafts, yarn stash entries, loom
                settings, color palettes, notes, completed project records, or companion session data—is
                stored so you can access your work across sessions.
              </li>
              <li>
                <strong className="text-foreground">Technical &amp; Usage Data:</strong> Basic technical
                information (such as browser type, device type, error logs, or general request metadata) may
                be processed to keep the Service secure, reliable, and functioning properly.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              3. How We Use Information
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We use your information only to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 font-body text-sm leading-relaxed text-muted-foreground">
              <li>Provide, operate, maintain, and improve the Service.</li>
              <li>Authenticate your account and enforce account rules (such as per-user draft limits).</li>
              <li>Respond to support requests or questions you send us.</li>
              <li>Protect the security and integrity of the Service.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              4. Third-Party Services &amp; External Links
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We use third-party infrastructure to run the Service—for example,{' '}
              <strong className="text-foreground">Supabase</strong> for authentication and database
              hosting, and our web hosting provider for serving the application. These providers process
              data under their own privacy terms to deliver their services to us.
            </p>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              The Service may also include links to external websites or platforms, such as{' '}
              <a
                href="https://ko-fi.com/projectfibre"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary hover:underline underline-offset-4"
              >
                Ko-fi (Giving Fibre)
              </a>{' '}
              for optional support/donations. Once you click an external link, you leave our Service and
              are governed by that third party&apos;s privacy policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              5. Data Retention, Export &amp; Deletion
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We retain your account data and saved content for as long as your account is active or as
              needed to operate the Service. You can export drafts as standard <code>.wif</code> or{' '}
              <code>.png</code> files directly in the workspace. If you want to update or delete your
              account or saved drafts/data, contact us at{' '}
              <a
                href="mailto:danielle@projectfibre.com"
                className="font-medium text-primary hover:underline underline-offset-4"
              >
                danielle@projectfibre.com
              </a>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              6. Security
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We take reasonable technical and organizational measures to protect your information,
              including access controls and row-level security policies on stored data. However, no method
              of transmission or storage over the internet is 100% secure.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              7. Children&apos;s Privacy
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              The Service is not intended for children under 13 (or 16, depending on your region), and we
              do not knowingly collect personal information from children under that age.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              8. Changes to This Policy
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We may update this Privacy Policy from time to time. When we do, we will update the
              &ldquo;Last Updated&rdquo; date at the top of this page.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              9. Contact Us
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              If you have questions about this Privacy Policy or your data, contact{' '}
              <strong className="text-foreground">Project Fibre: Weave</strong> at{' '}
              <a
                href="mailto:danielle@projectfibre.com"
                className="font-medium text-primary hover:underline underline-offset-4"
              >
                danielle@projectfibre.com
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
