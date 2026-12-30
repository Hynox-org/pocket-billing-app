'use client';

import { approvedPlans, quote } from '@/lib/shared/approvedPricing';
import { normalizePhone } from '@/lib/shared/countryPhone';
import {
  normalizeCountry,
  countryLabel,
  resolveMarketCategories,
  resolveMarketPlan,
  marketVendorMonth,
  validMarketCurrency,
} from '@/lib/shared/marketPlans';
import {
  defaultProfile,
  vendorStatus,
  prepareTableBill,
  completePendingTableBill,
  tablePending,
} from '@/lib/shared/model';
import {
  HttpError,
  fail,
  str,
  validId,
  countryInput,
  validateWorkspace,
  plansInput,
  metaInput,
} from '@/lib/server/validation';
import type {
  AffiliateSummary,
  CategoryPlan,
  EnquiryRecord,
  PublicCategory,
  RegistryPayload,
  StaffAccount,
  UserRole,
  VendorRecord,
  WorkspaceData,
} from '@/lib/shared/types';
import type {
  AuthMeResponse,
  EnquiryPayload,
  LoginPayload,
  RegisterPayload,
  VendorWorkspaceResponse,
} from '@/lib/storage/types';

const STORE_KEY = 'pocket_billing_demo_store_v1';
const USER_SESSION_KEY = 'pb_demo_user_session';
const AFFILIATE_SESSION_KEY = 'pb_demo_affiliate_session';
const SESSION_TTL = 7 * 86_400_000;
const STAFF_ROLES = ['waiter', 'chef'] as const;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

interface StoredUser {
  id: string;
  login: string;
  display_name: string;
  email: string | null;
  role: 'vendor' | 'admin';
  vendor_id: string | null;
  password_hash: string;
  must_change: boolean;
  staff_role: 'waiter' | 'chef' | null;
  staff_active: boolean;
  created_at: string;
}

interface StoredAffiliate {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  referral_code: string;
  created_at: string;
}

interface StoredPayout {
  affiliate_id: string;
  vendor_id: string;
  month: string;
  fee: number;
  currency: string;
  commission: number;
  reference: string;
  paid_at: string;
  admin_id: string;
}

interface LocalDatabase {
  version: number;
  platform: {
    categoryPlans: CategoryPlan[];
    revision: number;
  };
  vendors: VendorRecord[];
  users: StoredUser[];
  enquiries: EnquiryRecord[];
  affiliates: StoredAffiliate[];
  affiliatePayouts: StoredPayout[];
}

interface SessionToken {
  id: string;
  expiresAt: number;
}

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function randomPassword(): string {
  const arr = new Uint8Array(12);
  globalThis.crypto.getRandomValues(arr);
  return btoa(String.fromCharCode(...arr)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomHex(16).toLowerCase();
  if (globalThis.crypto?.subtle) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations: 50000, hash: 'SHA-256' },
      key,
      256
    );
    const hex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
    return `pbkdf2:${salt}:${hex}`;
  }
  // Fallback only for non-secure HTTP LAN contexts where Web Crypto subtle is unavailable.
  return `plain:${salt}:${btoa(unescape(encodeURIComponent(password)))}`;
}

async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  if (typeof password !== 'string' || password.length > 128) return false;
  const parts = encoded.split(':');
  if (parts.length !== 3) return false;
  const [scheme, salt, expected] = parts;
  if (scheme === 'pbkdf2' && globalThis.crypto?.subtle) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations: 50000, hash: 'SHA-256' },
      key,
      256
    );
    const hex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
    return hex === expected;
  }
  if (scheme === 'plain') {
    return btoa(unescape(encodeURIComponent(password))) === expected;
  }
  return false;
}

function emptyDatabase(): LocalDatabase {
  return {
    version: 1,
    platform: {
      categoryPlans: approvedPlans([]),
      revision: 1,
    },
    vendors: [],
    users: [],
    enquiries: [],
    affiliates: [],
    affiliatePayouts: [],
  };
}

function loadDb(): LocalDatabase {
  if (typeof window === 'undefined') return emptyDatabase();
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      const fresh = emptyDatabase();
      saveDb(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as LocalDatabase;
    if (!parsed || typeof parsed !== 'object' || !parsed.platform?.categoryPlans?.length) {
      const fresh = emptyDatabase();
      saveDb(fresh);
      return fresh;
    }
    return parsed;
  } catch {
    return emptyDatabase();
  }
}

function saveDb(db: LocalDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {
    fail(507, 'Browser storage quota exceeded. Remove large QR images or export/reset demo data.');
  }
}

function readSession(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const s = JSON.parse(raw) as SessionToken;
    if (!s?.id || !Number.isFinite(s.expiresAt) || s.expiresAt <= Date.now()) {
      window.localStorage.removeItem(key);
      return null;
    }
    return s.id;
  } catch {
    return null;
  }
}

function writeSession(key: string, id: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify({ id, expiresAt: Date.now() + SESSION_TTL }));
}

function clearSession(key: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(key);
}

function loginName(value: unknown, role: 'vendor' | 'admin' | 'staff' = 'vendor', country = 'IN'): string {
  const v = String(value || '').trim();
  if (role === 'staff') return /^PB-[A-F0-9]{14}$/i.test(v) ? v.toUpperCase() : '';
  if (role === 'admin') {
    const email = v.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160 ? email : '';
  }
  return normalizePhone(v, country);
}

function strongPassword(password: unknown, role: string = 'vendor'): password is string {
  return typeof password === 'string' && password.length >= (role === 'admin' ? 12 : 10) && password.length <= 128;
}

