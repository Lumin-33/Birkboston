// app/api/notification/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateOrderConfirmationEmail } from "@/lib/email/templates/order-confirmation";
import { getTestEventCode } from "@/lib/facebook/test-event-code";

export const runtime = "nodejs";

/* ---------- Signature ---------- */
function computeSignature(payload: Record<string, string>, hmacKey: string): string {
  const base =
    Object.keys(payload)
      .filter((k) => k.startsWith("vads_"))
      .sort()
      .map((k) => payload[k] ?? "")
      .join("+") + "+" + hmacKey;
  return crypto.createHmac("sha256", hmacKey).update(base, "utf8").digest("base64");
}
function pickHmacKey(ctx?: string): string | null {
  const mode = (ctx || "TEST").toUpperCase();
  return (
    process.env.VADS_CERTIF ||
    (mode === "PRODUCTION" ? process.env.SOGE_HMAC_PROD : process.env.SOGE_HMAC_TEST) ||
    null
  );
}
const OK = new Set([
  "PAID",
  "CAPTURED",
  "AUTHORISED",
  "AUTHORISED_TO_VALIDATE",
  "ACCEPTED",
  "UNDER_VERIFICATION",
  "INITIAL",
  "WAITING_AUTHORISATION",
  "WAITING_AUTHORISATION_TO_VALIDATE",
  "WAITING_FOR_PAYMENT",
]);

