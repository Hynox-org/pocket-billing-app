import { assertSameOrigin, fail, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { issueUserSession } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 12000);
    const result = await getServerRepository().authenticateUser(body as any);
    if (!result) fail(401, 'Incorrect login or password.');
    const res = jsonOk({ redirect: result.redirect });
    await issueUserSession(res, result.userId);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
