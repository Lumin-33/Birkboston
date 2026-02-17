// app/api/admin/current-shop/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

function normalizeDomain(input: string) {
  const v = (input || "").trim().replace(/^www\./, "");

  if (v.startsWith("http://") || v.startsWith("https://")) {
    try {
      return new URL(v).hostname.replace(/^www\./, "");
    } catch {
      // ignore
    }
  }

  return v.split("/")[0].split(":")[0];
}

export async function GET(req: NextRequest) {
  const admin = createAdminClient();

  // 1) domaine courant
  let domain = normalizeDomain(req.nextUrl.hostname);

  // Fallback local => on force un "custom_domain" réel (freshmode.fr etc.)
  if (domain === "localhost" || domain === "127.0.0.1") {
    const fake = process.env.NEXT_PUBLIC_FAKE_DOMAIN || "freshmode.fr";
    domain = normalizeDomain(fake);
  }

  // 2) tentative "shop by domain" (logique historique)
  const { data: byDomain, error: byDomainErr } = await admin
    .from("shops")
    .select("*")
    .eq("custom_domain", domain)
    .maybeSingle();

  if (!byDomainErr && byDomain?.id) {
    return NextResponse.json(byDomain);
  }

  // 3) backoffice central (ex: lumin33.fr) => on essaie cookie / owner
  // cookie: lumin_current_shop = shop_id
  const cookieShopId = req.cookies.get("lumin_current_shop")?.value || null;

  if (cookieShopId) {
    const { data: byCookie, error: byCookieErr } = await admin
      .from("shops")
      .select("*")
      .eq("id", cookieShopId)
      .maybeSingle();

    if (!byCookieErr && byCookie?.id) {
      return NextResponse.json(byCookie);
    }
  }

  // 4) si connecté => prendre une shop dont owner_id = user.id
  const supabase = await getRouteSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.id) {
    const { data: owned, error: ownedErr } = await admin
      .from("shops")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!ownedErr && owned?.id) {
      // on “mémorise” pour les prochaines requêtes
      const res = NextResponse.json(owned);
      res.cookies.set("lumin_current_shop", String(owned.id), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30, // 30 jours
      });
      return res;
    }
  }

  return NextResponse.json(
    { error: "Boutique introuvable", domain },
    { status: 404 }
  );
}
