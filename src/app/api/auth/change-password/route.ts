import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { issueUserSession, requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireSessionUser(req, undefined, false, false);
    const body = await readJsonObject(req, 10000);
    const result = await getServerRepository().changePassword(user.id, body.current_password, body.new_password);
    const res = jsonOk(result);
    await issueUserSession(res, user.id);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
