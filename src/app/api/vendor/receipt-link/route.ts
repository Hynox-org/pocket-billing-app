import { fail, handleRouteError } from '@/lib/server/http';
import { requireSessionUser } from '@/lib/server/auth';
import { resolveAppOrigin } from '@/lib/server/brevo';
import { signReceiptLink } from '@/lib/server/receiptLink';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import { normalizePhone } from '@/lib/shared/countryPhone';
import { receiptShareMessage } from '@/lib/shared/model';
import { jsonOk } from '@/lib/server/http';
import type { Order } from '@/lib/shared/types';

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req, undefined, true, true);
    if (!['vendor', 'waiter'].includes(user.role) || !user.vendor_id) {
      fail(403, 'Vendor or waiter access required.');
    }

    const orderId = (new URL(req.url).searchParams.get('orderId') || '').trim();
    if (!orderId) fail(400, 'Order ID is required.');

    const { data: row, error } = await getSupabaseAdmin()
      .from('vendors')
      .select('id, name, meta, data')
      .eq('id', user.vendor_id)
      .maybeSingle();

    if (error) fail(500, 'Could not load order.');
    if (!row) fail(404, 'Vendor not found.');

    const orders = ((row.data?.orders || []) as Order[]);
    const order = orders.find((o) => o.id === orderId);
    if (!order) fail(404, 'Order not found.');

    const country = String(row.meta?.country || order.profile?.countryCode || 'IN');
    const sig = signReceiptLink(row.id, order.id);
    const origin = resolveAppOrigin(req);
    const url = `${origin}/receipt/${encodeURIComponent(row.id)}/${encodeURIComponent(order.id)}?k=${encodeURIComponent(sig)}`;
    const baseMessage = receiptShareMessage(order, url);
    const digits = normalizePhone(order.phone, country);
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