function blankData(name: string, type: string, owner = '', country = 'IN'): WorkspaceData {
  return {
    profile: {
      ...defaultProfile(),
      name,
      type,
      country: countryLabel(country),
      countryCode: country,
      currency: 'INR',
      cashier: owner || 'Counter 01',
    } as WorkspaceData['profile'],
    products: [],
    categories: type === 'Game centers' ? ['Gaming stations'] : [],
    orders: [],
    audit: [],
    counter: 1001,
    sessions: [],
    tables: [],
    kitchenTickets: [],
    categoryFeatures: {},
    rewards: [],
    supportTickets: [],
    voicePrefs: { language: 'en-IN', style: 'natural', speed: 1.15, voiceURI: '' },
  };
}

function publicCategoriesFromDb(db: LocalDatabase, country = 'IN'): PublicCategory[] {
  const code = countryInput(country);
  return resolveMarketCategories(db.platform.categoryPlans, code).map(
    ({ name, enabled, fee, trialDays, currency, country: marketCode, marketConfigured, pricingScope }: any) => ({
      name,
      enabled,
      fee,
      trialDays,
      currency,
      country: marketCode,
      marketConfigured,
      pricingScope,
      quote: quote({ name, fee, currency, country: marketCode }),
    })
  );
}

function formatVendor(v: VendorRecord): VendorRecord {
  const country = normalizeCountry(v.country);
  return {
    ...v,
    country,
    data: {
      ...v.data,
      profile: {
        ...v.data.profile,
        country: countryLabel(country),
        countryCode: country,
        currency: 'INR',
      },
    },
  };
}

function restaurantSeatCounts(db: LocalDatabase, v: VendorRecord) {
  if (v.type !== 'Restaurants') return { staffCount: 0, chefCount: 0 };
  const active = db.users.filter((u) => u.vendor_id === v.id && u.staff_active && u.staff_role);
  return {
    staffCount: active.filter((u) => u.staff_role === 'waiter').length,
    chefCount: active.filter((u) => u.staff_role === 'chef').length,
  };
}

function vendorResponse(db: LocalDatabase, v: VendorRecord): VendorWorkspaceResponse {
  const formatted = formatVendor(v);
  const plan = resolveMarketPlan(db.platform.categoryPlans, v.type, formatted.country);
  const counts = restaurantSeatCounts(db, formatted);
  return {
    vendor: formatted,
    subscription: {
      plan,
      status: vendorStatus(formatted),
      quote: quote(plan, counts.staffCount, counts.chefCount),
      monthly: marketVendorMonth(formatted, new Date().toISOString().slice(0, 7)),
    },
  };
}

function createVendorRecord(
  db: LocalDatabase,
  opts: {
    id: string;
    name: string;
    type: string;
    days?: number;
    owner?: string;
    country?: string;
    referralAffiliateId?: string | null;
    referralCode?: string | null;
  }
): VendorRecord {
  const country = normalizeCountry(opts.country || 'IN');
  const plan = resolveMarketPlan(db.platform.categoryPlans, opts.type, country);
  const days = country === 'IN' ? (opts.days ?? plan.trialDays) : 15;
  const vendor: VendorRecord = {
    id: opts.id,
    name: opts.name,
    type: opts.type,
    createdAt: new Date().toISOString(),
    country,
    referralAffiliateId: opts.referralAffiliateId || null,
    referralCode: opts.referralCode || null,
    trialEnd: Date.now() + days * 86_400_000,
    archived: false,
    accountStatus: 'Trial',
    monthlyAdmin: {},
    data: blankData(opts.name, opts.type, opts.owner || '', country),
    revision: 0,
  };
  db.vendors.push(vendor);
  return vendor;
}

function requireUser(db: LocalDatabase, role?: string, checkMustChange = true): StoredUser & { effectiveRole: UserRole } {
  const id = readSession(USER_SESSION_KEY);
  if (!id) fail(401, 'Sign in required.');
  const u = db.users.find((x) => x.id === id && x.staff_active);
  if (!u) {
    clearSession(USER_SESSION_KEY);
    fail(401, 'Sign in required.');
  }
  const effectiveRole = (u.staff_role || u.role) as UserRole;
  if (role && effectiveRole !== role) fail(403, 'You do not have access to this portal.');
  if (checkMustChange && u.must_change) fail(403, 'Change your temporary password before accessing the workspace.');
  return { ...u, effectiveRole };
}

function requireVendor(db: LocalDatabase, vendorId: string | null): VendorRecord {
  const v = db.vendors.find((x) => x.id === vendorId);
  if (!v || v.archived) fail(403, 'This workspace is inactive. Contact HYNOX support.');
  return v;
}

function requireRestaurant(db: LocalDatabase, vendorId: string | null): VendorRecord {
  const v = requireVendor(db, vendorId);
  if (v.type !== 'Restaurants') fail(403, 'Restaurant access required.');
  return v;
}

function kitchenItems(items: any[], details: any) {
  return items.map(({ id, name, qty, lastStaff }) => ({
    id,
    name,
    qty,
    ...(lastStaff ? { lastStaff } : {}),
    ...(details?.lineNotes?.[id] ? { note: details.lineNotes[id].note || '', modifiers: details.lineNotes[id].modifiers || [] } : {}),
  }));
}

