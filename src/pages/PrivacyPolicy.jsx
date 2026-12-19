import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import ProfileMenu from '@/components/account/ProfileMenu';

export default function PrivacyPolicy() {
  const { isAuthenticated } = useAuth();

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
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-heading text-sm text-foreground">Project Fibre: Weave</span>
            <ProfileMenu />
          </div>
        </div>

        <article className="manila-folder rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6 md:p-8">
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
              <strong>Effective as of:</strong> December 18, 2026 &middot;{' '}
              <strong>Last Updated:</strong> December 18, 2026
            </p>
            <p className="font-body text-sm leading-relaxed text-muted-foreground pt-1">
              <strong className="text-foreground">Project Fibre: Weave</strong> (&ldquo;we,&rdquo;
              &ldquo;our,&rdquo; or &ldquo;us&rdquo;) respects your privacy and is committed to being clear
              about how your information is handled when you use{' '}
              <strong className="text-foreground">Project Fibre: Weave</strong> (the &ldquo;Service&rdquo;).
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
              2. What Personal Data Is Collected
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We collect only what is needed to run the Service, separated into sign-in details, content
              you create, and basic technical data:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 font-body text-sm leading-relaxed text-muted-foreground">
              <li>
                <strong className="text-foreground">Sign-In &amp; Account Data:</strong> When you create
                an account with email and password or sign in with Google OAuth, we receive basic account
                identifiers such as your email address, display name, and a unique user ID. Google OAuth
                may share your basic profile info (email, name, and profile photo URL) during sign-in; we
                store only your email address, display name, and user ID in your profile record and do not
                copy your profile photo into our database.
              </li>
              <li>
                <strong className="text-foreground">User Content You Save:</strong> Information you
                create, import, or edit in the workspace—such as weaving drafts, draft revision history,
                yarn stash entries, custom color palettes, loom settings/presets, warping and weaving
                companion progress, and completed project notes (including off-loom and wet-finished
                measurements and yarn usage notes)—is saved so you can return to it across sessions.
              </li>
              <li>
                <strong className="text-foreground">Feedback Form Submissions:</strong> If you choose to
                use the optional feedback form on the{' '}
                <Link to="/contact" className="font-medium text-primary hover:underline underline-offset-4">
                  Contact page
                </Link>
                , we receive whatever name, email, feedback type, and message you submit so we can read
                and respond to your note.
              </li>
              <li>
                <strong className="text-foreground">Technical, Analytics &amp; Browser Data:</strong>{' '}
                Basic technical information (such as browser type, device type, page visits, and request
                metadata) and IP addresses may be temporarily captured in standard hosting, database,
                security, or analytics logs to serve the site and keep it reliable. We also store light
                preferences in your browser&apos;s local storage (such as Day/Night theme, interface style,
                and companion display toggles).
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
              <li>Authenticate your account, keep your session active, and enforce per-account draft limits.</li>
              <li>Respond to support requests, feedback, or data requests you send us.</li>
              <li>Help protect the reliability and security of the Service.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              4. Infrastructure &amp; Third-Party Services
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              We rely on the following infrastructure and third-party services to operate Project Fibre:
              Weave. Each processes data under its own privacy terms:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 font-body text-sm leading-relaxed text-muted-foreground">
              <li>
                <strong className="text-foreground">Supabase:</strong> Provides user authentication (email
                and password, verification/reset emails, and Google OAuth handling) and PostgreSQL database
                storage for your account profile and saved content. Supabase server logs may temporarily
                capture IP addresses and request metadata for security and debugging.
              </li>
              <li>
                <strong className="text-foreground">Google (OAuth):</strong> Optional sign-in provider
                requested with minimal basic identity scopes (<code>openid</code>, <code>email</code>, and{' '}
                <code>profile</code>). You may also use email and password instead of Google sign-in.
              </li>
              <li>
                <strong className="text-foreground">GitHub Pages:</strong> Static hosting provider that
                serves the web application files. Hosting infrastructure logs may temporarily capture IP
                addresses and standard HTTP request details.
              </li>
              <li>
                <strong className="text-foreground">Cloudflare Web Analytics:</strong> Used to measure
                overall page performance and visitor counts (such as page load timing). Cloudflare processes
                basic request metadata as part of delivering web analytics.
              </li>
              <li>
                <strong className="text-foreground">FormSubmit (Contact Form Only):</strong> If you
                submit the optional feedback form on the Contact page, your submission is routed through
                FormSubmit to deliver your message by email.
              </li>
            </ul>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              The Service also links to external sites such as{' '}
              <a
                href="https://ko-fi.com/projectfibre"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary hover:underline underline-offset-4"
              >
                Ko-fi (Giving Fibre)
              </a>{' '}
              for optional support/donations. Once you click an external link, that site&apos;s own
              privacy policy applies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              5. How Your Data Is Isolated (RLS)
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Row Level Security (RLS) is enabled on our Supabase tables so that signed-in users can only
              access, update, or delete their own records (tied to their authenticated user ID). We also
              use standard transport encryption (HTTPS) and keep privileged database keys off the client.
              However, no website or cloud service can guarantee absolute security, and we do not claim
              any formal compliance certification.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              6. Data Retention, Export &amp; Account Deletion
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 font-body text-sm leading-relaxed text-muted-foreground">
              <li>
                <strong className="text-foreground">Retention:</strong> Your account information and
                saved weaving data are kept for as long as your account stays active, until you delete your
                account or ask us to remove it. Temporary provider/server logs are retained according to
                each provider&apos;s standard log retention window.
              </li>
              <li>
                <strong className="text-foreground">Exporting Your Work:</strong> You can export your
                drafts as standard <code>.wif</code> files or <code>.png</code> pattern sheets directly
                from the Draft Editor (and download PNG sheets from Completed Projects) at any time.
              </li>
              <li>
                <strong className="text-foreground">Updating Your Email Address:</strong> Signed-in users
                can change their account email from the account menu in the upper-right corner. Password
                accounts must confirm their current password first, and your current email stays active
                until the confirmation link(s) sent via Supabase Auth are completed. Once verified, your
                profile email syncs automatically from your authenticated account.
              </li>
              <li>
                <strong className="text-foreground">Deleting Your Account:</strong> When signed in, open
                the account button in the upper-right corner on any page, scroll to{' '}
                <strong className="text-foreground">Delete account</strong>, and confirm by typing{' '}
                <code>DELETE</code>. This permanently removes your sign-in account and your saved drafts,
                revisions, yarn stash, color palettes, loom settings, companion sessions, and completed
                project records from our database.
              </li>
              <li>
                <strong className="text-foreground">Email Removal Requests:</strong> You can also email{' '}
                <a
                  href="mailto:danielle@projectfibre.com"
                  className="font-medium text-primary hover:underline underline-offset-4"
                >
                  danielle@projectfibre.com
                </a>{' '}
                if you have trouble deleting your account yourself or want to request removal of specific
                information.
              </li>
            </ul>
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
              We may update this Privacy Policy from time to time as features or infrastructure change.
              When we do, we will update the &ldquo;Effective as of&rdquo; and &ldquo;Last Updated&rdquo;
              dates at the top of this page.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg text-foreground">
              9. Contact Us
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              If you have questions about this Privacy Policy, your data, or an account deletion request,
              contact <strong className="text-foreground">Project Fibre: Weave</strong> at{' '}
              <a
                href="mailto:danielle@projectfibre.com"
                className="font-medium text-primary hover:underline underline-offset-4"
              >
                danielle@projectfibre.com
              </a>
              .
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
