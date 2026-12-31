import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { NextResponse } from 'next/server';
import { normalizePhone } from '@/lib/shared/countryPhone';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import { fail } from '@/lib/server/http';
import { devWarn } from '@/lib/server/logger';
import type { UserRole } from '@/lib/shared/types';

const scrypt = promisify(scryptCb);

export const SESSION_COOKIE = 'pb_session';
export const AFFILIATE_COOKIE = 'pb_affiliate_session';
export const SESSION_TTL_MS = 7 * 86_400_000;
export const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60_000;
export const PASSWORD_RESET_TTL_MS = 30 * 60_000;
export const STAFF_ROLES: readonly string[] = ['waiter', 'chef'];

export function loginName(value: unknown, role: 'vendor' | 'admin' | 'staff' = 'vendor', country = 'IN'): string {
  const v = String(value || '').trim();
  if (role === 'staff') {
    return /^PB-[A-F0-9]{14}$/i.test(v) ? v.toUpperCase() : '';
  }
  if (role === 'admin') {
    const email = v.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160 ? email : '';
  }
  return normalizePhone(v, country);
}

export function strongPassword(password: unknown, role = 'vendor'): password is string {
  return typeof password === 'string' && password.length >= (role === 'admin' ? 12 : 10) && password.length <= 128;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password: unknown, encoded: string): Promise<boolean> {
  try {
    const [scheme, salt, hex] = encoded.split(':');
    if (scheme !== 'scrypt' || typeof password !== 'string' || password.length > 128 || !salt || !hex) {
      return false;
    }
    const key = (await scrypt(password, salt, 64)) as Buffer;
    const expected = Buffer.from(hex, 'hex');
    return expected.length === key.length && timingSafeEqual(expected, key);
  } catch {
    return false;
  }
}

let cachedDummyHash: Promise<string> | null = null;
export function getDummyHash(): Promise<string> {
  if (!cachedDummyHash) cachedDummyHash = hashPassword(randomBytes(24).toString('hex'));
  return cachedDummyHash;
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function readCookie(req: Request, name: string): string {
  const header = req.headers.get('cookie') || '';
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = header.match(new RegExp(`(?:^|;\\s*)${escaped}=([A-Za-z0-9_-]{30,100})(?:;|$)`));
  return match?.[1] || '';
}

function cookieOptions(maxAgeSeconds: number) {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAgeSeconds,
  };
}

export async function issueUserSession(res: NextResponse, userId: string): Promise<void> {
  const sb = getSupabaseAdmin();
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  if (Math.random() < 0.05) {
    await sb.from('sessions').delete().lt('expires_at', now);
  }
  const { error } = await sb.from('sessions').insert({
    token_hash: hashToken(token),
    user_id: userId,
    expires_at: now + SESSION_TTL_MS,
  });
  if (error) fail(500, 'Could not create session.');
  res.cookies.set(SESSION_COOKIE, token, cookieOptions(Math.floor(SESSION_TTL_MS / 1000)));
}

const SESSION_CACHE_TTL_MS = 15_000;
const sessionCache = new Map<string, { expiresAt: number; sessionExpiresAt: number; user: SessionUser }>();
const affiliateSessionCache = new Map<string, { expiresAt: number; sessionExpiresAt: number; affiliateId: string }>();

export function invalidateUserSessionsCache(userId: string): void {
  for (const [key, entry] of sessionCache.entries()) {
    if (entry.user.id === userId) sessionCache.delete(key);
  }
}

export async function clearUserSession(req: Request, res: NextResponse): Promise<void> {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) {
    const tokenHash = hashToken(token);
    sessionCache.delete(tokenHash);
    try {
      await getSupabaseAdmin().from('sessions').delete().eq('token_hash', tokenHash);
    } catch {
      // Ignore deletion errors on logout
    }
  }
  res.cookies.set(SESSION_COOKIE, '', cookieOptions(0));
}

export async function issueAffiliateSession(res: NextResponse, affiliateId: string): Promise<void> {
  const sb = getSupabaseAdmin();
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  if (Math.random() < 0.05) {
    await sb.from('affiliate_sessions').delete().lt('expires_at', now);
  }
  const { error } = await sb.from('affiliate_sessions').insert({
    token_hash: hashToken(token),
    affiliate_id: affiliateId,
    expires_at: now + SESSION_TTL_MS,
  });
  if (error) fail(500, 'Could not create affiliate session.');
  res.cookies.set(AFFILIATE_COOKIE, token, cookieOptions(Math.floor(SESSION_TTL_MS / 1000)));
}

export async function clearAffiliateSession(req: Request, res: NextResponse): Promise<void> {
  const token = readCookie(req, AFFILIATE_COOKIE);
  if (token) {
    const tokenHash = hashToken(token);
    affiliateSessionCache.delete(tokenHash);
    try {
      await getSupabaseAdmin().from('affiliate_sessions').delete().eq('token_hash', tokenHash);
    } catch {
      // Ignore deletion errors on logout
    }
  }
  res.cookies.set(AFFILIATE_COOKIE, '', cookieOptions(0));
}

