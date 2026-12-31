// @ts-nocheck
'use client';
import { CountryPhoneInput } from '@/components/shared/CountryPhoneInput';
import React, { useState, useEffect, useRef } from 'react';
import { api, STORAGE_MODE } from '@/lib/api';
import { Brand, Btn } from '@/components/shared/ui';
import { money, whatsappLink, receiptShareMessage } from '@/lib/shared/model';
import { KitchenBoard } from './RestaurantStaff';
import { Plus, Minus, ReceiptText, Utensils, Search, MessageCircle } from 'lucide-react';

export default function StaffPortal({ logout }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState('Cash');
  const [confirmed, setConfirmed] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const pending = useRef(false);
  const revRef = useRef(null);
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState('IN');
  const [receipt, setReceipt] = useState(null);
  const [shareUrl, setShareUrl] = useState('');
  const initializedCountry = useRef(false);

  async function refresh() {
    if (pending.current || (revRef.current !== null && document.visibilityState !== 'visible')) return;
    try {
      const url = revRef.current !== null ? `/api/staff/workspace?since=${revRef.current}` : '/api/staff/workspace';
      const d = await api(url);
      if (d?.unchanged) return;
      if (!pending.current) {
        revRef.current = d?.revision ?? null;
        setData(d);
        if (!initializedCountry.current && d?.profile?.countryCode) {
          initializedCountry.current = true;
          setPhoneCountry(d.profile.countryCode);
        }
      }
    } catch (e) {
      setError(e.message);
      if (e.status === 401) location.replace('/staff/login');
    }
  }

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 2500);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  async function action(payload) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await api('/api/staff/action', { method: 'POST', body: payload });
      revRef.current = r?.revision ?? revRef.current;
      setData(r);
      if (payload.action === 'payment') {
        if (r.receipt) {
          setReceipt(r.receipt);
          setShareUrl('');
          if (STORAGE_MODE === 'api') {
            api(`/api/vendor/receipt-link?orderId=${encodeURIComponent(r.receipt.id)}`)
              .then((res) => setShareUrl(res.whatsappUrl || ''))
              .catch(() => setShareUrl(whatsappLink(r.receipt) || `https://wa.me/?text=${encodeURIComponent(receiptShareMessage(r.receipt))}`));
          } else {
            setShareUrl(whatsappLink(r.receipt) || `https://wa.me/?text=${encodeURIComponent(receiptShareMessage(r.receipt))}`);
          }
        }
        setCustomer('');
        setPhone('');
        setPhoneCountry(r?.profile?.countryCode || 'IN');
        setConfirmed(false);
        setShowQR(false);
        setMethod('Cash');
      }
    } catch (e) {
      setError(e.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (!data) return <main className="auth-shell">Loading staff workspace… {error}</main>;
  const t = data.tables?.find((x) => x.id === selected);
  const bill = t && data.orders.find((o) => o.tableId === t.id);

  return (
    <main className="content staff-workspace" style={{ maxWidth: 1000, margin: 'auto', paddingBottom: 40 }}>
      <header className="table-pending">
        <Brand />
        <Btn variant="secondary" loading={loggingOut} loadingText="Signing out…" onClick={async () => { if (loggingOut) return; setLoggingOut(true); try { await logout?.(); } finally { setLoggingOut(false); } }}>Sign out</Btn>
      </header>
      <p>{data.business} · {data.name} · {data.role === 'chef' ? 'Kitchen' : 'Waiter'}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {receipt && (
        <div className="panel table-editor">
          <h2>{receipt.id} · Paid</h2>
          <strong>{money(receipt.total)}</strong>
          {shareUrl ? (
            <a className="btn primary whatsapp-open" href={shareUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> <span>Share on WhatsApp</span>
            </a>
          ) : (
            <button type="button" className="btn primary" disabled>Preparing WhatsApp link…</button>
          )}
          <Btn variant="secondary" onClick={() => { setReceipt(null); setShareUrl(''); }}>Done</Btn>
        </div>
      )}
      {data.role === 'chef' ? (
        <KitchenBoard tickets={data.tickets} onUpdate={(ticketId, status) => action({ action: 'kitchen-status', ticketId, status })} />
      ) : (
        <section className="restaurant-tables">
          <h1>Tables</h1>
          <p>Select a table to take orders or collect its bill.</p>
          <div className="table-grid">
            {data.tables.map((x) => {
              const p = data.orders.find((o) => o.tableId === x.id);
              return (
                <button
                  key={x.id}
                  className={'panel table-card ' + (selected === x.id ? 'selected' : '')}
                  aria-label={'Open ' + x.name}
                  onClick={() => {
                    if (x.id !== selected) {
                      setCustomer('');
                      setPhone('');
                      setPhoneCountry(data.profile?.countryCode || 'IN');
                      setMethod('Cash');
                      setNotice('');
                      setError('');
                    }
                    setSelected(x.id);
                    setQuery('');
                    setConfirmed(false);
                    setShowQR(false);
                  }}
                >
                  <Utensils size={23} />
                  <b>{x.name}</b>
                  <span className="pill">{p ? 'Pending payment' : x.items.length ? 'Order open' : 'Available'}</span>
                  <small>{x.lastStaff || 'Unassigned'}</small>
                </button>
              );
            })}
          </div>
          {!data.tables.length && <p>Restaurant owner must add tables first.</p>}
          {t && (
            <section className="panel table-editor">
              <h2>{t.name}</h2>
              {data.tickets.filter((k) => k.tableId === t.id).map((k) => (
                <span className="pill" key={k.id}>Kitchen: {k.status}</span>
              ))}
              {bill ? (
                <>
                  <p>{bill.id} · Pending</p>
                  <label className="field">
                    <span>Customer name (optional)</span>
                    <input value={customer} onChange={(e) => setCustomer(e.target.value)} />
                  </label>
                  <CountryPhoneInput label="WhatsApp number (optional)" value={phone} country={phoneCountry} onCountryChange={setPhoneCountry} onChange={setPhone} />
                  <div className="table-orders">
                    {bill.items.map((i) => (
                      <div className="table-order-line" key={i.id}>
                        <b>{i.name}</b>
                        <span>× {i.qty}</span>
                        <strong>{money(i.qty * i.price)}</strong>
                      </div>
                    ))}
                  </div>
                  <h2>{money(bill.total)}</h2>
                  <label className="field">
                    <span>Payment method</span>
                    <select value={method} onChange={(e) => { setMethod(e.target.value); setConfirmed(false); }}>
                      {['Cash', 'Card', 'UPI / QR'].map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                  {method === 'UPI / QR' && (
                    <>
                      <Btn variant="secondary" onClick={() => setShowQR(!showQR)}>Show QR</Btn>
                      {showQR && (data.profile.upiQRImage ? <img alt="Merchant QR" src={data.profile.upiQRImage} style={{ width: 'min(260px,100%)', margin: 'auto' }} /> : <p>Owner has not uploaded a payment QR.</p>)}
                    </>
                  )}
                  <label className="check-label">
                    <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                    Payment received and verified manually
                  </label>
                  <Btn disabled={!confirmed} loading={busy} loadingText="Recording…" onClick={() => action({ action: 'payment', tableId: t.id, orderId: bill.id, method, confirmed, customer, phone })}>
                    Record payment
                  </Btn>
                  <p>Leave pending for counter payment if the guest pays at billing.</p>
                </>
              ) : (
                <>
                  <div className="search-wrap">
                    <Search size={18} />
                    <input placeholder="Search menu" aria-label="Search menu" value={query} onChange={(e) => setQuery(e.target.value)} />
                  </div>
                  <div className="table-menu-grid">
                    {data.products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())).map((p) => (
                      <button key={p.id} aria-label={'Add ' + p.name} disabled={busy} className="btn secondary table-menu-item" onClick={() => action({ action: 'item', tableId: t.id, productId: p.id, delta: 1 })}>
                        <span>{p.name}<small>{money(p.price)}</small></span>
                        <Plus size={16} />
                      </button>
                    ))}
                  </div>
                  <div className="table-orders">
                    <h3>Order</h3>
                    {t.items.map((i) => (
                      <div className="table-order-line" key={i.id}>
                        <div>
                          <b>{i.name}</b>
                          <small>{i.lastStaff || 'Counter'}</small>
                        </div>
                        <div className="stepper">
                          <button disabled={busy} aria-label={'Decrease ' + i.name} onClick={() => action({ action: 'item', tableId: t.id, productId: i.id, delta: -1 })}><Minus size={16} /></button>
                          <b>{i.qty}</b>
                          <button disabled={busy} aria-label={'Increase ' + i.name} onClick={() => action({ action: 'item', tableId: t.id, productId: i.id, delta: 1 })}><Plus size={16} /></button>
                        </div>
                        <strong>{money(i.qty * i.price)}</strong>
                      </div>
                    ))}
                  </div>
                  <Btn disabled={!t.items.length} loading={busy} loadingText="Preparing…" icon={ReceiptText} onClick={() => action({ action: 'prepare', tableId: t.id })}>Prepare Bill</Btn>
                </>
              )}
            </section>
          )}
        </section>
      )}
    </main>
  );
}
