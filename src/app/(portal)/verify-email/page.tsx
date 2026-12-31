'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Brand } from '@/components/shared/ui';
import { api } from '@/lib/api';

export default function VerifyEmailPage() {
  const [state, setState] = useState<'loading' | 'verified' | 'error'>('loading');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.search).get('token') || '';
    if (!token) {
      setState('error');
      setError('Missing verification token. Please use the link sent to your email.');
      return;
    }

    api<{ ok: boolean; email: string }>('/api/auth/email-verification/confirm', {
      method: 'POST',
      body: { token },
    })
      .then(async (res) => {
        setEmail(res.email || '');
        try {
          const me = await api<{ role: string; email?: string }>('/api/auth/me');
          if (me && me.role === 'vendor' && (!res.email || me.email === res.email)) {
            setSignedIn(true);
          }
        } catch {
          setSignedIn(false);
        }
        setState('verified');
      })
      .catch((err: any) => {
        setState('error');
        setError(err?.message || 'Could not verify your email address.');
      });
  }, []);

  return (
    <main className="auth-shell">
      <div className="panel auth-card" style={{ textAlign: 'center', justifyItems: 'center' }}>
        <a href="/" className="auth-brand">
          <Brand />
        </a>

        {state === 'loading' && (
          <>
            <Loader2 size={42} color="#087f5b" style={{ animation: 'spin 1s linear infinite' }} />
            <h1>Activating your account…</h1>
            <p>Please wait a moment while we verify your email link.</p>
          </>
        )}

        {state === 'verified' && (
          <>
            <CheckCircle2 size={48} color="#087f5b" />
            <h1>Email verified!</h1>
            <p>
              <strong>{email || 'Your email address'}</strong> is verified and your
              Pocket Billing AI account is now active.
            </p>
            <div className="notice" style={{ textAlign: 'left', width: '100%' }}>
              <p style={{ margin: 0 }}>
                {signedIn
                  ? 'You can jump straight into your workspace below.'
                  : 'If you signed up on another device, it will open your workspace automatically in a few seconds—or sign in here.'}
              </p>
            </div>
            <a
              className="btn primary"
              href={signedIn ? '/app?tour=1' : '/login'}
              style={{ width: '100%', justifyContent: 'center', textDecoration: 'none' }}
            >
              {signedIn ? 'Open my workspace' : 'Sign in to your account'}
            </a>
          </>
        )}

        {state === 'error' && (
          <>
            <AlertCircle size={48} color="#b42318" />
            <h1>Verification failed</h1>
            <p role="alert" className="error">
              {error}
            </p>
            <a
              className="btn primary"
              href="/login"
              style={{ width: '100%', justifyContent: 'center', textDecoration: 'none' }}
            >
              Go to sign in
            </a>
          </>
        )}

        <a className="text-btn" href="/">
          Back to homepage
        </a>
      </div>
    </main>
  );
}
