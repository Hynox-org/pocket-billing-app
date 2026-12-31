import { fail } from '@/lib/server/http';
import { devError, devLog } from '@/lib/server/logger';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function isBrevoConfigured(): boolean {
  return Boolean(
    (process.env.BREVO_API_KEY || '').trim() &&
      (process.env.BREVO_SENDER_EMAIL || '').trim()
  );
}

export function resolveAppOrigin(req: Request): string {
  const configured = (process.env.APP_ORIGIN || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\/[^/\s]+$/i.test(configured)) {
    return configured;
  }
  const urlOrigin = new URL(req.url).origin;
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const host = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (proto && host && /^https?$/i.test(proto) && /^[A-Za-z0-9.-]+(?::\d{1,5})?$/.test(host)) {
    return `${proto}://${host}`;
  }
  return urlOrigin;
}

interface BrevoEmailOptions {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendBrevoEmail({ to, toName, subject, html, text }: BrevoEmailOptions): Promise<void> {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  const senderEmail = (process.env.BREVO_SENDER_EMAIL || '').trim();
  const senderName = (process.env.BREVO_SENDER_NAME || 'Pocket Billing AI').trim();

  if (!apiKey || !senderEmail) {
    fail(503, 'Email service is not configured. Set BREVO_API_KEY and BREVO_SENDER_EMAIL in server environment variables.');
  }

  devLog('BREVO', `Sending email`, { to, from: senderEmail, subject });

  let response: Response;
  const started = Date.now();
  try {
    response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to, ...(toName ? { name: toName } : {}) }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });
  } catch (err) {
    devError('BREVO', `Network error (${Date.now() - started}ms)`, err);
    fail(502, 'Could not reach email service. Please try again in a moment.');
  }

  const ms = Date.now() - started;
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    devError('BREVO', `API error (${response.status}, ${ms}ms)`, detail.slice(0, 500));
    fail(502, 'Could not send email via Brevo. Check your sender email and API key.');
  }

  const resBody = await response.json().catch(() => ({}));
  devLog('BREVO', `Email sent (${response.status}, ${ms}ms)`, { to, messageId: (resBody as any)?.messageId });
}

