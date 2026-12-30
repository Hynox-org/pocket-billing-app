import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { issueUserSession } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 20000);
    const result = await getServerRepository().registerVendor(body as any);
    const res = jsonOk({ redirect: result.redirect }, 201);
    await issueUserSession(res, result.userId);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
