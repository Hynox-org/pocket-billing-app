import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireSessionUser(req, 'staff');
    const body = await readJsonObject(req, 12000);
    return jsonOk(
      await getServerRepository().runStaffAction(user.id, body, {
        id: user.id,
        vendor_id: user.vendor_id,
        display_name: user.display_name,
        role: user.role,
      })
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
