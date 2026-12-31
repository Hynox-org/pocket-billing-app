import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { resolveAppOrigin, sendPasswordChangedEmail } from '@/lib/server/brevo';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 6000);
    const result = await getServerRepository().confirmPasswordReset(body.token, body.new_password);

    if (result.email) {
      const origin = resolveAppOrigin(req);
      await sendPasswordChangedEmail({
        to: result.email,
        name: result.name || undefined,
        loginUrl: `${origin}${result.redirect}`,
      }).catch((err) => {
        console.error('Could not send password changed email:', err instanceof Error ? err.message : 'Unknown');
      });
    }

    return jsonOk({ ok: true, redirect: result.redirect });
  } catch (error) {
    return handleRouteError(error);
  }
}
