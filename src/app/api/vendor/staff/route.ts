import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, 'vendor');
    return jsonOk({ staff: await getServerRepository().listVendorStaff(user.id) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireSessionUser(req, 'vendor');
    const body = await readJsonObject(req, 10000);
    const repo = getServerRepository();
    if (body.action === 'disable') {
      return jsonOk({ staff: await repo.disableVendorStaff(user.id, body.id) });
    }
    return jsonOk(await repo.createVendorStaff(user.id, body.name, body.role), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
