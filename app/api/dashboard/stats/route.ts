/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/dashboard/stats/route.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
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

  // "localhost:3000" -> "localhost"
  return v.split("/")[0].split(":")[0];
}

async function getCurrentShopId(req: NextRequest) {
  // ✅ Vercel: x-forwarded-host est souvent le plus fiable
  const xfHost = req.headers.get("x-forwarded-host");
  const host = req.headers.get("host");
  const fallback = req.nextUrl?.hostname || "";

  let domain = normalizeDomain(xfHost || host || fallback);

  if (domain === "localhost" || domain === "127.0.0.1" || domain === "") {
    const fake = process.env.NEXT_PUBLIC_FAKE_DOMAIN || "freshmode.fr";
    domain = normalizeDomain(fake);
  }

  const admin = createAdminClient();
  const { data: shop, error } = await admin
    .from("shops")
    .select("id, custom_domain")
    .eq("custom_domain", domain)
    .maybeSingle();

  if (error || !shop?.id) return null;
  return String(shop.id);
}

export async function GET(req: NextRequest) {
  try {
    // session user
    const supabase = await getRouteSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr) throw authErr;
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthenticated" },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    // ✅ 1) déterminer global admin en premier
    const { data: adminRow } = await admin
      .from("admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    const adminRole = (adminRow?.role ?? null) as string | null;
    const isGlobalAdmin = adminRole === "admin" || adminRole === "super_admin";

    // ✅ 2) shop courant (optionnel si global admin)
    const shopId = await getCurrentShopId(req);

    if (!shopId && !isGlobalAdmin) {
      return NextResponse.json(
        { success: false, error: "No shop" },
        { status: 400 }
      );
    }

    // check accès stats si pas global admin
    if (!isGlobalAdmin) {
      const { data: accessRow } = await admin
        .from("dashboard_access")
        .select("role, enabled_tabs")
        .eq("shop_id", shopId!)
        .eq("user_id", user.id)
        .maybeSingle();

      const shopRole = (accessRow?.role ?? "collaborateur") as
        | "admin"
        | "collaborateur";

      const enabledTabs = Array.isArray(accessRow?.enabled_tabs)
        ? accessRow!.enabled_tabs
        : [];

      const canSeeStats = shopRole === "admin" || enabledTabs.includes("stats");
      if (!canSeeStats) {
        return NextResponse.json(
          { success: false, error: "Forbidden" },
          { status: 403 }
        );
      }
    }

    // query params (optionnel)
    const url = new URL(req.url);
    const days = Math.max(
      1,
      Math.min(365, Number(url.searchParams.get("days") || "30"))
    );
    const tz = (url.searchParams.get("tz") || "Europe/Paris").trim();

    // ✅ Appel RPC: global ou shop-scoped
    const rpcArgs = {
      p_shop_id: isGlobalAdmin ? null : shopId,
      p_days: days,
      p_tz: tz,
    };

    const { data: rpcData, error: rpcErr } = await admin.rpc(
      "rpc_admin_stats_from_leads",
      rpcArgs as any
    );

    if (rpcErr) throw rpcErr;

    return NextResponse.json({
      success: true,
      shop_id: shopId ?? null,
      is_global_admin: isGlobalAdmin,
      stats:
        rpcData ??
        {
          totalOrders: 0,
          totalRevenue: 0,
          averageOrderAmount: 0,
          totalCustomers: 0,
          totalItemsSold: 0,
          revenueToday: 0,
          ordersToday: 0,
          revenueThisWeek: 0,
          ordersThisWeek: 0,
          averageRevenuePerDay: 0,
          revenueHistory: [],
          caByShopChart: [],
          csv: "date,orders,revenue\n",
        },
    });
  } catch (e: any) {
    console.error("dashboard stats error:", e);
    return NextResponse.json(
      { success: false, error: e?.message || "stats failed" },
      { status: 500 }
    );
  }
}
