import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { getSessionUser } from '@/lib/server/auth';
import { resolveAppOrigin, sendPasswordResetEmail } from '@/lib/server/brevo';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  let createdId: string | null = null;
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 6000);
    const sessionUser = await getSessionUser(req);
    const repo = getServerRepository();

    const useAuthenticatedUser = Boolean(sessionUser && !body.identifier);
    const reset = await repo.createPasswordResetToken(
      useAuthenticatedUser
        ? { userId: sessionUser!.id }
        : {
            identifier: typeof body.identifier === 'string' ? body.identifier : '',
            phoneCountry: typeof body.phone_country === 'string' ? body.phone_country : 'IN',
          }
    );

    if (reset) {
      createdId = reset.id;
      const origin = resolveAppOrigin(req);
      const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(reset.token)}`;
      await sendPasswordResetEmail({
        to: reset.email,
        name: reset.name || undefined,
        resetUrl,
        expiresMinutes: 30,
      });
      createdId = null;

      if (useAuthenticatedUser) {
        return jsonOk({
          ok: true,
          email: reset.email,
          expiresAt: reset.expiresAt,
          message: `Password reset link sent to ${reset.email}. It expires in 30 minutes.`,
        });
      }
    }

    return jsonOk({
      ok: true,
      message: 'If a matching account with an email exists, a password reset link has been sent.',
    });
  } catch (error) {
    if (createdId) {
      await getServerRepository().deletePasswordResetToken(createdId).catch(() => {});
    }
    return handleRouteError(error);
  }
}
