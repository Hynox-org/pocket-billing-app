import { fail, handleRouteError, jsonOk } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { resolveAppOrigin } from '@/lib/server/brevo';
import { signReceiptLink } from '@/lib/server/receiptLink';
import { getServerRepository } from '@/lib/server/repository';
import { normalizePhone } from '@/lib/shared/countryPhone';
import { receiptShareMessage } from '@/lib/shared/model';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, 'vendor');
    const orderId = (new URL(req.url).searchParams.get('orderId') || '').trim();
    if (!orderId) fail(400, 'Order ID is required.');

    const workspace = await getServerRepository().getVendorWorkspace(user.id);
    const vendor = workspace.vendor;
    const order = (vendor.data.orders || []).find((o) => o.id === orderId);
    if (!order) fail(404, 'Order not found.');

    const sig = signReceiptLink(vendor.id, order.id);
    const origin = resolveAppOrigin(req);
    const url = `${origin}/receipt/${encodeURIComponent(vendor.id)}/${encodeURIComponent(order.id)}?k=${encodeURIComponent(sig)}`;
    const baseMessage = receiptShareMessage(order, url);
    const digits = normalizePhone(order.phone, order.profile?.countryCode || vendor.country || 'IN');
    const whatsappUrl = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(baseMessage)}`
      : `https://wa.me/?text=${encodeURIComponent(baseMessage)}`;

    return jsonOk({
      url,
      whatsappUrl,
      hasPhone: Boolean(digits),
      message: baseMessage,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
