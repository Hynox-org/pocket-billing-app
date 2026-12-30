import { handleRouteError, jsonOk } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, 'staff');
    return jsonOk(await getServerRepository().getStaffWorkspace(user.id));
  } catch (error) {
    return handleRouteError(error);
  }
}
