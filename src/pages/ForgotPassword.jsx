import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { appUrl, isSupabaseConfigured, requireSupabase } from '@/lib/supabaseClient';
import { friendlyAuthError, isRateLimitError } from '@/lib/authErrors';

const RESEND_COOLDOWN_SECONDS = 30;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || loading || cooldown > 0) return;
    submitLockRef.current = true;
    setError('');
    setLoading(true);
    try {
      const sb = requireSupabase();
      const { error: resetError } = await sb.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: appUrl('/reset-password'),
      });
      if (resetError && isRateLimitError(resetError)) {
        throw resetError;
      }
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setSent(true);
    } catch (err) {
      setError(
        friendlyAuthError(
          err,
          'Could not send the reset email right now. Please wait a moment and try again.'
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
          <h1 className="font-heading text-2xl font-semibold leading-none tracking-tight">Reset Password</h1>
          <CardDescription>{sent ? 'Check your email for a reset link' : 'Enter your email address'}</CardDescription>
        </CardHeader>
        <CardContent>
          {!sent ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="forgot-email">Email</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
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
                disabled={loading || cooldown > 0 || !isSupabaseConfigured}
              >
                {loading
                  ? 'Sending...'
                  : cooldown > 0
                    ? `Please wait (${cooldown}s)`
                    : 'Send Reset Link'}
              </Button>
            </form>
          ) : (
            <div className="space-y-3 text-center">
              <p className="text-sm text-muted-foreground">
                If an account exists with that email, you&apos;ll receive a reset link. If you normally sign in with Google, you can continue using Google sign-in.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={cooldown > 0}
                onClick={() => setSent(false)}
              >
                {cooldown > 0 ? `Send another (${cooldown}s)` : 'Try another email'}
              </Button>
            </div>
          )}
          <p className="text-center text-sm mt-4"><Link to="/login" className="text-primary hover:underline">Back to login</Link></p>
        </CardContent>
      </Card>
    </div>
  );
}
