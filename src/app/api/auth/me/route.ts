import { handleRouteError, jsonOk } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, undefined, false);
    return jsonOk({
      id: user.id,
      role: user.role,
      name: user.display_name,
      login: user.login,
      mustChange: user.must_change,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
