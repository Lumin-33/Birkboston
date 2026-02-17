/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/orders/public/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyOrderKey } from "@/lib/order-link";                 // legacy HMAC
import { verifyEmailJwt } from "@/lib/auth/verifyEmailJwt";        // nouveau JWT

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BUCKET = process.env.SUPABASE_TICKETS_BUCKET || "etickets";

/* ---------- Types ---------- */
type LeadRow = {
  id: string;
  order_id: string;
  lead_human_order_id: string | null;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  amount: number | string | null;
  discount?: number | string | null;
  currency?: string | null;
  products: unknown;
  status: string | null;
  created_at: string;
  custom_domain: string | null;
  shop_domain: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
};

type PublicProduct = {
  id: string | null;
  qty: number;
  name: string;
  artist?: string | null;
  venue?: string | null;
  city?: string | null;
  session_label?: string | null;
  price_cents?: number | null;
};

/* ---------- Utils ---------- */
function safeArray<T = any[]>(v: any): T {
  if (Array.isArray(v)) return v as T;
  if (typeof v === "string") {
    try { return JSON.parse(v) as T; } catch {}
  }
  return ([] as unknown) as T;
}
function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function hasInsurance(products: any[]): boolean {
  return !!products.find((p: any) => {
    const id = String(p?.id ?? "").toLowerCase();
    const kind = String(p?.kind ?? "").toLowerCase();
    const name = String(p?.name ?? p?.title_snapshot ?? p?.label ?? "").toLowerCase();
    return id === "insurance" || kind === "insurance" || /assurance/.test(name);
  });
}

/* ---------- Handler ---------- */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderParam = (searchParams.get("order") || "").trim();
    const keyParam   = (searchParams.get("key") || "").trim();

    if (!orderParam) return NextResponse.json({ error: "order missing" }, { status: 400 });
    if (!keyParam)   return NextResponse.json({ error: "key missing" }, { status: 400 });

    // 1) Cherche par order_id PUIS par lead_human_order_id
    let lead: LeadRow | null = null;

    {
      const { data } = await supabase
        .from("checkout_leads")
        .select("id,order_id,lead_human_order_id,email,first_name,last_name,amount,discount,currency,products,status,created_at,custom_domain,shop_domain,zip,city,country,phone")
        .eq("order_id", orderParam)
        .maybeSingle<LeadRow>();
      if (data) lead = data;
    }
    if (!lead) {
      const { data } = await supabase
        .from("checkout_leads")
        .select("id,order_id,lead_human_order_id,email,first_name,last_name,amount,discount,currency,products,status,created_at,custom_domain,shop_domain,zip,city,country,phone")
        .eq("lead_human_order_id", orderParam)
        .maybeSingle<LeadRow>();
      if (data) lead = data;
    }
    if (!lead) return NextResponse.json({ error: "order not found" }, { status: 404 });

    // 2) Valide la clé – supporte JWT *ou* legacy HMAC
    const email = (lead.email || "").trim().toLowerCase();
    let authorized = false;

    // a) JWT (nouveau flux)
    try {
      const payload = await verifyEmailJwt(keyParam); // { order_id, email, ... }
      if (
        payload &&
        String(payload.order_id || "").trim() === orderParam &&
        String(payload.email || "").trim().toLowerCase() === email
      ) {
        authorized = true;
      }
    } catch {
      // ignore → on tentera le HMAC
    }

    // b) HMAC (ancien flux)
    if (!authorized) {
      if (verifyOrderKey(orderParam, email, keyParam)) {
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    // 3) Normalise produits depuis JSONB
    const src = safeArray<any[]>(lead.products);
    const products: PublicProduct[] = src.map((p: any) => {
      const priceCents =
        typeof p?.price_cents === "number"
          ? p.price_cents
          : typeof p?.unit_price_cents === "number"
          ? p.unit_price_cents
          : typeof p?.unit_price_eur === "number"
          ? Math.round(p.unit_price_eur * 100)
          : typeof p?.unit_price === "number"
          ? Math.round(p.unit_price * 100)
          : typeof p?.price === "number"
          ? Math.round(p.price * 100)
          : null;

      return {
        id: (p?.id ?? p?.sku ?? p?.slug ?? null) as string | null,
        qty: Math.max(1, num(p?.qty ?? p?.quantity ?? 1)),
        name: String(p?.name ?? p?.title_snapshot ?? p?.label ?? "Billet"),
        artist: p?.artist ?? null,
        venue: p?.venue ?? null,
        city: p?.city ?? null,
        session_label: p?.session_label ?? p?.sessionLabel ?? null,
        price_cents: priceCents,
      };
    });

    // 4) Montant
    const sumFromLines = products.reduce((s, it) => s + num(it.price_cents) * num(it.qty), 0) / 100;
    const totalAmount = num(lead.amount) - num(lead.discount) || Number(sumFromLines.toFixed(2));

    // 5) PDF (order_id et lead_human_order_id)
    const prefixes = Array.from(new Set([lead.order_id, lead.lead_human_order_id].filter(Boolean) as string[]));
    const tickets: { filename: string; url: string }[] = [];

    for (const prefix of prefixes) {
      const { data: files } = await supabase.storage.from(BUCKET).list(prefix, { limit: 100 });
      for (const f of files || []) {
        if (!f.name.toLowerCase().endsWith(".pdf")) continue;
        const path = `${prefix}/${f.name}`;
        const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
        if (signed?.signedUrl) tickets.push({ filename: f.name, url: signed.signedUrl });
      }
    }

    const status: "pending" | "ready" = tickets.length > 0 ? "ready" : "pending";

    return NextResponse.json({
      order: {
        order_id: lead.order_id,
        lead_human_order_id: lead.lead_human_order_id,
        email,
        first_name: lead.first_name,
        last_name: lead.last_name,
        total_amount_eur: Number(totalAmount.toFixed(2)),
        currency: lead.currency || "EUR",
        created_at: lead.created_at,
        shop_domain: lead.shop_domain,
        custom_domain: lead.custom_domain,
        products,
        has_insurance: hasInsurance(products),
        zip: lead.zip,
        city: lead.city,
        country: lead.country,
        phone: lead.phone,
        status: lead.status,
      },
      tickets,
      status,
    });
  } catch (e) {
    console.error("[/api/orders/public] error", e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}