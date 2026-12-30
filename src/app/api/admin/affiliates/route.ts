import { handleRouteError, jsonOk } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    await requireSessionUser(req, 'admin');
    return jsonOk(await getServerRepository().getAffiliates());
  } catch (error) {
    return handleRouteError(error);
  }
}
