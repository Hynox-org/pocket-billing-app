import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { issueAffiliateSession } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 12000);
    const result = await getServerRepository().registerAffiliate(body as any);
    const res = jsonOk({ affiliate: result.summary.affiliate, redirect: '/affiliate/dashboard' }, 201);
    await issueAffiliateSession(res, result.affiliateId);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
