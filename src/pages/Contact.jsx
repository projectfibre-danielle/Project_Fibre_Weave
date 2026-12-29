import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/lib/AuthContext';
import ProfileMenu from '@/components/account/ProfileMenu';
import { toast } from 'sonner';
import { FEEDBACK_EMAIL, FEEDBACK_ENDPOINT_URL } from '@/lib/bugDiagnostics';

const CONTACT_EMAIL = FEEDBACK_EMAIL;
export { FEEDBACK_ENDPOINT_URL };

const FEEDBACK_TYPES = [
  'Bug / Glitch',
  'Drafting / Weaving Feature Idea',
  'General Feedback',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INITIAL_FORM = {
  name: '',
  email: '',
  feedbackType: 'General Feedback',
  message: '',
  honeypot: '',
};

function buildMailtoHref(form) {
  const subject = `Project Fibre: Weave Feedback — ${form.feedbackType || 'General Feedback'}`;
  const lines = [];
  if (form.name.trim()) lines.push(`Name: ${form.name.trim()}`);
  if (form.email.trim()) lines.push(`Reply Email: ${form.email.trim()}`);
  lines.push(`Feedback Type: ${form.feedbackType || 'General Feedback'}`);
  if (form.message.trim()) {
    lines.push('');
    lines.push(form.message.trim());
  }
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

export default function Contact() {
  const { isAuthenticated } = useAuth();
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const submitLockRef = useRef(false);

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

  const setField = (key, value) => {
    if (errorMessage) setErrorMessage('');
    if (submitted) setSubmitted(false);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setErrorMessage('');

    const trimmedMessage = form.message.trim();
    const trimmedEmail = form.email.trim();
    const trimmedName = form.name.trim();

    if (!trimmedMessage) {
      setErrorMessage('Please enter a message before sending feedback.');
      return;
    }

    if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address, or leave Email blank.');
      return;
    }

    // Honeypot check: silently ignore automated bot submissions
    if (form.honeypot.trim()) {
      setForm(INITIAL_FORM);
      setSubmitted(true);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      // Use FormData (no manual Content-Type header) so browsers send a simple
      // CORS request without triggering a preflight OPTIONS failure on FormSubmit.
      const formData = new FormData();
      formData.append('name', trimmedName || 'Anonymous Weaver');
      if (trimmedEmail) {
        formData.append('email', trimmedEmail);
        formData.append('_replyto', trimmedEmail);
      }
      formData.append('feedback_type', form.feedbackType);
      formData.append('message', trimmedMessage);
      formData.append('_subject', `Project Fibre: Weave Feedback (${form.feedbackType})`);
      formData.append('_template', 'table');
      formData.append('_captcha', 'false');
      formData.append('_honey', form.honeypot);
      if (typeof window !== 'undefined' && window.location?.href) {
        formData.append('_url', window.location.href);
      }

      const response = await fetch(FEEDBACK_ENDPOINT_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      const succeeded =
        response.ok && (data?.success === true || data?.success === 'true');

      if (!succeeded) {
        const serverMsg = String(data?.message || '');
        if (/activat/i.test(serverMsg)) {
          throw new Error(
            `This contact form is waiting for its one-time email activation at ${CONTACT_EMAIL}. Please use the direct email link below in the meantime.`
          );
        }
        throw new Error(
          serverMsg ||
            `Could not send your message right now. Please try emailing ${CONTACT_EMAIL} directly.`
        );
      }

      setForm(INITIAL_FORM);
      setSubmitted(true);
      toast.success('Feedback sent — thank you!');
    } catch (err) {
      const msg = String(err?.message || '');
      const isNetworkOrCors =
        err?.name === 'TypeError' || /failed to fetch|networkerror|load failed/i.test(msg);
      setErrorMessage(
        isNetworkOrCors
          ? `Your browser or network blocked sending this form directly. Please click "Email instead" below to send your message straight to ${CONTACT_EMAIL}.`
          : msg ||
              `Could not send your message right now. Please try emailing ${CONTACT_EMAIL} directly.`
      );
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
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
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="font-heading text-sm text-foreground hover:text-primary transition-colors"
            >
              Project Fibre: Weave
            </Link>
            <ProfileMenu />
          </div>
        </div>

        <section className="manila-folder rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6 md:p-8">
          <header className="space-y-2 border-b border-border/70 pb-4">
            <p className="font-body text-xs font-semibold uppercase tracking-wider text-primary">
              Get in touch
            </p>
            <h1 className="font-heading text-2xl md:text-3xl text-foreground">
              Contact Project Fibre: Weave
            </h1>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Have questions, feedback, feature suggestions, or an account data request? Send a message below or reach out directly by email anytime.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1">
              <h2 className="font-heading text-lg text-foreground">Send feedback</h2>
              <p className="font-body text-xs text-muted-foreground">
                Messages go straight to Danielle at {CONTACT_EMAIL}.
              </p>
            </div>

            {submitted && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/10 p-3.5 text-sm text-foreground"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="space-y-1 font-body text-xs leading-relaxed">
                  <p className="font-semibold text-foreground">
                    Thank you! Your feedback has been sent.
                  </p>
                  <p className="text-muted-foreground">
                    The form has been reset if you&apos;d like to share anything else.
                  </p>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-destructive font-body"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                <div className="pl-6">
                  <a
                    href={buildMailtoHref(form)}
                    className="font-semibold underline underline-offset-4 hover:opacity-80"
                  >
                    Email instead (keeps your message)
                  </a>
                </div>
              </div>
            )}

            {/* Hidden honeypot field for spam protection */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-honey">Leave this field blank</label>
              <input
                id="contact-honey"
                name="_honey"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.honeypot}
                onChange={(e) => setField('honeypot', e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="feedback-name" className="text-xs font-medium">
                  Name <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="feedback-name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="Your name"
                  className="h-9 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="feedback-email" className="text-xs font-medium">
                  Email <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="feedback-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                  placeholder="you@example.com"
                  className="h-9 rounded-xl bg-background text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="feedback-type" className="text-xs font-medium">
                Feedback Type
              </Label>
              <Select
                value={form.feedbackType}
                onValueChange={(value) => setField('feedbackType', value)}
              >
                <SelectTrigger id="feedback-type" className="h-9 rounded-xl bg-background text-sm">
                  <SelectValue placeholder="Select feedback type" />
                </SelectTrigger>
                <SelectContent>
                  {FEEDBACK_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="feedback-message" className="text-xs font-medium">
                Message <span className="text-primary">*</span>
              </Label>
              <Textarea
                id="feedback-message"
                name="message"
                required
                value={form.message}
                onChange={(e) => setField('message', e.target.value)}
                placeholder="Tell us what happened, what would help your drafting workflow, or share any notes..."
                className="min-h-[120px] rounded-xl bg-background text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="submit"
                size="sm"
                disabled={submitting}
                className="rounded-full gap-1.5 px-5"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {submitting ? 'Sending...' : 'Send Feedback'}
              </Button>
              <p className="font-body text-xs text-muted-foreground">
                Prefer your own email app?{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Project Fibre: Weave Feedback')}`}
                  className="font-semibold text-primary hover:underline underline-offset-4"
                >
                  {CONTACT_EMAIL}
                </a>
              </p>
            </div>
          </form>

          <div className="manila-folder-compact rounded-xl border border-border bg-muted/30 p-4 space-y-3">
            <p className="font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Direct Email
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
