import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    await requireSessionUser(req, 'admin');
    return jsonOk(await getServerRepository().getRegistry());
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(req: Request) {
  try {
    assertSameOrigin(req);
    await requireSessionUser(req, 'admin');
    const body = await readJsonObject(req);
    return jsonOk(await getServerRepository().saveRegistry(body as any));
  } catch (error) {
    return handleRouteError(error);
  }
}
