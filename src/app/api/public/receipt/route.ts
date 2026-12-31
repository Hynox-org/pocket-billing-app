import { fail, handleRouteError, jsonOk } from '@/lib/server/http';
import { buildPublicReceiptView, verifyReceiptSignature } from '@/lib/server/receiptLink';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import type { Order, VendorRecord } from '@/lib/shared/types';

export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const vendorId = (params.get('v') || '').trim();
    const orderId = (params.get('o') || '').trim();
    const sig = (params.get('k') || '').trim();

    if (!verifyReceiptSignature(vendorId, orderId, sig)) {
      fail(403, 'This receipt link is invalid or corrupted.');
    }

    const { data: row, error } = await getSupabaseAdmin()
      .from('vendors')
      .select('id, name, type, created_at, meta, data, revision')
      .eq('id', vendorId)
      .maybeSingle();

    if (error) fail(500, 'Could not load receipt.');
    if (!row) fail(404, 'Receipt not found.');

    const vendor = {
      id: row.id,
      name: row.name,
      type: row.type,
      createdAt: row.created_at,
      ...(row.meta || {}),
      data: row.data || {},
      revision: Number(row.revision ?? 0),
    } as VendorRecord;

    const order = ((vendor.data?.orders || []) as Order[]).find((o) => o.id === orderId);
    if (!order) fail(404, 'Receipt not found.');

    return jsonOk({ receipt: buildPublicReceiptView(vendor, order) });
  } catch (error) {
    return handleRouteError(error);
  }
}
