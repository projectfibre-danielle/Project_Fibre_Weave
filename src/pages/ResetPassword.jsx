import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import { readAuthCallbackError, stripAuthUrlParams } from '@/lib/authReturnTo';
import { friendlyAuthError } from '@/lib/authErrors';

const MIN_PASSWORD_LENGTH = 8;

export default function ResetPassword() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    const callbackErr = readAuthCallbackError();
    if (callbackErr) {
      setError(
        friendlyAuthError(
          callbackErr,
          'This password reset link is invalid or has expired. Please request a new one.'
        )
      );
      stripAuthUrlParams();
    }

    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) {
        setHasSession(true);
        stripAuthUrlParams();
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasSession(true);
        stripAuthUrlParams();
      }
    });
    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || loading || !hasSession) return;
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (!supabase) {
      setError('Password reset is temporarily unavailable.');
      return;
    }
    submitLockRef.current = true;
    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await logout({ scope: 'global' });
      toast.success('Password updated. Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(
        friendlyAuthError(
          err,
          'Could not update your password. Please request a new reset link and try again.'
        )
      );
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm rounded-3xl shadow-lg border-primary/20">
        <CardHeader className="text-center">
          <h1 className="font-heading text-2xl font-semibold leading-none tracking-tight">Set New Password</h1>
          {!hasSession && (
            <CardDescription>Open this page from your password reset email link.</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="reset-password">New Password</Label>
              <Input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={!hasSession || !isSupabaseConfigured}
                className="rounded-xl"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                At least {MIN_PASSWORD_LENGTH} characters.
              </p>
            </div>
            <div>
              <Label htmlFor="reset-confirm">Confirm Password</Label>
              <Input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                disabled={!hasSession || !isSupabaseConfigured}
                className="rounded-xl"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button
              type="submit"
              className="w-full rounded-xl"
              disabled={loading || !hasSession || !isSupabaseConfigured}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </Button>
          </form>
          <p className="text-center text-sm mt-4 space-y-1">
            {!hasSession && (
              <Link to="/forgot-password" className="text-primary hover:underline block">
                Request a new reset link
              </Link>
            )}
            <Link to="/login" className="text-muted-foreground hover:underline block">Back to login</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
