'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Mail, RefreshCw, LogOut, Pencil } from 'lucide-react';
import { Brand } from '@/components/shared/ui';
import { api } from '@/lib/api';

export default function VerifyEmailPendingPage() {
  const [email, setEmail] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [editingEmail, setEditingEmail] = useState(false);
  const [status, setStatus] = useState<'loading' | 'pending' | 'verified'>('loading');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const checkStatus = useCallback(async () => {
    try {
      const res = await api<{ status: 'verified' | 'pending'; email?: string; redirect?: string }>(
        '/api/auth/email-verification/status'
      );
      if (res.email) {
        setEmail(res.email);
        setNewEmail((prev) => prev || res.email!);
      }
      if (res.status === 'verified') {
        setStatus('verified');
        setTimeout(() => {
          window.location.replace(res.redirect || '/app?tour=1');
        }, 700);
        return;
      }
      setStatus('pending');
    } catch (err: any) {
      if (err?.status === 401) {
        window.location.replace('/login');
        return;
      }
      setStatus('pending');
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('sendError') === '1') {
      setError('Your account was created, but we could not send the verification email yet. Click Resend below.');
    }
    checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    if (status !== 'pending') return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') checkStatus();
    }, 2500);
    const onFocus = () => {
      if (document.visibilityState === 'visible') checkStatus();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [status, checkStatus]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resend = async (overrideEmail?: string) => {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const res = await api<{ status: string; email: string; redirect?: string }>(
        '/api/auth/email-verification/send',
        {
          method: 'POST',
          body: overrideEmail ? { email: overrideEmail.trim().toLowerCase() } : {},
        }
      );
      if (res.status === 'verified') {
        setStatus('verified');
        window.location.replace(res.redirect || '/app?tour=1');
        return;
      }
      setEmail(res.email);
      setNewEmail(res.email);
      setEditingEmail(false);
      setCooldown(30);
      setMessage(`Verification link sent to ${res.email}.`);
    } catch (err: any) {
      setError(err?.message || 'Could not send verification email.');
    } finally {
      setBusy(false);
    }
  };

  const submitNewEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    await resend(newEmail);
  };

  const signOut = async () => {
    await api('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {});
    window.location.replace('/login');
  };

  return (
    <main className="auth-shell">
      <div className="panel auth-card" style={{ textAlign: 'center', justifyItems: 'center' }}>
        <a href="/" className="auth-brand">
          <Brand />
        </a>

        {status === 'verified' ? (
          <>
            <CheckCircle2 size={48} color="#087f5b" />
            <h1>Email verified!</h1>
            <p>Opening your workspace…</p>
          </>
        ) : (
          <>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: 'var(--mint)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--green)',
              }}
            >
              <Mail size={28} />
            </div>
            <h1>Check your email</h1>
            <p>
              We sent a verification link to{' '}
              <strong>{email || 'your email address'}</strong>. Click it from any device
              to activate your account—this screen will open your workspace automatically.
            </p>

            {error && (
              <p role="alert" className="error" style={{ width: '100%' }}>
                {error}
              </p>
            )}
            {message && (
              <div className="notice" style={{ width: '100%', textAlign: 'left' }}>
                <CheckCircle2 size={18} color="#087f5b" style={{ flexShrink: 0 }} />
                <span>{message}</span>
              </div>
            )}

            {editingEmail ? (
              <form className="form" onSubmit={submitNewEmail} style={{ width: '100%', textAlign: 'left' }}>
                <label className="field">
                  <span>New email address</span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="you@business.com"
                  />
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" className="btn primary" style={{ flex: 1 }} disabled={busy}>
                    {busy ? 'Sending…' : 'Save & send link'}
                  </button>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => {
                      setEditingEmail(false);
                      setNewEmail(email);
                      setError('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'grid', gap: 10, width: '100%' }}>
                <button
                  type="button"
                  className={`btn primary${busy ? ' is-loading' : ''}`}
                  disabled={busy || cooldown > 0}
                  aria-busy={busy || undefined}
                  onClick={() => resend()}
                >
                  {busy ? <span className="btn-spinner" aria-hidden="true" /> : <Mail size={16} />}
                  <span>
                    {busy
                      ? 'Sending…'
                      : cooldown > 0
                        ? `Resend link (${cooldown}s)`
                        : 'Resend verification email'}
                  </span>
                </button>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="text-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={checkStatus}
                  >
                    <RefreshCw size={13} /> Check status
                  </button>
                  <button
                    type="button"
                    className="text-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={() => {
                      setEditingEmail(true);
                      setError('');
                      setMessage('');
                    }}
                  >
                    <Pencil size={13} /> Change email
                  </button>
                  <button
                    type="button"
                    className="text-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={signOut}
                  >
                    <LogOut size={13} /> Sign out
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