function syncKitchen(data: WorkspaceData, tableId: string, items: any[], actor: string): WorkspaceData {
  const table = data.tables.find((t) => t.id === tableId)!;
  const tickets = data.kitchenTickets || [];
  const cycle = table.cycleId || makeId();
  const sent = table.kitchenSent || {};
  const lines = items.map((i) => ({ ...i, qty: Math.max(0, i.qty - (sent[i.id] || 0)) })).filter((i) => i.qty > 0);
  const current = tickets.find((t) => t.tableId === tableId && t.cycleId === cycle && t.status === 'New');
  const details = (data.categoryFeatures as any)?.restaurant?.tableDetails?.[tableId];
  const next: WorkspaceData = {
    ...data,
    tables: data.tables.map((t) => (t.id === tableId ? { ...t, cycleId: cycle } : t)),
  };
  if (current) {
    return {
      ...next,
      kitchenTickets: lines.length
        ? tickets.map((t) =>
            t.id === current.id
              ? { ...t, items: kitchenItems(lines, details), allergies: details?.allergies || '', staffHandlers: table.staffHandlers || [actor], updatedAt: new Date().toISOString() }
              : t
          )
        : tickets.filter((t) => t.id !== current.id),
    };
  }
  if (!lines.length) return next;
  return {
    ...next,
    kitchenTickets: [
      ...tickets,
      {
        id: makeId(),
        tableId,
        cycleId: cycle,
        tableName: table.name,
        items: kitchenItems(lines, details),
        allergies: details?.allergies || '',
        status: 'New',
        staff: actor,
        staffHandlers: table.staffHandlers || [actor],
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function syncOwnerKitchen(data: WorkspaceData, v: VendorRecord, actor: string): WorkspaceData {
  if (v.type !== 'Restaurants') return data;
  const old = v.data.tables || [];
  const before = new Map(old.map((t) => [t.id, t]));
  let next: WorkspaceData = {
    ...data,
    kitchenTickets: v.data.kitchenTickets || [],
    tables: data.tables.map((t) => {
      const prev = before.get(t.id);
      return { ...t, cycleId: prev?.cycleId || null, kitchenSent: prev?.kitchenSent || {} };
    }),
  };
  for (const t of next.tables) {
    const prev = before.get(t.id);
    const changed = JSON.stringify(t.items) !== JSON.stringify(prev?.items || []);
    if (!changed) {
      const nowDetails = (next.categoryFeatures as any)?.restaurant?.tableDetails?.[t.id];
      const oldDetails = (v.data.categoryFeatures as any)?.restaurant?.tableDetails?.[t.id];
      if (
        t.items.length &&
        JSON.stringify(nowDetails) !== JSON.stringify(oldDetails) &&
        next.kitchenTickets.some((k) => k.tableId === t.id && k.cycleId === t.cycleId && k.status === 'New')
      ) {
        next = syncKitchen(next, t.id, t.items, actor);
      }
      continue;
    }
    if (tablePending(next, t.id) && !t.items.length) {
      next = {
        ...next,
        tables: next.tables.map((x) => (x.id === t.id ? { ...x, cycleId: null, kitchenSent: {} } : x)),
      };
      continue;
    }
    const sent = t.kitchenSent || {};
    if (t.items.some((i) => i.qty < (sent[i.id] || 0)) || Object.keys(sent).some((id) => (t.items.find((i) => i.id === id)?.qty || 0) < sent[id])) {
      fail(409, 'Items already sent to kitchen cannot be removed.');
    }
    next = syncKitchen(next, t.id, t.items, actor);
  }
  return next;
}

function staffListFromDb(db: LocalDatabase, v: VendorRecord): StaffAccount[] {
  return db.users
    .filter((u) => u.vendor_id === v.id && u.staff_role !== null)
    .map((u) => ({
      id: u.id,
      login: u.login,
      name: u.display_name,
      role: u.staff_role!,
      active: u.staff_active,
      mustChange: u.must_change,
    }));
}

function staffViewFromDb(v: VendorRecord, u: StoredUser & { effectiveRole: UserRole }) {
  const d = v.data;
  if (u.effectiveRole === 'chef') {
    return { name: u.display_name, role: u.effectiveRole, business: v.name, revision: v.revision, tickets: (d.kitchenTickets || []).slice(-200) };
  }
  return {
    name: u.display_name,
    role: u.effectiveRole,
    business: v.name,
    revision: v.revision,
    profile: {
      name: d.profile.name,
      countryCode: v.country || 'IN',
      upiQRImage: d.profile.upiQRImage || '',
      taxEnabled: d.profile.taxEnabled,
      taxRate: d.profile.taxRate,
      taxMode: d.profile.taxMode,
    },
    products: d.products
      .filter((p) => p.available)
      .map(({ id, name, category, price, stock, tracking, available }) => ({ id, name, category, price, stock, tracking, available })),
    tables: d.tables || [],
    orders: d.orders
      .filter((o) => o.tableId && o.status === 'Pending')
      .map(({ id, tableId, reference, items, total, tax, subtotal, rate, taxMode, status, staffHandlers, preparedBy }) => ({
        id, tableId, reference, items, total, tax, subtotal, rate, taxMode, status, staffHandlers, preparedBy,
      })),
    tickets: (d.kitchenTickets || [])
      .filter((t) => d.tables.some((x) => x.id === t.tableId && x.cycleId === t.cycleId) || t.status !== 'Delivered')
      .slice(-200),
  };
}

function publicAffiliate(a: StoredAffiliate) {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    referralCode: a.referral_code,
    referralLink: `/?ref=${encodeURIComponent(a.referral_code)}#contact`,
    createdAt: a.created_at,
  };
}

const monthIndex = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
const commissionAmount = (fee: number) => Number((BigInt(fee) * 15n + 50n) / 100n);

function calculateAffiliate(db: LocalDatabase, id: string): AffiliateSummary {
  const row = db.affiliates.find((a) => a.id === id);
  if (!row) fail(404, 'Affiliate account not found.');
  const account = publicAffiliate(row);
  const payouts = db.affiliatePayouts.filter((p) => p.affiliate_id === id);
  const priorPayouts = new Map(payouts.map((p) => [`${p.vendor_id}|${p.month}`, p]));
  const referrals: AffiliateSummary['referrals'] = [];
  const all = new Map<string, AffiliateSummary['commissions'][number]>();

  for (const vendor of db.vendors) {
    if (vendor.referralAffiliateId !== id || vendor.referralCode !== account.referralCode) continue;
    const createdMonth = String(vendor.createdAt || '').slice(0, 7);
    const firstEligibleMonth = MONTH_PATTERN.test(createdMonth) ? monthIndex(createdMonth) : 0;
    const currentMonth = monthIndex(new Date().toISOString().slice(0, 7));
    const issued = Object.entries(vendor.monthlyAdmin || {})
      .filter(([month, entry]) => MONTH_PATTERN.test(month) && monthIndex(month) >= firstEligibleMonth && monthIndex(month) <= currentMonth && Number.isSafeInteger(entry?.fee) && (entry.fee || 0) > 0)
      .sort(([a], [b]) => a.localeCompare(b));
    let first = issued[0]?.[0] || null;
    const oldForVendor = payouts.filter((p) => p.vendor_id === vendor.id);
    if (oldForVendor.length) {
      const firstPaid = oldForVendor[0].month;
      if (!first || firstPaid < first) first = firstPaid;
    }
    let end: string | null = null;
    if (first) {
      const idx = monthIndex(first) + 5;
      end = `${String(Math.floor(idx / 12)).padStart(4, '0')}-${String((idx % 12) + 1).padStart(2, '0')}`;
    }
    referrals.push({
      vendorId: vendor.id,
      vendorName: vendor.name,
      country: vendor.country || 'IN',
      category: vendor.type,
      registeredAt: vendor.createdAt,
      firstSubscriptionMonth: first,
      lastCommissionMonth: end,
      accountStatus: vendor.accountStatus || 'Trial',
    });
    if (first && vendor.accountStatus !== 'Trial') {
      for (const [month, entry] of issued) {
        if (monthIndex(month) - monthIndex(first) < 0 || monthIndex(month) - monthIndex(first) > 5 || entry.paymentStatus !== 'Received') continue;
        const currency = entry.currencyAtIssue || 'INR';
        if (!validMarketCurrency(currency)) continue;
        const commission = commissionAmount(entry.fee!);
        if (commission <= 0) continue;
        const key = `${vendor.id}|${month}`;
        if (!priorPayouts.has(key)) {
          all.set(key, {
            affiliateId: id,
            vendorId: vendor.id,
            vendorName: vendor.name,
            month,
            fee: entry.fee!,
            currency,
            commission,
            status: 'Earned',
            payoutReference: null,
            paidAt: null,
          });
        }
      }
    }
  }
  for (const p of payouts) {
    const vendor = db.vendors.find((v) => v.id === p.vendor_id);
    all.set(`${p.vendor_id}|${p.month}`, {
      affiliateId: id,
      vendorId: p.vendor_id,
      vendorName: vendor?.name || 'Referred business',
      month: p.month,
      fee: p.fee,
      currency: p.currency,
      commission: p.commission,
      status: 'Paid',
      payoutReference: p.reference,
      paidAt: p.paid_at,
    });
  }
  const commissions = [...all.values()].sort((a, b) => b.month.localeCompare(a.month) || a.vendorId.localeCompare(b.vendorId));
  const totalsMap: Record<string, AffiliateSummary['totals'][number]> = {};
  for (const c of commissions) {
    const t = totalsMap[c.currency] || (totalsMap[c.currency] = { currency: c.currency, subscriptionSales: 0, earned: 0, paid: 0, unpaid: 0 });
    t.subscriptionSales += c.fee;
    t.earned += c.commission;
    if (c.status === 'Paid') t.paid += c.commission;
    else t.unpaid += c.commission;
  }
  return {
    affiliate: account,
    commissionRate: 15,
    commissionMonths: 6,
    referralCount: referrals.length,
    referrals,
    commissions,
    totals: Object.values(totalsMap),
  };
}

function registryPayload(db: LocalDatabase): RegistryPayload {
  return {
    categoryPlans: db.platform.categoryPlans,
    revision: db.platform.revision,
    vendors: db.vendors.map((v) => ({ ...formatVendor(v), ...restaurantSeatCounts(db, v) })),
  };
}

function validateBusinessDetails(db: LocalDatabase, b: any) {
  const name = str(b.name, 100);
  const business = str(b.business_name, 100);
  const country = countryInput(b.country);
  const mobile = loginName(b.mobile, 'vendor', b.phone_country || country);
  const type = str(b.business_type, 80);
  if (name.length < 2 || business.length < 2 || !mobile) {
    fail(400, 'Enter a name, business name and valid mobile number with country code.');
  }
  const plan = publicCategoriesFromDb(db, country).find((p) => p.name === type && p.enabled);
  if (!plan) fail(400, 'Choose an available business category.');
  const email = str(b.email, 160).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Invalid email.');
  return { name, business, mobile, type, plan, country, email: email || null };
}

export function hasLocalAdmin(): boolean {
  const db = loadDb();
  return db.users.some((u) => u.role === 'admin' && !u.staff_role);
}

export async function bootstrapLocalAdmin(emailRaw: string, password: string): Promise<{ redirect: string }> {
  const db = loadDb();
  if (db.users.some((u) => u.role === 'admin' && !u.staff_role)) {
    fail(409, 'An admin account is already configured in this browser.');
  }
  const email = loginName(emailRaw, 'admin');
  if (!email) fail(400, 'Enter a valid admin email address.');
  if (!strongPassword(password, 'admin')) fail(400, 'Admin password must be at least 12 characters.');
  const id = makeId();
  db.users.push({
    id,
    login: email,
    display_name: 'HYNOX Admin',
    email,
    role: 'admin',
    vendor_id: null,
    password_hash: await hashPassword(password),
    must_change: false,
    staff_role: null,
    staff_active: true,
    created_at: new Date().toISOString(),
  });
  saveDb(db);
  writeSession(USER_SESSION_KEY, id);
  return { redirect: '/admin' };
}

export function hasLocalAffiliateSession(): boolean {
  const id = readSession(AFFILIATE_SESSION_KEY);
  if (!id) return false;
  return loadDb().affiliates.some((a) => a.id === id);
}

export function getLocalUserSession(): AuthMeResponse | null {
  const id = readSession(USER_SESSION_KEY);
  if (!id) return null;
  const db = loadDb();
  const u = db.users.find((x) => x.id === id && x.staff_active);
  if (!u) return null;
  return {
    id: u.id,
    role: (u.staff_role || u.role) as UserRole,
    name: u.display_name,
    login: u.login,
    mustChange: u.must_change,
  };
}

export function resetLocalDemoStore(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORE_KEY);
  window.localStorage.removeItem(USER_SESSION_KEY);
  window.localStorage.removeItem(AFFILIATE_SESSION_KEY);
}

export async function dispatchLocalApi(path: string, method = 'GET', body?: any): Promise<any> {
  const url = new URL(path, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
  const pathname = url.pathname;
  const db = loadDb();

  if (pathname === '/api/health' && method === 'GET') return { ok: true, mode: 'localStorage' };

  if (pathname === '/api/categories' && method === 'GET') {
    return { categories: publicCategoriesFromDb(db, countryInput(url.searchParams.get('country') || 'IN')) };
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const b = (body || {}) as RegisterPayload;
    const x = validateBusinessDetails(db, b);
    if (!strongPassword(b.password)) fail(400, 'Use a password between 10 and 128 characters.');
    if (db.users.some((u) => u.login === x.mobile)) fail(409, 'An account already exists. Sign in instead.');
    const code = str(b.referral_code, 40).toUpperCase();
    const referral = code ? db.affiliates.find((a) => a.referral_code === code) : null;
    if (code && !referral) fail(400, 'Invalid affiliate referral code.');
    const vendor = createVendorRecord(db, {
      id: makeId(),
      name: x.business,
      type: x.type,
      days: x.plan.trialDays,
      owner: x.name,
      country: x.country,
      referralAffiliateId: referral?.id || null,
      referralCode: referral?.referral_code || null,
    });
    const userId = makeId();
    db.users.push({
      id: userId,
      login: x.mobile,
      display_name: x.name,
      email: x.email,
      role: 'vendor',
      vendor_id: vendor.id,
      password_hash: await hashPassword(b.password),
      must_change: false,
      staff_role: null,
      staff_active: true,
      created_at: new Date().toISOString(),
    });
    saveDb(db);
    writeSession(USER_SESSION_KEY, userId);
    return { redirect: '/app?tour=1' };
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const b = (body || {}) as LoginPayload;
    const role = b.role === 'admin' ? 'admin' : b.role === 'staff' ? 'staff' : 'vendor';
    const login = loginName(b.login, role, b.phone_country || 'IN');
    const u = login
      ? role === 'staff'
        ? db.users.find((x) => x.login === login && x.staff_role !== null && x.staff_active)
        : db.users.find((x) => x.login === login && x.role === role && x.staff_role === null)
      : undefined;
    if (!u || !(await verifyPassword(b.password, u.password_hash))) {
      fail(401, 'Incorrect login or password.');
    }
    if (role === 'vendor' || role === 'staff') {
      requireVendor(db, u.vendor_id);
    }
    writeSession(USER_SESSION_KEY, u.id);
    return { redirect: u.must_change ? '/change-password' : role === 'admin' ? '/admin' : role === 'staff' ? '/staff' : '/app?tour=1' };
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const u = requireUser(db, undefined, false);
    return { id: u.id, role: u.effectiveRole, name: u.display_name, login: u.login, mustChange: u.must_change };
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    clearSession(USER_SESSION_KEY);
    return { ok: true };
  }

  if (pathname === '/api/auth/change-password' && method === 'POST') {
    const u = requireUser(db, undefined, false);
    const target = db.users.find((x) => x.id === u.id)!;
    if (!(await verifyPassword(body?.current_password, target.password_hash))) {
      fail(401, 'Current password is incorrect.');
    }
    if (!strongPassword(body?.new_password, u.effectiveRole) || body?.current_password === body?.new_password) {
      fail(400, 'Choose a different, longer password.');
    }
    target.password_hash = await hashPassword(body.new_password);
    target.must_change = false;
    saveDb(db);
    writeSession(USER_SESSION_KEY, target.id);
    return {
      redirect:
        u.effectiveRole === 'admin'
          ? '/admin'
          : (STAFF_ROLES as readonly string[]).includes(u.effectiveRole)
            ? '/staff'
            : '/app?tour=1',
    };
  }

  if (pathname === '/api/vendor/workspace' && method === 'GET') {
    const u = requireUser(db, 'vendor');
    return vendorResponse(db, requireVendor(db, u.vendor_id));
  }

  if (pathname === '/api/vendor/workspace' && method === 'PUT') {
    const u = requireUser(db, 'vendor');
    const v = requireVendor(db, u.vendor_id);
    if (!Number.isSafeInteger(body?.revision) || body.revision !== v.revision) {
      fail(409, 'Workspace changed in another tab. Reload before continuing.');
    }
    let data = validateWorkspace(body.data, v);
    data = syncOwnerKitchen(data, v, u.display_name);
    if (vendorStatus(v) !== 'Active' && vendorStatus(v) !== 'Trial') {
      const { supportTickets: _oldTickets, ...oldRest } = v.data;
      const { supportTickets: _newTickets, ...newRest } = data;
      if (JSON.stringify(oldRest) !== JSON.stringify(newRest)) {
        fail(403, 'Trial expired or subscription inactive. Only support tickets are allowed.');
      }
    }
    v.name = data.profile.name;
    v.data = data;
    v.revision += 1;
    saveDb(db);
    return vendorResponse(db, v);
  }

  if (pathname === '/api/vendor/staff' && method === 'GET') {
    const u = requireUser(db, 'vendor');
    return { staff: staffListFromDb(db, requireRestaurant(db, u.vendor_id)) };
  }

  if (pathname === '/api/vendor/staff' && method === 'POST') {
    const u = requireUser(db, 'vendor');
    const v = requireRestaurant(db, u.vendor_id);
    if (body?.action === 'disable') {
      const s = db.users.find((x) => x.vendor_id === v.id && x.id === body.id && x.staff_role !== null);
      if (!s) fail(404, 'Staff account not found');
      s.staff_active = false;
      v.revision += 1;
      saveDb(db);
      return { staff: staffListFromDb(db, v) };
    }
    if (!['Active', 'Trial'].includes(vendorStatus(v))) fail(403, 'Restaurant account is inactive.');
    const name = str(body?.name, 80);
    const role = body?.role;
    if (!name || !(STAFF_ROLES as readonly string[]).includes(role)) fail(400, 'Enter staff name and choose waiter or chef.');
    if (staffListFromDb(db, v).filter((s) => s.active).length >= 100) fail(400, 'Active staff limit reached.');
    const login = `PB-${randomHex(7)}`;
    const password = randomPassword();
    const id = makeId();
    db.users.push({
      id,
      login,
      display_name: name,
      email: null,
      role: 'vendor',
      vendor_id: v.id,
      password_hash: await hashPassword(password),
      must_change: true,
      staff_role: role,
      staff_active: true,
      created_at: new Date().toISOString(),
    });
    v.revision += 1;
    saveDb(db);
    return { id, login, name, role, password, link: '/staff/login' };
  }

  if (pathname === '/api/staff/workspace' && method === 'GET') {
    const u = requireUser(db);
    if (!(STAFF_ROLES as readonly string[]).includes(u.effectiveRole)) fail(403, 'Staff login required.');
    return staffViewFromDb(requireRestaurant(db, u.vendor_id), u);
  }

  if (pathname === '/api/staff/action' && method === 'POST') {
    const u = requireUser(db);
    if (!(STAFF_ROLES as readonly string[]).includes(u.effectiveRole)) fail(403, 'Staff login required.');
    const v = requireRestaurant(db, u.vendor_id);
    if (!['Active', 'Trial'].includes(vendorStatus(v))) fail(403, 'Restaurant account is inactive.');
    let data: any = v.data;
    let receiptId: string | null = null;
    const action = body?.action;

    if (u.effectiveRole === 'chef') {
      if (action !== 'kitchen-status') fail(403, 'Chef can only update kitchen ticket status.');
      const ticket = (data.kitchenTickets || []).find((t: any) => t.id === body.ticketId);
      if (!ticket) fail(404, 'Kitchen ticket not found.');
      const transitions: Record<string, string[]> = { New: ['Preparing', 'Ready', 'Delivered'], Preparing: ['Ready', 'Delivered'], Ready: ['Delivered'], Delivered: [] };
      if (!transitions[ticket.status]?.includes(body.status)) fail(409, 'Invalid kitchen status transition.');
      const table = data.tables.find((t: any) => t.id === ticket.tableId);
      const sent = { ...(table?.kitchenSent || {}) };
      if (ticket.status === 'New' && table?.cycleId === ticket.cycleId) {
        for (const line of ticket.items) sent[line.id] = (sent[line.id] || 0) + line.qty;
      }
      data = {
        ...data,
        tables: data.tables.map((t: any) => (t.id === ticket.tableId && t.cycleId === ticket.cycleId ? { ...t, kitchenSent: sent } : t)),
        kitchenTickets: data.kitchenTickets.map((t: any) =>
          t.id === ticket.id ? { ...t, status: body.status, updatedBy: u.display_name, updatedAt: new Date().toISOString() } : t
        ),
      };
    } else {
      if (!['item', 'prepare', 'payment'].includes(action)) fail(403, 'Waiter can only take table orders and record payment.');
      const table = (data.tables || []).find((t: any) => t.id === body.tableId);
      if (!table) fail(404, 'Table not found.');
      if (action === 'item') {
        if (tablePending(data, table.id)) fail(409, 'Finish the pending bill before adding orders.');
        const p = data.products.find((x: any) => x.id === body.productId);
        if (!p || !p.available) fail(400, 'Menu item unavailable.');
        if (![1, -1].includes(body.delta)) fail(400, 'Invalid quantity change.');
        const prior = table.items.find((i: any) => i.id === p.id);
        const qty = (prior?.qty || 0) + body.delta;
        if (qty < 0 || qty < (table.kitchenSent?.[p.id] || 0) || qty > 999 || (p.tracking && qty > p.stock)) {
          fail(409, 'Invalid quantity or already sent to kitchen.');
        }
        const items = table.items.filter((i: any) => i.id !== p.id);
        if (qty) items.push({ id: p.id, name: p.name, category: p.category, price: p.price, qty, lastStaff: u.display_name, lastStaffId: u.id });
        data = {
          ...data,
          tables: data.tables.map((t: any) =>
            t.id === table.id
              ? { ...t, items, lastStaff: u.display_name, lastStaffId: u.id, staffHandlers: [...new Set([...(t.staffHandlers || []), u.display_name])] }
              : t
          ),
          audit: [{ date: new Date().toISOString(), action: `Staff table item ${body.delta > 0 ? 'added' : 'removed'}`, detail: `${table.name} · ${p.name} · ${u.display_name}` }, ...(data.audit || [])].slice(0, 100000),
        };
        data = syncKitchen(data, table.id, items, u.display_name);
      } else if (action === 'prepare') {
        if (tablePending(data, table.id)) return staffViewFromDb(v, u);
        const result = prepareTableBill(data, table.id);
        data = {
          ...result.state,
          orders: result.state.orders.map((o: any) =>
            o.id === result.order.id ? { ...o, staffHandlers: table.staffHandlers || [u.display_name], preparedBy: u.display_name, preparedById: u.id } : o
          ),
          tables: result.state.tables.map((t: any) => (t.id === table.id ? { ...t, kitchenSent: {}, cycleId: null } : t)),
        };
      } else {
        const order = tablePending(data, table.id);
        if (!order || order.id !== body.orderId) fail(409, 'Bill is no longer pending.');
        if (!['Cash', 'Card', 'UPI / QR'].includes(body.method) || body.confirmed !== true) {
          fail(400, 'Confirm payment received and choose a payment method.');
        }
        const phone = str(body.phone, 20);
        if (phone && !normalizePhone(phone, v.country || 'IN')) fail(400, 'Enter a valid customer phone.');
        const result = completePendingTableBill(data, {
          items: order.items,
          pendingOrderId: order.id,
          customer: str(body.customer, 100),
          phone,
          discountMode: 'flat',
          discount: order.discount / 100,
          taxEnabled: order.rate > 0,
          taxRate: order.rate,
          taxMode: order.taxMode,
          method: body.method,
          confirmed: true,
        });
        receiptId = order.id;
        data = {
          ...result.state,
          orders: result.state.orders.map((o: any) =>
            o.id === order.id ? { ...o, staffHandlers: order.staffHandlers || [], preparedBy: order.preparedBy, preparedById: order.preparedById, paidBy: u.display_name, paidById: u.id } : o
          ),
          tables: result.state.tables.map((t: any) => (t.id === table.id ? { ...t, lastStaff: null, lastStaffId: null, staffHandlers: [] } : t)),
        };
      }
    }
    v.data = validateWorkspace(data, v);
    v.revision += 1;
    saveDb(db);
    return {
      ...staffViewFromDb(v, u),
      ...(receiptId ? { receipt: v.data.orders.find((o) => o.id === receiptId) } : {}),
    };
  }

  if (pathname === '/api/enquiries' && method === 'POST') {
    const b = (body || {}) as EnquiryPayload;
    const x = validateBusinessDetails(db, b);
    const contactMethod = ['whatsapp', 'phone', 'email'].includes(String(b.contact_method))
      ? (b.contact_method as 'whatsapp' | 'phone' | 'email')
      : 'phone';
    db.enquiries.unshift({
      id: makeId(),
      name: x.name,
      business_name: x.business,
      mobile: x.mobile,
      business_type: x.type,
      email: x.email,
      contact_method: contactMethod,
      created_at: new Date().toISOString(),
      status: 'New',
      country: x.country,
    });
    saveDb(db);
    return { ok: true };
  }

  if (pathname === '/api/affiliate/register' && method === 'POST') {
    const name = str(body?.name, 100);
    const email = str(body?.email, 160).toLowerCase();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a name and valid email.');
    if (!strongPassword(body?.password)) fail(400, 'Use a password between 10 and 128 characters.');
    if (db.affiliates.some((a) => a.email === email)) fail(409, 'An affiliate account already exists. Sign in instead.');
    const id = makeId();
    const record: StoredAffiliate = {
      id,
      name,
      email,
      password_hash: await hashPassword(body.password),
      referral_code: `PB-${randomHex(12)}`,
      created_at: new Date().toISOString(),
    };
    db.affiliates.push(record);
    saveDb(db);
    writeSession(AFFILIATE_SESSION_KEY, id);
    return { affiliate: publicAffiliate(record), redirect: '/affiliate/dashboard' };
  }

  if (pathname === '/api/affiliate/login' && method === 'POST') {
    const email = str(body?.email || body?.login, 160).toLowerCase();
    const row = email ? db.affiliates.find((a) => a.email === email) : undefined;
    if (!row || !(await verifyPassword(body?.password, row.password_hash))) {
      fail(401, 'Incorrect email or password.');
    }
    writeSession(AFFILIATE_SESSION_KEY, row.id);
    return { affiliate: publicAffiliate(row), redirect: '/affiliate/dashboard' };
  }

  if (pathname === '/api/affiliate/logout' && method === 'POST') {
    clearSession(AFFILIATE_SESSION_KEY);
    return { ok: true };
  }

  if (pathname === '/api/affiliate/dashboard' && method === 'GET') {
    const id = readSession(AFFILIATE_SESSION_KEY);
    if (!id) fail(401, 'Affiliate sign-in required.');
    return calculateAffiliate(db, id);
  }

  if (pathname === '/api/admin/registry' && method === 'GET') {
    requireUser(db, 'admin');
    return registryPayload(db);
  }

  if (pathname === '/api/admin/registry' && method === 'PUT') {
    requireUser(db, 'admin');
    if (body?.revision !== db.platform.revision) fail(409, 'Admin records changed. Reload first.');
    const plans = plansInput(body.categoryPlans || []);
    const list = body.vendors;
    if (!Array.isArray(list) || list.length > 10000 || new Set(list.map((v: any) => v.id)).size !== list.length) {
      fail(400, 'Invalid vendor list');
    }
    const prepared = new Map<string, { login: string; passwordHash: string; displayName: string }>();
    const seenLogins = new Set<string>();
    for (const v of list) {
      if (!validId(v.id)) fail(400, 'Invalid vendor id');
      if (!db.vendors.some((x) => x.id === v.id) && v.newOwnerMobile) {
        const login = loginName(v.newOwnerMobile, 'vendor', v.phoneCountry || v.country || 'IN');
        if (!login || !strongPassword(v.newOwnerPassword)) {
          fail(400, 'New vendor login needs a valid international mobile and password of at least 10 characters.');
        }
        if (seenLogins.has(login) || db.users.some((u) => u.login === login)) {
          fail(409, 'This mobile is already registered.');
        }
        seenLogins.add(login);
        prepared.set(v.id, {
          login,
          passwordHash: await hashPassword(v.newOwnerPassword),
          displayName: str(v.newOwnerName, 100) || str(v.name, 100),
        });
      }
    }
    db.platform.categoryPlans = plans;
    db.platform.revision += 1;
    for (const newV of list) {
      let old = db.vendors.find((x) => x.id === newV.id);
      if (!old) {
        const country = countryInput(newV.country);
        const plan = publicCategoriesFromDb(db, country).find((c) => c.name === newV.type && c.enabled);
        if (!plan || !str(newV.name, 100)) fail(400, 'Choose a valid business category and name.');
        const days = Math.max(0, Math.min(365, Math.ceil((Number(newV.trialEnd) - Date.now()) / 86_400_000)));
        old = createVendorRecord(db, {
          id: newV.id,
          name: str(newV.name, 100),
          type: plan.name,
          days: country === 'IN' && Number.isFinite(days) ? days : plan.trialDays,
          country,
        });
        if (country !== 'IN') newV.trialEnd = old.trialEnd;
        const creds = prepared.get(newV.id);
        if (creds) {
          db.users.push({
            id: makeId(),
            login: creds.login,
            display_name: creds.displayName,
            email: null,
            role: 'vendor',
            vendor_id: old.id,
            password_hash: creds.passwordHash,
            must_change: true,
            staff_role: null,
            staff_active: true,
            created_at: new Date().toISOString(),
          });
        }
      }
      const meta = metaInput(newV, old);
      const requested = new Map<string, any>((newV.data?.supportTickets || []).map((t: any) => [t.id, t]));
      const tickets = (old.data.supportTickets || []).map((t) => {
        const update = requested.get(t.id);
        if (!update) return t;
        const status = (['Open', 'In progress', 'Resolved'].includes(update.status) ? update.status : t.status) as any;
        const entries = Array.isArray(update.replies) ? update.replies.slice(0, 200) : [];
        const existing = new Map((t.replies || []).map((r) => [r.id, r]));
        for (const r of entries) {
          if (validId(r.id) && !existing.has(r.id) && str(r.text, 2000)) {
            existing.set(r.id, { id: r.id, text: str(r.text, 2000), date: new Date().toISOString() });
          }
        }
        return { ...t, status, replies: [...existing.values()] };
      });
      Object.assign(old, meta);
      old.data = { ...old.data, supportTickets: tickets };
      old.revision += 1;
    }
    saveDb(db);
    return registryPayload(db);
  }

  if (pathname === '/api/admin/enquiries' && method === 'GET') {
    requireUser(db, 'admin');
    return { enquiries: db.enquiries.slice(0, 500) };
  }

  if (pathname === '/api/admin/affiliates' && method === 'GET') {
    requireUser(db, 'admin');
    return { affiliates: db.affiliates.slice().reverse().map((a) => calculateAffiliate(db, a.id)) };
  }

  if (pathname === '/api/admin/affiliates/payout' && method === 'POST') {
    const admin = requireUser(db, 'admin');
    const { affiliateId, vendorId, month, reference } = body || {};
    if (!validId(affiliateId) || !validId(vendorId) || !MONTH_PATTERN.test(String(month))) {
      fail(400, 'Invalid commission reference.');
    }
    const ref = str(reference, 200);
    if (!ref) fail(400, 'Enter the actual payout reference; no payment will be sent.');
    if (db.affiliatePayouts.some((p) => p.vendor_id === vendorId && p.month === month)) {
      fail(409, 'Commission already marked paid.');
    }
    const c = calculateAffiliate(db, affiliateId).commissions.find(
      (x) => x.vendorId === vendorId && x.month === month && x.status === 'Earned'
    );
    if (!c) fail(409, 'No unpaid earned commission for this subscription month.');
    db.affiliatePayouts.push({
      affiliate_id: affiliateId,
      vendor_id: vendorId,
      month,
      fee: c.fee,
      currency: c.currency,
      commission: c.commission,
      reference: ref,
      paid_at: new Date().toISOString(),
      admin_id: admin.id,
    });
    saveDb(db);
    return calculateAffiliate(db, affiliateId);
  }

  fail(404, 'Not found');
}

export { HttpError };
