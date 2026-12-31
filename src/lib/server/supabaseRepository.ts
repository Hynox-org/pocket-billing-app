import { randomBytes, randomUUID } from 'node:crypto';
import { approvedPlans, PRICING_VERSION, quote } from '@/lib/shared/approvedPricing';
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
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import {
  EMAIL_VERIFY_TTL_MS,
  PASSWORD_RESET_TTL_MS,
  getDummyHash,
  hashPassword,
  hashToken,
  invalidateUserSessionsCache,
  loginName,
  STAFF_ROLES,
  strongPassword,
  verifyPassword,
} from '@/lib/server/auth';
import {
  countryInput,
  fail,
  metaInput,
  plansInput,
  str,
  validateWorkspace,
  validId,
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
  ServerRepository,
  VendorWorkspaceResponse,
} from '@/lib/storage/types';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const monthIndex = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
const commissionAmount = (fee: number) => Number((BigInt(fee) * 15n + 50n) / 100n);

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

function vendorFromRow(row: any): VendorRecord {
  const meta = (row.meta || {}) as Record<string, any>;
  const country = normalizeCountry(meta.country);
  const data = (row.data || {}) as WorkspaceData;
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    createdAt: row.created_at,
    ...meta,
    country,
    trialEnd: Number(meta.trialEnd ?? 0),
    archived: meta.archived === true,
    accountStatus: meta.accountStatus || 'Trial',
    monthlyAdmin: meta.monthlyAdmin || {},
    data: {
      ...data,
      profile: {
        ...data.profile,
        country: countryLabel(country),
        countryCode: country,
        currency: 'INR',
      },
    },
    revision: Number(row.revision ?? 0),
  };
}

let cachedPlatform: { value: { categoryPlans: CategoryPlan[]; revision: number }; expiresAt: number } | null = null;
const PLATFORM_CACHE_TTL_MS = 5 * 60_000;

function invalidatePlatformCache() {
  cachedPlatform = null;
}

