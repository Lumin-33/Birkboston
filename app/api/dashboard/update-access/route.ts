/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/dashboard/update-access/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const ALLOWED_TABS = new Set(["dashboard", "products", "orders", "stats", "settings"]);

function adminClient() {
  return createClient<Database>(SUPABASE_URL, SERVICE_ROLE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const shopId = String(body?.shop_id || "");
    const incoming = Array.isArray(body?.users) ? body.users : [];

    if (!shopId) {
      return NextResponse.json({ success: false, error: "shop_id required" }, { status: 400 });
    }

    const session = getRouteSupabaseClient(); // ✅ pas de await
    const { data: { user } } = await session.auth.getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthenticated" }, { status: 401 });
    }

    const admin = adminClient();

    // admin global ?
    const { data: adminRow } = await admin
      .from("admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle()
      .returns<{ role: string | null }>();

    const isGlobalAdmin = adminRow?.role === "admin" || adminRow?.role === "super_admin";

    // sinon, il faut être admin sur cette boutique
    if (!isGlobalAdmin) {
      const { data: myAccess } = await admin
        .from("dashboard_access")
        .select("role")
        .eq("shop_id", shopId)
        .eq("user_id", user.id)
        .maybeSingle()
        .returns<{ role: string | null }>();

      if (myAccess?.role !== "admin") {
        return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
      }
    }

    const payload = incoming.map((u: any) => ({
      shop_id: shopId,
      user_id: String(u.id),
      role: u.role === "admin" ? "admin" : "collaborateur",
      enabled_tabs: (Array.isArray(u.enabled_tabs) ? u.enabled_tabs : [])
        .filter((t: any) => typeof t === "string" && ALLOWED_TABS.has(t)),
    }));

    const { error } = await admin
      .from("dashboard_access")
      .upsert(payload, { onConflict: "shop_id,user_id" });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error("update-access error:", e);
    return NextResponse.json(
      { success: false, error: e?.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
