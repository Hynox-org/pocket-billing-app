'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { AlertCircle, Download, Loader2 } from 'lucide-react';
import { Brand, Status } from '@/components/shared/ui';
import { money } from '@/lib/shared/model';
import { downloadReceiptPDF } from '@/components/vendor/receipt';

export default function PublicReceiptPage() {
  const params = useParams<{ vendorId: string; orderId: string }>();
  const searchParams = useSearchParams();
  const [receipt, setReceipt] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const v = params?.vendorId || '';
    const o = params?.orderId || '';
    const k = searchParams?.get('k') || '';
    if (!v || !o || !k) {
      setError('Invalid or incomplete receipt link.');
      setLoading(false);
      return;
    }

    fetch(`/api/public/receipt?v=${encodeURIComponent(v)}&o=${encodeURIComponent(o)}&k=${encodeURIComponent(k)}`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'Receipt not found.');
        setReceipt(json.receipt);
      })
      .catch((err: any) => setError(err?.message || 'Could not load receipt.'))
      .finally(() => setLoading(false));
  }, [params, searchParams]);

  const handleDownload = async () => {
    if (!receipt) return;
    setDownloading(true);
    try {
      await downloadReceiptPDF(receipt);
    } catch {
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="auth-shell" style={{ padding: '24px 14px' }}>
      <div style={{ width: 'min(480px, 100%)', display: 'grid', gap: 14 }}>
        {loading ? (
          <div className="panel" style={{ padding: 36, display: 'grid', justifyItems: 'center', gap: 12, textAlign: 'center' }}>
            <Loader2 size={36} color="#087f5b" style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ margin: 0, color: 'var(--sage)' }}>Loading your receipt…</p>
          </div>
        ) : error ? (
          <div className="panel" style={{ padding: 28, display: 'grid', justifyItems: 'center', gap: 12, textAlign: 'center' }}>
            <Brand />
            <AlertCircle size={40} color="#b42318" />
            <h1 style={{ fontSize: 22, margin: 0 }}>Receipt unavailable</h1>
            <p className="error" style={{ margin: 0 }}>{error}</p>
          </div>
        ) : (
          <>
            <article className="paper print-a4" id="print-receipt">
              <div className="receipt-brand">
                <Brand />
                <div className="demo-pill">RECEIPT</div>
              </div>
              <h2>{receipt.profile.name}</h2>
              <p>
                {receipt.profile.branch ? `${receipt.profile.branch} · ` : ''}
                {new Date(receipt.createdAt).toLocaleString('en-IN')}
              </p>
              {(receipt.profile.address || receipt.profile.city) && (
                <p>
                  {[receipt.profile.address, receipt.profile.city, receipt.profile.state, receipt.profile.postal]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}
              {receipt.profile.showGST && receipt.profile.gstin && (
                <p>GSTIN: {receipt.profile.gstin}</p>
              )}
              <div className="receipt-meta">
                <span>Bill {receipt.id}</span>
                <span>{receipt.customer}</span>
              </div>
              {receipt.reference && (
                <p>
                  {receipt.orderType ? `${receipt.orderType} · ` : ''}
                  {receipt.reference}
                </p>
              )}
              {receipt.groupPlayersCount > 0 && (
                <p>{receipt.groupPlayersCount} players · one combined group payment</p>
              )}
              {receipt.items.map((i: any, idx: number) => (
                <div className="receipt-row" key={`${i.id}-${idx}`}>
                  <span>
                    {i.name} × {i.qty}
                    {i.unit ? ` ${i.unit}` : ''}
                  </span>
                  <strong>{money(i.price * i.qty)}</strong>
                </div>
              ))}
              <div className="receipt-totals">
                <div className="receipt-row">
                  <span>{receipt.taxMode === 'inclusive' ? 'Subtotal (GST included)' : 'Subtotal'}</span>
                  <span>{money(receipt.subtotal)}</span>
                </div>
                <div className="receipt-row">
                  <span>{receipt.reward ? `Reward: ${receipt.reward.label}` : 'Discount'}</span>
                  <span>−{money(receipt.discount)}</span>
                </div>
                <div className="receipt-row">
                  <span>Taxable value</span>
                  <span>{money(receipt.taxable)}</span>
                </div>
                <div className="receipt-row">
                  <span>
                    {receipt.profile.taxLabel} ({receipt.rate}%)
                    {receipt.taxMode === 'inclusive' ? ' included' : ' added'}
                  </span>
                  <span>{money(receipt.tax)}</span>
                </div>
                <div className="receipt-row total">
                  <span>Total</span>
                  <strong>{money(receipt.total)}</strong>
                </div>
                <div className="receipt-row">
                  <span>{receipt.method}</span>
                  <Status v={receipt.status} />
                </div>
              </div>
              <p className="thanks">
                Thank you for visiting!
                <br />
                {receipt.profile.showReview && (
                  <>
                    <a href={receipt.profile.reviewURL} target="_blank" rel="noreferrer">
                      Review us on Google
                    </a>
                    <br />
                  </>
                )}
                {receipt.profile.showVendorLink && (
                  <>
                    <a href={receipt.profile.vendorLink} target="_blank" rel="noreferrer">
                      Visit us
                    </a>
                    <br />
                  </>
                )}
                <small>Verify tax requirements before issuing a tax invoice</small>
                <br />
                <strong>Powered by HYNOX</strong>
              </p>
            </article>

            <button
              type="button"
              className={`btn primary${downloading ? ' is-loading' : ''}`}
              style={{ width: '100%', justifyContent: 'center', minHeight: 46 }}
              onClick={handleDownload}
              disabled={downloading}
              aria-busy={downloading || undefined}
            >
              {downloading ? <span className="btn-spinner" aria-hidden="true" /> : <Download size={18} />}
              <span>{downloading ? 'Preparing PDF…' : 'Download PDF'}</span>
            </button>
          </>
        )}
      </div>
    </main>
  );
}
