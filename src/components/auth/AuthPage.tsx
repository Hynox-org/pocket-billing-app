'use client';

import React, { useEffect, useState } from 'react';
import { CountryPhoneInput } from '@/components/shared/CountryPhoneInput';
import { MARKET_COUNTRIES, marketMoney } from '@/lib/shared/marketPlans';
import { Brand } from '@/components/shared/ui';
import { api, STORAGE_MODE } from '@/lib/api';
import { bootstrapLocalAdmin, hasLocalAdmin } from '@/lib/storage/localStore';
import type { PublicCategory } from '@/lib/shared/types';

export default function AuthPage({ path }: { path: string }) {
  const admin = path === '/admin/login';
  const register = path === '/signup';
  const change = path === '/change-password';
  const staff = path === '/staff/login';
  const role = admin ? 'admin' : staff ? 'staff' : 'vendor';

  const [form, setForm] = useState({
    name: '',
    business_name: '',
    mobile: '',
    business_type: '',
    email: '',
    password: '',
    login: '',
    referral_code: '',
    current_password: '',
    new_password: '',
  });
  const [country, setCountry] = useState('IN');
  const [phoneCountry, setPhoneCountry] = useState('IN');
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const ref = new URLSearchParams(window.location.search).get('ref') || '';
      if (ref) setForm((f) => ({ ...f, referral_code: ref }));
      if (admin && STORAGE_MODE === 'local') {
        setNeedsAdminSetup(!hasLocalAdmin());
      }
    }
  }, [admin]);

  useEffect(() => {
    if (register) {
      api<{ categories: PublicCategory[] }>('/api/categories?country=' + country)
        .then((r) => setCategories(r.categories.filter((c) => c.enabled)))
        .catch((e: any) => setError(e.message));
    }
  }, [register, country]);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const selected = categories.find((c) => c.name === form.business_type);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (admin && needsAdminSetup && STORAGE_MODE === 'local') {
        const result = await bootstrapLocalAdmin(form.login, form.password);
        window.location.assign(result.redirect);
        return;
      }
      const endpoint = register
        ? '/api/auth/register'
        : change
          ? '/api/auth/change-password'
          : '/api/auth/login';
      const payload = register
        ? {
            name: form.name,
            business_name: form.business_name,
            mobile: form.mobile,
            country,
            phone_country: phoneCountry,
            referral_code: form.referral_code,
            business_type: form.business_type,
            email: form.email,
            password: form.password,
          }
        : change
          ? { current_password: form.current_password, new_password: form.new_password }
          : { login: form.login, password: form.password, role, phone_country: phoneCountry };
      const result = await api<{ redirect: string }>(endpoint, { method: 'POST', body: payload });
      if (
        ![
          '/app',
          '/app?tour=1',
          '/admin',
          '/staff',
          '/change-password',
          '/verify-email-pending',
          '/verify-email-pending?sendError=1',
        ].includes(result.redirect)
      ) {
        throw new Error('Invalid account redirect');
      }
      window.location.assign(result.redirect);
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  const input = (label: string, k: keyof typeof form, type = 'text', options: Record<string, any> = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={form[k]} onChange={update(k)} type={type} {...options} />
    </label>
  );

  return (
    <main className="auth-shell">
      <div className="panel auth-card">
        <a href="/" className="auth-brand">
          <Brand />
        </a>
        <h1>
          {change
            ? 'Change your password'
            : register
              ? 'Start your free trial'
              : admin
                ? needsAdminSetup
                  ? 'Set up local Super Admin'
                  : 'Super Admin sign in'
                : staff
                  ? 'Restaurant staff sign in'
                  : 'Sign in to Pocket Billing'}
        </h1>
        <p>
          {change
            ? 'Set a new password before accessing your workspace.'
            : register
              ? 'Set up your business in seconds.'
              : admin
                ? needsAdminSetup
                  ? 'No admin exists in this browser yet. Create one to manage demo vendors and pricing (stored in localStorage).'
                  : 'Authorized HYNOX administrators only.'
                : staff
                  ? 'Enter the staff ID and password provided by your restaurant owner.'
                  : 'Enter your registered email or mobile number and password.'}
        </p>
        {STORAGE_MODE === 'local' && (
          <div className="notice" style={{ marginBottom: 14 }}>
            <span>Demo mode: accounts and billing records are saved locally in this browser (`localStorage`).</span>
          </div>
        )}
        <form className="form" onSubmit={submit}>
          {register ? (
            <>
              {input('Your name', 'name', 'text', { required: true, autoComplete: 'name' })}
              {input('Business name', 'business_name', 'text', { required: true, autoComplete: 'organization' })}
              <label className="field">
                <span>Business country</span>
                <select
                  aria-label="Business country"
                  value={country}
                  onChange={(e) => {
                    setCountry(e.target.value);
                    setPhoneCountry(e.target.value);
                    setForm((f) => ({ ...f, mobile: '', business_type: '' }));
                  }}
                >
                  {MARKET_COUNTRIES.map((c: any) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <CountryPhoneInput
                label="Mobile number"
                required
                value={form.mobile}
                country={phoneCountry}
                onCountryChange={setPhoneCountry}
                onChange={(value: string) => setForm((f) => ({ ...f, mobile: value }))}
              />
              <label className="field">
                <span>Business category</span>
                <select required value={form.business_type} onChange={update('business_type')}>
                  <option value="">Choose category</option>
                  {categories.map((x) => (
                    <option key={x.name}>{x.name}</option>
                  ))}
                </select>
              </label>
              {selected && (
                <div className="notice">
                  <div>
                    <b>{selected.trialDays} day free trial</b>
                    {selected.fee !== null && (
                      <p>Then {marketMoney(selected.fee, selected.currency || 'INR')}/month</p>
                    )}
                  </div>
                </div>
              )}
              {input('Referral code (optional)', 'referral_code', 'text', { maxLength: 40 })}
              {input(
                STORAGE_MODE === 'api' ? 'Email address' : 'Email (optional)',
                'email',
                'email',
                {
                  required: STORAGE_MODE === 'api',
                  autoComplete: 'email',
                  placeholder: 'you@business.com',
                }
              )}
              {input('Password (minimum 10 characters)', 'password', 'password', {
                required: true,
                minLength: 10,
                maxLength: 128,
                autoComplete: 'new-password',
              })}
            </>
          ) : change ? (
            <>
              {input('Current password', 'current_password', 'password', {
                required: true,
                autoComplete: 'current-password',
              })}
              {input('New password', 'new_password', 'password', {
                required: true,
                minLength: 10,
                maxLength: 128,
                autoComplete: 'new-password',
              })}
            </>
          ) : (
            <>
              {input(
                admin ? 'Admin email' : staff ? 'Staff ID' : 'Email or mobile number',
                'login',
                admin ? 'email' : 'text',
                {
                  required: true,
                  autoComplete: 'username',
                  ...(!admin && !staff ? { placeholder: 'you@business.com or +911234567890' } : {}),
                }
              )}
              {input(
                admin && needsAdminSetup ? 'Create admin password (minimum 12 characters)' : 'Password',
                'password',
                'password',
                {
                  required: true,
                  minLength: admin && needsAdminSetup ? 12 : undefined,
                  maxLength: 128,
                  autoComplete: admin && needsAdminSetup ? 'new-password' : 'current-password',
                }
              )}
            </>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button type="submit" className={`btn primary${busy ? ' is-loading' : ''}`} disabled={busy} aria-busy={busy || undefined}>
            {busy && <span className="btn-spinner" aria-hidden="true" />}
            <span>
              {busy
                ? 'Please wait…'
                : change
                  ? 'Change password'
                  : register
                    ? 'Start my account'
                    : admin && needsAdminSetup
                      ? 'Create Super Admin'
                      : 'Sign in'}
            </span>
          </button>
        </form>
        {!admin && !change && !staff && (
          <p className="auth-footer">
            {register ? (
              <a href="/login">Already registered? Sign in</a>
            ) : (
              <>
                <a href="/signup">Create account / Start trial</a>
                <br />
                <a href="/forgot-password" style={{ fontWeight: 600, fontSize: 13 }}>
                  Forgot password?
                </a>
              </>
            )}
          </p>
        )}
        {!admin && !staff && !change && !register && (
          <a className="text-btn" href="/staff/login">
            Restaurant staff sign in
          </a>
        )}
        <a className="text-btn" href="/">
          Back to homepage
        </a>
      </div>
    </main>
  );
}
