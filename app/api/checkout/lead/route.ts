// app/api/checkout/lead/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* -------------------- CORS -------------------- */
function withCORS(res: NextResponse) {
  res.headers.set("Access-Control-Allow-Origin", "*");
  res.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return res;
}

export async function OPTIONS() {
  return withCORS(new NextResponse(null, { status: 204 }));
}

/* -------------------- Utils -------------------- */
function hostFromReq(req: NextRequest) {
  // essaye x-forwarded-host puis host ; fallback sur l’URL
  const url = new URL(req.url);
  return (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    url.host ||
    null
  );
}

function parseNumberEUR(v: unknown): number | null {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/* -------------------- Handler -------------------- */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Champs principaux attendus
    const order_id = String(body?.order_id || "").trim() || null;
    const shop_id = body?.shop_id ? String(body.shop_id).trim() : null;

    const email = String(body?.email || "").trim().toLowerCase();
    const first_name = body?.first_name ? String(body.first_name).trim() : null;
    const last_name  = body?.last_name  ? String(body.last_name).trim()  : null;
    const address    = body?.address    ? String(body.address).trim()    : null;
    const zip        = body?.zip        ? String(body.zip).trim()        : null;
    const city       = body?.city       ? String(body.city).trim()       : null;
    const country    = body?.country    ? String(body.country).trim().toUpperCase() : null;
    const phone      = body?.phone      ? String(body.phone).trim()      : null;

    // Montant en EUROS → colonne 'amount' (numeric)
    // accepte 'amount' OU 'total' (héritage)
    const amount = parseNumberEUR(body?.amount ?? body?.total);

    // Produits / lignes (JSONB)
    // Exemple attendu (souple) :
    // [{ id, name, qty, price_cents, session_label, image_url, artist, venue, city }]
    const products = Array.isArray(body?.products) ? body.products : null;

    // Attribution / tracking
    const fbp = body?.fbp ?? req.cookies.get("_fbp")?.value ?? null;
    const fbc = body?.fbc ?? req.cookies.get("_fbc")?.value ?? null;

    const referer = req.headers.get("referer") || null;
    const host = hostFromReq(req); // domaine en cours
    const shop_domain   = body?.shop_domain   ? String(body.shop_domain)   : null;
    const custom_domain = body?.custom_domain ? String(body.custom_domain) : host;

    // Status facultatif
    const status = body?.status ? String(body.status) : "initiated";

    if (!email) {
      return withCORS(NextResponse.json({ error: "Missing email" }, { status: 400 }));
    }
    // Si tu veux upsert par order_id, il faut en avoir un :
    // sinon on laisse Postgres générer son order_id par défaut (pas d’upsert).
    const upsertByOrderId = Boolean(order_id);

    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Payload DB – respecte exactement ton schéma
    const row: any = {
      order_id: order_id || undefined, // si undefined → la default value Postgres s'applique
      shop_id: shop_id || null,
      email,
      first_name,
      last_name,
      address,
      zip,
      city,
      country,
      phone,
      amount,            // numeric (€, ex: 182.0)
      products,          // jsonb
      fbp,
      fbc,
      shop_domain,
      custom_domain,
      status,            // 'initiated' par défaut
      // created_at est par défaut côté DB
      // autres colonnes (promo_code, discount, etc.) → passe-les dans body si besoin
      promo_code: body?.promo_code ?? null,
      discount: parseNumberEUR(body?.discount),
    };

    let error;
    if (upsertByOrderId) {
      ({ error } = await supabase
        .from("checkout_leads")
        .upsert(row, { onConflict: "order_id" }));
    } else {
      ({ error } = await supabase
        .from("checkout_leads")
        .insert(row));
    }

    if (error) {
      console.error("❌ lead upsert/insert error:", error.message);
      return withCORS(NextResponse.json({ error: "lead write failed" }, { status: 500 }));
    }

    return withCORS(NextResponse.json({ ok: true, order_id: order_id || null }, { status: 200 }));
  } catch (e) {
    console.error("❌ /api/checkout/lead error:", e);
    return withCORS(NextResponse.json({ error: "internal" }, { status: 500 }));
  }
}
