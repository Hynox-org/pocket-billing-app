'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { Brand } from '@/components/shared/ui';
import { api } from '@/lib/api';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [missingToken, setMissingToken] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [loginRedirect, setLoginRedirect] = useState('/login');
  const [error, setError] = useState('');

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token') || '';
    if (!t) setMissingToken(true);
    setToken(t);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 10) {
      setError('Use a password with at least 10 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; redirect: string }>('/api/auth/password-reset/confirm', {
        method: 'POST',
        body: { token, new_password: newPassword },
      });
      setLoginRedirect(res.redirect || '/login');
      setDone(true);
    } catch (err: any) {
      setError(err?.message || 'Could not reset password.');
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

        {missingToken ? (
          <>
            <AlertCircle size={40} color="#b42318" />
            <h1>Invalid reset link</h1>
            <p className="error">This password reset link is missing a valid token.</p>
            <a className="btn primary" href="/forgot-password" style={{ width: '100%', justifyContent: 'center', textDecoration: 'none' }}>
              Request a new link
            </a>
          </>
        ) : done ? (
          <>
            <CheckCircle2 size={44} color="#087f5b" />
            <h1>Password updated!</h1>
            <p>Your password has been reset and previous sessions were signed out. You can sign in with your new password now.</p>
            <a className="btn primary" href={loginRedirect} style={{ width: '100%', justifyContent: 'center', textDecoration: 'none' }}>
              Sign in
            </a>
          </>
        ) : (
          <>
            <h1>Set a new password</h1>
            <p>Choose a strong password (minimum 10 characters) for your Pocket Billing AI account.</p>
            <form className="form" onSubmit={submit}>
              <label className="field">
                <span>New password</span>
                <input
                  type="password"
                  required
                  minLength={10}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Confirm new password</span>
                <input
                  type="password"
                  required
                  minLength={10}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </label>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <button type="submit" className={`btn primary${busy ? ' is-loading' : ''}`} disabled={busy} aria-busy={busy || undefined}>
                {busy && <span className="btn-spinner" aria-hidden="true" />}
                <span>{busy ? 'Updating password…' : 'Update password'}</span>
              </button>
            </form>
          </>
        )}

        <p className="auth-footer">
          <a href="/login">Back to sign in</a>
        </p>
      </div>
    </main>
  );
}
