import { handleRouteError, jsonOk } from '@/lib/server/http';
import { requireSessionAffiliateId } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    const affiliateId = await requireSessionAffiliateId(req);
    return jsonOk(await getServerRepository().getAffiliateDashboard(affiliateId));
  } catch (error) {
    return handleRouteError(error);
  }
}
