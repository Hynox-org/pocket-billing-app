import { assertSameOrigin, handleRouteError, jsonOk, readJsonObject } from '@/lib/server/http';
import { issueUserSession } from '@/lib/server/auth';
import { resolveAppOrigin, sendVerificationEmail } from '@/lib/server/brevo';
import { getServerRepository } from '@/lib/server/repository';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJsonObject(req, 20000);
    const repo = getServerRepository();
    const result = await repo.registerVendor(body as any);

    let sendError = false;
    try {
      const origin = resolveAppOrigin(req);
      const verifyUrl = `${origin}/verify-email?token=${encodeURIComponent(result.verifyToken)}`;
      await sendVerificationEmail({
        to: result.email,
        name: result.name,
        verifyUrl,
        expiresLabel: '24 hours',
      });
    } catch (err) {
      sendError = true;
      await repo.deleteEmailVerification(result.verifyId).catch(() => {});
      console.error('Could not send activation email:', err instanceof Error ? err.message : 'Unknown');
    }

    const redirect = sendError ? '/verify-email-pending?sendError=1' : result.redirect;
    const res = jsonOk({ redirect, emailSent: !sendError }, 201);
    await issueUserSession(res, result.userId);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
