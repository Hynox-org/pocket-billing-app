import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { resolveAppOrigin, sendVerificationEmail } from '@/lib/server/brevo';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  let createdId: string | null = null;
  try {
    assertSameOrigin(req);
    const user = await requireSessionUser(req, 'vendor', false, false);
    const body = await readJsonObject(req, 4000).catch(() => ({} as Record<string, any>));
    const repo = getServerRepository();
    const newEmail = typeof body.email === 'string' && body.email.trim() ? body.email : undefined;
    const result = await repo.createActivationEmailToken(user.id, newEmail);

    if (result.alreadyVerified || !result.token || !result.id) {
      return jsonOk({ ok: true, status: 'verified', email: result.email, redirect: '/app?tour=1' });
    }

    createdId = result.id;
    const origin = resolveAppOrigin(req);
    const verifyUrl = `${origin}/verify-email?token=${encodeURIComponent(result.token)}`;
    await sendVerificationEmail({
      to: result.email,
      name: result.name || undefined,
      verifyUrl,
      expiresLabel: '24 hours',
    });
    createdId = null;

    return jsonOk({
      ok: true,
      status: 'pending',
      email: result.email,
      expiresAt: result.expiresAt,
    });
  } catch (error) {
    if (createdId) {
      await getServerRepository().deleteEmailVerification(createdId).catch(() => {});
    }
    return handleRouteError(error);
  }
}
