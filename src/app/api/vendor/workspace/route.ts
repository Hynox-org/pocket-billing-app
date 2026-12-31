import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, 'vendor');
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
    return jsonOk(await getServerRepository().getVendorWorkspace(user.id, user.vendor_id));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireSessionUser(req, 'vendor');
    const body = await readJsonObject(req);
    return jsonOk(
      await getServerRepository().saveVendorWorkspace(user.id, body.revision, body.data, {
        vendor_id: user.vendor_id,
        display_name: user.display_name,
      })
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
