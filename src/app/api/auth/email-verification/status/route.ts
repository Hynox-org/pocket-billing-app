import { handleRouteError, jsonOk } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, undefined, false, false);
    return jsonOk({
      status: user.email_verified ? 'verified' : 'pending',
      email: user.email,
      redirect: user.must_change ? '/change-password' : '/app?tour=1',
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
