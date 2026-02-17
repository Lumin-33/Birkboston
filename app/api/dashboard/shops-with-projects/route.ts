// app/api/dashboard/shops-with-projects/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function GET(req: NextRequest) {
  try {
    const _supabase = await getSupabaseClient();
    const supabase = _supabase as unknown as SupabaseClient<Database>;

    // 1. Get authenticated user
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user?.id || !user.email) {
      return NextResponse.json(
        { error: "Unable to identify user from session" },
        { status: 401 }
      );
    }

    // 2. Get supplier ID by email
    const { data: supplier, error: supplierErr } = await supabase
      .from("suppliers")
      .select("id")
      .eq("email", user.email)
      .maybeSingle();

    const sup = supplier as { id: string } | null;
    if (supplierErr || !sup?.id) {
      return NextResponse.json(
        { error: "Supplier not found" },
        { status: 404 }
      );
    }

    // 3. Get all shops for this supplier
    const { data: shops, error: shopsErr } = await supabase
      .from("shops")
      .select("id, name, vercel_project_id, custom_domain")
      .eq("supplier_id", sup.id)
      .order("created_at", { ascending: false });

    if (shopsErr) {
      console.error("Error fetching shops:", shopsErr);
      return NextResponse.json(
        { error: "Failed to fetch shops" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      shops: shops || [],
      supplierId: sup.id,
    });

  } catch (error: any) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
