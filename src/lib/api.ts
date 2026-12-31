'use client';

import { dispatchLocalApi } from '@/lib/storage/localStore';

export const STORAGE_MODE: 'local' | 'api' =
  process.env.NEXT_PUBLIC_STORAGE_MODE === 'api' ? 'api' : 'local';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
}

/**
 * Unified API client used across all pages and components.
 * - Default (`NEXT_PUBLIC_STORAGE_MODE=local`): routes through `localStore.ts`
 *   backed by browser `localStorage` (works zero-config on Vercel & localhost).
 * - Future (`NEXT_PUBLIC_STORAGE_MODE=api`): calls the real Next.js App Router
 *   endpoints (`/api/**`) backed by your cloud database (e.g. Supabase).
 */
export async function api<T = any>(path: string, { method = 'GET', body }: ApiRequestOptions = {}): Promise<T> {
  if (STORAGE_MODE === 'local') {
    try {
      return (await dispatchLocalApi(path, method, body)) as T;
    } catch (error: any) {
      throw new ApiError(error?.message || 'Request failed. Please try again.', error?.status || 500);
    }
  }

  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let result: any = {};
  try {
    result = await response.json();
  } catch {
    result = {};
  }
  if (!response.ok) {
    throw new ApiError(result.error || 'Request failed. Please try again.', response.status);
  }
  return result as T;
}
