import { handleRouteError, jsonOk } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, 'staff');
    const sinceParam = new URL(req.url).searchParams.get('since');
    if (sinceParam !== null && /^\d+$/.test(sinceParam) && user.vendor_id) {
      const since = Number(sinceParam);
      const { data: revRow } = await getSupabaseAdmin()
        .from('vendors')
        .select('revision')
        .eq('id', user.vendor_id)
        .maybeSingle();
      if (revRow && Number(revRow.revision) === since) {
        return jsonOk({ unchanged: true, revision: since });
      }
    }
    return jsonOk(
      await getServerRepository().getStaffWorkspace(user.id, {
        vendor_id: user.vendor_id,
        display_name: user.display_name,
        role: user.role,
      })
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
