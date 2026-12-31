import { createHmac, timingSafeEqual } from 'node:crypto';
import { fail } from '@/lib/server/http';
import type { Order, VendorRecord } from '@/lib/shared/types';

function getSigningSecret(): string {
  const secret = (
    process.env.RECEIPT_SIGNING_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      fail(500, 'Receipt signing secret is not configured.');
    }
    return 'local-dev-receipt-signing-key';
  }
  return secret;
}

export function signReceiptLink(vendorId: string, orderId: string): string {
  const payload = `pb-receipt:v1:${vendorId}:${orderId}`;
  return createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url')
    .slice(0, 32);
}

export function verifyReceiptSignature(vendorId: string, orderId: string, sig: string): boolean {
  if (!vendorId || !orderId || !sig || !/^[A-Za-z0-9_-]{32}$/.test(sig)) {
    return false;
  }
  const expected = signReceiptLink(vendorId, orderId);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function buildPublicReceiptView(vendor: VendorRecord, order: Order) {
  const p = order.profile || vendor.data.profile || ({} as any);
  const showReview = Boolean(p.showReview && /^https:\/\//i.test(String(p.reviewURL || '')));
  const showVendorLink = Boolean(p.showVendorLink && /^https:\/\//i.test(String(p.vendorLink || '')));
  const showGST = Boolean(p.showGST && p.gstin);

  return {
    id: order.id,
    createdAt: order.createdAt,
    customer: order.customer || 'Walk-in',
    orderType: order.orderType || '',
    reference: order.reference || '',
    groupPlayersCount: Array.isArray(order.groupPlayers) ? order.groupPlayers.length : 0,
    items: (order.items || []).map((i) => ({
      id: i.id,
      name: i.name,
      qty: i.qty,
      price: i.price,
      ...(i.unit ? { unit: i.unit } : {}),
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    taxable: order.taxable,
    tax: order.tax,
    rate: order.rate,
    taxMode: order.taxMode || 'exclusive',
    total: order.total,
    method: order.method,
    status: order.status,
    ...(order.reward ? { reward: { label: order.reward.label } } : {}),
    profile: {
      name: p.name || vendor.name,
      branch: p.branch || '',
      address: p.address || '',
      city: p.city || '',
      state: p.state || '',
      postal: p.postal || '',
      countryCode: vendor.country || p.countryCode || 'IN',
      taxLabel: p.taxLabel || 'GST',
      showGST,
      gstin: showGST ? String(p.gstin) : '',
      showReview,
      reviewURL: showReview ? String(p.reviewURL) : '',
      showVendorLink,
      vendorLink: showVendorLink ? String(p.vendorLink) : '',
    },
  };
}
