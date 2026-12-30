import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, 'vendor');
    return jsonOk(await getServerRepository().getVendorWorkspace(user.id));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireSessionUser(req, 'vendor');
    const body = await readJsonObject(req);
    return jsonOk(await getServerRepository().saveVendorWorkspace(user.id, body.revision, body.data));
  } catch (error) {
    return handleRouteError(error);
  }
}
