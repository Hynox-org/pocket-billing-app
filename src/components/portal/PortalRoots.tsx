'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { quote as subscriptionQuote, formatPrice, taxLabel } from '@/lib/shared/approvedPricing';
import { resolveMarketPlan, marketVendorMonth } from '@/lib/shared/marketPlans';
import { vendorStatus } from '@/lib/shared/model';
import { api, STORAGE_MODE } from '@/lib/api';
import { hasLocalAffiliateSession, getLocalUserSession } from '@/lib/storage/localStore';
import { Btn, Brand } from '@/components/shared/ui';
import { App as VendorPortal } from '@/components/vendor/VendorPortal';
import { SuperAdmin } from '@/components/admin/AdminPortal';
import StaffPortal from '@/components/vendor/StaffPortal';
import AffiliatePortal from '@/components/affiliate/AffiliatePortal';

const logout = async () => {
  try {
    await api('/api/auth/logout', { method: 'POST', body: {} });
    window.location.replace('/login');
  } catch (e: any) {
    alert(e?.message || 'Sign out failed.');
  }
};

function useRemoteState(endpoint: string, unwrap: (r: any) => any, loginRedirect: string) {
  const [value, setValue] = useState<any>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(0);
  const [loading, setLoading] = useState(true);
  const ref = useRef<any>(null);
  const committed = useRef<any>(null);
  const rev = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const failed = useRef(false);
  const pending = useRef(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await api(endpoint);
      const v = unwrap(r);
      ref.current = v;
      committed.current = v;
      rev.current = v.revision;
      setValue(v);
      failed.current = false;
    } catch (e: any) {
      if (e?.status === 403 && e?.message === 'EMAIL_NOT_VERIFIED') {
        window.location.replace('/verify-email-pending');
      } else if (e?.status === 401 || e?.status === 403) {
        window.location.replace(loginRedirect);
      } else {
        setError(e?.message || 'Failed to load workspace.');
      }
    } finally {
      setLoading(false);
    }
  }, [endpoint, unwrap, loginRedirect]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (pending.current > 0 || failed.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const change = useCallback(
    (fn: any, bodyFor: (next: any, revision: number) => any) => {
      if (!ref.current || failed.current) {
        setError('Reload saved data before making more changes.');
        return Promise.resolve(false);
      }
      const next = typeof fn === 'function' ? fn(ref.current) : fn;
      if (!next) return Promise.resolve(false);
      ref.current = next;
      setValue(next);
      pending.current += 1;
      setSaving(pending.current);
      const operation = queue.current
        .then(async () => {
          if (failed.current) return false;
          try {
            const r = await api(endpoint, { method: 'PUT', body: bodyFor(next, rev.current) });
            const fresh = unwrap(r);
            rev.current = fresh.revision;
            committed.current = fresh;
            if (pending.current === 1) {
              ref.current = fresh;
              setValue(fresh);
            }
            return true;
          } catch (e: any) {
            failed.current = true;
            ref.current = committed.current;
            setValue(committed.current);
            setError((e?.message || 'Save failed.') + ' Unsaved changes were rolled back. Reload saved data before retrying.');
            return false;
          }
        })
        .finally(() => {
          pending.current -= 1;
          setSaving(pending.current);
        });
      queue.current = operation.then(() => undefined);
      return operation;
    },
    [endpoint, unwrap]
  );

  useEffect(() => {
    if (endpoint !== '/api/vendor/workspace') return;
    const poll = async () => {
      if (
        document.visibilityState !== 'visible' ||
        pending.current ||
        failed.current ||
        !ref.current ||
        ref.current.type !== 'Restaurants'
      ) {
        return;
      }
      try {
        const r = await api(`${endpoint}?since=${rev.current}`);
        if (r?.unchanged) return;
        const v = unwrap(r);
        if (!pending.current && !failed.current && v.revision > rev.current) {
          ref.current = v;
          committed.current = v;
          rev.current = v.revision;
          setValue(v);
        }
      } catch {
        // Ignore transient poll errors
      }
    };
    const timer = setInterval(poll, 2500);
    const onVisible = () => {
      if (document.visibilityState === 'visible') poll();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [endpoint, unwrap]);

  const recover = () => {
    if (pending.current === 0) {
      failed.current = false;
      load();
    }
  };

  return { value, loading, error, saving, change, recover };
}

const unwrapVendor = (r: any) => ({ ...r.vendor, subscription: r.subscription });
const unwrapAdmin = (r: any) => r;
const vendorBody = (v: any, revision: number) => ({ revision, data: v.data });
const adminBody = (v: any, revision: number) => ({
  revision,
  categoryPlans: v.categoryPlans || [],
  vendors: v.vendors,
});

function SyncBanner({ error, saving, recover, loading }: { error: string; saving: number; recover: () => void; loading: boolean }) {
  if (!error) return null;
  return (
    <div className="sync-banner sync-error" role="alert">
      <span>{error}</span>
      <Btn variant="secondary" disabled={saving > 0} onClick={recover}>
        Reload saved data
      </Btn>
    </div>
  );
}

export function VendorRoot() {
  const remote = useRemoteState('/api/vendor/workspace', unwrapVendor, '/login');
  const v = remote.value;
  if (!v) {
    return (
      <main className="auth-shell">
        <div className="panel auth-card">
          <Brand />
          {remote.loading && <p>Loading secure workspace…</p>}
          <SyncBanner {...remote} />
          <Btn variant="secondary" onClick={logout}>
            Sign out
          </Btn>
        </div>
      </main>
    );
  }
  const status = vendorStatus(v);
  return (
    <>
      <SyncBanner {...remote} />
      {status === 'Inactive' && (
        <div className="notice">
          Subscription inactive or trial expired. Renew:{' '}
          {formatPrice(v.subscription.quote?.subtotal ?? v.subscription.plan.fee, v.subscription.plan.currency)} / month{' '}
          {taxLabel(v.subscription.plan.country)}. Billing edits are disabled; contact support for manual renewal.
        </div>
      )}
      <VendorPortal
        data={v.data}
        setData={(fn: any) =>
          remote.change((x: any) => ({ ...x, data: typeof fn === 'function' ? fn(x.data) : fn }), vendorBody)
        }
        storeTrial={Math.max(0, Math.ceil((v.trialEnd - Date.now()) / 86_400_000))}
        subscription={v.subscription}
        billingBlocked={status === 'Inactive'}
        onLogout={logout}
      />
    </>
  );
}

export function AdminRoot() {
  const remote = useRemoteState('/api/admin/registry', unwrapAdmin, '/admin/login');
  const r = remote.value;
  const [selected, setSelected] = useState<string | null>(null);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const enquiriesLoaded = useRef(false);

  const loadEnquiries = useCallback(() => {
    if (enquiriesLoaded.current) return;
    enquiriesLoaded.current = true;
    api('/api/admin/enquiries')
      .then((x: any) => setEnquiries(x.enquiries))
      .catch(() => {
        enquiriesLoaded.current = false;
      });
  }, []);

  const updateEnquiryStatus = useCallback(async (id: string, status: string) => {
    const res = await api<{ enquiry: any }>('/api/admin/enquiries', {
      method: 'PATCH',
      body: { id, status },
    });
    if (res?.enquiry?.id) {
      setEnquiries((prev) => prev.map((e) => (e.id === res.enquiry.id ? res.enquiry : e)));
    }
  }, []);

  if (!r) {
    return (
      <main className="auth-shell">
        <div className="panel auth-card">
          <Brand />
          {remote.loading && <p>Loading secure workspace…</p>}
          <SyncBanner {...remote} />
          <Btn variant="secondary" onClick={logout}>
            Sign out
          </Btn>
        </div>
      </main>
    );
  }

  const v = r.vendors.find((x: any) => x.id === selected);
  if (v) {
    const plan = resolveMarketPlan(r.categoryPlans, v.type, v.country || 'IN');
    return (
      <VendorPortal
        key={v.id}
        data={v.data}
        setData={() => {
          alert('Admin inspection is read-only.');
          return Promise.resolve(false);
        }}
        storeTrial={Math.max(0, Math.ceil((v.trialEnd - Date.now()) / 86_400_000))}
        subscription={{
          plan,
          status: vendorStatus(v),
          quote: subscriptionQuote(plan, v.staffCount || 0, v.chefCount || 0),
          monthly: marketVendorMonth(v, new Date().toISOString().slice(0, 7)),
        }}
        onReturnAdmin={() => setSelected(null)}
        readOnly={true}
      />
    );
  }

  return (
    <>
      <SyncBanner {...remote} />
      <SuperAdmin
        reg={r}
        setReg={(fn: any) => remote.change(fn, adminBody)}
        openVendor={setSelected}
        back={() => setSelected(r.vendors[0]?.id || null)}
        onLogout={logout}
        enquiries={enquiries}
        onLoadEnquiries={loadEnquiries}
        onUpdateEnquiryStatus={updateEnquiryStatus}
      />
    </>
  );
}

export function StaffRoot() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function check() {
      if (STORAGE_MODE === 'local') {
        const u = getLocalUserSession();
        if (!u) {
          window.location.replace('/staff/login');
          return;
        }
        if (u.mustChange) {
          window.location.replace('/change-password');
          return;
        }
        if (!['waiter', 'chef'].includes(u.role)) {
          window.location.replace(u.role === 'admin' ? '/admin' : '/app');
          return;
        }
        if (active) setReady(true);
        return;
      }
      try {
        const u = await api('/api/auth/me');
        if (u.mustChange) {
          window.location.replace('/change-password');
          return;
        }
        if (!['waiter', 'chef'].includes(u.role)) {
          window.location.replace(u.role === 'admin' ? '/admin' : '/app');
          return;
        }
        if (active) setReady(true);
      } catch {
        window.location.replace('/staff/login');
      }
    }
    check();
    return () => {
      active = false;
    };
  }, []);

  if (!ready) return <main className="auth-shell">Loading staff workspace…</main>;
  return <StaffPortal logout={logout} />;
}

export function AffiliateRoot({ path }: { path: string }) {
  const [initialDashboard, setInitialDashboard] = useState<any>(null);
  const [resolved, setResolved] = useState(path !== '/affiliate');

  useEffect(() => {
    if (path !== '/affiliate') return;
    if (STORAGE_MODE === 'local') {
      window.location.replace(hasLocalAffiliateSession() ? '/affiliate/dashboard' : '/affiliate/join');
      return;
    }
    api('/api/affiliate/dashboard')
      .then((data) => {
        setInitialDashboard(data);
        setResolved(true);
        window.history.replaceState(null, '', '/affiliate/dashboard');
      })
      .catch(() => window.location.replace('/affiliate/join'));
  }, [path]);

  if (!resolved) {
    return <main className="auth-shell">Redirecting to affiliate portal…</main>;
  }
  return <AffiliatePortal path={path === '/affiliate' ? '/affiliate/dashboard' : path} initialDashboard={initialDashboard} />;
}