function renderEmailShell({
  heading,
  greeting,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  footerNote,
}: {
  heading: string;
  greeting: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote: string;
}): string {
  const safeUrl = ctaUrl ? escapeHtml(ctaUrl) : '';
  const ctaBlock =
    ctaLabel && ctaUrl
      ? `<p style="margin:24px 0;">
          <a href="${safeUrl}" style="display:inline-block;background:#087f5b;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:10px;">
            ${escapeHtml(ctaLabel)}
          </a>
        </p>
        <p style="margin:0 0 16px;font-size:12px;color:#5a6962;word-break:break-all;">
          If the button does not work, copy and paste this link into your browser:<br/>
          <a href="${safeUrl}" style="color:#087f5b;">${safeUrl}</a>
        </p>`
      : '';

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f4faf7;font-family:Arial,Helvetica,sans-serif;color:#141b18;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #dce7e1;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="padding:22px 26px;background:#087f5b;color:#ffffff;">
                <strong style="font-size:18px;letter-spacing:-0.2px;">Pocket Billing AI</strong>
                <div style="font-size:11px;opacity:0.88;margin-top:2px;">BY HYNOX</div>
              </td>
            </tr>
            <tr>
              <td style="padding:26px;">
                <h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;color:#141b18;">${escapeHtml(heading)}</h1>
                <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#2b3530;">${escapeHtml(greeting)}</p>
                <div style="font-size:14px;line-height:1.6;color:#2b3530;">${bodyHtml}</div>
                ${ctaBlock}
                <hr style="border:none;border-top:1px solid #e6efea;margin:22px 0 14px;" />
                <p style="margin:0;font-size:12px;line-height:1.5;color:#6a7971;">${escapeHtml(footerNote)}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendVerificationEmail({
  to,
  name,
  verifyUrl,
  expiresLabel = '24 hours',
}: {
  to: string;
  name?: string;
  verifyUrl: string;
  expiresLabel?: string;
}): Promise<void> {
  const greeting = name ? `Hi ${name},` : 'Hi there,';
  const html = renderEmailShell({
    heading: 'Verify your email to activate your account',
    greeting,
    bodyHtml: `<p style="margin:0;">Click the button below to verify your email address and activate your Pocket Billing AI workspace. This link expires in <strong>${escapeHtml(expiresLabel)}</strong>.</p>`,
    ctaLabel: 'Verify & activate account',
    ctaUrl: verifyUrl,
    footerNote: 'Once verified, your signup device will open your workspace automatically. If you did not create an account, you can safely ignore this email.',
  });
  const text = `${greeting}\n\nVerify your email address to activate your Pocket Billing AI account (expires in ${expiresLabel}):\n${verifyUrl}\n\nIf you did not create an account, ignore this email.`;
  await sendBrevoEmail({
    to,
    toName: name,
    subject: 'Verify your email — Pocket Billing AI',
    html,
    text,
  });
}

export async function sendWelcomeEmail({
  to,
  name,
  businessName,
  loginUrl,
}: {
  to: string;
  name: string;
  businessName: string;
  loginUrl: string;
}): Promise<void> {
  const html = renderEmailShell({
    heading: 'Your vendor account is ready',
    greeting: `Hi ${name},`,
    bodyHtml: `<p style="margin:0;">Your Pocket Billing AI workspace for <strong>${escapeHtml(businessName)}</strong> has been created and your email address is verified. You can sign in anytime using your registered email or mobile number and password.</p>`,
    ctaLabel: 'Open sign in',
    ctaUrl: loginUrl,
    footerNote: 'You can manage your password and request reset links anytime from Settings → Password & security inside your workspace.',
  });
  const text = `Hi ${name},\n\nYour Pocket Billing AI workspace for ${businessName} has been created and your email is verified.\nSign in anytime at: ${loginUrl}`;
  await sendBrevoEmail({
    to,
    toName: name,
    subject: `Welcome to Pocket Billing AI — ${businessName}`,
    html,
    text,
  });
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
  expiresMinutes = 30,
}: {
  to: string;
  name?: string;
  resetUrl: string;
  expiresMinutes?: number;
}): Promise<void> {
  const greeting = name ? `Hi ${name},` : 'Hi there,';
  const html = renderEmailShell({
    heading: 'Reset your password',
    greeting,
    bodyHtml: `<p style="margin:0;">We received a request to reset your Pocket Billing AI account password. Click the button below to choose a new password. This single-use link expires in <strong>${expiresMinutes} minutes</strong>.</p>`,
    ctaLabel: 'Reset password',
    ctaUrl: resetUrl,
    footerNote: 'If you did not request a password reset, you can ignore this email—your password will remain unchanged.',
  });
  const text = `${greeting}\n\nReset your Pocket Billing AI password using this single-use link (expires in ${expiresMinutes} minutes):\n${resetUrl}\n\nIf you did not request this, ignore this email.`;
  await sendBrevoEmail({
    to,
    toName: name,
    subject: 'Reset your password — Pocket Billing AI',
    html,
    text,
  });
}

export async function sendPasswordChangedEmail({
  to,
  name,
  loginUrl,
}: {
  to: string;
  name?: string;
  loginUrl: string;
}): Promise<void> {
  const greeting = name ? `Hi ${name},` : 'Hi there,';
  const html = renderEmailShell({
    heading: 'Your password was updated',
    greeting,
    bodyHtml: `<p style="margin:0;">Your Pocket Billing AI password has just been changed and any previous sessions were signed out for your security.</p>`,
    ctaLabel: 'Sign in now',
    ctaUrl: loginUrl,
    footerNote: 'If you did not make this change, contact HYNOX support immediately.',
  });
  const text = `${greeting}\n\nYour Pocket Billing AI password was just changed and previous sessions were signed out.\nSign in at: ${loginUrl}\n\nIf you did not make this change, contact HYNOX support immediately.`;
  await sendBrevoEmail({
    to,
    toName: name,
    subject: 'Password changed — Pocket Billing AI',
    html,
    text,
  });
}
