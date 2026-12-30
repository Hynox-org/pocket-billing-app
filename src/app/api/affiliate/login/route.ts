import { assertSameOrigin, fail, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { issueAffiliateSession } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 12000);
    const result = await getServerRepository().loginAffiliate(body as any);
    if (!result) fail(401, 'Incorrect email or password.');
    const res = jsonOk({ affiliate: result.summary.affiliate, redirect: '/affiliate/dashboard' });
    await issueAffiliateSession(res, result.affiliateId);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
