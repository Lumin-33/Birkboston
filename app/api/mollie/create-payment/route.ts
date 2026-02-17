// app/api/mollie/create-payment/route.ts
import { NextRequest, NextResponse } from "next/server";
import createMollieClient from "@mollie/api-client";
import { getMollieUrls } from "@/lib/payment/mollie-urls";

function resolveMollieKey() {
  return (
    process.env.MOLLIE_API_KEY ||
    process.env.MOLLIE_LIVE_API_KEY ||
    process.env.MOLLIE_TEST_API_KEY ||
    ""
  );
}

// Compactage spécifique TicketsMaster pour tenir < 1KB côté Mollie
function compactTicketsMasterMeta(meta: any, orderId?: string) {
  const out: any = { orderId, kind: "acces-concert" };
  const h = meta?.holdId ?? meta?.h ?? null;
  if (h) out.h = h;
  const blocks: any[] = Array.isArray(meta?.blocks) ? meta.blocks : [];
  if (blocks.length) {
    out.b = blocks.map((b) => {
      const sid = b.sessionId ?? null;
      const lines = Array.isArray(b.lines)
        ? b.lines.map((l: any) => [
            String(l.categoryId ?? l.id ?? "").slice(0, 64),
            Number(l.qty) || 0,
            Number(l.price) || 0, // CENTS
          ])
        : [];
      return [sid, lines];
    });
  }
  if (!out.b && Array.isArray(meta?.b)) out.b = meta.b;
  return out;
}

// ≤ 1024 bytes pour Mollie
function ensureUnder1KB(obj: any) {
  const s = JSON.stringify(obj);
  if (s.length <= 1024) return obj;
  const clone = JSON.parse(s);
  delete clone.orderId;
  if (clone.b && Array.isArray(clone.b)) {
    for (const blk of clone.b) {
      if (Array.isArray(blk[1])) blk[1] = blk[1].map((t: any[]) => [t[0], t[1]]);
    }
  }
  let s2 = JSON.stringify(clone);
  if (s2.length > 1024 && clone.b) {
    for (const blk of clone.b) {
      if (Array.isArray(blk[1]) && blk[1].length > 0) blk[1] = blk[1].slice(0, 50);
    }
  }
  return clone;
}

function withOrder(url: string, orderId?: string) {
  if (!orderId) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}order=${encodeURIComponent(orderId)}`;
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const apiKey = resolveMollieKey();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing Mollie API key (MOLLIE_API_KEY / _LIVE_ / _TEST_)" },
        { status: 500 }
      );
    }
    const mollie = createMollieClient({ apiKey });

    const body = await req.json();
    const {
      amount,
      amountUnit, // "euros" | "cents"
      description,
      orderId,
      locale = "fr",
      customer,
      shopDomain,
      shopSlug, // idéal: "acces-concert"
      promoCode,
      discount,
      metadata: extraMetadata,
    } = body ?? {};

    // Slug de boutique (priorité aux infos transmises)
    const inferredShopSlug =
      shopSlug ||
      (typeof shopDomain === "string" && shopDomain.toLowerCase().includes("acces-concert")
        ? "acces-concert"
        : undefined) ||
      process.env.NEXT_PUBLIC_DEFAULT_SHOP_SLUG ||
      "acces-concert";

    // Montant
    let parsedAmount = typeof amount === "string" ? parseFloat(amount) : Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
    }
    if (amountUnit === "cents") parsedAmount = parsedAmount / 100;

    // URLs (par boutique) — pas de fallback global
    const { webhook, redirect } = getMollieUrls({ locale, shopSlug: inferredShopSlug });
    const redirectUrl = withOrder(redirect, orderId);

    // Metadata compacte
    let metadata: any = {
      orderId,
      shopDomain,
      promoCode: promoCode || null,
      discount: typeof discount !== "undefined" ? Number(discount) : null,
    };
    if (extraMetadata && typeof extraMetadata === "object") {
      if (extraMetadata.kind === "acces-concert") {
        Object.assign(metadata, compactTicketsMasterMeta(extraMetadata, orderId));
      } else {
        Object.assign(metadata, extraMetadata);
      }
    }
    metadata = ensureUnder1KB(metadata);

    const payment = await mollie.payments.create({
      amount: { currency: "EUR", value: parsedAmount.toFixed(2) },
      description: description || `Commande ${orderId || ""}`,
      redirectUrl,
      webhookUrl: webhook,
      locale: locale.startsWith("fr") ? "fr_FR" : locale,
      metadata,
      billingAddress: customer
        ? {
            givenName: customer.givenName,
            familyName: customer.familyName,
            email: customer.email,
            streetAndNumber: customer.streetAndNumber,
            postalCode: customer.postalCode,
            city: customer.city,
            country: customer.country,
          }
        : undefined,
    });

    return NextResponse.json({ id: payment.id, url: payment.getCheckoutUrl() });
  } catch (error) {
    console.error("[MOLLIE_CREATE_PAYMENT] ERROR:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
