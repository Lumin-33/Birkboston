// app/api/mollie/webhook/route.ts
import { NextRequest, NextResponse } from "next/server";
import createMollieClient from "@mollie/api-client";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import { renderOrderConfirmationExactTextEmail } from "@/lib/email/templates/tm/exact-text";

const apiKey =
  process.env.MOLLIE_API_KEY ||
  process.env.MOLLIE_LIVE_API_KEY ||
  process.env.MOLLIE_TEST_API_KEY;
if (!apiKey) console.warn("[MOLLIE] Aucune clé API trouvée");
const mollie = createMollieClient({ apiKey: apiKey! });

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* -------------------- TicketsMaster helpers -------------------- */
type TMBuyLine = { id?: string; categoryId?: string; name?: string; price: number; qty: number };
type TMBuyBlock = { sessionId?: string; sessionLabel?: string; lines: TMBuyLine[] };

function tmSlug(s?: string) {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

async function finalizeTicketsMaster(opts: {
  supabase: any;
  orderRowId: string;
  orderId: string;
  metadata: any;
  baseUrl: string;
}) {
  const { supabase, orderRowId, metadata, baseUrl } = opts;
  const holdId: string | undefined = metadata?.holdId ?? metadata?.h;
  let blocks: TMBuyBlock[] = [];

  if (Array.isArray(metadata?.blocks)) blocks = metadata.blocks as TMBuyBlock[];

  async function releaseHold(hold: string) {
    const endpoint = `${baseUrl}/api/ticketing/hold`;
    try {
      const delRes = await fetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ holdId: hold }),
      });
      if (delRes.ok) return console.log(`✅ TM finalize: hold ${hold} libéré`);
    } catch (e) {
      console.error("❌ TM finalize: exception release hold:", e);
    }
  }

  if (!blocks.length) {
    console.log("🎟️ TM finalize: aucun block");
    if (holdId) await releaseHold(holdId);
    return;
  }

  const { data: existingRows } = await supabase
    .from("order_items" as any)
    .select("product_id")
    .eq("order_id", orderRowId);

  const existingSet = new Set<string>((existingRows || []).map((r: any) => String(r.product_id)));

  const rowsToUpsert: Array<{ order_id: string; product_id: string; quantity: number; price: number }> = [];

  for (const b of blocks) {
    const sessPart = b.sessionId ? `sess-${b.sessionId}` : tmSlug(b.sessionLabel) || "session";
    for (const l of b.lines || []) {
      if (!l.qty) continue;
      const product_id = `tm:${sessPart}:${l.categoryId || l.id || tmSlug(l.name)}`;
      if (existingSet.has(product_id)) continue;
      rowsToUpsert.push({
        order_id: orderRowId,
        product_id,
        quantity: l.qty,
        price: Number(l.price) / 100,
      });
    }
  }

  if (rowsToUpsert.length) {
    await supabase
      .from("order_items" as any)
      .upsert(rowsToUpsert as any, { onConflict: "order_id,product_id" });
    console.log(`✅ TM finalize: ${rowsToUpsert.length} items insérés`);
  }

  if (holdId) await releaseHold(holdId);
}

/* -------------------- Email mapping helpers -------------------- */
type TextLine = { label: string; unitPrice: number; qty: number };

