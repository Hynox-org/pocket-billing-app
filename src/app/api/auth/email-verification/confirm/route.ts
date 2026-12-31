import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { resolveAppOrigin, sendWelcomeEmail } from '@/lib/server/brevo';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 4000);
    const result = await getServerRepository().confirmEmailVerification(body.token);

    if (result.shouldSendWelcome && result.email) {
      const origin = resolveAppOrigin(req);
      await sendWelcomeEmail({
        to: result.email,
        name: result.name,
        businessName: result.businessName,
        loginUrl: `${origin}/login`,
      }).catch((err) => {
        console.error('Could not send welcome email:', err instanceof Error ? err.message : 'Unknown');
      });
    }

    return jsonOk({ ok: result.ok, email: result.email });
  } catch (error) {
    return handleRouteError(error);
  }
}
