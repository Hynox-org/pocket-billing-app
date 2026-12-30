import { calculate } from '@/lib/shared/model';
import {
  normalizeCountry,
  countryLabel,
  validMarketCurrency,
  MARKET_REGIONS,
} from '@/lib/shared/marketPlans';
import { HttpError, fail } from '@/lib/server/http';
import type { CategoryPlan, VendorRecord, WorkspaceData } from '@/lib/shared/types';

export { HttpError, fail };

export const str = (v: unknown, limit = 160): string => String(v ?? '').trim().slice(0, limit);
export const validId = (id: unknown): id is string =>
  typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id);
const plain = (v: unknown): v is Record<string, any> =>
  Boolean(v && typeof v === 'object' && !Array.isArray(v));
const isInt = (n: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
const ensureArray = (v: unknown, limit: number, label: string): any[] => {
  if (!Array.isArray(v) || v.length > limit) fail(400, `Invalid ${label}`);
  return v;
};
const unique = (rows: any[], id = 'id'): boolean =>
  new Set(rows.map((r) => r?.[id])).size === rows.length;

export function countryInput(value: unknown): string {
  try {
    return normalizeCountry(value as string | undefined);
  } catch (e) {
    fail(400, e instanceof Error ? e.message : 'Invalid country code.');
  }
}

export function categoryFeaturesInput(input: unknown, type: string, orders: any[] = []): Record<string, any> {
  const allow = [
    'business',
    ...(type === 'Restaurants' ? ['restaurant'] : []),
    ...(['Retail shops', 'Grocery stores', 'Boutiques & clothing', 'Electronics & mobile', 'Wholesale businesses'].includes(type) ? ['inventory'] : []),
    ...(['Tea shops', 'Cafés & coffee shops', 'Bakeries', 'Food trucks'].includes(type) ? ['food'] : []),
    ...(['Salons & beauty', 'Small service businesses'].includes(type) ? ['services'] : []),
    ...(type === 'Game centers' ? ['gaming'] : []),
  ];
  const obj = input ?? {};
  if (!plain(obj) || Object.keys(obj).some((k) => !allow.includes(k))) {
    fail(400, 'Invalid category operations namespace.');
  }
  if (JSON.stringify(obj).length > 2_500_000) fail(400, 'Category data limit reached.');

  function visit(v: unknown, depth = 0): void {
    if (depth > 12) fail(400, 'Category data is too deeply nested.');
    if (v === null || typeof v === 'boolean') return;
    if (typeof v === 'number') {
      if (!Number.isFinite(v) || Math.abs(v) > 1e15) fail(400, 'Invalid category numeric value.');
      return;
    }
    if (typeof v === 'string') {
      if (v.length > 4000) fail(400, 'Category field too long.');
      return;
    }
    if (Array.isArray(v)) {
      if (v.length > 20000) fail(400, 'Too many category records.');
      for (const a of v) visit(a, depth + 1);
      return;
    }
    if (!plain(v)) fail(400, 'Invalid category record.');
    for (const [key, value] of Object.entries(v)) {
      if (key.length > 160 || ['__proto__', 'prototype', 'constructor'].includes(key)) {
        fail(400, 'Invalid category field.');
      }
      visit(value, depth + 1);
    }
  }

  for (const value of Object.values(obj)) {
    if (!plain(value)) fail(400, 'Invalid category operations.');
    visit(value);
  }

  const b = obj.business;
  if (b) {
    const q = ensureArray(b.quotes || [], 5000, 'quotes');
    const sup = ensureArray(b.suppliers || [], 5000, 'suppliers');
    const exp = ensureArray(b.expenses || [], 5000, 'expenses');
    const ret = ensureArray(b.returns || [], 5000, 'return requests');
    for (const list of [q, sup, exp, ret]) {
      if (!unique(list) || list.some((x) => !plain(x) || !validId(x.id))) {
        fail(400, 'Invalid business record identifier.');
      }
    }
    if (exp.some((x) => !isInt(x.amount, 1, 1e12) || (x.supplierId && !sup.some((s) => s.id === x.supplierId)))) {
      fail(400, 'Invalid expense amount or supplier.');
    }
    const sums = new Map<string, number>();
    for (const x of ret) {
      const o = orders.find((o) => o.id === x.invoiceId && o.status === 'Paid');
      if (!o || !isInt(x.amount, 1, 1e12)) fail(400, 'Return requests require a paid invoice and valid amount.');
      const total = (sums.get(o.id) || 0) + x.amount;
      if (total > o.total) fail(400, 'Return requests exceed original paid invoice.');
      sums.set(o.id, total);
    }
    for (const x of q) {
      if (
        !Array.isArray(x.items) ||
        !x.items.length ||
        x.items.length > 1000 ||
        x.items.some((i: any) => !validId(i.id) || !isInt(i.price, 0, 1e12) || !isInt(i.qty, 1, 1_000_000)) ||
        !isInt(x.total, 0, 1e12)
      ) {
        fail(400, 'Invalid quotation');
      }
      const calc = calculate(x.items, 'flat', (x.discount || 0) / 100, Number(x.rate) > 0, x.rate, x.taxMode);
      if (calc.total !== x.total || calc.subtotal !== x.subtotal || calc.tax !== x.tax) {
        fail(400, 'Quotation amounts do not reconcile.');
      }
    }
  }
  return obj;
}

export function validateWorkspace(input: unknown, vendor: VendorRecord): WorkspaceData {
  if (!plain(input) || !plain(input.profile)) fail(400, 'Invalid workspace');
  const profile: Record<string, any> = {
    ...input.profile,
    type: vendor.type,
    name: str(input.profile.name, 100),
    country: countryLabel(vendor.country),
    countryCode: vendor.country || 'IN',
    currency: 'INR',
  };
  if (!profile.name) fail(400, 'Business name is required');
  const qr = profile.upiQRImage;
  if (qr && !(typeof qr === 'string' && qr.length <= 730000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(qr))) {
    fail(400, 'Invalid QR image');
  }
  const products = ensureArray(input.products, 10000, 'catalog');
  const orders = ensureArray(input.orders, 50000, 'orders');
  const categories = ensureArray(input.categories, 1000, 'categories');
  const sessions = ensureArray(input.sessions || [], 20000, 'sessions');
  const rewards = ensureArray(input.rewards || [], 1000, 'rewards');
  const audit = ensureArray(input.audit || [], 100000, 'audit');
  const tickets = ensureArray(input.supportTickets || [], 10000, 'support tickets');

  if (
    !unique(products) ||
    products.some((p) => !plain(p) || !validId(p.id) || !str(p.name, 120) || !isInt(p.price, 0, 1e12) || !isInt(p.stock, 0, 100_000_000)) ||
    categories.some((c) => typeof c !== 'string' || c.length > 100)
  ) {
    fail(400, 'Invalid catalog product or quantity');
  }
  if (
    !unique(orders) ||
    orders.some(
      (o) =>
        !plain(o) ||
        !validId(o.id) ||
        !['Paid', 'Pending'].includes(o.status) ||
        !['Cash', 'Card', 'UPI / QR', 'Pay Later'].includes(o.method) ||
        !Array.isArray(o.items) ||
        !o.items.length ||
        o.items.length > 1000 ||
        !isInt(o.subtotal) ||
        !isInt(o.discount) ||
        !isInt(o.taxable) ||
        !isInt(o.tax) ||
        !isInt(o.total)
    )
  ) {
    fail(400, 'Invalid order record');
  }
  for (const o of orders) {
    if (o.items.some((i: any) => !plain(i) || !validId(i.id) || !isInt(i.price, 0, 1e12) || !isInt(i.qty, 1, 1_000_000) || !isInt(i.qty * i.price))) {
      fail(400, 'Invalid bill item or quantity');
    }
    if (o.discount > o.subtotal) fail(400, 'Invalid discount');
    const result = calculate(o.items, 'flat', o.discount / 100, Number(o.rate) > 0, o.rate, o.taxMode);
    if (result.total !== o.total || result.tax !== o.tax || result.taxable !== o.taxable || result.subtotal !== o.subtotal) {
      fail(400, 'Bill amounts do not reconcile');
    }
  }
  const oldOrders = vendor.data.orders || [];
  const indexed = new Map(orders.map((o) => [o.id, o]));
  for (const old of oldOrders) {
    const next = indexed.get(old.id);
    if (!next) fail(409, 'Existing bills cannot be deleted');
    if (old.status === 'Paid' && JSON.stringify(old) !== JSON.stringify(next)) {
      fail(409, 'Paid invoices cannot be changed');
    }
  }
  if (!isInt(input.counter, 1, 1_000_000_000) || input.counter < (vendor.data.counter || 1)) {
    fail(400, 'Invalid invoice counter');
  }
  if (!unique(sessions) || sessions.some((s) => !plain(s) || !validId(s.id))) fail(400, 'Invalid session');
  if (!unique(rewards) || rewards.some((r) => !plain(r) || !validId(r.id))) fail(400, 'Invalid reward');
  if (!unique(tickets) || tickets.some((t) => !plain(t) || !validId(t.id))) fail(400, 'Invalid support ticket');

  const tables = vendor.type === 'Restaurants' ? ensureArray(input.tables || [], 500, 'restaurant tables') : [];
  if (
    !unique(tables) ||
    tables.some(
      (t) =>
        !plain(t) ||
        !validId(t.id) ||
        !str(t.name, 60) ||
        !Array.isArray(t.items) ||
        t.items.length > 1000 ||
        t.items.some((i: any) => !plain(i) || !validId(i.id) || !isInt(i.price, 0, 1e12) || !isInt(i.qty, 1, 1_000_000))
    )
  ) {
    fail(400, 'Invalid table order');
  }
  const tableIds = new Set(tables.map((t) => t.id));
  if (orders.some((o) => o.tableId && (!tableIds.has(o.tableId) || vendor.type !== 'Restaurants'))) {
    fail(400, 'Invalid table bill');
  }
  const pendingByTable = orders.filter((o) => o.tableId && o.status === 'Pending');
  if (new Set(pendingByTable.map((o) => o.tableId)).size !== pendingByTable.length) {
    fail(409, 'Only one pending bill per table');
  }
  const kitchenTickets = vendor.type === 'Restaurants' ? ensureArray(input.kitchenTickets || [], 20000, 'kitchen tickets') : [];
  if (
    !unique(kitchenTickets) ||
    kitchenTickets.some(
      (t) =>
        !plain(t) ||
        !validId(t.id) ||
        !tableIds.has(t.tableId) ||
        !['New', 'Preparing', 'Ready', 'Delivered'].includes(t.status) ||
        !Array.isArray(t.items) ||
        t.items.some((i: any) => !validId(i.id) || !isInt(i.qty, 1, 1_000_000))
    )
  ) {
    fail(400, 'Invalid kitchen ticket');
  }

  const oldTickets = new Map((vendor.data.supportTickets || []).map((t) => [t.id, t]));
  const supportTickets = tickets.map((t) => {
    const old = oldTickets.get(t.id);
    if (old) return old;
    const issue = str(t.issue, 3000);
    if (!issue) fail(400, 'Support issue required');
    return {
      id: t.id,
      subject: str(t.subject, 100) || 'Support request',
      issue,
      createdAt: new Date().toISOString(),
      status: 'Open' as const,
      replies: [],
    };
  });
  for (const t of oldTickets.values()) {
    if (!supportTickets.some((x) => x.id === t.id)) supportTickets.push(t);
  }

  const vp = plain(input.voicePrefs) ? input.voicePrefs : vendor.data.voicePrefs || {};
  const voicePrefs = {
    language: (['en-IN', 'ta-IN', 'en-US'].includes(vp.language) ? vp.language : 'en-IN') as 'en-IN' | 'ta-IN' | 'en-US',
    style: (['natural', 'clear', 'bright'].includes(vp.style) ? vp.style : 'natural') as 'natural' | 'clear' | 'bright',
    speed: Number.isFinite(Number(vp.speed)) ? Math.max(0.85, Math.min(1.4, Number(vp.speed))) : 1.15,
    voiceURI: str(vp.voiceURI, 200),
  };

  return {
    profile,
    products,
    categories,
    orders,
    sessions,
    tables,
    kitchenTickets,
    rewards,
    audit,
    counter: input.counter,
    supportTickets,
    categoryFeatures: categoryFeaturesInput(input.categoryFeatures, vendor.type, orders),
    voicePrefs,
  } as WorkspaceData;
}

export function plansInput(list: unknown): CategoryPlan[] {
  const rows = ensureArray(list, 100, 'category plans');
  const seen = new Set<string>();
  return rows.map((p) => {
    if (!plain(p)) fail(400, 'Invalid category plan');
    const name = str(p.name, 80);
    if (!name || seen.has(name.toLowerCase()) || (!isInt(p.fee, 0, 1e10) && p.fee !== null)) {
      fail(400, 'Invalid or duplicate category plan');
    }
    seen.add(name.toLowerCase());
    const trialDays = p.trialDays ?? 15;
    if (!isInt(trialDays, 0, 365)) fail(400, 'Invalid trial days');
    if (p.currency !== undefined && p.currency !== 'INR') {
      fail(400, 'Base plan uses INR. Set other currencies in country plans.');
    }
    const markets: Record<string, any> = {};
    if (p.markets !== undefined) {
      if (!plain(p.markets) || Object.keys(p.markets).length > 249) fail(400, 'Invalid country plans');
      for (const [key, entry] of Object.entries(p.markets)) {
        const code = countryInput(key);
        if (
          code !== key ||
          code === 'IN' ||
          !plain(entry) ||
          !validMarketCurrency(entry.currency) ||
          (!isInt(entry.fee, 0, 1e10) && entry.fee !== null) ||
          (entry.trialDays !== undefined && entry.trialDays !== 15) ||
          (entry.enabled !== undefined && typeof entry.enabled !== 'boolean')
        ) {
          fail(400, 'Invalid country price, currency or trial.');
        }
        markets[code] = { currency: entry.currency, fee: entry.fee, trialDays: 15, enabled: entry.enabled !== false };
      }
    }
    const regions: Record<string, any> = {};
    if (p.regions !== undefined) {
      if (!plain(p.regions) || Object.keys(p.regions).length > MARKET_REGIONS.length) fail(400, 'Invalid regional plans');
      for (const [key, entry] of Object.entries(p.regions)) {
        const region = MARKET_REGIONS.find((r: any) => r.code === key);
        if (
          !region ||
          !plain(entry) ||
          !validMarketCurrency(entry.currency) ||
          (key === 'EUROPE' && entry.currency !== 'EUR') ||
          (!isInt(entry.fee, 0, 1e10) && entry.fee !== null) ||
          (entry.trialDays !== undefined && entry.trialDays !== 15) ||
          (entry.enabled !== undefined && typeof entry.enabled !== 'boolean')
        ) {
          fail(400, 'Invalid regional price, currency or trial.');
        }
        regions[key] = { currency: entry.currency, fee: entry.fee, trialDays: 15, enabled: entry.enabled !== false };
      }
    }
    return { name, fee: p.fee, enabled: p.enabled !== false, trialDays, note: str(p.note, 500), updatedAt: new Date().toISOString(), markets, regions };
  });
}

export function metaInput(v: any, previous: VendorRecord) {
  const country = countryInput(previous.country);
  if (v.country !== undefined && countryInput(v.country) !== country) {
    fail(409, 'Vendor country cannot be changed after account creation.');
  }
  const status = (['Trial', 'Active', 'Inactive'].includes(v.accountStatus) ? v.accountStatus : previous.accountStatus || 'Trial') as
    | 'Trial'
    | 'Active'
    | 'Inactive';
  const trialEnd = country === 'IN' ? Number(v.trialEnd) : previous.trialEnd;
  if (!Number.isSafeInteger(trialEnd) || trialEnd < 0 || trialEnd > Date.now() + 400 * 86_400_000) {
    fail(400, 'Invalid trial expiry');
  }
  const prior = previous.monthlyAdmin || {};
  const submitted = v.monthlyAdmin || {};
  const monthly: Record<string, any> = {};
  if (!plain(submitted)) fail(400, 'Invalid monthly records');
  for (const [month, entry] of Object.entries(submitted)) {
    if (
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
      !plain(entry) ||
      (entry.fee !== null && !isInt(entry.fee, 0, 1e12)) ||
      (entry.costs !== null && entry.costs !== undefined && !isInt(entry.costs, 0, 1e12))
    ) {
      fail(400, 'Invalid monthly record');
    }
    const historical = prior[month];
    const issued = historical?.fee !== undefined && historical?.fee !== null;
    const currency = issued
      ? historical.currencyAtIssue || 'INR'
      : entry.currencyAtIssue || entry.currency || (country === 'IN' ? 'INR' : null);
    if ((currency !== null && !validMarketCurrency(currency)) || (entry.fee !== null && !currency)) {
      fail(400, 'Specify the monthly fee currency.');
    }
    if (issued && (entry.fee !== historical.fee || (entry.currencyAtIssue !== undefined && entry.currencyAtIssue !== currency))) {
      fail(409, 'Issued monthly fee amount and currency cannot be changed.');
    }
    monthly[month] = {
      fee: entry.fee,
      paymentStatus: ['Pending', 'Received', 'Failed', 'Waived'].includes(entry.paymentStatus) ? entry.paymentStatus : 'Pending',
      reason: str(entry.reason, 300),
      costs: entry.costs ?? null,
      categoryAtIssue: issued ? historical.categoryAtIssue || previous.type : previous.type,
      currencyAtIssue: currency,
      countryAtIssue: issued ? historical.countryAtIssue || 'IN' : country,
    };
  }
  for (const [month, entry] of Object.entries(prior)) {
    if (!(month in monthly)) monthly[month] = entry;
  }
  return {
    country,
    referralAffiliateId: previous.referralAffiliateId || null,
    referralCode: previous.referralCode || null,
    trialEnd,
    archived: v.archived === true,
    accountStatus: status,
    monthlyAdmin: monthly,
  };
}
