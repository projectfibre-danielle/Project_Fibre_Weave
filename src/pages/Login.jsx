import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { appUrl, isSupabaseConfigured, requireSupabase } from '@/lib/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import {
  consumeOAuthReturnTo,
  readAuthCallbackError,
  safeReturnTo,
  saveOAuthReturnTo,
  stripAuthUrlParams,
} from '@/lib/authReturnTo';
import { friendlyAuthError } from '@/lib/authErrors';

export default function Login() {
  const navigate = useNavigate();
  const { isAuthenticated, checkUserAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    const callbackErr = readAuthCallbackError();
    if (callbackErr) {
      setError(
        friendlyAuthError(
          callbackErr,
          'We could not complete sign-in. Please try again.'
        )
      );
      stripAuthUrlParams();
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      stripAuthUrlParams();
      navigate(consumeOAuthReturnTo('/'), { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || loading || googleLoading) return;
    submitLockRef.current = true;
    setError('');
    setLoading(true);
    try {
      const sb = requireSupabase();
      const { error: signInError } = await sb.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;
      await checkUserAuth();
      navigate(consumeOAuthReturnTo('/'), { replace: true });
    } catch (err) {
      setError(
        friendlyAuthError(
          err,
          'Invalid email or password. Please check your details and try again.'
        )
      );
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const handleGoogleSignIn = async () => {
    if (submitLockRef.current || loading || googleLoading) return;
    submitLockRef.current = true;
    setError('');
    setGoogleLoading(true);
    try {
      const sb = requireSupabase();
      saveOAuthReturnTo(safeReturnTo('/'));
      const { error: oauthError } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: appUrl('/login'),
          scopes: 'openid email profile',
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(
        friendlyAuthError(err, 'Google sign-in could not be started. Please try again.')
      );
      setGoogleLoading(false);
      submitLockRef.current = false;
    }
  };

  const isBusy = loading || googleLoading;

  return (
    <div className="flex-1 flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm rounded-3xl shadow-sm border-border">
        <CardHeader className="text-center space-y-1.5">
          <p className="font-body text-xs font-semibold uppercase tracking-widest text-primary">
            Project Fibre: Weave
          </p>
          <h1 className="font-heading text-2xl font-bold leading-none tracking-tight">Welcome back</h1>
          <CardDescription>Sign in to open your drafts and loom presets</CardDescription>
        </CardHeader>
        <CardContent>
          {!isSupabaseConfigured && (
            <p className="mb-4 rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
              Sign-in is temporarily unavailable because authentication is not configured for this preview.
            </p>
          )}

          <Button
            type="button"
            variant="outline"
            className="w-full rounded-xl gap-2"
            onClick={handleGoogleSignIn}
            disabled={isBusy || !isSupabaseConfigured}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.03 14.02c-.25-.74-.39-1.53-.39-2.34s.14-1.6.39-2.34V6.2H1.03A11.98 11.98 0 0 0 0 11.68c0 1.93.46 3.76 1.03 5.48l4-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.2l4 3.14c.98-2.94 3.73-5.13 6.97-5.13Z"
              />
            </svg>
            {googleLoading ? 'Redirecting to Google...' : 'Sign in with Google'}
          </Button>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">or</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="rounded-xl"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full rounded-xl" disabled={isBusy || !isSupabaseConfigured}>
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm space-y-1.5">
            <Link to="/forgot-password" className="text-primary hover:underline block">Forgot password?</Link>
            <Link to="/register" className="text-muted-foreground hover:underline block">Don&apos;t have an account? Register</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
