import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { appUrl, isSupabaseConfigured, requireSupabase } from '@/lib/supabaseClient';
import { useAuth } from '@/lib/AuthContext';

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

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      const sb = requireSupabase();
      const trimmedEmail = email.trim();
      const { data, error: signUpError } = await sb.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: { full_name: fullName.trim() || trimmedEmail.split('@')[0] },
          emailRedirectTo: appUrl('/login'),
        },
      });
      if (signUpError) throw signUpError;

      if (data.session) {
        await checkUserAuth();
        navigate('/', { replace: true });
        return;
      }
      setStep('verify');
    } catch (err) {
      setError(err?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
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
      setError(err?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      const sb = requireSupabase();
      const { error: resendError } = await sb.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: appUrl('/login') },
      });
      if (resendError) throw resendError;
      toast.success('Confirmation email resent');
    } catch (err) {
      setError(err?.message || 'Could not resend confirmation');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm rounded-3xl shadow-lg border-primary/20">
        <CardHeader className="text-center space-y-1.5">
          <p className="font-heading text-xs font-semibold uppercase tracking-widest text-primary">
            Project Fiber Weave
          </p>
          <CardTitle className="font-heading text-2xl font-bold">
            {step === 'register' ? 'Create your account' : 'Confirm your email'}
          </CardTitle>
          <CardDescription>
            {step === 'register'
              ? 'Save drafts, palettes, and loom presets'
              : `Check ${email} for a confirmation link or enter your verification code`}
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="reg-confirm">Confirm Password</Label>
                <Input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="rounded-xl"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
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
                  className="rounded-xl"
                  placeholder="Enter code..."
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full rounded-xl" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify'}
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={handleResend}>
                Resend Confirmation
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
