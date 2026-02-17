// app/api/eticket/[orderRef]/route.ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import {
  fetchOrder, genBarcodePng, genQrPng, newDoc, drawTicketPage, docToResponse, buildQrUrl
} from "@/lib/eticket";

export async function GET(_req: Request, { params }: { params: { orderRef: string } }) {
  try {
    const order = await fetchOrder(params.orderRef);
    const items = order.items;
    const doc = newDoc();

    for (let i = 0; i < items.length; i++) {
      const pageIndex = i + 1;
      const payload = `${order.order_ref}-${pageIndex}`; // pour le code128
      const qrUrl = buildQrUrl(order.site, order.order_ref, pageIndex);

      const [barcodePngBuf, qrPngBuf] = await Promise.all([
        genBarcodePng(payload),
        genQrPng(qrUrl, 600),
      ]);

      await drawTicketPage({
        doc,
        order,
        item: items[i],
        pageIndex,
        pageCount: items.length,
        barcodePng: barcodePngBuf,
        qrPng: qrPngBuf,
      });
    }

    const res = await docToResponse(doc);
    return new Response(res.body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="etickets-${params.orderRef}.pdf"`,
      },
    });
  } catch (e: any) {
    const msg = e?.message || "Erreur serveur"; const status = /introuvable/i.test(msg) ? 404 : 500;
    return new Response(msg, { status });
  }
}
