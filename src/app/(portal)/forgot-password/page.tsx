'use client';

import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { Brand } from '@/components/shared/ui';
import { api, STORAGE_MODE } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; message: string }>('/api/auth/password-reset/request', {
        method: 'POST',
        body: { identifier: identifier.trim() },
      });
      setSent(true);
      setMessage(
        res.message || 'If a matching account with an email exists, a password reset link has been sent.'
      );
    } catch (err: any) {
      setError(err?.message || 'Could not send password reset link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="panel auth-card">
        <a href="/" className="auth-brand">
          <Brand />
        </a>
        <h1>Reset your password</h1>
        <p>Enter your registered email address or mobile number and we&apos;ll send a single-use reset link.</p>

        {STORAGE_MODE === 'local' && (
          <div className="notice">
            <span>Email password reset links require server API mode (`NEXT_PUBLIC_STORAGE_MODE=api`) with Brevo configured.</span>
          </div>
        )}

        {sent ? (
          <div className="notice" style={{ alignItems: 'flex-start' }}>
            <CheckCircle2 size={20} color="#087f5b" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <b>Check your email</b>
              <p style={{ margin: '4px 0 0' }}>{message}</p>
            </div>
          </div>
        ) : (
          <form className="form" onSubmit={submit}>
            <label className="field">
              <span>Registered email or mobile number</span>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or +91..."
                autoComplete="username"
              />
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button type="submit" className={`btn primary${busy ? ' is-loading' : ''}`} disabled={busy || STORAGE_MODE === 'local'} aria-busy={busy || undefined}>
              {busy ? <span className="btn-spinner" aria-hidden="true" /> : <Mail size={17} />}
              <span>{busy ? 'Sending link…' : 'Send reset link'}</span>
            </button>
          </form>
        )}

        <p className="auth-footer">
          <a href="/login">Back to sign in</a>
        </p>
      </div>
    </main>
  );
}
