// app/api/dashboard/me/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

export async function GET() {
  try {
    const supabase = getRouteSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) throw error;
    if (!user) return NextResponse.json({}, { status: 401 });

    // service role (admins)
    const admin = createAdminClient();
    const { data: adminRow, error: adminErr } = await admin
      .from("admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminErr) throw adminErr;

    const role = (adminRow?.role ?? null) as string | null;
    const isGlobalAdmin = role === "admin" || role === "super_admin";
    const isSuperAdmin = role === "super_admin";

    return NextResponse.json({
      id: user.id,
      email: user.email,
      role, // "admin" | "super_admin" | null
      is_global_admin: isGlobalAdmin,
      is_super_admin: isSuperAdmin,
    });
  } catch (e) {
    console.error("GET /api/dashboard/me error:", e);
    return NextResponse.json({ error: "me failed" }, { status: 500 });
  }
}