export interface SessionUser {
  id: string;
  login: string;
  display_name: string;
  email: string | null;
  email_verified: boolean;
  role: UserRole;
  vendor_id: string | null;
  must_change: boolean;
}

export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const cached = sessionCache.get(tokenHash);
  if (cached && cached.expiresAt > now && cached.sessionExpiresAt > now) {
    return cached.user;
  }
  const sb = getSupabaseAdmin();
  const { data: session, error } = await sb
    .from('sessions')
    .select('expires_at, user:users!inner(id, login, display_name, email, email_verified_at, role, staff_role, staff_active, vendor_id, must_change)')
    .eq('token_hash', tokenHash)
    .gt('expires_at', now)
    .eq('user.staff_active', true)
    .maybeSingle();

  let user: any = null;
  let sessionExpiresAt = 0;

  if (!error && session) {
    user = Array.isArray((session as any).user) ? (session as any).user[0] : (session as any).user;
    sessionExpiresAt = Number(session.expires_at);
  } else if (error) {
    // Fallback if PostgREST relation cache isn't ready
    const { data: s } = await sb
      .from('sessions')
      .select('user_id, expires_at')
      .eq('token_hash', tokenHash)
      .gt('expires_at', now)
      .maybeSingle();
    if (!s) return null;
    sessionExpiresAt = Number(s.expires_at);
    const { data: u } = await sb
      .from('users')
      .select('id, login, display_name, email, email_verified_at, role, staff_role, staff_active, vendor_id, must_change')
      .eq('id', s.user_id)
      .eq('staff_active', true)
      .maybeSingle();
    user = u;
  }

  if (!user) {
    sessionCache.delete(tokenHash);
    return null;
  }

  const sessionUser: SessionUser = {
    id: user.id,
    login: user.login,
    display_name: user.display_name,
    email: user.email,
    email_verified: Boolean(user.email_verified_at),
    role: (user.staff_role || user.role) as UserRole,
    vendor_id: user.vendor_id,
    must_change: Boolean(user.must_change),
  };

  if (sessionCache.size > 500) sessionCache.clear();
  sessionCache.set(tokenHash, {
    expiresAt: now + SESSION_CACHE_TTL_MS,
    sessionExpiresAt,
    user: sessionUser,
  });

  return sessionUser;
}

export async function requireSessionUser(
  req: Request,
  role?: 'vendor' | 'admin' | 'staff',
  checkMustChange = true,
  checkEmailVerified = true
): Promise<SessionUser> {
  const path = new URL(req.url).pathname;
  const user = await getSessionUser(req);
  if (!user) {
    devWarn('AUTH', `401 Unauthenticated access to ${req.method} ${path}`);
    fail(401, 'Sign in required.');
  }
  if (role === 'staff') {
    if (!STAFF_ROLES.includes(user.role)) {
      devWarn('AUTH', `403 Non-staff (${user.role}) blocked from ${path}`);
      fail(403, 'Staff login required.');
    }
  } else if (role && user.role !== role) {
    devWarn('AUTH', `403 Role mismatch (has ${user.role}, needs ${role}) on ${path}`);
    fail(403, 'You do not have access to this portal.');
  }
  if (checkMustChange && user.must_change) {
    devWarn('AUTH', `403 Password change required for user ${user.id} on ${path}`);
    fail(403, 'Change your temporary password before accessing the workspace.');
  }
  if (checkEmailVerified && user.role === 'vendor' && user.email && !user.email_verified) {
    devWarn('AUTH', `403 Email not verified for user ${user.id} (${user.email}) on ${path}`);
    fail(403, 'EMAIL_NOT_VERIFIED');
  }
  return user;
}

export async function getSessionAffiliateId(req: Request): Promise<string | null> {
  const token = readCookie(req, AFFILIATE_COOKIE);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const cached = affiliateSessionCache.get(tokenHash);
  if (cached && cached.expiresAt > now && cached.sessionExpiresAt > now) {
    return cached.affiliateId;
  }
  const sb = getSupabaseAdmin();
  const { data: session } = await sb
    .from('affiliate_sessions')
    .select('affiliate_id, expires_at')
    .eq('token_hash', tokenHash)
    .gt('expires_at', now)
    .maybeSingle();
  if (!session?.affiliate_id) {
    affiliateSessionCache.delete(tokenHash);
    return null;
  }
  if (affiliateSessionCache.size > 500) affiliateSessionCache.clear();
  affiliateSessionCache.set(tokenHash, {
    expiresAt: now + SESSION_CACHE_TTL_MS,
    sessionExpiresAt: Number(session.expires_at),
    affiliateId: session.affiliate_id,
  });
  return session.affiliate_id;
}

export async function requireSessionAffiliateId(req: Request): Promise<string> {
  const id = await getSessionAffiliateId(req);
  if (!id) fail(401, 'Affiliate sign-in required.');
  return id;
}
