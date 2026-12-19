// Shared helpers to map Supabase auth errors into safe, user-friendly messages
// without leaking account existence, internal codes, or provider details.

const AUTH_ERROR_MESSAGES = {
  invalid_credentials: 'Invalid email or password. Please check your details and try again.',
  email_not_confirmed: 'Please confirm your email address before signing in. Check your inbox for the confirmation link or code.',
  over_request_rate_limit: 'Too many attempts right now. Please wait a minute and try again.',
  over_email_send_rate_limit: 'Please wait a moment before requesting another email.',
  otp_expired: 'That verification code or link has expired. Please request a new one.',
  otp_disabled: 'Email verification codes are currently unavailable. Please use the link in your email.',
  flow_state_expired: 'Your sign-in session expired before completing. Please try signing in again.',
  flow_state_not_found: 'Your sign-in session could not be verified. Please try signing in again.',
  bad_oauth_state: 'Sign-in verification did not match. Please try signing in again.',
  access_denied: 'Sign-in was canceled or access was denied.',
  provider_disabled: 'That sign-in method is currently unavailable.',
  user_banned: 'This account is currently unable to sign in. Please contact danielle@projectfibre.com for help.',
  weak_password: 'Please choose a stronger password (at least 8 characters).',
  same_password: 'Please choose a password that is different from your current password.',
  reauthentication_needed: 'Please confirm your current password (or sign out and sign back in) before changing your email address.',
  email_address_invalid: 'Please enter a valid email address.',
  signup_disabled: 'New account registration is currently unavailable.',
};

export function friendlyAuthError(err, fallback = 'Something went wrong. Please try again.') {
  const code = String(err?.code || err?.error_code || '').toLowerCase();
  if (code && AUTH_ERROR_MESSAGES[code]) {
    return AUTH_ERROR_MESSAGES[code];
  }

  const msg = String(err?.message || '').toLowerCase();

  if (err?.status === 429 || /rate limit|too many requests|once every|security purposes/.test(msg)) {
    return AUTH_ERROR_MESSAGES.over_request_rate_limit;
  }
  if (/invalid login credentials|invalid email or password/.test(msg)) {
    return AUTH_ERROR_MESSAGES.invalid_credentials;
  }
  if (/email not confirmed/.test(msg)) {
    return AUTH_ERROR_MESSAGES.email_not_confirmed;
  }
  if (/expired|invalid.*otp|token.*invalid|code verifier|pkce/.test(msg)) {
    return 'That link or verification code is invalid or has expired. Please try again.';
  }
  if (/cancel|access_denied/.test(msg)) {
    return AUTH_ERROR_MESSAGES.access_denied;
  }
  if (/weak password|at least \d+ characters/.test(msg)) {
    return AUTH_ERROR_MESSAGES.weak_password;
  }
  if (/same password|different from the old/.test(msg)) {
    return AUTH_ERROR_MESSAGES.same_password;
  }
  if (/reauth|re-auth/.test(msg)) {
    return AUTH_ERROR_MESSAGES.reauthentication_needed;
  }
  if (/invalid.*email|unable to validate email/.test(msg)) {
    return AUTH_ERROR_MESSAGES.email_address_invalid;
  }
  if (/already registered|already exists|duplicate/.test(msg)) {
    // Keep generic so unauthenticated registration does not disclose account existence.
    return 'We could not complete registration with those details. If you already have an account, try signing in with Google or email, or reset your password.';
  }
  if (/supabase is not configured/.test(msg)) {
    return 'Authentication is temporarily unavailable. Please try again later.';
  }

  return fallback;
}

// Tailored error mapping for authenticated email-change requests, where clear
// feedback about rate limits, re-authentication, and in-use addresses is helpful.
export function friendlyEmailChangeError(
  err,
  fallback = 'Could not request the email change right now. Please try again.'
) {
  const code = String(err?.code || err?.error_code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();

  if (
    code === 'email_exists' ||
    /already been registered|already exists|already in use|duplicate/.test(msg)
  ) {
    return 'That email address is already associated with another account. Please choose a different email address.';
  }
  if (
    code === 'same_email' ||
    /same email|same as current|already your email/.test(msg)
  ) {
    return 'That is already your current email address.';
  }
  if (code === 'email_address_not_authorized') {
    return 'We could not send a confirmation email to that address right now. Please check the address or try again later.';
  }
  if (code === 'reauthentication_needed' || /reauth|re-auth/.test(msg)) {
    return AUTH_ERROR_MESSAGES.reauthentication_needed;
  }

  return friendlyAuthError(err, fallback);
}

export function isRateLimitError(err) {
  const code = String(err?.code || err?.error_code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();
  return (
    err?.status === 429 ||
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    /rate limit|too many requests|once every|security purposes/.test(msg)
  );
}
