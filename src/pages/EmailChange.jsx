import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MailCheck, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/lib/AuthContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import {
  readAuthCallbackError,
  readAuthCallbackNotice,
  stripAuthUrlParams,
} from '@/lib/authReturnTo';
import { friendlyEmailChangeError } from '@/lib/authErrors';

export default function EmailChange() {
  const { user, isAuthenticated, refreshAuthUser } = useAuth();
  const [status, setStatus] = useState('checking'); // checking | partial | confirmed | error
  const [detail, setDetail] = useState('');

  useEffect(() => {
    let active = true;

    async function verifyCallback() {
      const callbackErr = readAuthCallbackError();
      const notice = readAuthCallbackNotice();

      if (callbackErr) {
        if (active) {
          setStatus('error');
          setDetail(
            friendlyEmailChangeError(
              callbackErr,
              'This email-change link is invalid or has expired. Please request a new change from Your Account.'
            )
          );
        }
        stripAuthUrlParams();
        return;
      }

      if (!isSupabaseConfigured || !supabase) {
        if (active) {
          setStatus('error');
          setDetail('Email verification is temporarily unavailable.');
        }
        stripAuthUrlParams();
        return;
      }

      try {
        // Ensure Supabase has finished exchanging any PKCE ?code= before stripping URL params.
        await supabase.auth.getSession();
        const refreshed = await refreshAuthUser();
        stripAuthUrlParams();

        if (!active) return;

        if (notice === 'partial_confirm') {
          setStatus('partial');
          setDetail(
            'First confirmation accepted! Please open the confirmation link sent to the other email address (your current or new inbox) to finish updating your email.'
          );
          return;
        }

        if (refreshed?.new_email && refreshed.new_email.toLowerCase() !== (refreshed.email || '').toLowerCase()) {
          setStatus('partial');
          setDetail(
            `One confirmation step is still pending for ${refreshed.new_email}. Check both your current inbox (${refreshed.email}) and your new inbox (${refreshed.new_email}) to finish the change.`
          );
          return;
        }

        if (refreshed?.email) {
          setStatus('confirmed');
          setDetail(`Your account email is now confirmed as ${refreshed.email}.`);
          return;
        }

        if (notice === 'confirmed' || notice === 'generic') {
          setStatus('confirmed');
          setDetail('Your email confirmation step was processed. Sign in to view your updated account email.');
          return;
        }

        setStatus('partial');
        setDetail(
          'If you clicked one of two email-change links, please click the link in the other email inbox as well. Otherwise, sign in to check your updated email.'
        );
      } catch {
        stripAuthUrlParams();
        if (active) {
          setStatus('error');
          setDetail(
            'We could not verify this email-change link right now. Please sign in and check Your Account.'
          );
        }
      }
    }

    verifyCallback();
    return () => {
      active = false;
    };
  }, [refreshAuthUser]);

  return (
    <div className="flex-1 flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm rounded-3xl shadow-sm border-border">
        <CardHeader className="text-center space-y-1.5">
          <p className="font-body text-xs font-semibold uppercase tracking-widest text-primary">
            Project Fibre: Weave
          </p>
          <div className="mx-auto pt-1">
            {status === 'checking' && <Loader2 className="h-7 w-7 animate-spin text-primary" />}
            {status === 'confirmed' && <CheckCircle2 className="h-7 w-7 text-primary" />}
            {status === 'partial' && <MailCheck className="h-7 w-7 text-primary" />}
            {status === 'error' && <AlertCircle className="h-7 w-7 text-destructive" />}
          </div>
          <h1 className="font-heading text-2xl font-bold leading-none tracking-tight">
            {status === 'checking'
              ? 'Verifying email change'
              : status === 'confirmed'
                ? 'Email updated'
                : status === 'partial'
                  ? 'One more step'
                  : 'Link expired or invalid'}
          </h1>
          <CardDescription className="text-xs leading-relaxed">
            {status === 'checking'
              ? 'Checking your confirmation status...'
              : detail}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-center">
          {isAuthenticated && user?.email && status !== 'checking' && (
            <p className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground break-all">
              Signed in as <strong className="text-foreground">{user.email}</strong>
            </p>
          )}
          <div className="flex flex-col gap-2 pt-1">
            <Button asChild className="w-full rounded-xl">
              <Link to={isAuthenticated ? '/library' : '/login'}>
                {isAuthenticated ? 'Go to Library' : 'Back to sign in'}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
