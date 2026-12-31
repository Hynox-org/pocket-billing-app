const isDevServer = () =>
  typeof window === 'undefined' && process.env.NODE_ENV !== 'production';

const REDACT_KEYS = new Set([
  'password',
  'current_password',
  'new_password',
  'password_hash',
  'newownerpassword',
  'token',
  'token_hash',
  'verifytoken',
  'sessionkey',
  'session_hash',
  'apikey',
  'api_key',
  'api-key',
  'authorization',
  'cookie',
  'secret',
  'upiqrimage',
]);

function timestamp(): string {
  const now = new Date();
  return now.toISOString().slice(11, 23);
}

export function sanitizeForLog(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[Truncated]';
  if (value === null || value === undefined || typeof value === 'boolean' || typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    return value.length > 240 ? `${value.slice(0, 240)}… (${value.length} chars)` : value;
  }
  if (Array.isArray(value)) {
    if (value.length > 12) {
      return [...value.slice(0, 6).map((v) => sanitizeForLog(v, depth + 1)), `… (${value.length} items)`];
    }
    return value.map((v) => sanitizeForLog(v, depth + 1));
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
    };
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    const entries = Object.entries(value as Record<string, unknown>);
    for (const [k, v] of entries.slice(0, 25)) {
      if (REDACT_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeForLog(v, depth + 1);
      }
    }
    if (entries.length > 25) {
      out['…'] = `(${entries.length - 25} more keys)`;
    }
    return out;
  }
  return String(value);
}

export function devLog(tag: string, message: string, meta?: unknown): void {
  if (!isDevServer()) return;
  if (meta !== undefined) {
    console.log(`[${timestamp()}] [${tag}] ${message}`, sanitizeForLog(meta));
  } else {
    console.log(`[${timestamp()}] [${tag}] ${message}`);
  }
}

export function devWarn(tag: string, message: string, meta?: unknown): void {
  if (!isDevServer()) return;
  if (meta !== undefined) {
    console.warn(`[${timestamp()}] [${tag} WARN] ${message}`, sanitizeForLog(meta));
  } else {
    console.warn(`[${timestamp()}] [${tag} WARN] ${message}`);
  }
}

export function devError(tag: string, message: string, error?: unknown): void {
  if (!isDevServer()) return;
  if (error !== undefined) {
    console.error(`[${timestamp()}] [${tag} ERROR] ${message}`, sanitizeForLog(error));
  } else {
    console.error(`[${timestamp()}] [${tag} ERROR] ${message}`);
  }
}
