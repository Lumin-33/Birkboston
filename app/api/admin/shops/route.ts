/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/shops/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

export async function GET() {
  try {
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

    const { data: shops, error } = await admin
      .from("shops")
      .select("id,name,custom_domain,owner_id,created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ success: true, shops: shops ?? [] });
  } catch (e: any) {
    console.error("admin shops error:", e);
    return NextResponse.json(
      { success: false, error: e?.message || "shops failed" },
      { status: 500 }
    );
  }
}
