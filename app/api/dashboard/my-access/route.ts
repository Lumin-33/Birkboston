// app/api/dashboard/my-access/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

function normalizeDomain(input: string) {
  const v = (input || "").trim().replace(/^www\./, "");

  if (v.startsWith("http://") || v.startsWith("https://")) {
    try {
      return new URL(v).hostname.replace(/^www\./, "");
    } catch { }
  }

  return v.split("/")[0].split(":")[0];
}

function getRequestHost(req: NextRequest) {
  // Vercel / proxy: le host réel est souvent dans x-forwarded-host
  const xfHost = req.headers.get("x-forwarded-host");
  const host = req.headers.get("host");
  const raw = xfHost || host || req.nextUrl.hostname;
  return normalizeDomain(raw);
}

const ALL_TABS = [
  "dashboard",
  "shops",
  "events",
  "leads",
  "products",
  "stats",
  "orders",
  "suppliers",
  "videos",
  "settings",
  "access",
  "plug",
];

export async function GET(req: NextRequest) {
  try {
    // 1) session user
    const supabase = await getRouteSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) throw error;
    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const admin = createAdminClient();

    // 2) admin global ?
    const { data: adminRow } = await admin
      .from("admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    const adminRole = (adminRow?.role ?? null) as string | null;
    const isGlobalAdmin = adminRole === "admin" || adminRole === "super_admin";

    // 3) shop courante (résolution par domaine)
    let domain = getRequestHost(req);

    // Localhost fallback
    if (domain === "localhost" || domain === "127.0.0.1") {
      const fake = process.env.NEXT_PUBLIC_FAKE_DOMAIN || "freshmode.fr";
      domain = normalizeDomain(fake);
    }

    const { data: shopByDomain } = await admin
      .from("shops")
      .select("id, custom_domain")
      .eq("custom_domain", domain)
      .maybeSingle();

    // 4) Si aucune shop trouvée sur domaine :
    // - si global admin => fallback sur une shop par défaut (env ou 1ère shop)
    // - sinon => 404
    let shopId: string | null = shopByDomain?.id ? String(shopByDomain.id) : null;

    if (!shopId) {
      if (!isGlobalAdmin) {
        return NextResponse.json(
          { error: "Boutique introuvable", domain },
          { status: 404 }
        );
      }

      const defaultDomain = process.env.NEXT_PUBLIC_DEFAULT_SHOP_DOMAIN
        ? normalizeDomain(process.env.NEXT_PUBLIC_DEFAULT_SHOP_DOMAIN)
        : null;

      if (defaultDomain) {
        const { data: shopDefault } = await admin
          .from("shops")
          .select("id, custom_domain")
          .eq("custom_domain", defaultDomain)
          .maybeSingle();

        if (shopDefault?.id) shopId = String(shopDefault.id);
      }

      // Si toujours pas, on prend la première shop existante (fallback ultime)
      if (!shopId) {
        const { data: firstShop } = await admin
          .from("shops")
          .select("id")
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (firstShop?.id) shopId = String(firstShop.id);
      }
    }

    // 5) Global admin => accès total (tabs complètes)
    if (isGlobalAdmin) {
      return NextResponse.json({
        shop_id: shopId, // ✅ plus null en prod (fallback)
        is_global_admin: true,
        role: "admin",
        enabled_tabs: ALL_TABS,
      });
    }

    // 6) Accès shop-scoped (dashboard_access)
    if (!shopId) {
      return NextResponse.json({ error: "No shop" }, { status: 400 });
    }

    const { data: accessRow } = await admin
      .from("dashboard_access")
      .select("role, enabled_tabs")
      .eq("shop_id", shopId)
      .eq("user_id", user.id)
      .maybeSingle();

    const role = (accessRow?.role ?? "collaborateur") as "admin" | "collaborateur";

    const enabledTabs = Array.isArray(accessRow?.enabled_tabs)
      ? accessRow.enabled_tabs
      : [];

    return NextResponse.json({
      shop_id: shopId,
      is_global_admin: false,
      role,
      enabled_tabs: enabledTabs,
    });
  } catch (e) {
    console.error("my-access error:", e);
    return NextResponse.json({ error: "my-access failed" }, { status: 500 });
  }
}
