// app/api/dashboard/list-users-access/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const shopId = url.searchParams.get("shop_id") || "";

    if (!shopId) {
      return NextResponse.json({ error: "shop_id required" }, { status: 400 });
    }

    // ✅ auth (session user)
    const supabase = await getRouteSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) throw error;
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    // service role
    const admin = createAdminClient();

    const { data: adminRow } = await admin
      .from("admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    const adminRole = (adminRow?.role ?? null) as string | null;
    const isGlobalAdmin = adminRole === "admin" || adminRole === "super_admin";

    if (!isGlobalAdmin) {
      const { data: myAccess } = await admin
        .from("dashboard_access")
        .select("role")
        .eq("shop_id", shopId)
        .eq("user_id", user.id)
        .maybeSingle();

      if ((myAccess?.role ?? null) !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const { data: list, error: listErr } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (listErr) throw listErr;

    const users = list?.users ?? [];
    const ids = users.map((u) => u.id);
    if (ids.length === 0) return NextResponse.json({ users: [] });

    const { data: accessRows, error: accessErr } = await admin
      .from("dashboard_access")
      .select("user_id, role, enabled_tabs")
      .eq("shop_id", shopId)
      .in("user_id", ids);

    if (accessErr) throw accessErr;

    const accessByUser = new Map(
      (accessRows ?? []).map((r) => [
        r.user_id,
        { role: r.role ?? "collaborateur", enabled_tabs: r.enabled_tabs ?? [] },
      ])
    );

    const cleaned = users.map((u) => {
      const access = accessByUser.get(u.id);
      return {
        id: u.id,
        email: u.email ?? "",
        role: access?.role === "admin" ? "admin" : "collaborateur",
        enabled_tabs: access?.enabled_tabs ?? [],
      };
    });

    return NextResponse.json({ users: cleaned });
  } catch (e) {
    console.error("list-users-access error:", e);
    return NextResponse.json({ users: [] }, { status: 500 });
  }
}
