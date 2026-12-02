import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function Register() {
  const [step, setStep] = useState('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      await base44.auth.register({ email, password });
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await base44.auth.verifyOtp({ email, otpCode });
      base44.auth.setToken(res.access_token);
      window.location.href = '/';
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm rounded-3xl shadow-lg border-primary/20">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2"><Sparkles className="w-8 h-8 text-primary" /></div>
          <CardTitle className="font-heading text-2xl">{step === 'register' ? 'Create Account ✨' : 'Verify Email 💌'}</CardTitle>
          <CardDescription>{step === 'register' ? 'Join Project Fibre: Weave' : `Enter the code sent to ${email}`}</CardDescription>
        </CardHeader>
        <CardContent>
          {step === 'register' ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="rounded-xl" /></div>
              <div><Label>Password</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="rounded-xl" /></div>
              <div><Label>Confirm Password</Label><Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="rounded-xl" /></div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full rounded-xl" disabled={loading}>{loading ? 'Creating...' : 'Register'}</Button>
              <Button type="button" variant="outline" className="w-full rounded-xl" onClick={() => base44.auth.loginWithProvider('google', '/')}>Continue with Google</Button>
              <p className="text-center text-sm text-muted-foreground"><Link to="/login" className="text-primary hover:underline">Already have an account?</Link></p>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div><Label>Verification Code</Label><Input value={otpCode} onChange={(e) => setOtpCode(e.target.value)} required className="rounded-xl" placeholder="Enter code..." /></div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full rounded-xl" disabled={loading}>{loading ? 'Verifying...' : 'Verify'}</Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => base44.auth.resendOtp(email)}>Resend Code</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
