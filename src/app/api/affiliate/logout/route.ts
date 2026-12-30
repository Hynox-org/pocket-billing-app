import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { clearAffiliateSession } from '@/lib/server/auth';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await readJsonObject(req, 2000).catch(() => ({}));
    const res = jsonOk({ ok: true });
    await clearAffiliateSession(req, res);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
