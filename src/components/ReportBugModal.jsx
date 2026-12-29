import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useDiagnosticContext } from '@/lib/DiagnosticContext';
import {
  FEEDBACK_EMAIL,
  FEEDBACK_ENDPOINT_URL,
  collectBugDiagnostics,
  defaultBugAreaForView,
  formatDiagnosticSummary,
} from '@/lib/bugDiagnostics';

const BUG_AREAS = [
  'Draft Editor',
  'Warp & Weft Color Sett',
  'Warping Companion',
  'Weaving Companion',
  'Project Notes / Plans',
  'Exports (.wif / PNG / PDF)',
  'Library / Yarn Stash',
  'Try It Out Mode',
  'Other',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_MS = 30_000;

// In-memory rate-limit timestamp so spam throttling works without touching storage in Try It Out.
let lastBugReportSentAt = 0;

async function copyTextSafe(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback inside sandboxed iframes
    }
  }
  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      document.body.removeChild(textarea);
    }
  }
  return false;
}

function buildBugMailtoHref(summary, bodyText) {
  const subject = `Project Fibre: Weave Bug Report — ${summary.trim() || 'Issue'}`;
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
}

export default function ReportBugModal({ open, onOpenChange }) {
  const location = useLocation();
  const { viewDiagnostics } = useDiagnosticContext();

  const [summary, setSummary] = useState('');
  const [area, setArea] = useState(() =>
    defaultBugAreaForView(location.pathname, viewDiagnostics)
  );
  const [steps, setSteps] = useState('');
  const [replyEmail, setReplyEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const submitLockRef = useRef(false);
  const copyTimerRef = useRef(null);

  const diagnostics = useMemo(
    () =>
      collectBugDiagnostics({
        pathname: location.pathname,
        viewContext: viewDiagnostics,
      }),
    [location.pathname, viewDiagnostics, open]
  );

  const diagnosticSummaryText = useMemo(
    () =>
      formatDiagnosticSummary({
        summary,
        area,
        steps,
        diagnostics,
        includeDiagnostics,
      }),
    [summary, area, steps, diagnostics, includeDiagnostics]
  );

  useEffect(() => {
    if (!open) return;
    setArea(defaultBugAreaForView(location.pathname, viewDiagnostics));
    setErrorMessage('');
    setCopyError(false);
    setCopied(false);
    const remaining = Math.max(0, Math.ceil((COOLDOWN_MS - (Date.now() - lastBugReportSentAt)) / 1000));
    setCooldownLeft(remaining);
  }, [open, location.pathname, viewDiagnostics]);

  useEffect(() => {
    if (cooldownLeft <= 0) return undefined;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((COOLDOWN_MS - (Date.now() - lastBugReportSentAt)) / 1000));
      setCooldownLeft(remaining);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownLeft]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    []
  );

  const resetFormFields = () => {
    setSummary('');
    setSteps('');
    setReplyEmail('');
    setHoneypot('');
    setErrorMessage('');
  };

  const handleCopySummary = async () => {
    setCopyError(false);
    const ok = await copyTextSafe(diagnosticSummaryText);
    if (ok) {
      setCopied(true);
      toast.success('Diagnostic summary copied');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2500);
    } else {
      setCopied(false);
      setCopyError(true);
      toast.error('Clipboard is blocked here. Please copy from the email draft instead.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setErrorMessage('');

    const cleanSummary = summary.trim();
    const cleanSteps = steps.trim();
    const cleanEmail = replyEmail.trim();

    if (cleanSummary.length < 3) {
      setErrorMessage('Please enter a short summary of the bug (at least 3 characters).');
      return;
    }
    if (cleanSteps.length < 5) {
      setErrorMessage('Please describe what happened or steps to reproduce (at least 5 characters).');
      return;
    }
    if (cleanEmail && !EMAIL_RE.test(cleanEmail)) {
      setErrorMessage('Please enter a valid reply email address, or leave it blank.');
      return;
    }

    // Honeypot check: quietly discard automated bot submissions without hitting endpoint.
    if (honeypot.trim()) {
      resetFormFields();
      setSubmitted(true);
      return;
    }

    const elapsed = Date.now() - lastBugReportSentAt;
    if (lastBugReportSentAt > 0 && elapsed < COOLDOWN_MS) {
      const waitSec = Math.max(1, Math.ceil((COOLDOWN_MS - elapsed) / 1000));
      setCooldownLeft(waitSec);
      setErrorMessage(`Please wait ${waitSec}s before sending another bug report.`);
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setErrorMessage(
        `You appear to be offline. Use "Copy Diagnostic Summary" or "Email instead" below to send this report to ${FEEDBACK_EMAIL}.`
      );
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', 'Bug Reporter');
      if (cleanEmail) {
        formData.append('email', cleanEmail);
        formData.append('_replyto', cleanEmail);
      }
      formData.append('feedback_type', `Bug Report · ${area}`);
      formData.append('summary', cleanSummary);
      formData.append('message', diagnosticSummaryText);
      formData.append('_subject', `Project Fibre: Weave Bug — ${cleanSummary}`);
      formData.append('_template', 'table');
      formData.append('_captcha', 'false');
      formData.append('_honey', honeypot);
      if (includeDiagnostics && diagnostics?.route) {
        formData.append('app_version', `${diagnostics.appVersion} (${diagnostics.buildDate})`);
        formData.append('view_route', `${diagnostics.view} (${diagnostics.route})`);
      }

      const response = await fetch(FEEDBACK_ENDPOINT_URL, {
        method: 'POST',
        headers: { Accept: 'application/json' },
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
            `Feedback form is waiting for one-time email activation at ${FEEDBACK_EMAIL}. Copy the diagnostic summary or use "Email instead" below.`
          );
        }
        throw new Error(
          serverMsg ||
            `Could not send the bug report right now. You can copy the diagnostic summary or email ${FEEDBACK_EMAIL} directly.`
        );
      }

      lastBugReportSentAt = Date.now();
      setCooldownLeft(Math.ceil(COOLDOWN_MS / 1000));
      setSubmitted(true);
      toast.success('Bug report sent — thank you!');
    } catch (err) {
      const msg = String(err?.message || '');
      const isNetworkOrCors =
        err?.name === 'TypeError' || /failed to fetch|networkerror|load failed/i.test(msg);
      setErrorMessage(
        isNetworkOrCors
          ? `Your browser or network blocked sending directly. Use "Copy Diagnostic Summary" or click "Email instead" below to send to ${FEEDBACK_EMAIL}.`
          : msg ||
              `Could not send right now. Use "Copy Diagnostic Summary" or email ${FEEDBACK_EMAIL} directly.`
      );
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const handleClose = (nextOpen) => {
    if (!nextOpen && submitting) return;
    if (!nextOpen) {
      setSubmitted(false);
      setErrorMessage('');
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="font-heading text-xl text-foreground">
            Report a Bug
          </DialogTitle>
          <DialogDescription className="font-body text-xs text-muted-foreground">
            Send what went wrong straight to {FEEDBACK_EMAIL}, or copy a diagnostic summary for your own email.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-4 pt-1">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-foreground"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="space-y-1 font-body text-xs leading-relaxed">
                <p className="font-semibold text-foreground">
                  Thank you — your bug report has been sent.
                </p>
                <p className="text-muted-foreground">
                  You can still copy the diagnostic summary below for your records or submit another report if needed.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopySummary}
                className="rounded-full gap-1.5"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Diagnostic Summary'}
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resetFormFields();
                    setSubmitted(false);
                  }}
                  className="rounded-full"
                >
                  Report another
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleClose(false)}
                  className="rounded-full"
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1" noValidate>
            {errorMessage && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive font-body"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 pl-6">
                  <a
                    href={buildBugMailtoHref(summary, diagnosticSummaryText)}
                    className="font-semibold underline underline-offset-4 hover:opacity-80"
                  >
                    Email instead (keeps your report)
                  </a>
                </div>
              </div>
            )}

            {/* Hidden honeypot field for spam protection */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="bug-report-honey">Leave this field blank</label>
              <input
                id="bug-report-honey"
                name="_honey"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bug-summary" className="text-xs font-medium">
                Short summary <span className="text-primary">*</span>
              </Label>
              <Input
                id="bug-summary"
                value={summary}
                onChange={(e) => {
                  if (errorMessage) setErrorMessage('');
                  setSummary(e.target.value);
                }}
                maxLength={140}
                placeholder="e.g., Heddle count didn't update after changing repeats"
                className="h-9 rounded-xl text-sm"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bug-area" className="text-xs font-medium">
                  Area
                </Label>
                <Select value={area} onValueChange={setArea}>
                  <SelectTrigger id="bug-area" className="h-9 rounded-xl text-sm">
                    <SelectValue placeholder="Choose area" />
                  </SelectTrigger>
                  <SelectContent>
                    {BUG_AREAS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bug-email" className="text-xs font-medium">
                  Reply email <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="bug-email"
                  type="email"
                  value={replyEmail}
                  onChange={(e) => {
                    if (errorMessage) setErrorMessage('');
                    setReplyEmail(e.target.value);
                  }}
                  placeholder="you@example.com"
                  className="h-9 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bug-steps" className="text-xs font-medium">
                Steps to reproduce &amp; details <span className="text-primary">*</span>
              </Label>
              <Textarea
                id="bug-steps"
                value={steps}
                onChange={(e) => {
                  if (errorMessage) setErrorMessage('');
                  setSteps(e.target.value);
                }}
                placeholder="What did you click or enter, what did you expect, and what happened instead?"
                className="min-h-[96px] rounded-xl text-sm"
                required
              />
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-muted/25 p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <Label htmlFor="bug-include-diagnostics" className="text-xs font-semibold cursor-pointer">
                    Include non-sensitive diagnostics
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Version, route, draft size, and viewport only — never passwords, tokens, or account emails.
                  </p>
                </div>
                <Switch
                  id="bug-include-diagnostics"
                  checked={includeDiagnostics}
                  onCheckedChange={setIncludeDiagnostics}
                  aria-label="Include non-sensitive diagnostics"
                />
              </div>

              {includeDiagnostics ? (
                <dl className="grid gap-1 border-t border-border/70 pt-2 text-[11px] font-body text-muted-foreground tabular-nums">
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-medium text-foreground/80">App version</dt>
                    <dd>v{diagnostics.appVersion} &middot; {diagnostics.buildLabel}</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-medium text-foreground/80">View / route</dt>
                    <dd className="text-right">{diagnostics.view} ({diagnostics.route})</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-medium text-foreground/80">Draft dimensions</dt>
                    <dd className="text-right">{diagnostics.draftDimensions}</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-medium text-foreground/80">Viewport</dt>
                    <dd>{diagnostics.viewport} &middot; {diagnostics.network}</dd>
                  </div>
                </dl>
              ) : (
                <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                  Diagnostics excluded — only your written summary and steps will be attached.
                </p>
              )}
            </div>

            {copyError && (
              <p role="alert" className="text-[11px] text-destructive font-body">
                Clipboard access was blocked. Use &ldquo;Email instead&rdquo; or copy manually.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopySummary}
                className="rounded-full gap-1.5"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Diagnostic Summary'}
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleClose(false)}
                  className="rounded-full"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting || cooldownLeft > 0}
                  className="rounded-full gap-1.5 px-4"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {submitting
                    ? 'Sending...'
                    : cooldownLeft > 0
                      ? `Wait ${cooldownLeft}s`
                      : 'Send Bug Report'}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
