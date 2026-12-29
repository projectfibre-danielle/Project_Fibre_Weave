import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { deleteMyAccount, updateProfileName } from '@/lib/supabaseDb';
import { appUrl, requireSupabase } from '@/lib/supabaseClient';
import { friendlyAuthError } from '@/lib/authErrors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { User, KeyRound, LogOut, Loader2, Sun, Moon, Sparkles, Terminal, Trash2, Bug } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/components/ThemeProvider';
import ChangeEmailSection from '@/components/account/ChangeEmailSection';
import ReportBugModal from '@/components/ReportBugModal';

// The avatar carries the weaver's initials, so it reads as theirs at a glance.
function initialsFor(user) {
  const source = (user?.full_name || user?.email || '').trim();
  if (!source) return '?';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default function ProfileMenu({ className = '' }) {
  const navigate = useNavigate();
  const { user, refreshProfile, refreshAuthUser, logout } = useAuth();
  const { theme, setTheme, uiStyle, setUiStyle } = useTheme();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [reportBugOpen, setReportBugOpen] = useState(false);
  const deleteLockRef = useRef(false);

  useEffect(() => {
    if (open) {
      setName(user?.full_name || '');
      refreshAuthUser();
    }
  }, [open, user?.full_name, refreshAuthUser]);

  useEffect(() => {
    if (!deleteDialogOpen) {
      setDeleteConfirmText('');
      setDeleteError('');
    }
  }, [deleteDialogOpen]);

  useEffect(() => {
    if (resetCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setResetCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resetCooldown]);

  if (!user) return null;

  const initials = initialsFor(user);
  const canConfirmDelete = deleteConfirmText.trim().toUpperCase() === 'DELETE';

  const saveName = async () => {
    if (savingName) return;
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Please enter your name.');
      return;
    }
    setSavingName(true);
    try {
      await updateProfileName(user.id, trimmed);
      await refreshProfile();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err?.message || 'Could not save your profile.');
    } finally {
      setSavingName(false);
    }
  };

  const sendPasswordReset = async () => {
    if (sendingReset || resetCooldown > 0) return;
    setSendingReset(true);
    try {
      const sb = requireSupabase();
      const { error } = await sb.auth.resetPasswordForEmail(user.email, {
        redirectTo: appUrl('/reset-password'),
      });
      if (error) throw error;
      setResetCooldown(30);
      toast.success(`Password reset link sent to ${user.email}`);
    } catch (err) {
      toast.error(friendlyAuthError(err, 'Could not send the reset link right now.'));
    } finally {
      setSendingReset(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!canConfirmDelete || deleteLockRef.current || deletingAccount) return;
    deleteLockRef.current = true;
    setDeleteError('');
    setDeletingAccount(true);
    try {
      await deleteMyAccount();
      setDeleteDialogOpen(false);
      setOpen(false);
      await logout({ scope: 'local' });
      toast.success('Your account and saved data have been deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(
        err?.code === 'DELETE_RPC_MISSING'
          ? err.message
          : friendlyAuthError(
              err,
              'Could not delete your account right now. Please try again or email danielle@projectfibre.com.'
            )
      );
    } finally {
      setDeletingAccount(false);
      deleteLockRef.current = false;
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            title="Your account"
            aria-label="Your account"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-body font-bold uppercase tracking-wide text-background shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
          >
            {initials}
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-primary flex items-center gap-2">
              <User className="w-5 h-5" /> Your account
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name" className="text-xs">Your name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                maxLength={120}
                className="rounded-xl"
              />
              <Button
                size="sm"
                onClick={saveName}
                disabled={savingName}
                className="rounded-full mt-1"
              >
                {savingName ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                {savingName ? 'Saving...' : 'Save name'}
              </Button>
            </div>

            <ChangeEmailSection dialogOpen={open} />

            <div className="space-y-3 border-t border-border pt-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Interface UI</Label>
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Interface UI">
                  {[
                    { key: 'classic', label: 'Classic', hint: 'Glossy brand theme', Icon: Sparkles },
                    { key: 'kraken', label: "Let's Get Kraken", hint: 'DotGothic · Mono / Terminal', Icon: Terminal },
                  ].map(({ key, label, hint, Icon }) => {
                    const active = uiStyle === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setUiStyle(key)}
                        className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-colors ${
                          active
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-muted/30 text-foreground hover:border-primary/40'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 font-body text-xs font-semibold">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          {label}
                        </span>
                        <span
                          className={`mt-0.5 font-body text-[10px] leading-tight ${
                            active ? 'text-primary-foreground/85' : 'text-muted-foreground'
                          }`}
                        >
                          {hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Day / Night</Label>
                <div className="flex w-fit items-center rounded-full border border-border p-0.5">
                  {[
                    { key: 'day', label: 'Day', Icon: Sun },
                    { key: 'night', label: 'Night', Icon: Moon },
                  ].map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={theme === key}
                      onClick={() => setTheme(key)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-body font-medium transition-colors ${
                        theme === key
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" /> {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-border pt-4">
              <Label className="text-xs">Password</Label>
              <p className="text-xs text-muted-foreground">
                We&apos;ll email you a link to set a new password.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={sendPasswordReset}
                disabled={sendingReset || resetCooldown > 0}
                className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
              >
                {sendingReset ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                {sendingReset
                  ? 'Sending...'
                  : resetCooldown > 0
                    ? `Sent (${resetCooldown}s)`
                    : 'Send reset link'}
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => logout()}
                className="rounded-full gap-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </Button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setReportBugOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary hover:underline underline-offset-4 cursor-pointer"
                >
                  <Bug className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Report bug</span>
                </button>
                <span aria-hidden="true" className="text-border">&middot;</span>
                <Link
                  to="/privacy"
                  onClick={() => setOpen(false)}
                  className="text-xs text-muted-foreground hover:text-primary hover:underline underline-offset-4"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
              <Label className="text-xs font-semibold text-destructive">Delete account</Label>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Permanently delete your account, drafts, yarn stash, palettes, loom settings, companion progress, and completed project notes. Export any drafts as <code>.wif</code> or <code>.png</code> first.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
                className="mt-1 rounded-full gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete my account
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={(next) => { if (!deletingAccount) setDeleteDialogOpen(next); }}>
        <AlertDialogContent className="max-w-sm">
          <form onSubmit={handleDeleteAccount} className="space-y-4">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-heading text-destructive">
                Delete your account?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-xs leading-relaxed">
                This permanently removes your sign-in and all saved drafts, revisions, yarn stash, palettes, loom settings, companion progress, and completed project records. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-delete-account" className="text-xs">
                Type <strong>DELETE</strong> to confirm
              </Label>
              <Input
                id="confirm-delete-account"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                autoComplete="off"
                disabled={deletingAccount}
                className="rounded-xl"
              />
            </div>

            {deleteError && (
              <p role="alert" className="rounded-xl bg-destructive/10 p-2.5 text-xs text-destructive">
                {deleteError}
              </p>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingAccount} className="rounded-full">
                Cancel
              </AlertDialogCancel>
              <Button
                type="submit"
                variant="destructive"
                disabled={!canConfirmDelete || deletingAccount}
                className="rounded-full gap-1.5"
              >
                {deletingAccount ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                {deletingAccount ? 'Deleting...' : 'Permanently delete'}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>

      <ReportBugModal open={reportBugOpen} onOpenChange={setReportBugOpen} />
    </>
  );
}
