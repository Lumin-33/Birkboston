/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/resend-email/route.ts
import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import {
  renderOrderConfirmationEticketEmail,
  buildOrderTrackingUrl,
  type TextLine,
} from "@/lib/email/templates/order-confirmation-eticket";
import { generateEmailJwt } from "@/lib/auth/generateEmailJwt";

/* ----------------- helpers ----------------- */
function ok(data: any, status = 200) {
  return NextResponse.json(data, { status });
}
function err(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
function safeJsonParse<T = any>(v: any): T | null {
  try {
    return typeof v === "string" ? JSON.parse(v) : v ?? null;
  } catch {
    return null;
  }
}
function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function isAdmin(req: Request) {
  const expected =
    process.env.NEXT_PUBLIC_ADMIN_ACTION_SECRET ||
    process.env.ADMIN_ACTION_SECRET;
  if (!expected) return true;
  const got =
    req.headers.get("x-admin-secret") || req.headers.get("X-Admin-Secret");
  return got === expected;
}

/* ---------- Normalisation des lignes produits depuis checkout_leads.products ---------- */

function toArray(anything: any): any[] {
  if (Array.isArray(anything)) return anything;
  if (anything && Array.isArray(anything.items)) return anything.items;
  if (anything && Array.isArray(anything.lines)) return anything.lines;
  return [];
}

function getQty(line: any): number {
  const q =
    line?.quantity ?? line?.qty ?? line?.q ?? line?.count ?? line?.nb ?? 1;
  const n = num(q);
  return n > 0 ? n : 1;
}

function getUnitPriceEUR(line: any, qty: number): number {
  // chercher unitaire euro
  if (line?.unit_price_eur != null) return num(line.unit_price_eur);
  if (line?.unit_price != null) return num(line.unit_price);
  if (line?.unitPrice != null) return num(line.unitPrice);
  if (line?.price != null) return num(line.price);
  if (line?.price_eur != null) return num(line.price_eur);
  // en centimes
  if (line?.unit_price_cents != null) return num(line.unit_price_cents) / 100;
  if (line?.price_cents != null) return num(line.price_cents) / 100;
  // si total + qty dispo → dériver l'unitaire
  const total =
    num(line?.total_price_eur ?? line?.total ?? line?.amount ?? line?.sum);
  if (total > 0 && qty > 0) return total / qty;
  return 0;
}

function getLabel(line: any): string {
  return (
    line?.label ??
    line?.title ??
    line?.name ??
    line?.category_label ??
    line?.category ??
    "Billet"
  );
}

function getSessionLabel(line: any): string | undefined {
  return (
    line?.session_label ??
    line?.sessionLabel ??
    line?.session?.label ??
    line?.performance ??
    line?.event_date_label ??
    undefined
  );
}

/** Transforme divers schémas de `products` en TextLine[] robustes. */
function normalizeProductsToLines(products: any): TextLine[] {
  const arr = toArray(products);
  const lines: TextLine[] = [];
  for (const raw of arr) {
    // certains schémas ont des sous-lignes
    const inner = toArray(raw?.items) || toArray(raw?.lines);
    if (inner.length) {
      for (const r of inner) {
        const qty = getQty(r);
        const unit = getUnitPriceEUR(r, qty);
        lines.push({
          label: getLabel(r),
          unitPrice: unit,
          qty,
          sessionLabel: getSessionLabel(r),
        });
      }
      continue;
    }

    const qty = getQty(raw);
    const unit = getUnitPriceEUR(raw, qty);
    lines.push({
      label: getLabel(raw),
      unitPrice: unit,
      qty,
      sessionLabel: getSessionLabel(raw),
    });
  }

  // retire les lignes clairement vides
  return lines.filter((l) => l.qty > 0 && (Number.isFinite(l.unitPrice) ? l.unitPrice >= 0 : true));
}

/* ----------------- POST /api/resend-email ----------------- */
export async function POST(req: Request) {
  try {
    if (!isAdmin(req)) return err("unauthorized", 401);

    const body = await req.json().catch(() => ({}));
    const orderId =
      body.order_id || new URL(req.url).searchParams.get("order");
    if (!orderId) return err("order_id requis");

    // 1) Lead + Shop (colonnes existantes)
    const { data: lead, error: leadErr } = await supabase
      .from("checkout_leads")
      .select(
        "*, shop:shops(id, name, slug, custom_domain, sender_name, sender_email, logo_url)"
      )
      .eq("order_id", orderId)
      .maybeSingle();

    if (leadErr) throw leadErr;
    if (!lead) return err("Lead introuvable", 404);

    const shop = lead.shop || {};

    // 2) URL publique
    const publicUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (shop.custom_domain
        ? `https://${shop.custom_domain}`
        : "https://www.acces-concert.fr");

    const locale = String(lead.locale || "fr").slice(0, 5);
    const customerName =
      [lead.first_name, lead.last_name].filter(Boolean).join(" ").trim() ||
      "Client";

    // 3) Lignes (euros) — depuis JSONB products
    const products = safeJsonParse<any[]>(lead.products) ?? lead.products ?? [];
    const lines: TextLine[] = normalizeProductsToLines(products);

    const computedTotal = lines.reduce(
      (s, l) => s + l.unitPrice * l.qty,
      0
    );
    const totalAmount =
      (num(lead.amount) || 0) - (num(lead.discount) || 0) || computedTotal;

    // 4) Tracking URL — on force le cast pour éviter le conflit d’interface
    const orderKey = await generateEmailJwt(
      { orderId, email: lead.email as string } as any
    );
    const trackingUrl = buildOrderTrackingUrl({
      publicUrl,
      orderId,
      orderKey,
      locale,
    });

    // 5) Infos event (optionnelles)
    const artist = lead.event_artist || lead.artist || undefined;
    const dateText = lead.event_date_text || lead.date_text || undefined;
    const venue = lead.event_venue || lead.venue || undefined;
    const seatmapUrl = lead.seatmap_url || lead.seatmapUrl || null;

    // 6) Branding / expéditeur
    const senderName = shop.sender_name || shop.name || "Boutique";
    const senderEmail =
      shop.sender_email ||
      process.env.DEFAULT_FROM_EMAIL ||
      "emailservices@acces-concert.fr";
    const logoUrl = shop.logo_url || `${publicUrl}/logo-accesconcert.svg`;

    // 7) HTML final
    const html = renderOrderConfirmationEticketEmail({
      publicUrl,
      orderId,
      customerName,
      shopName: shop.name || "Votre boutique",
      shopDomain: shop.custom_domain || "acces-concert.fr",
      lines,
      totalAmount,
      locale,
      trackingUrl,

      artist,
      dateText,
      venue,
      seatmapUrl,

      toEmail: lead.email,
      customerEmail: lead.email,
      customerPhone: lead.phone || undefined,
      billingAddress: lead.address || undefined,
      zip: lead.zip || undefined,
      cityText: lead.city || undefined,
      country: lead.country || undefined,

      orderStatus: "paid",
      paymentMethodLabel: lead.payment_method_label || undefined,

      hasInsurance: !!lead.insurance_amount,
      insuranceAmount: num(lead.insurance_amount),

      faqUrl: `${publicUrl}/fr/faq`,
      logoUrl,
    });

    const subject = `Confirmation de votre commande #${orderId}`;

    // 8) Envoi via /api/send-email
    const sendEndpoint = `${process.env.NEXT_PUBLIC_SITE_URL || publicUrl}/api/send-email`;
    const sendRes = await fetch(sendEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-send-email-secret": process.env.SEND_EMAIL_SECRET || "",
        "x-shop": shop.slug || "default",
      },
      body: JSON.stringify({
        to: lead.email,
        subject,
        htmlContent: html,
        senderName,
        senderEmail,
      }),
    });

    const sendText = await sendRes.text();
    if (!sendRes.ok) {
      return err(`Email send failed: ${sendText}`, 502);
    }

    // 9) Marquer l’envoi
    await supabase
      .from("checkout_leads")
      .update({ confirmation_sent_at: new Date().toISOString() })
      .eq("order_id", orderId);

    return ok({ ok: true, to: lead.email });
  } catch (e: any) {
    console.error("[resend-email] error:", e);
    return err(e?.message || "send failed", 500);
  }
}

/* ------------- GET ?order=... ------------- */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const order = url.searchParams.get("order");
  if (!order) return err("order requis");
  return POST(
    new Request(req.url, {
      method: "POST",
      headers: req.headers,
      body: JSON.stringify({ order_id: order }),
    })
  );
}