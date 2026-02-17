// app/api/eticket/[orderRef]/[idx]/route.ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import {
  fetchOrder,
  genBarcodePng,
  genQrPng,
  newDoc,
  drawTicketPage,
  docToResponse,
  buildQrUrl,
} from "@/lib/eticket";

// Next 15+: params is async — must await it.
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ orderRef: string; idx: string }> }
) {
  try {
    const { orderRef, idx: idxParam } = await ctx.params;

    const order = await fetchOrder(orderRef);
    const items = order.items;
    const pageCount = items.length || 1;

    const idxNum = Math.min(Math.max(1, Number(idxParam) || 1), pageCount);
    const item = items[idxNum - 1];

    const payload = `${order.order_ref}-${idxNum}`;
    const qrUrl = buildQrUrl(order.site, order.order_ref, idxNum);

    const [barcodePngBuf, qrPngBuf] = await Promise.all([
      genBarcodePng(payload),
      genQrPng(qrUrl, 600),
    ]);

    const doc = newDoc();
    await drawTicketPage({
      doc,
      order,
      item,
      pageIndex: idxNum,
      pageCount,
      barcodePng: barcodePngBuf,
      qrPng: qrPngBuf,
    });

    const res = await docToResponse(doc);
    return new Response(res.body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="eticket-${orderRef}-${idxNum}.pdf"`,
      },
    });
  } catch (e: any) {
    const msg = e?.message || "Erreur serveur";
    const status = /introuvable/i.test(msg) ? 404 : 500;
    return new Response(msg, { status });
  }
}
