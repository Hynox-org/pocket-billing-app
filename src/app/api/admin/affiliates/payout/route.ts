import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const admin = await requireSessionUser(req, 'admin');
    const body = await readJsonObject(req, 10000);
    return jsonOk(await getServerRepository().markAffiliatePaid(admin.id, body as any));
  } catch (error) {
    return handleRouteError(error);
  }
}
