import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Mail, Loader2, RefreshCw, XCircle, AlertCircle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { appUrl, requireSupabase } from '@/lib/supabaseClient';
import { cancelPendingEmailChange } from '@/lib/supabaseDb';
import { friendlyEmailChangeError } from '@/lib/authErrors';
import { useAuth } from '@/lib/AuthContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_SECONDS = 30;

export default function ChangeEmailSection({ dialogOpen }) {
  const { user, refreshAuthUser } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [confirmedIntent, setConfirmedIntent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const submitLockRef = useRef(false);

  const currentEmail = user?.email || '';
  const pendingEmail =
    user?.new_email && user.new_email.toLowerCase() !== currentEmail.toLowerCase()
      ? user.new_email
      : '';
  const hasPasswordIdentity = Boolean(user?.hasPasswordIdentity);
  const isGoogleOnly = Boolean(user?.hasGoogleIdentity) && !hasPasswordIdentity;

  useEffect(() => {
    if (!dialogOpen) {
      setExpanded(false);
      setCurrentPassword('');
      setConfirmedIntent(false);
      setError('');
      setStatusMessage('');
    }
  }, [dialogOpen]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!user) return null;

  const handleCheckStatus = async () => {
    if (checkingStatus) return;
    setCheckingStatus(true);
    setError('');
    try {
      const updated = await refreshAuthUser();
      if (!updated) {
        setError('Could not refresh your email status right now.');
        return;
      }
      if (updated.new_email && updated.new_email.toLowerCase() !== (updated.email || '').toLowerCase()) {
        setStatusMessage(
          `Still waiting for confirmation for ${updated.new_email}. Check both your current and new email inboxes if Secure Email Change is enabled.`
        );
      } else {
        setStatusMessage(`Confirmed email is ${updated.email}.`);
        toast.success('Email status updated');
      }
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleCancelPending = async () => {
    if (canceling || !pendingEmail) return;
    setCanceling(true);
    setError('');
    setStatusMessage('');
    try {
      await cancelPendingEmailChange();
      await refreshAuthUser();
      setStatusMessage('Pending email change canceled.');
      toast.success('Pending email change canceled');
    } catch (err) {
      setError(
        err?.code === 'CANCEL_EMAIL_RPC_MISSING'
          ? err.message
          : friendlyEmailChangeError(
              err,
              'Could not cancel the pending email change right now. You can safely ignore the confirmation link until it expires.'
            )
      );
    } finally {
      setCanceling(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting || cooldown > 0) return;

    setError('');
    setStatusMessage('');

    const normalizedNew = newEmail.trim().toLowerCase();
    const normalizedCurrent = currentEmail.trim().toLowerCase();

    if (!EMAIL_RE.test(normalizedNew)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (normalizedNew === normalizedCurrent) {
      setError('That is already your current email address.');
      return;
    }
    if (hasPasswordIdentity && !currentPassword) {
      setError('Please enter your current password to confirm this change.');
      return;
    }
    if (!confirmedIntent) {
      setError('Please check the confirmation box before requesting an email change.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const sb = requireSupabase();

      // Re-verify current password for email/password accounts before requesting a change.
      if (hasPasswordIdentity) {
        const { data: reauthData, error: reauthError } = await sb.auth.signInWithPassword({
          email: currentEmail,
          password: currentPassword,
        });
        if (reauthError || !reauthData?.user || reauthData.user.id !== user.id) {
          setError('Current password is incorrect. Please check it and try again.');
          return;
        }
      }

      const { error: updateError } = await sb.auth.updateUser(
        { email: normalizedNew },
        { emailRedirectTo: appUrl('/email-change') }
      );
      if (updateError) throw updateError;

      setCurrentPassword('');
      setConfirmedIntent(false);
      setNewEmail('');
      setCooldown(COOLDOWN_SECONDS);
      setExpanded(false);
      await refreshAuthUser();

      setStatusMessage(
        `Confirmation link sent! Check your new inbox (${normalizedNew}) and, if double confirmation is enabled, also confirm the link sent to your current inbox (${currentEmail}). Your sign-in email stays ${currentEmail} until confirmed.`
      );
      toast.success('Email change requested — check your inbox');
    } catch (err) {
      setError(friendlyEmailChangeError(err));
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs">Email</Label>
        <button
          type="button"
          onClick={() => {
            setError('');
            setExpanded((prev) => !prev);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline underline-offset-4"
        >
          {expanded ? 'Close' : pendingEmail ? 'Change to another email' : 'Change email'}
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
        <Mail className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{currentEmail}</span>
      </div>

      {pendingEmail && (
        <div
          role="status"
          className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <div className="min-w-0 space-y-1 text-muted-foreground">
              <p className="font-medium text-foreground">
                Email change pending
              </p>
              <p className="break-all">
                New email: <strong className="text-foreground">{pendingEmail}</strong>
              </p>
              <p className="leading-relaxed">
                With Secure Email Change enabled, confirm the links sent to <strong>both</strong> your
                current inbox ({currentEmail}) and your new inbox ({pendingEmail}). Your email stays{' '}
                {currentEmail} until confirmation finishes.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCheckStatus}
              disabled={checkingStatus}
              className="h-7 rounded-full gap-1 px-2.5 text-[11px]"
            >
              {checkingStatus ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              Check status
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCancelPending}
              disabled={canceling}
              className="h-7 rounded-full gap-1 px-2.5 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              {canceling ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <XCircle className="h-3 w-3" />
              )}
              Cancel pending
            </Button>
          </div>
        </div>
      )}

      {statusMessage && !error && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 p-2.5 text-[11px] leading-relaxed text-foreground"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-2.5 text-[11px] text-destructive">
          {error}
        </p>
      )}

      {expanded && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-border bg-muted/20 p-3"
          noValidate
        >
          {isGoogleOnly && (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              You signed in with Google (no password set). Changing this updates your Project Fibre: Weave
              account email only—not your Google account email.
            </p>
          )}

          <div className="space-y-1">
            <Label htmlFor="change-email-new" className="text-xs">New email address</Label>
            <Input
              id="change-email-new"
              type="email"
              autoComplete="email"
              value={newEmail}
              onChange={(e) => {
                setNewEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="new@example.com"
              disabled={submitting}
              required
              className="rounded-xl"
            />
          </div>

          {hasPasswordIdentity && (
            <div className="space-y-1">
              <Label htmlFor="change-email-password" className="text-xs">Current password</Label>
              <Input
                id="change-email-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Confirm your current password"
                disabled={submitting}
                required
                className="rounded-xl"
              />
            </div>
          )}

          <label
            htmlFor="change-email-confirm"
            className="flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-muted-foreground select-none"
          >
            <Checkbox
              id="change-email-confirm"
              checked={confirmedIntent}
              onCheckedChange={(checked) => {
                setConfirmedIntent(Boolean(checked));
                if (error) setError('');
              }}
              disabled={submitting}
              className="mt-0.5"
            />
            <span>
              I want to change my email address and understand my current email stays active until I
              confirm the verification link(s).
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Button
              type="submit"
              size="sm"
              disabled={submitting || cooldown > 0 || !confirmedIntent}
              className="rounded-full gap-1.5"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              {submitting
                ? 'Sending...'
                : cooldown > 0
                  ? `Wait (${cooldown}s)`
                  : 'Send confirmation'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={submitting}
              onClick={() => {
                setExpanded(false);
                setError('');
                setCurrentPassword('');
                setConfirmedIntent(false);
              }}
              className="rounded-full"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