async function getPlatform(forceRefresh = false): Promise<{ categoryPlans: CategoryPlan[]; revision: number }> {
  if (!forceRefresh && cachedPlatform && cachedPlatform.expiresAt > Date.now()) {
    return cachedPlatform.value;
  }
  const sb = getSupabaseAdmin();
  const { data: row, error } = await sb
    .from('platform')
    .select('plans, revision, pricing_version')
    .eq('id', 1)
    .maybeSingle();

  if (error) fail(500, 'Could not load platform configuration. Ensure supabase/schema.sql has been run.');

  if (!row) {
    const seeded = approvedPlans([]);
    const { error: insertErr } = await sb.from('platform').upsert({
      id: 1,
      plans: seeded,
      revision: 1,
      pricing_version: PRICING_VERSION,
      updated_at: new Date().toISOString(),
    });
    if (insertErr) fail(500, 'Could not initialize platform pricing.');
    const value = { categoryPlans: seeded, revision: 1 };
    cachedPlatform = { value, expiresAt: Date.now() + PLATFORM_CACHE_TTL_MS };
    return value;
  }

  const existingPlans = Array.isArray(row.plans) ? row.plans : [];
  if (Number(row.pricing_version || 0) < PRICING_VERSION || existingPlans.length === 0) {
    const upgraded = approvedPlans(existingPlans);
    const nextRevision = Number(row.revision || 0) + 1;
    await sb
      .from('platform')
      .update({
        plans: upgraded,
        revision: nextRevision,
        pricing_version: PRICING_VERSION,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
      .eq('revision', row.revision);
    const value = { categoryPlans: upgraded, revision: nextRevision };
    cachedPlatform = { value, expiresAt: Date.now() + PLATFORM_CACHE_TTL_MS };
    return value;
  }

  const value = { categoryPlans: existingPlans, revision: Number(row.revision || 0) };
  cachedPlatform = { value, expiresAt: Date.now() + PLATFORM_CACHE_TTL_MS };
  return value;
}

async function getVendorById(id: string | null): Promise<VendorRecord | null> {
  if (!id) return null;
  const sb = getSupabaseAdmin();
  const { data, error } = await sb.from('vendors').select('*').eq('id', id).maybeSingle();
  if (error) fail(500, 'Could not load vendor workspace.');
  return data ? vendorFromRow(data) : null;
}

async function getAllVendors(): Promise<VendorRecord[]> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb.from('vendors').select('*').order('created_at', { ascending: true });
  if (error) fail(500, 'Could not load vendors.');
  return (data || []).map(vendorFromRow);
}

async function getVendorSummaries(affiliateId?: string): Promise<VendorRecord[]> {
  const sb = getSupabaseAdmin();
  let query = sb
    .from('vendors')
    .select('id, name, type, created_at, meta')
    .order('created_at', { ascending: true });
  if (affiliateId) {
    query = query.eq('meta->>referralAffiliateId', affiliateId);
  }
  const { data, error } = await query;
  if (error) fail(500, 'Could not load vendor summaries.');
  return (data || []).map((row) => vendorFromRow({ ...row, data: {}, revision: 0 }));
}

async function getSeatCounts(vendorIds?: string[]): Promise<Map<string, { staffCount: number; chefCount: number }>> {
  const sb = getSupabaseAdmin();
  let query = sb
    .from('users')
    .select('vendor_id, staff_role')
    .eq('staff_active', true)
    .in('staff_role', ['waiter', 'chef']);
  if (vendorIds && vendorIds.length > 0) query = query.in('vendor_id', vendorIds);
  const { data } = await query;
  const map = new Map<string, { staffCount: number; chefCount: number }>();
  for (const row of data || []) {
    if (!row.vendor_id) continue;
    const entry = map.get(row.vendor_id) || { staffCount: 0, chefCount: 0 };
    if (row.staff_role === 'waiter') entry.staffCount += 1;
    if (row.staff_role === 'chef') entry.chefCount += 1;
    map.set(row.vendor_id, entry);
  }
  return map;
}

function publicCategoriesFromPlans(categoryPlans: CategoryPlan[], country = 'IN'): PublicCategory[] {
  const code = countryInput(country);
  return resolveMarketCategories(categoryPlans, code).map(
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

async function buildVendorResponse(v: VendorRecord, preloadedSeatCounts?: Map<string, { staffCount: number; chefCount: number }>): Promise<VendorWorkspaceResponse> {
  const [platform, countsMap] = await Promise.all([
    getPlatform(),
    v.type === 'Restaurants'
      ? preloadedSeatCounts
        ? Promise.resolve(preloadedSeatCounts)
        : getSeatCounts([v.id])
      : Promise.resolve(new Map<string, { staffCount: number; chefCount: number }>()),
  ]);
  const plan = resolveMarketPlan(platform.categoryPlans, v.type, v.country);
  const counts = countsMap.get(v.id) || { staffCount: 0, chefCount: 0 };
  return {
    vendor: v,
    subscription: {
      plan,
      status: vendorStatus(v),
      quote: quote(plan, counts.staffCount, counts.chefCount),
      monthly: marketVendorMonth(v, new Date().toISOString().slice(0, 7)),
    },
  };
}

async function getUserRow(userId: string) {
  if (!userId) fail(401, 'Sign in required.');
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from('users')
    .select('*')
    .eq('id', userId)
    .eq('staff_active', true)
    .maybeSingle();
  if (error) fail(500, 'Could not load user account.');
  if (!data) fail(401, 'Sign in required.');
  return data;
}

async function requireActiveVendor(vendorId: string | null): Promise<VendorRecord> {
  const v = await getVendorById(vendorId);
  if (!v || v.archived) fail(403, 'This workspace is inactive. Contact HYNOX support.');
  return v;
}

async function requireRestaurant(vendorId: string | null): Promise<VendorRecord> {
  const v = await requireActiveVendor(vendorId);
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
  const cycle = table.cycleId || randomUUID();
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
        id: randomUUID(),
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

function staffView(v: VendorRecord, u: any): Record<string, unknown> {
  const d = v.data;
  const role = (u.staff_role || u.role) as UserRole;
  if (role === 'chef') {
    return { name: u.display_name, role, business: v.name, revision: v.revision, tickets: (d.kitchenTickets || []).slice(-200) };
  }
  return {
    name: u.display_name,
    role,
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

function publicAffiliate(row: any) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    referralCode: row.referral_code,
    referralLink: `/?ref=${encodeURIComponent(row.referral_code)}#contact`,
    createdAt: row.created_at,
  };
}

function calculateAffiliate(accountRow: any, vendors: VendorRecord[], payouts: any[]): AffiliateSummary {
  const account = publicAffiliate(accountRow);
  const priorPayouts = new Map(payouts.map((p) => [`${p.vendor_id}|${p.month}`, p]));
  const referrals: AffiliateSummary['referrals'] = [];
  const all = new Map<string, AffiliateSummary['commissions'][number]>();

  for (const vendor of vendors) {
    if (vendor.referralAffiliateId !== account.id || vendor.referralCode !== account.referralCode) continue;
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
            affiliateId: account.id,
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
    const vendor = vendors.find((v) => v.id === p.vendor_id);
    all.set(`${p.vendor_id}|${p.month}`, {
      affiliateId: account.id,
      vendorId: p.vendor_id,
      vendorName: vendor?.name || 'Referred business',
      month: p.month,
      fee: Number(p.fee),
      currency: p.currency,
      commission: Number(p.commission),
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

async function validateBusinessDetails(b: any) {
  const name = str(b.name, 100);
  const business = str(b.business_name, 100);
  const country = countryInput(b.country);
  const mobile = loginName(b.mobile, 'vendor', b.phone_country || country);
  const type = str(b.business_type, 80);
  if (name.length < 2 || business.length < 2 || !mobile) {
    fail(400, 'Enter a name, business name and valid mobile number with country code.');
  }
  const { categoryPlans } = await getPlatform();
  const plan = publicCategoriesFromPlans(categoryPlans, country).find((p) => p.name === type && p.enabled);
  if (!plan) fail(400, 'Choose an available business category.');
  const email = str(b.email, 160).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Invalid email.');
  return { name, business, mobile, type, plan, country, email: email || null };
}

async function createVendorInDb(opts: {
  id: string;
  name: string;
  type: string;
  days?: number;
  owner?: string;
  country?: string;
  trialDays?: number;
  referralAffiliateId?: string | null;
  referralCode?: string | null;
}): Promise<VendorRecord> {
  const sb = getSupabaseAdmin();
  const country = normalizeCountry(opts.country || 'IN');
  let resolvedTrialDays = opts.trialDays;
  if (resolvedTrialDays === undefined && country === 'IN') {
    const { categoryPlans } = await getPlatform();
    const plan = resolveMarketPlan(categoryPlans, opts.type, country);
    resolvedTrialDays = plan.trialDays;
  }
  const days = country === 'IN' ? (opts.days ?? resolvedTrialDays ?? 15) : 15;
  const meta = {
    country,
    referralAffiliateId: opts.referralAffiliateId || null,
    referralCode: opts.referralCode || null,
    trialEnd: Date.now() + days * 86_400_000,
    archived: false,
    accountStatus: 'Trial',
    monthlyAdmin: {},
  };
  const data = blankData(opts.name, opts.type, opts.owner || '', country);
  const { data: inserted, error } = await sb
    .from('vendors')
    .insert({
      id: opts.id,
      name: opts.name,
      type: opts.type,
      created_at: new Date().toISOString(),
      meta,
      data,
      revision: 0,
    })
    .select('*')
    .single();
  if (error || !inserted) fail(500, 'Could not create vendor workspace.');
  return vendorFromRow(inserted);
}

export const supabaseRepository: ServerRepository = {
  kind: 'supabase',

  async getCategories(country = 'IN'): Promise<PublicCategory[]> {
    const { categoryPlans } = await getPlatform();
    return publicCategoriesFromPlans(categoryPlans, country);
  },

  async createEnquiry(payload: EnquiryPayload): Promise<{ ok: boolean }> {
    const x = await validateBusinessDetails(payload);
    const contactMethod = ['whatsapp', 'phone', 'email'].includes(String(payload.contact_method))
      ? String(payload.contact_method)
      : 'phone';
    const { error } = await getSupabaseAdmin().from('enquiries').insert({
      id: randomUUID(),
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
    if (error) fail(500, 'Could not save enquiry.');
    return { ok: true };
  },

  async listEnquiries(): Promise<EnquiryRecord[]> {
    const { data, error } = await getSupabaseAdmin()
      .from('enquiries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) fail(500, 'Could not load enquiries.');
    return (data || []) as EnquiryRecord[];
  },

  async updateEnquiryStatus(id: string, statusRaw: string): Promise<EnquiryRecord> {
    if (!validId(id)) fail(400, 'Invalid enquiry ID.');
    const allowed = ['New', 'Contacted', 'Converted', 'Closed'];
    const status = allowed.includes(statusRaw) ? statusRaw : '';
    if (!status) fail(400, 'Choose a valid enquiry status.');
    const { data, error } = await getSupabaseAdmin()
      .from('enquiries')
      .update({ status })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) fail(500, 'Could not update enquiry status.');
    if (!data) fail(404, 'Enquiry not found.');
    return data as EnquiryRecord;
  },

  async registerVendor(payload: RegisterPayload): Promise<{ userId: string; email: string; name: string; businessName: string; verifyId: string; verifyToken: string; redirect: string }> {
    const sb = getSupabaseAdmin();
    const x = await validateBusinessDetails(payload);
    if (!x.email) fail(400, 'Enter a valid email address to verify your account.');
    if (!strongPassword(payload.password)) fail(400, 'Use a password between 10 and 128 characters.');

    const [{ data: existing }, { data: existingEmail }] = await Promise.all([
      sb.from('users').select('id').eq('login', x.mobile).maybeSingle(),
      sb
        .from('users')
        .select('id')
        .eq('email', x.email)
        .eq('role', 'vendor')
        .is('staff_role', null)
        .maybeSingle(),
    ]);
    if (existing) fail(409, 'An account already exists for this mobile number. Sign in instead.');
    if (existingEmail) fail(409, 'An account already exists for this email address. Sign in instead.');

    let referralAffiliateId: string | null = null;
    let referralCode: string | null = null;
    const code = str(payload.referral_code, 40).toUpperCase();
    if (code) {
      if (!/^PB-[A-F0-9]{24}$/.test(code)) fail(400, 'Invalid affiliate referral code.');
      const { data: aff } = await sb
        .from('affiliates')
        .select('id, referral_code')
        .eq('referral_code', code)
        .maybeSingle();
      if (!aff) fail(400, 'Invalid affiliate referral code.');
      referralAffiliateId = aff.id;
      referralCode = aff.referral_code;
    }

    const vendor = await createVendorInDb({
      id: randomUUID(),
      name: x.business,
      type: x.type,
      days: x.plan.trialDays,
      trialDays: x.plan.trialDays,
      owner: x.name,
      country: x.country,
      referralAffiliateId,
      referralCode,
    });

    const userId = randomUUID();
    const passwordHash = await hashPassword(payload.password);
    const { error: userErr } = await sb.from('users').insert({
      id: userId,
      login: x.mobile,
      display_name: x.name,
      email: x.email,
      email_verified_at: null,
      role: 'vendor',
      vendor_id: vendor.id,
      password_hash: passwordHash,
      must_change: false,
      staff_role: null,
      staff_active: true,
      created_at: new Date().toISOString(),
    });
    if (userErr) {
      await sb.from('vendors').delete().eq('id', vendor.id);
      if (userErr.code === '23505') fail(409, 'An account already exists. Sign in instead.');
      fail(500, 'Could not create user account.');
    }

    const now = Date.now();
    if (Math.random() < 0.05) {
      await sb.from('email_verifications').delete().lt('expires_at', now);
    }
    const verifyId = randomUUID();
    const verifyToken = randomBytes(32).toString('base64url');
    const sessionPlaceholder = randomBytes(32).toString('base64url');
    const { error: vErr } = await sb.from('email_verifications').insert({
      id: verifyId,
      user_id: userId,
      email: x.email,
      token_hash: hashToken(verifyToken),
      session_hash: hashToken(sessionPlaceholder),
      expires_at: now + EMAIL_VERIFY_TTL_MS,
      created_at: new Date(now).toISOString(),
    });
    if (vErr) {
      await sb.from('users').delete().eq('id', userId);
      await sb.from('vendors').delete().eq('id', vendor.id);
      fail(500, 'Could not create verification token. Ensure the latest schema SQL has been run in Supabase.');
    }

    return {
      userId,
      email: x.email,
      name: x.name,
      businessName: x.business,
      verifyId,
      verifyToken,
      redirect: '/verify-email-pending',
    };
  },

  async createActivationEmailToken(userId: string, newEmailRaw?: string) {
    const sb = getSupabaseAdmin();
    const user = await getUserRow(userId);
    if (user.email_verified_at) {
      return { alreadyVerified: true as const, email: String(user.email || '') };
    }

    let email = String(user.email || '').trim().toLowerCase();
    if (typeof newEmailRaw === 'string' && newEmailRaw.trim()) {
      const candidate = str(newEmailRaw, 160).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) {
        fail(400, 'Enter a valid email address.');
      }
      if (candidate !== email) {
        const { data: existingEmail } = await sb
          .from('users')
          .select('id')
          .eq('email', candidate)
          .eq('role', 'vendor')
          .is('staff_role', null)
          .neq('id', userId)
          .maybeSingle();
        if (existingEmail) fail(409, 'Another account already uses this email address.');
        const { error: uErr } = await sb
          .from('users')
          .update({ email: candidate, email_verified_at: null })
          .eq('id', userId);
        if (uErr) fail(500, 'Could not update email address.');
        email = candidate;
      }
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fail(400, 'Enter a valid email address.');
    }

    const now = Date.now();
    if (Math.random() < 0.05) {
      await sb.from('email_verifications').delete().lt('expires_at', now);
    }

    const { data: recent } = await sb
      .from('email_verifications')
      .select('id, created_at, email')
      .eq('user_id', userId)
      .is('consumed_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (recent && recent.email === email && now - new Date(recent.created_at).getTime() < 30_000) {
      fail(429, 'Please wait 30 seconds before requesting another verification email.');
    }

    await sb.from('email_verifications').delete().eq('user_id', userId).is('consumed_at', null);

    const id = randomUUID();
    const token = randomBytes(32).toString('base64url');
    const sessionPlaceholder = randomBytes(32).toString('base64url');
    const expiresAt = now + EMAIL_VERIFY_TTL_MS;

    const { error } = await sb.from('email_verifications').insert({
      id,
      user_id: userId,
      email,
      token_hash: hashToken(token),
      session_hash: hashToken(sessionPlaceholder),
      expires_at: expiresAt,
      created_at: new Date(now).toISOString(),
    });
    if (error) fail(500, 'Could not start email verification. Ensure the latest schema SQL has been run.');

    return {
      alreadyVerified: false as const,
      id,
      token,
      email,
      name: String(user.display_name || ''),
      expiresAt,
    };
  },

  async deleteEmailVerification(id: string): Promise<void> {
    if (!validId(id)) return;
    await getSupabaseAdmin().from('email_verifications').delete().eq('id', id);
  },

  async confirmEmailVerification(tokenRaw: string) {
    const token = str(tokenRaw, 120);
    if (!/^[A-Za-z0-9_-]{30,100}$/.test(token)) {
      fail(400, 'Invalid verification link.');
    }
    const sb = getSupabaseAdmin();
    const { data: row, error } = await sb
      .from('email_verifications')
      .select('*')
      .eq('token_hash', hashToken(token))
      .maybeSingle();
    if (error) fail(500, 'Could not verify email link.');
    if (!row) fail(404, 'Verification link is invalid or was replaced by a newer email.');
    if (!row.user_id) fail(410, 'This old verification link is no longer valid. Please sign in to resend a new link.');

    const { data: user } = await sb
      .from('users')
      .select('id, email, display_name, vendor_id, email_verified_at')
      .eq('id', row.user_id)
      .maybeSingle();
    if (!user) fail(404, 'Account not found for this verification link.');

    if (row.consumed_at || user.email_verified_at) {
      return {
        ok: true,
        email: row.email,
        name: String(user.display_name || ''),
        businessName: '',
        shouldSendWelcome: false,
      };
    }

    if (Number(row.expires_at) <= Date.now()) {
      fail(410, 'This verification link has expired. Sign in to request a new link.');
    }

    if (String(user.email || '').toLowerCase() !== String(row.email || '').toLowerCase()) {
      fail(409, 'Your email address was changed. Please use the latest verification link.');
    }

    const nowIso = new Date().toISOString();
    const { data: updatedUser, error: uErr } = await sb
      .from('users')
      .update({ email_verified_at: nowIso })
      .eq('id', user.id)
      .is('email_verified_at', null)
      .select('id')
      .maybeSingle();
    if (uErr) fail(500, 'Could not activate account.');

    await sb
      .from('email_verifications')
      .update({ verified_at: nowIso, consumed_at: nowIso })
      .eq('id', row.id);

    const vendor = user.vendor_id ? await getVendorById(user.vendor_id) : null;

    return {
      ok: true,
      email: row.email,
      name: String(user.display_name || ''),
      businessName: vendor?.name || 'your business',
      shouldSendWelcome: Boolean(updatedUser),
    };
  },

  async createPasswordResetToken(input: { userId?: string; identifier?: string; phoneCountry?: string }) {
    const sb = getSupabaseAdmin();
    let user: any = null;

    if (input.userId) {
      user = await getUserRow(input.userId);
      if (!user.email) {
        fail(400, 'No email address is linked to this account. Contact support to add an email first.');
      }
    } else {
      const raw = str(input.identifier, 160);
      if (!raw) fail(400, 'Enter your registered email address or mobile number.');
      if (raw.includes('@')) {
        const email = raw.toLowerCase();
        const { data } = await sb
          .from('users')
          .select('*')
          .eq('email', email)
          .eq('role', 'vendor')
          .is('staff_role', null)
          .eq('staff_active', true)
          .maybeSingle();
        user = data;
      } else {
        const mobile = loginName(raw, 'vendor', input.phoneCountry || 'IN');
        if (mobile) {
          const { data } = await sb
            .from('users')
            .select('*')
            .eq('login', mobile)
            .eq('role', 'vendor')
            .is('staff_role', null)
            .eq('staff_active', true)
            .maybeSingle();
          user = data;
        }
      }
      if (!user || !user.email) return null;
    }

    const now = Date.now();
    if (Math.random() < 0.05) {
      await sb.from('password_reset_tokens').delete().lt('expires_at', now);
    }

    const { data: recent } = await sb
      .from('password_reset_tokens')
      .select('id, created_at')
      .eq('user_id', user.id)
      .is('used_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (recent && now - new Date(recent.created_at).getTime() < 30_000) {
      if (input.userId) {
        fail(429, 'Please wait 30 seconds before requesting another password reset link.');
      }
      return null;
    }

    await sb.from('password_reset_tokens').delete().eq('user_id', user.id).is('used_at', null);

    const id = randomUUID();
    const token = randomBytes(32).toString('base64url');
    const expiresAt = now + PASSWORD_RESET_TTL_MS;

    const { error } = await sb.from('password_reset_tokens').insert({
      id,
      user_id: user.id,
      token_hash: hashToken(token),
      expires_at: expiresAt,
      created_at: new Date(now).toISOString(),
    });
    if (error) fail(500, 'Could not create password reset link. Ensure supabase/schema.sql has been run.');

    return {
      id,
      token,
      email: String(user.email),
      name: String(user.display_name || ''),
      expiresAt,
    };
  },

  async deletePasswordResetToken(id: string): Promise<void> {
    if (!validId(id)) return;
    await getSupabaseAdmin().from('password_reset_tokens').delete().eq('id', id);
  },

  async confirmPasswordReset(tokenRaw: string, newPassword: string) {
    const token = str(tokenRaw, 120);
    if (!/^[A-Za-z0-9_-]{30,100}$/.test(token)) {
      fail(400, 'Invalid password reset link.');
    }
    const sb = getSupabaseAdmin();
    const { data: row, error } = await sb
      .from('password_reset_tokens')
      .select('*')
      .eq('token_hash', hashToken(token))
      .maybeSingle();
    if (error) fail(500, 'Could not verify reset link.');
    if (!row) fail(404, 'Password reset link is invalid or was replaced by a newer email.');
    if (row.used_at) fail(409, 'This password reset link has already been used.');
    if (Number(row.expires_at) <= Date.now()) {
      fail(410, 'This password reset link has expired. Please request a new one.');
    }

    const user = await getUserRow(row.user_id);
    const effectiveRole = (user.staff_role || user.role) as UserRole;
    if (!strongPassword(newPassword, effectiveRole)) {
      fail(400, `Use a password between ${effectiveRole === 'admin' ? 12 : 10} and 128 characters.`);
    }

    const { data: used, error: useErr } = await sb
      .from('password_reset_tokens')
      .update({ used_at: new Date().toISOString() })
      .eq('id', row.id)
      .is('used_at', null)
      .select('id')
      .maybeSingle();
    if (useErr || !used) fail(409, 'This password reset link has already been used.');

    const nextHash = await hashPassword(newPassword);
    const { error: uErr } = await sb
      .from('users')
      .update({ password_hash: nextHash, must_change: false })
      .eq('id', user.id);
    if (uErr) {
      await sb.from('password_reset_tokens').update({ used_at: null }).eq('id', row.id);
      fail(500, 'Could not update password.');
    }

    await sb.from('sessions').delete().eq('user_id', user.id);
    invalidateUserSessionsCache(user.id);

    return {
      email: user.email || null,
      name: user.display_name || '',
      redirect: effectiveRole === 'admin' ? '/admin/login' : STAFF_ROLES.includes(effectiveRole) ? '/staff/login' : '/login',
    };
  },

  async authenticateUser(payload: LoginPayload): Promise<{ userId: string; redirect: string } | null> {
    const sb = getSupabaseAdmin();
    const role = payload.role === 'admin' ? 'admin' : payload.role === 'staff' ? 'staff' : 'vendor';
    const rawLogin = str(payload.login, 160);

    let user: any = null;
    if (role === 'vendor' && rawLogin.includes('@')) {
      const email = rawLogin.toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        const { data } = await sb
          .from('users')
          .select('*')
          .eq('email', email)
          .eq('role', 'vendor')
          .is('staff_role', null)
          .maybeSingle();
        user = data;
      }
    } else {
      const login = loginName(rawLogin, role, payload.phone_country || 'IN');
      if (login) {
        if (role === 'staff') {
          const { data } = await sb
            .from('users')
            .select('*')
            .eq('login', login)
            .not('staff_role', 'is', null)
            .eq('staff_active', true)
            .maybeSingle();
          user = data;
        } else {
          const { data } = await sb
            .from('users')
            .select('*')
            .eq('login', login)
            .eq('role', role)
            .is('staff_role', null)
            .maybeSingle();
          user = data;
        }
      }
    }

    const valid = await verifyPassword(payload.password, user?.password_hash || (await getDummyHash()));
    if (!user || !valid) return null;

    if (role === 'vendor' || role === 'staff') {
      await requireActiveVendor(user.vendor_id);
    }

    return {
      userId: user.id,
      redirect: user.must_change
        ? '/change-password'
        : role === 'admin'
          ? '/admin'
          : role === 'staff'
            ? '/staff'
            : user.email && !user.email_verified_at
              ? '/verify-email-pending'
              : '/app?tour=1',
    };
  },

  async getUserById(userId: string): Promise<AuthMeResponse | null> {
    const u = await getUserRow(userId);
    return {
      id: u.id,
      role: (u.staff_role || u.role) as UserRole,
      name: u.display_name,
      login: u.login,
      email: u.email,
      emailVerified: Boolean(u.email_verified_at),
      mustChange: Boolean(u.must_change),
    };
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ redirect: string }> {
    const sb = getSupabaseAdmin();
    const u = await getUserRow(userId);
    const effectiveRole = (u.staff_role || u.role) as UserRole;
    if (!(await verifyPassword(currentPassword, u.password_hash))) {
      fail(401, 'Current password is incorrect.');
    }
    if (!strongPassword(newPassword, effectiveRole) || currentPassword === newPassword) {
      fail(400, 'Choose a different, longer password.');
    }
    const nextHash = await hashPassword(newPassword);
    const { error } = await sb
      .from('users')
      .update({ password_hash: nextHash, must_change: false })
      .eq('id', userId);
    if (error) fail(500, 'Could not update password.');
    await sb.from('sessions').delete().eq('user_id', userId);
    invalidateUserSessionsCache(userId);
    return {
      redirect: effectiveRole === 'admin' ? '/admin' : STAFF_ROLES.includes(effectiveRole) ? '/staff' : '/app?tour=1',
    };
  },

  async getVendorWorkspace(userId: string, knownVendorId?: string | null): Promise<VendorWorkspaceResponse> {
    const vendorId = knownVendorId !== undefined ? knownVendorId : (await getUserRow(userId)).vendor_id;
    const [v, seatCounts] = await Promise.all([
      requireActiveVendor(vendorId),
      vendorId ? getSeatCounts([vendorId]) : Promise.resolve(new Map<string, { staffCount: number; chefCount: number }>()),
    ]);
    return buildVendorResponse(v, v.type === 'Restaurants' ? seatCounts : undefined);
  },

  async saveVendorWorkspace(
    userId: string,
    revision: number,
    rawData: WorkspaceData,
    knownUser?: { vendor_id: string | null; display_name: string }
  ): Promise<VendorWorkspaceResponse> {
    const sb = getSupabaseAdmin();
    const u = knownUser || (await getUserRow(userId));
    const [v, seatCounts] = await Promise.all([
      requireActiveVendor(u.vendor_id),
      u.vendor_id ? getSeatCounts([u.vendor_id]) : Promise.resolve(new Map<string, { staffCount: number; chefCount: number }>()),
    ]);
    if (!Number.isSafeInteger(revision) || revision !== v.revision) {
      fail(409, 'Workspace changed in another tab. Reload before continuing.');
    }
    let data = validateWorkspace(rawData, v);
    data = syncOwnerKitchen(data, v, u.display_name);
    if (vendorStatus(v) !== 'Active' && vendorStatus(v) !== 'Trial') {
      const { supportTickets: _oldTickets, ...oldRest } = v.data;
      const { supportTickets: _newTickets, ...newRest } = data;
      if (JSON.stringify(oldRest) !== JSON.stringify(newRest)) {
        fail(403, 'Trial expired or subscription inactive. Only support tickets are allowed.');
      }
    }
    const { data: updated, error } = await sb
      .from('vendors')
      .update({ name: data.profile.name, data, revision: v.revision + 1 })
      .eq('id', v.id)
      .eq('revision', v.revision)
      .select('*')
      .maybeSingle();
    if (error) fail(500, 'Could not save workspace.');
    if (!updated) fail(409, 'Workspace changed in another tab. Reload.');
    return buildVendorResponse(vendorFromRow(updated), v.type === 'Restaurants' ? seatCounts : undefined);
  },

  async listVendorStaff(userId: string, knownVendorId?: string | null): Promise<StaffAccount[]> {
    const vendorId = knownVendorId !== undefined ? knownVendorId : (await getUserRow(userId)).vendor_id;
    const [v, staffRes] = await Promise.all([
      requireRestaurant(vendorId),
      vendorId
        ? getSupabaseAdmin()
            .from('users')
            .select('id, login, display_name, staff_role, staff_active, must_change')
            .eq('vendor_id', vendorId)
            .not('staff_role', 'is', null)
            .order('created_at', { ascending: true })
        : Promise.resolve({ data: [] as any[], error: null }),
    ]);
    if (staffRes.error) fail(500, 'Could not load staff list.');
    void v;
    return (staffRes.data || []).map((row) => ({
      id: row.id,
      login: row.login,
      name: row.display_name,
      role: row.staff_role,
      active: row.staff_active,
      mustChange: row.must_change,
    }));
  },

  async createVendorStaff(
    userId: string,
    nameRaw: string,
    role: 'waiter' | 'chef',
    knownVendorId?: string | null
  ): Promise<Record<string, unknown>> {
    const sb = getSupabaseAdmin();
    const vendorId = knownVendorId !== undefined ? knownVendorId : (await getUserRow(userId)).vendor_id;
    const [v, activeCountRes] = await Promise.all([
      requireRestaurant(vendorId),
      vendorId
        ? sb
            .from('users')
            .select('id', { count: 'exact', head: true })
            .eq('vendor_id', vendorId)
            .not('staff_role', 'is', null)
            .eq('staff_active', true)
        : Promise.resolve({ count: 0 }),
    ]);
    if (!['Active', 'Trial'].includes(vendorStatus(v))) fail(403, 'Restaurant account is inactive.');
    const name = str(nameRaw, 80);
    if (!name || !STAFF_ROLES.includes(role)) fail(400, 'Enter staff name and choose waiter or chef.');
    if ((activeCountRes.count || 0) >= 100) fail(400, 'Active staff limit reached.');

    const login = `PB-${randomBytes(7).toString('hex').toUpperCase()}`;
    const password = randomBytes(12).toString('base64url');
    const id = randomUUID();
    const { error } = await sb.from('users').insert({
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
    if (error) fail(500, 'Could not create staff account.');
    await sb.from('vendors').update({ revision: v.revision + 1 }).eq('id', v.id);
    return { id, login, name, role, password, link: '/staff/login' };
  },

  async disableVendorStaff(userId: string, staffId: string, knownVendorId?: string | null): Promise<StaffAccount[]> {
    const sb = getSupabaseAdmin();
    const vendorId = knownVendorId !== undefined ? knownVendorId : (await getUserRow(userId)).vendor_id;
    const v = await requireRestaurant(vendorId);
    const { data, error } = await sb
      .from('users')
      .update({ staff_active: false })
      .eq('vendor_id', v.id)
      .eq('id', staffId)
      .not('staff_role', 'is', null)
      .select('id')
      .maybeSingle();
    if (error) fail(500, 'Could not disable staff account.');
    if (!data) fail(404, 'Staff account not found');
    invalidateUserSessionsCache(staffId);
    const [, , listRes] = await Promise.all([
      sb.from('sessions').delete().eq('user_id', staffId),
      sb.from('vendors').update({ revision: v.revision + 1 }).eq('id', v.id),
      sb
        .from('users')
        .select('id, login, display_name, staff_role, staff_active, must_change')
        .eq('vendor_id', v.id)
        .not('staff_role', 'is', null)
        .order('created_at', { ascending: true }),
    ]);
    if (listRes.error) fail(500, 'Could not load staff list.');
    return (listRes.data || []).map((row) => ({
      id: row.id,
      login: row.login,
      name: row.display_name,
      role: row.staff_role,
      active: row.staff_active,
      mustChange: row.must_change,
    }));
  },

  async getStaffWorkspace(
    userId: string,
    knownUser?: { vendor_id: string | null; display_name: string; role: UserRole }
  ): Promise<Record<string, unknown>> {
    const u = knownUser
      ? { display_name: knownUser.display_name, staff_role: knownUser.role, role: knownUser.role, vendor_id: knownUser.vendor_id }
      : await getUserRow(userId);
    const v = await requireRestaurant(u.vendor_id);
    return staffView(v, u);
  },

  async runStaffAction(
    userId: string,
    b: Record<string, any>,
    knownUser?: { id: string; vendor_id: string | null; display_name: string; role: UserRole }
  ): Promise<Record<string, unknown>> {
    const sb = getSupabaseAdmin();
    const u = knownUser
      ? { id: knownUser.id, display_name: knownUser.display_name, staff_role: knownUser.role, role: knownUser.role, vendor_id: knownUser.vendor_id }
      : await getUserRow(userId);
    const v = await requireRestaurant(u.vendor_id);
    if (!['Active', 'Trial'].includes(vendorStatus(v))) fail(403, 'Restaurant account is inactive.');
    const role = (u.staff_role || u.role) as UserRole;
    let data: any = v.data;
    let receiptId: string | null = null;
    const action = b.action;

    if (role === 'chef') {
      if (action !== 'kitchen-status') fail(403, 'Chef can only update kitchen ticket status.');
      const ticket = (data.kitchenTickets || []).find((t: any) => t.id === b.ticketId);
      if (!ticket) fail(404, 'Kitchen ticket not found.');
      const transitions: Record<string, string[]> = {
        New: ['Preparing', 'Ready', 'Delivered'],
        Preparing: ['Ready', 'Delivered'],
        Ready: ['Delivered'],
        Delivered: [],
      };
      if (!transitions[ticket.status]?.includes(b.status)) fail(409, 'Invalid kitchen status transition.');
      const table = data.tables.find((t: any) => t.id === ticket.tableId);
      const sent = { ...(table?.kitchenSent || {}) };
      if (ticket.status === 'New' && table?.cycleId === ticket.cycleId) {
        for (const line of ticket.items) sent[line.id] = (sent[line.id] || 0) + line.qty;
      }
      data = {
        ...data,
        tables: data.tables.map((t: any) => (t.id === ticket.tableId && t.cycleId === ticket.cycleId ? { ...t, kitchenSent: sent } : t)),
        kitchenTickets: data.kitchenTickets.map((t: any) =>
          t.id === ticket.id ? { ...t, status: b.status, updatedBy: u.display_name, updatedAt: new Date().toISOString() } : t
        ),
      };
    } else if (role === 'waiter') {
      if (!['item', 'prepare', 'payment'].includes(action)) fail(403, 'Waiter can only take table orders and record payment.');
      const table = (data.tables || []).find((t: any) => t.id === b.tableId);
      if (!table) fail(404, 'Table not found.');
      if (action === 'item') {
        if (tablePending(data, table.id)) fail(409, 'Finish the pending bill before adding orders.');
        const p = data.products.find((x: any) => x.id === b.productId);
        if (!p || !p.available) fail(400, 'Menu item unavailable.');
        if (![1, -1].includes(b.delta)) fail(400, 'Invalid quantity change.');
        const prior = table.items.find((i: any) => i.id === p.id);
        const qty = (prior?.qty || 0) + b.delta;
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
          audit: [{ date: new Date().toISOString(), action: `Staff table item ${b.delta > 0 ? 'added' : 'removed'}`, detail: `${table.name} · ${p.name} · ${u.display_name}` }, ...(data.audit || [])].slice(0, 100000),
        };
        data = syncKitchen(data, table.id, items, u.display_name);
      } else if (action === 'prepare') {
        if (tablePending(data, table.id)) return staffView(v, u);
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
        if (!order || order.id !== b.orderId) fail(409, 'Bill is no longer pending.');
        if (!['Cash', 'Card', 'UPI / QR'].includes(b.method) || b.confirmed !== true) {
          fail(400, 'Confirm payment received and choose a payment method.');
        }
        const phone = str(b.phone, 20);
        if (phone && !normalizePhone(phone, v.country || 'IN')) fail(400, 'Enter a valid customer phone.');
        const result = completePendingTableBill(data, {
          items: order.items,
          pendingOrderId: order.id,
          customer: str(b.customer, 100),
          phone,
          discountMode: 'flat',
          discount: order.discount / 100,
          taxEnabled: order.rate > 0,
          taxRate: order.rate,
          taxMode: order.taxMode,
          method: b.method,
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
    } else {
      fail(403, 'Staff role required.');
    }

    const checked = validateWorkspace(data, v);
    const { data: updated, error } = await sb
      .from('vendors')
      .update({ data: checked, revision: v.revision + 1 })
      .eq('id', v.id)
      .eq('revision', v.revision)
      .select('*')
      .maybeSingle();
    if (error) fail(500, 'Could not save staff action.');
    if (!updated) fail(409, 'Order updated elsewhere. Refresh and try again.');
    const fresh = vendorFromRow(updated);
    return {
      ...staffView(fresh, u),
      ...(receiptId ? { receipt: fresh.data.orders.find((o) => o.id === receiptId) } : {}),
    };
  },

  async getRegistry(): Promise<RegistryPayload> {
    const [platform, vendors, seatCounts] = await Promise.all([
      getPlatform(),
      getAllVendors(),
      getSeatCounts(),
    ]);
    return {
      categoryPlans: platform.categoryPlans,
      revision: platform.revision,
      vendors: vendors.map((v) => ({
        ...v,
        staffCount: seatCounts.get(v.id)?.staffCount || 0,
        chefCount: seatCounts.get(v.id)?.chefCount || 0,
      })),
    };
  },

  async saveRegistry(payload: { revision: number; categoryPlans: CategoryPlan[]; vendors: VendorRecord[] }): Promise<RegistryPayload> {
    const sb = getSupabaseAdmin();
    const cur = await getPlatform(true);
    if (payload.revision !== cur.revision) fail(409, 'Admin records changed. Reload first.');

    const plans = plansInput(payload.categoryPlans || []);
    const list = payload.vendors;
    if (!Array.isArray(list) || list.length > 10000 || new Set(list.map((v: any) => v.id)).size !== list.length) {
      fail(400, 'Invalid vendor list');
    }

    const existingVendors = new Map((await getAllVendors()).map((v) => [v.id, v]));
    const prepared = new Map<string, { login: string; passwordHash: string; displayName: string }>();
    const seenLogins = new Set<string>();

    for (const v of list) {
      if (!validId(v.id)) fail(400, 'Invalid vendor id');
      if (!existingVendors.has(v.id) && v.newOwnerMobile) {
        const login = loginName(v.newOwnerMobile, 'vendor', v.phoneCountry || v.country || 'IN');
        if (!login || !strongPassword(v.newOwnerPassword)) {
          fail(400, 'New vendor login needs a valid international mobile and password of at least 10 characters.');
        }
        if (seenLogins.has(login)) fail(409, 'This mobile is already registered.');
        const { data: existingUser } = await sb.from('users').select('id').eq('login', login).maybeSingle();
        if (existingUser) fail(409, 'This mobile is already registered.');
        seenLogins.add(login);
        prepared.set(v.id, {
          login,
          passwordHash: await hashPassword(v.newOwnerPassword!),
          displayName: str(v.newOwnerName, 100) || str(v.name, 100),
        });
      }
    }

    const { data: updatedPlatform, error: pErr } = await sb
      .from('platform')
      .update({
        plans,
        revision: cur.revision + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
      .eq('revision', cur.revision)
      .select('revision')
      .maybeSingle();
    if (pErr) fail(500, 'Could not save category plans.');
    if (!updatedPlatform) fail(409, 'Admin records changed. Reload first.');
    invalidatePlatformCache();

    const vendorUpdates: Promise<void>[] = [];
    const resultVendors: VendorRecord[] = [];

    for (const newV of list) {
      let old = existingVendors.get(newV.id);
      if (!old) {
        const country = countryInput(newV.country);
        const plan = publicCategoriesFromPlans(plans, country).find((c) => c.name === newV.type && c.enabled);
        if (!plan || !str(newV.name, 100)) fail(400, 'Choose a valid business category and name.');
        const days = Math.max(0, Math.min(365, Math.ceil((Number(newV.trialEnd) - Date.now()) / 86_400_000)));
        old = await createVendorInDb({
          id: newV.id,
          name: str(newV.name, 100),
          type: plan.name,
          days: country === 'IN' && Number.isFinite(days) ? days : plan.trialDays,
          country,
        });
        if (country !== 'IN') newV.trialEnd = old.trialEnd;
        const creds = prepared.get(newV.id);
        if (creds) {
          const { error: uErr } = await sb.from('users').insert({
            id: randomUUID(),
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
          if (uErr) fail(uErr.code === '23505' ? 409 : 500, uErr.code === '23505' ? 'This mobile is already registered.' : 'Could not create vendor owner login.');
        }
      }

      const meta = metaInput(newV, old);
      let data = old.data;
      const requested = new Map((newV.data?.supportTickets || []).map((t: any) => [t.id, t]));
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
      if (JSON.stringify(tickets) !== JSON.stringify(old.data.supportTickets || [])) {
        data = { ...data, supportTickets: tickets };
      }
      const oldMeta = {
        country: old.country,
        referralAffiliateId: old.referralAffiliateId || null,
        referralCode: old.referralCode || null,
        trialEnd: old.trialEnd,
        archived: old.archived,
        accountStatus: old.accountStatus,
        monthlyAdmin: old.monthlyAdmin,
      };
      if (JSON.stringify(meta) !== JSON.stringify(oldMeta) || data !== old.data) {
        const targetId = old.id;
        const nextRevision = old.revision + 1;
        vendorUpdates.push(
          Promise.resolve(
            sb
              .from('vendors')
              .update({ meta, data, revision: nextRevision })
              .eq('id', targetId)
          ).then(({ error: vErr }) => {
            if (vErr) fail(500, 'Could not update vendor records.');
          })
        );
        resultVendors.push({
          ...old,
          country: meta.country,
          referralAffiliateId: meta.referralAffiliateId,
          referralCode: meta.referralCode,
          trialEnd: meta.trialEnd,
          archived: meta.archived,
          accountStatus: meta.accountStatus,
          monthlyAdmin: meta.monthlyAdmin,
          data,
          revision: nextRevision,
        });
      } else {
        resultVendors.push(old);
      }
    }

    const [, seatCounts] = await Promise.all([
      Promise.all(vendorUpdates),
      getSeatCounts(),
    ]);

    return {
      categoryPlans: plans,
      revision: cur.revision + 1,
      vendors: resultVendors.map((v) => ({
        ...v,
        staffCount: seatCounts.get(v.id)?.staffCount || 0,
        chefCount: seatCounts.get(v.id)?.chefCount || 0,
      })),
    };
  },

  async getAffiliates(): Promise<{ affiliates: AffiliateSummary[] }> {
    const sb = getSupabaseAdmin();
    const [vendors, affRes, payRes] = await Promise.all([
      getVendorSummaries(),
      sb.from('affiliates').select('*').order('created_at', { ascending: false }),
      sb.from('affiliate_payouts').select('*').order('month', { ascending: true }),
    ]);
    if (affRes.error || payRes.error) fail(500, 'Could not load affiliate records.');
    const payouts = payRes.data || [];
    return {
      affiliates: (affRes.data || []).map((a) =>
        calculateAffiliate(a, vendors, payouts.filter((p) => p.affiliate_id === a.id))
      ),
    };
  },

  async markAffiliatePaid(
    adminId: string,
    payload: { affiliateId: string; vendorId: string; month: string; reference: string }
  ): Promise<AffiliateSummary> {
    const sb = getSupabaseAdmin();
    const { affiliateId, vendorId, month, reference } = payload;
    if (!validId(affiliateId) || !validId(vendorId) || !MONTH_PATTERN.test(String(month)) || !validId(adminId)) {
      fail(400, 'Invalid commission reference.');
    }
    const ref = str(reference, 200);
    if (!ref) fail(400, 'Enter the actual payout reference; no payment will be sent.');

    const { data: existing } = await sb
      .from('affiliate_payouts')
      .select('month')
      .eq('vendor_id', vendorId)
      .eq('month', month)
      .maybeSingle();
    if (existing) fail(409, 'Commission already marked paid.');

    const summary = await supabaseRepository.getAffiliateDashboard(affiliateId);
    const commission = summary.commissions.find(
      (c) => c.vendorId === vendorId && c.month === month && c.status === 'Earned'
    );
    if (!commission) fail(409, 'No unpaid earned commission for this subscription month.');

    const { error } = await sb.from('affiliate_payouts').insert({
      affiliate_id: affiliateId,
      vendor_id: vendorId,
      month,
      fee: commission.fee,
      currency: commission.currency,
      commission: commission.commission,
      reference: ref,
      paid_at: new Date().toISOString(),
      admin_id: adminId,
    });
    if (error) {
      if (error.code === '23505') fail(409, 'Commission already marked paid.');
      fail(500, 'Could not record payout.');
    }
    return supabaseRepository.getAffiliateDashboard(affiliateId);
  },

  async registerAffiliate(payload: { name: string; email: string; password: string }): Promise<{ affiliateId: string; summary: AffiliateSummary }> {
    const sb = getSupabaseAdmin();
    const name = str(payload.name, 100);
    const email = str(payload.email, 160).toLowerCase();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fail(400, 'Enter a name and valid email.');
    }
    if (!strongPassword(payload.password)) fail(400, 'Use a password between 10 and 128 characters.');
    const id = randomUUID();
    const referralCode = `PB-${randomBytes(12).toString('hex').toUpperCase()}`;
    const { error } = await sb.from('affiliates').insert({
      id,
      name,
      email,
      password_hash: await hashPassword(payload.password),
      referral_code: referralCode,
      created_at: new Date().toISOString(),
    });
    if (error) {
      if (error.code === '23505') fail(409, 'An affiliate account already exists. Sign in instead.');
      fail(500, 'Could not register affiliate.');
    }
    const summary = await supabaseRepository.getAffiliateDashboard(id);
    return { affiliateId: id, summary };
  },

  async loginAffiliate(payload: { email: string; password: string }): Promise<{ affiliateId: string; summary: AffiliateSummary } | null> {
    const sb = getSupabaseAdmin();
    const email = str(payload.email, 160).toLowerCase();
    const { data: row } = email
      ? await sb.from('affiliates').select('*').eq('email', email).maybeSingle()
      : { data: null };
    const valid = await verifyPassword(payload.password, row?.password_hash || (await getDummyHash()));
    if (!row || !valid) return null;
    const summary = await supabaseRepository.getAffiliateDashboard(row.id);
    return { affiliateId: row.id, summary };
  },

  async getAffiliateDashboard(affiliateId: string): Promise<AffiliateSummary> {
    const sb = getSupabaseAdmin();
    const [affRes, vendors, payRes] = await Promise.all([
      sb.from('affiliates').select('*').eq('id', affiliateId).maybeSingle(),
      getVendorSummaries(affiliateId),
      sb.from('affiliate_payouts').select('*').eq('affiliate_id', affiliateId).order('month', { ascending: true }),
    ]);
    if (affRes.error || !affRes.data) fail(404, 'Affiliate account not found.');
    if (payRes.error) fail(500, 'Could not load affiliate payouts.');
    return calculateAffiliate(affRes.data, vendors, payRes.data || []);
  },
};
