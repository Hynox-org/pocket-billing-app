import { jsonOk } from '@/lib/server/http';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/server/supabaseAdmin';

export async function GET() {
  const storageMode = process.env.NEXT_PUBLIC_STORAGE_MODE === 'api' ? 'api' : 'local';
  const supabaseConfigured = isSupabaseConfigured();
  let databaseConnected = false;

  if (supabaseConfigured) {
    try {
      const { error } = await getSupabaseAdmin().from('platform').select('id').eq('id', 1).maybeSingle();
      databaseConnected = !error;
    } catch {
      databaseConnected = false;
    }
  }

  return jsonOk({
    ok: true,
    storageMode,
    supabaseConfigured,
    databaseConnected,
  });
}
