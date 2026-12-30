import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 20000);
    return jsonOk(await getServerRepository().createEnquiry(body as any), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
