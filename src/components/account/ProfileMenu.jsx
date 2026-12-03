import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { updateProfileName } from '@/lib/supabaseDb';
import { appUrl, requireSupabase } from '@/lib/supabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { User, KeyRound, LogOut, Loader2, Mail, Sun, Moon, Sparkles, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/components/ThemeProvider';

// The avatar carries the weaver's initials, so it reads as theirs at a glance.
function initialsFor(user) {
  const source = (user?.full_name || user?.email || '').trim();
  if (!source) return '?';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default function ProfileMenu({ className = '' }) {
  const { user, isPro, refreshProfile, logout } = useAuth();
  const { theme, setTheme, uiStyle, setUiStyle } = useTheme();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    if (open) setName(user?.full_name || '');
  }, [open, user?.full_name]);

  if (!user) return null;

  const initials = initialsFor(user);

  const saveName = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Please enter your name.');
      return;
    }
    setSavingName(true);
    try {
      await updateProfileName(user.id, trimmed);
      await refreshProfile();
      toast.success('Profile updated ✨');
    } catch (err) {
      toast.error(err?.message || 'Could not save your profile.');
    } finally {
      setSavingName(false);
    }
  };

  const sendPasswordReset = async () => {
    setSendingReset(true);
    try {
      const sb = requireSupabase();
      const { error } = await sb.auth.resetPasswordForEmail(user.email, {
        redirectTo: appUrl('/reset-password'),
      });
      if (error) throw error;
      toast.success(`Password reset link sent to ${user.email}`);
    } catch (err) {
      toast.error(err?.message || 'Could not send the reset link.');
    } finally {
      setSendingReset(false);
    }
  };

  return (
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
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-2">
            <span className="text-xs font-body font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {isPro ? 'Pro Plan' : 'Free Plan'}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {isPro ? 'Unlimited drafts' : 'Up to 10 saved drafts'}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-name" className="text-xs">Your name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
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

          <div className="space-y-1.5">
            <Label className="text-xs">Email</Label>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              <Mail className="w-3.5 h-3.5" /> {user.email}
            </div>
          </div>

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
              disabled={sendingReset}
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
            >
              {sendingReset ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
              {sendingReset ? 'Sending...' : 'Send reset link'}
            </Button>
          </div>

          <div className="border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => logout()}
              className="rounded-full gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