function cleanupSessionLabel(s?: string) {
  return (s || "").replace(/\s+/g, " ").trim();
}
function humanizeLabel(raw?: string) {
  const s = (raw || "").trim();
  if (!s) return "";
  const up = s.toUpperCase();
  if (up.startsWith("CATEGORIE")) return s.replace(/^CATEGORIE/i, "Catégorie");
  if (up === "FOSSE") return "Fosse";
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function mapProductsToTextLines(products: any[]): TextLine[] {
  const lines: TextLine[] = [];
  const others: TextLine[] = [];
  let insurance: TextLine | null = null;

  for (const p of products || []) {
    const qty = Number(p?.qty ?? p?.quantity ?? 0);
    let unit = 0;
    if (typeof p?.price === "number") unit = p.price;
    else if (typeof p?.price_cents === "number") unit = p.price_cents / 100;
    else if (typeof p?.unit_price === "number") unit = p.unit_price;
    if (!qty || !unit) continue;

    if ((p?.id ?? "") === "insurance") {
      insurance = { label: "Assurance annulation billetterie", unitPrice: unit, qty };
    } else {
      const label = humanizeLabel(p?.name || "Billet");
      others.push({ label, unitPrice: unit, qty });
    }
  }
  if (insurance) lines.push(insurance);
  return lines.concat(others);
}

/* -------------------- Webhook -------------------- */
export async function POST(req: NextRequest) {
  try {
    // 1) Récup ID envoyé par Mollie
    const ctype = req.headers.get("content-type") || "";
    let paymentOrOrderId: string | null = null;

    if (ctype.includes("application/x-www-form-urlencoded")) {
      const form = await req.formData();
      paymentOrOrderId = form.get("id")?.toString() || null;
    } else if (ctype.includes("application/json")) {
      const json = await req.json().catch(() => ({}));
      paymentOrOrderId = json?.id || null;
    }

    if (!paymentOrOrderId) return new NextResponse("Missing id", { status: 400 });

    // 2) Fetch Mollie
    let status: string | undefined;
    let metadata: Record<string, any> | undefined;

    if (paymentOrOrderId.startsWith("tr_")) {
      const payment = await mollie.payments.get(paymentOrOrderId);
      status = payment.status;
      metadata = payment.metadata as any;
    } else if (paymentOrOrderId.startsWith("ord_")) {
      const order = await mollie.orders.get(paymentOrOrderId);
      status = order.status;
      metadata = order.metadata as any;
    }

    // 3) Supabase
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 4) Normaliser statut dans checkout_leads
    const orderId = metadata?.orderId;
    if (!orderId) return new NextResponse("OK");

    const isSuccess = ["paid", "authorized", "completed"].includes(status || "");

    if (isSuccess) {
      // ⛑️ Cast local de la table et du payload pour éviter 'never'
      await (supabase as any)
        .from("checkout_leads" as any)
        .update({ status: "paid" } as any)
        .eq("order_id", orderId);
    } else {
      await (supabase as any)
        .from("checkout_leads" as any)
        .update({ status } as any)
        .eq("order_id", orderId);
      return new NextResponse("OK"); // stop si non payé
    }

    // 5) Charger le lead
    const { data: leads } = await (supabase as any)
      .from("checkout_leads" as any)
      .select("*")
      .eq("order_id", orderId)
      .limit(1);
    const lead = leads?.[0];
    if (!lead) return new NextResponse("OK");

    // 6) Produits
    let productsArr: any[] = [];
    try {
      productsArr = typeof lead.products === "string" ? JSON.parse(lead.products) : (lead.products || []);
    } catch {
      productsArr = [];
    }

    // 7) Upsert commande (cast local pour tolérer les schémas divergents)
    let orderRow: { id: string } | null = null;
    const { data: orders } = await (supabase as any)
      .from("orders" as any)
      .upsert(
        [
          {
            order_id: orderId, // si ta table n’a pas cette colonne, adapte / ou supprime
            customer_id: (lead as any)?.customer_id ?? null,
            shop_id: lead.shop_id ?? null,
            status: "paid",
            total: lead.amount ?? null,
          } as any,
        ],
        { onConflict: "order_id" }
      )
      .select("id")
      .limit(1);
    orderRow = orders?.[0] || null;

    // 8) Email confirmation (texte exact)
    if (lead.email && lead.order_id) {
      const publicUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.acces-concert.fr";
      const faqUrl = `${publicUrl}/fr/faq`;

      const firstEvt =
        (productsArr || []).find((x: any) => (x?.id ?? "") !== "insurance") || productsArr?.[0] || {};

      const artist = (firstEvt?.artist || metadata?.artist || "").toString().trim() || "—";
      const dateText = (firstEvt?.date_formatted || cleanupSessionLabel(firstEvt?.session_label) || "—").toString();
      const venue = (firstEvt?.venue || firstEvt?.city || "—").toString();

      const textLines = mapProductsToTextLines(productsArr);
      const total = Number(lead.amount || 0);

      const html = renderOrderConfirmationExactTextEmail({
        publicUrl,
        orderId: lead.order_id,
        customerName: `${lead.first_name ?? ""} ${lead.last_name ?? ""}`.trim() || "Client",
        customerEmail: String(lead.email),
        artist,
        dateText,
        venue,
        lines: textLines,
        totalAmount: total,
        faqUrl,
      });

        const headers: any = {
          "Content-Type": "application/json",
          "x-shop": lead.custom_domain || lead.shop_domain || "acces-concert.fr",
        };
        if (process.env.SEND_EMAIL_SECRET) headers['x-send-email-secret'] = process.env.SEND_EMAIL_SECRET;
        if (process.env.SEND_EMAIL_JWT_TOKEN) headers['Authorization'] = `Bearer ${process.env.SEND_EMAIL_JWT_TOKEN}`;

        await fetch(`${publicUrl}/api/send-email`, {
          method: "POST",
          headers,
          body: JSON.stringify({
          to: lead.email,
          subject: `Commande confirmée #${lead.order_id} – ${artist} – E-tickets envoyés J-2`,
          htmlContent: html,
          sender: { email: "emailservices@acces-concert.fr", name: "AccessConcert" },
        }),
      });
    }

    // 9) Finalize TicketsMaster
    if (metadata?.kind === "acces-concert" && orderRow?.id) {
      const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.acces-concert.fr";
      await finalizeTicketsMaster({
        supabase,
        orderRowId: orderRow.id,
        orderId: lead.order_id,
        metadata,
        baseUrl,
      });
    }

    return new NextResponse("OK", { status: 200 });
  } catch (err) {
    console.error("Erreur Mollie webhook:", err);
    return new NextResponse("OK", { status: 200 });
  }
}
