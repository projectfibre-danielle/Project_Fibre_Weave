import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { appUrl, isSupabaseConfigured, requireSupabase } from '@/lib/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import { friendlyAuthError, isRateLimitError } from '@/lib/authErrors';

const MIN_PASSWORD_LENGTH = 8;
const RESEND_COOLDOWN_SECONDS = 30;

export default function Register() {
  const navigate = useNavigate();
  const { checkUserAuth } = useAuth();
  const [step, setStep] = useState('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || loading) return;
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    submitLockRef.current = true;
    setLoading(true);
    try {
      const sb = requireSupabase();
      const trimmedEmail = email.trim();
      const safeName = fullName.trim().slice(0, 120);
      const { data, error: signUpError } = await sb.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: { full_name: safeName || trimmedEmail.split('@')[0] },
          emailRedirectTo: appUrl('/login'),
        },
      });
      if (signUpError) {
        if (isRateLimitError(signUpError)) {
          throw signUpError;
        }
        // Avoid disclosing whether the email is already registered or linked to Google.
        const msg = String(signUpError.message || '').toLowerCase();
        if (/already registered|already exists|duplicate/.test(msg)) {
          setCooldown(RESEND_COOLDOWN_SECONDS);
          setStep('verify');
          return;
        }
        throw signUpError;
      }

      if (data.session) {
        await checkUserAuth();
        navigate('/', { replace: true });
        return;
      }
      // Supabase returns an empty identities array for already-registered emails when
      // email confirmations are enabled; keep the UI response identical to avoid enumeration.
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStep('verify');
    } catch (err) {
      setError(
        friendlyAuthError(
          err,
          'Could not complete registration. Please check your details and try again.'
        )
      );
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || loading) return;
    submitLockRef.current = true;
    setError('');
    setLoading(true);
    try {
      const sb = requireSupabase();
      const { error: verifyError } = await sb.auth.verifyOtp({
        email: email.trim(),
        token: otpCode.trim(),
        type: 'signup',
      });
      if (verifyError) throw verifyError;
      await checkUserAuth();
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        friendlyAuthError(
          err,
          'That verification code is invalid or has expired. Please try again.'
        )
      );
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;
    setError('');
    setResending(true);
    try {
      const sb = requireSupabase();
      const { error: resendError } = await sb.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: appUrl('/login') },
      });
      if (resendError && isRateLimitError(resendError)) {
        throw resendError;
      }
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success('If eligible, a confirmation email has been sent.');
    } catch (err) {
      setError(
        friendlyAuthError(
          err,
          'Could not resend the confirmation email right now. Please wait a moment and try again.'
        )
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm rounded-3xl shadow-lg border-primary/20">
        <CardHeader className="text-center space-y-1.5">
          <p className="font-body text-xs font-semibold uppercase tracking-widest text-primary">
            Project Fibre: Weave
          </p>
          <h1 className="font-heading text-2xl font-bold leading-none tracking-tight">
            {step === 'register' ? 'Create your account' : 'Check your email'}
          </h1>
          <CardDescription>
            {step === 'register'
              ? 'Save drafts, palettes, and loom presets'
              : `If ${email} can be registered, we sent a confirmation link or code. Already have an account? Try signing in with Google or email, or reset your password.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isSupabaseConfigured && (
            <p className="mb-4 rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
              Registration is temporarily unavailable because authentication is not configured for this preview.
            </p>
          )}
          {step === 'register' ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <Label htmlFor="reg-name">Name</Label>
                <Input
                  id="reg-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  maxLength={120}
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="reg-password">Password</Label>
                <Input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="rounded-xl"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  At least {MIN_PASSWORD_LENGTH} characters.
                </p>
              </div>
              <div>
                <Label htmlFor="reg-confirm">Confirm Password</Label>
                <Input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="rounded-xl"
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full rounded-xl" disabled={loading || !isSupabaseConfigured}>
                {loading ? 'Creating...' : 'Register'}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                <Link to="/login" className="text-primary hover:underline">Already have an account?</Link>
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <Label htmlFor="reg-otp">Verification Code (optional if using email link)</Label>
                <Input
                  id="reg-otp"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="rounded-xl"
                  placeholder="Enter code..."
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full rounded-xl" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={handleResend}
                disabled={resending || cooldown > 0}
              >
                {resending
                  ? 'Sending...'
                  : cooldown > 0
                    ? `Resend Confirmation (${cooldown}s)`
                    : 'Resend Confirmation'}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                <Link to="/login" className="text-primary hover:underline">Back to sign in</Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