/* ---------- Helpers ---------- */
function normHost(h?: string | null) {
  if (!h) return null;
  return h.replace(/^https?:\/\//, "").replace(/:.*$/, "").replace(/^www\./, "").toLowerCase();
}
function isUuid(v?: string | null) {
  return !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}

async function resolveShopId(
  supabase: SupabaseClient<Database>,
  lead: any,
  hostHeader: string | null
): Promise<string | null> {
  if (lead?.shop_id) return String(lead.shop_id);

  const candidates = [
    normHost(lead?.custom_domain),
    normHost(lead?.shop_domain),
    normHost(hostHeader),
  ].filter(Boolean) as string[];

  for (const dom of candidates) {
    // custom_domain exact
    const { data: byDomain } = await supabase
      .from("shops")
      .select("id")
      .eq("custom_domain", dom)
      .maybeSingle();
    const byDomainId = (byDomain as { id?: string } | null)?.id ?? null;
    if (byDomainId) return byDomainId;

    // slug (premier label)
    const slug = dom.split(".")[0];
    const { data: bySlug } = await supabase
      .from("shops")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    const bySlugId = (bySlug as { id?: string } | null)?.id ?? null;
    if (bySlugId) return bySlugId;
  }
  return null;
}

/* ---------- Webhook ---------- */
export async function POST(req: NextRequest) {
  try {
    // Parse
    const raw = await req.text();
    const params = new URLSearchParams(raw);
    const p: Record<string, string> = {};
    for (const [k, v] of params.entries()) p[k] = v;

    const orderId = p["vads_order_id"];
    const ctxMode = p["vads_ctx_mode"];
    const amountCents = Number(p["vads_amount"] || 0);
    const transStatus = p["vads_trans_status"];
    if (!orderId) return new NextResponse("orderId manquant", { status: 400 });

    const key = pickHmacKey(ctxMode);
    if (!key) return new NextResponse("HMAC key missing", { status: 500 });

    const expected = computeSignature(p, key);
    if (expected !== p["signature"]) {
      console.error("❌ Signature invalide", { expected, got: p["signature"] });
      return new NextResponse("Invalid signature", { status: 400 });
    }
    if (!OK.has(transStatus)) return new NextResponse("Ignored", { status: 200 });

    // Supabase service role (client typé)
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    ) as SupabaseClient<Database>;

    // Idempotence
    const { data: existingOrder } = await supabase
      .from("orders" as any)
      .select("id")
      .eq("order_id", orderId)
      .maybeSingle();
    if (existingOrder) {
      await (supabase as any)
        .from("checkout_leads" as any)
        .update({ status: "paid" } as any)
        .eq("order_id", orderId);
      return new NextResponse("Already processed", { status: 200 });
    }

    // Patch lead
    const amountEuros = amountCents > 0 ? amountCents / 100 : null;
    const leadPatch: any = {
      status: "paid",
      amount: amountEuros ?? undefined,
      zip: p["vads_cust_zip"] || null,
      city: p["vads_cust_city"] || null,
      country: (p["vads_cust_country"] || "").toUpperCase() || null,
      phone: p["vads_cust_phone"] || null,
    };

    const { data: leadArr, error: leadErr } = await (supabase as any)
      .from("checkout_leads" as any)
      .update(leadPatch as any)
      .eq("order_id", orderId)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1);
    if (leadErr) {
      console.error("❌ lead update:", leadErr);
      return new NextResponse("Lead update failed", { status: 500 });
    }

    let lead = leadArr?.[0];
    if (!lead) {
      const fallbackLead: any = {
        order_id: orderId,
        status: "paid",
        email: p["vads_cust_email"] || null,
        first_name: p["vads_cust_first_name"] || null,
        last_name: p["vads_cust_last_name"] || null,
        address: p["vads_cust_address"] || null,
        zip: p["vads_cust_zip"] || null,
        city: p["vads_cust_city"] || null,
        country: (p["vads_cust_country"] || "").toUpperCase() || null,
        phone: p["vads_cust_phone"] || null,
        amount: amountEuros,
        custom_domain: req.headers.get("host"),
        created_at: new Date().toISOString(),
      };
      const { data: created, error: cErr } = await (supabase as any)
        .from("checkout_leads" as any)
        .insert(fallbackLead as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1);
      if (cErr) {
        console.error("❌ lead create:", cErr);
        return new NextResponse("Lead create failed", { status: 500 });
      }
      lead = created?.[0];
    }

    if (!lead?.email) return new NextResponse("Email manquant", { status: 400 });

    // Résolution shop_id (obligatoire dans orders)
    const host = req.headers.get("host");
    const resolvedShopId = await resolveShopId(supabase, lead, host);
    if (resolvedShopId && !lead.shop_id) {
      await (supabase as any)
        .from("checkout_leads" as any)
        .update({ shop_id: resolvedShopId } as any)
        .eq("id", lead.id);
      lead.shop_id = resolvedShopId;
    }
    const shopIdForOrder = lead.shop_id ?? resolvedShopId;
    if (!shopIdForOrder) {
      console.error("❌ shop_id introuvable pour order", orderId);
      return new NextResponse("Shop not resolved", { status: 500 });
    }

    // Upsert customer
    const { data: customer, error: custErr } = await (supabase as any)
      .from("customers" as any)
      .upsert(
        {
          email: lead.email,
          name: `${lead.first_name ?? ""} ${lead.last_name ?? ""}`.trim(),
          first_name: lead.first_name,
          last_name: lead.last_name,
          address: lead.address,
          zip: lead.zip,
          city: lead.city,
          country: lead.country,
          shop_id: shopIdForOrder,
          created_at: new Date().toISOString(),
        } as any,
        { onConflict: "email", ignoreDuplicates: false }
      )
      .select("*")
      .single();
    if (custErr || !customer) {
      console.error("❌ customers upsert:", custErr);
      return new NextResponse("Customer upsert failed", { status: 500 });
    }

    // Crée la commande
    const tmp = amountEuros ?? Number(lead.amount ?? 0);
    const totalEuros = Number.isFinite(tmp) ? tmp : 0;
    const { data: orderRow, error: orderErr } = await (supabase as any)
      .from("orders" as any)
      .insert({
        order_id: orderId,
        customer_id: (customer as any).id,
        shop_id: shopIdForOrder,
        status: "paid",
        total: Number(totalEuros.toFixed(2)),
      } as any)
      .select("id")
      .single();
    if (orderErr || !orderRow) {
      console.error("❌ orders insert:", orderErr);
      return new NextResponse("Order insert failed", { status: 500 });
    }
    const newOrderId = (orderRow as any).id as string;

    // Transfert pending -> order_items
    const { data: pend, error: pendErr } = await (supabase as any)
      .from("pending_order_items" as any)
      .select(
        "product_id, title_snapshot, image_url_snapshot, size, quantity, unit_price, total_price, category"
      )
      .eq("order_id", orderId);

    if (pendErr) {
      console.error("❌ read pending:", pendErr);
      return new NextResponse("Pending read failed", { status: 500 });
    }

    let insertedCount = 0;

    if (pend?.length) {
      for (const it of pend as any[]) {
        const qty = Math.max(1, Number(it.quantity ?? 1));

        // Prix: pending (NUMERIC €) -> order_items.price en €, unit/total en ¢
        const priceEuro =
          it.unit_price != null
            ? Number(it.unit_price)
            : it.total_price != null
              ? Number(it.total_price) / qty
              : 0;

        const unitCents = Math.round(priceEuro * 100);
        const totalCents = unitCents * qty;

        let productId: string | null = isUuid(it.product_id) ? it.product_id : null;

        if (!productId) {
          const title = (it.title_snapshot || "").trim();
          if (title) {
            const { data: found } = await supabase
              .from("products")
              .select("id")
              .eq("shop_id", shopIdForOrder)
              .ilike("name", title)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();
            const foundId = (found as { id?: string } | null)?.id ?? null;
            if (foundId) productId = foundId;
          }
        }

        if (!productId) {
          console.warn("⚠️ order_items SKIPPED (product_id manquant) pour", it.title_snapshot);
          continue;
        }

        const { error: oiErr } = await (supabase as any).from("order_items" as any).insert({
          order_id: newOrderId,
          product_id: productId,
          quantity: qty,
          price: Number(priceEuro.toFixed(2)),
          title_snapshot: it.title_snapshot ?? "",
          image_url_snapshot: it.image_url_snapshot ?? "",
          unit_price: unitCents,
          total_price: totalCents,
          size: it.size ?? "",
          category: it.category ?? null,
        } as any);

        if (!oiErr) insertedCount += qty;
        else console.error("❌ order_items insert:", oiErr, it);
      }

      await (supabase as any).from("pending_order_items" as any).delete().eq("order_id", orderId);
      if (insertedCount > 0) {
        await (supabase as any)
          .from("orders" as any)
          .update({ items_sold: insertedCount } as any)
          .eq("id", newOrderId);
      }
    }

    // Email + FB CAPI
    const baseUrl =
      process.env.SITE_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      `http://${req.headers.get("host") || "localhost:3001"}`;

    const { data: shopRow } = await supabase
      .from("shops")
      .select("name,slug,custom_domain,sender_email")
      .eq("id", shopIdForOrder)
      .maybeSingle();

    const shopName = ((shopRow as any)?.name as string) || "Boutique";
    const senderEmail = ((shopRow as any)?.sender_email as string) || "noreply@freshmode.fr";

    const html = generateOrderConfirmationEmail({
      firstName: lead.first_name || "",
      orderId,
      shopName,
      shopDomain: ((shopRow as any)?.custom_domain as string) || "localhost",
      locale: (lead as any)?.locale || "fr",
    });

    await fetch(`${baseUrl}/api/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-shop": ((shopRow as any)?.slug as string) || "default",
        "x-send-email-secret": process.env.SEND_EMAIL_SECRET || "",
      },
      body: JSON.stringify({
        to: lead.email,
        subject: `Merci pour votre commande chez ${shopName}`,
        htmlContent: html,
        senderName: shopName,
        senderEmail,
      }),
    });

    try {
      const test_event_code = getTestEventCode();
      await fetch(`${baseUrl}/api/fb-event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName: "Purchase",
          event_id: orderId,
          orderId,
          value: Number(totalEuros.toFixed(2)),
          currency: "EUR",
          email: lead.email,
          phone: lead.phone,
          content_type: "product",
          event_source_url: `${baseUrl}/fr/merci?order=${orderId}`,
          action_source: "website",
          test_event_code,
        }),
      });
    } catch (e) {
      console.error("FB CAPI error:", e);
    }

    // +1 sur le promo_code si utilisé
    try {
      if (lead.promo_code) {
        const { data: promo } = await (supabase as any)
          .from("promo_codes" as any)
          .select("times_used")
          .eq("code", lead.promo_code)
          .single();
        await (supabase as any)
          .from("promo_codes" as any)
          .update({ times_used: ((promo as any)?.times_used ?? 0) + 1 } as any)
          .eq("code", lead.promo_code);
      }
    } catch (e) {
      console.error("promo +1 error:", e);
    }

    return new NextResponse("OK", { status: 200 });
  } catch (e) {
    console.error("❌ /api/notification:", e);
    return new NextResponse("ERR", { status: 500 });
  }
}
