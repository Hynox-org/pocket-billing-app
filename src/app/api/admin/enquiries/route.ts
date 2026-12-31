import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { getServerRepository } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    await requireSessionUser(req, 'admin');
    return jsonOk({ enquiries: await getServerRepository().listEnquiries() });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    await requireSessionUser(req, 'admin');
    const body = await readJsonObject(req, 4000);
    const enquiry = await getServerRepository().updateEnquiryStatus(body.id, body.status);
    return jsonOk({ enquiry });
  } catch (error) {
    return handleRouteError(error);
  }
}
