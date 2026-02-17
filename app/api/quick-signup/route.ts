// app/api/quick-signup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveShopFromRequest } from "@/lib/shops";

export const runtime = "nodejs";

type LeadInsertLoose =
  Database["public"]["Tables"]["checkout_leads"]["Insert"] & {
    fbp?: string | null;
    fbc?: string | null;
    products?: any;
    promo_code?: string | null;
    discount?: number | null;
  };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      shopSlug,
      shopDomain,
      shop_id,
      firstName,
      lastName,
      email,
      phone,
      address,
      city,
      postalCode,
      country,
      orderId,
      amount,
      products,
      fbp,
      fbc,
      promo,
      discount,
    } = body || {};

    if (!email || !orderId) {
      return NextResponse.json({ error: "email/orderId manquants" }, { status: 400 });
    }

    // Client Supabase typé + utilisable avec cast local si nécessaire
    const _supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );
    const supabase = _supabase as unknown as SupabaseClient<Database>;

    // 1) Résolution boutique
    const resolved = await resolveShopFromRequest(req);

    // 2) Hints client
    let finalShopId: string | null = resolved.shopId ?? null;
    if (!finalShopId && shop_id) finalShopId = String(shop_id);

    // by slug
    if (!finalShopId && shopSlug) {
      const { data: bySlug } = await supabase
        .from("shops")
        .select("id")
        .eq("slug", String(shopSlug))
        .maybeSingle();
      finalShopId = (bySlug as { id?: string } | null)?.id ?? null;
    }

    // by shop_domains / custom_domain
    if (!finalShopId && shopDomain) {
      const domain = String(shopDomain).toLowerCase();

      // table potentiellement absente de tes types -> cast "as any"
      const { data: domRow } = await (supabase as any)
        .from("shop_domains" as any)
        .select("shop_id")
        .eq("domain", domain)
        .maybeSingle();

      finalShopId = (domRow as { shop_id?: string } | null)?.shop_id ?? null;

      if (!finalShopId) {
        const { data: byDomain } = await supabase
          .from("shops")
          .select("id")
          .eq("custom_domain", domain)
          .maybeSingle();
        finalShopId = (byDomain as { id?: string } | null)?.id ?? null;
      }
    }

    // 3) Domaine pour traçage
    const host =
      resolved.domain ||
      shopDomain ||
      process.env.NEXT_PUBLIC_SITE_DOMAIN ||
      "localhost:3001";

    const amountNum = typeof amount === "number" ? amount : Number(amount ?? 0);

    const leadRow: LeadInsertLoose = {
      email,
      first_name: firstName || null,
      last_name: lastName || null,
      address: address || null,
      zip: postalCode || null,
      city: city || null,
      country: (country || "").toUpperCase() || null,
      order_id: String(orderId),
      status: "initiated",
      shop_id: finalShopId,
      amount: Number.isFinite(amountNum) ? amountNum : null,
      custom_domain: String(host),
      shop_domain: shopSlug || resolved.slugFromPath || null,
      phone: phone || null,
      products: Array.isArray(products) ? products : products ? [products] : [],
      fbp: fbp || null,
      fbc: fbc || null,
      promo_code: body?.promoCode || promo || null,
      discount: typeof discount === "number" ? discount : null,
    };

    const { error } = await supabase
      .from("checkout_leads" as any) // neutre vis-à-vis des overloads stricts
      .upsert(leadRow as any, {
        onConflict: "order_id",
        ignoreDuplicates: false,
      });

    if (error) {
      console.error("❌ quick-signup upsert:", error);
      return NextResponse.json({ error: "upsert failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, shop_id: finalShopId });
  } catch (e: any) {
    console.error("❌ quick-signup:", e);
    return NextResponse.json({ error: e?.message || "ERR" }, { status: 500 });
  }
}
