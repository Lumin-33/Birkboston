/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/assign-shops/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const userId = String(body?.user_id || "").trim();
    const shopIds: string[] = Array.isArray(body?.shop_ids) ? body.shop_ids : [];
    const grantAccess = body?.grant_access !== false; // default true

    if (!userId || shopIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "user_id + shop_ids requis" },
        { status: 400 }
      );
    }

    // auth caller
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

    // global admin only
    const { data: adminRow, error: adminErr } = await admin
      .from("admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (adminErr) throw adminErr;

    const role = String(adminRow?.role || "");
    const isGlobalAdmin = role === "admin" || role === "super_admin";
    if (!isGlobalAdmin) {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    // assign owner
    const { error: updErr } = await admin
      .from("shops")
      .update({ owner_id: userId })
      .in("id", shopIds);

    if (updErr) throw updErr;

    if (grantAccess) {
      const enabled_tabs = [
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

      const upserts = shopIds.map((shop_id) => ({
        user_id: userId,
        shop_id,
        role: "admin",
        enabled_tabs,
      }));

      const { error: accErr } = await admin
        .from("dashboard_access")
        .upsert(upserts as any, { onConflict: "shop_id,user_id" } as any);

      if (accErr) throw accErr;
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error("assign-shops error:", e);
    return NextResponse.json(
      { success: false, error: e?.message || "assign failed" },
      { status: 500 }
    );
  }
}
