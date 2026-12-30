import { randomBytes, randomUUID, scrypt as scryptCb } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { createClient } from '@supabase/supabase-js';

const scrypt = promisify(scryptCb);

function loadEnvFile(filename) {
  const path = resolve(process.cwd(), filename);
  if (!existsSync(path)) return;
  for (const rawLine of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = String(process.env.ADMIN_PASSWORD || '');

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY in .env.local or environment.');
  process.exit(1);
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160 || password.length < 12 || password.length > 128) {
  console.error('Set ADMIN_EMAIL (valid email) and ADMIN_PASSWORD (12–128 characters), then run: npm run create-admin');
  process.exit(1);
}

const sb = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const { data: existingAdmin, error: checkErr } = await sb
  .from('users')
  .select('id, login')
  .eq('role', 'admin')
  .is('staff_role', null)
  .limit(1);

if (checkErr) {
  console.error('Failed to query users table. Did you run supabase/schema.sql in Supabase SQL Editor?', checkErr.message);
  process.exit(1);
}

if (existingAdmin && existingAdmin.length > 0) {
  console.error(`An admin is already configured (${existingAdmin[0].login}). No change made.`);
  process.exit(1);
}

const salt = randomBytes(16).toString('hex');
const derived = await scrypt(password, salt, 64);
const passwordHash = `scrypt:${salt}:${derived.toString('hex')}`;

const { error: insertErr } = await sb.from('users').insert({
  id: randomUUID(),
  login: email,
  display_name: 'HYNOX Admin',
  email,
  role: 'admin',
  vendor_id: null,
  password_hash: passwordHash,
  must_change: false,
  staff_role: null,
  staff_active: true,
  created_at: new Date().toISOString(),
});

if (insertErr) {
  console.error('Could not create admin:', insertErr.message);
  process.exit(1);
}

console.log(`Super Admin created (${email}). Sign in at /admin/login. Do not share credentials.`);
