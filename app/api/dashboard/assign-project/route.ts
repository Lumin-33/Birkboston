// app/api/dashboard/assign-project/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const _supabase = await getSupabaseClient();
    const supabase = _supabase as unknown as SupabaseClient<Database>;

    const body = await req.json();
    const { shopId, vercelProjectId } = body;

    if (!shopId || !vercelProjectId) {
      return NextResponse.json(
        { error: "Missing shopId or vercelProjectId" },
        { status: 400 }
      );
    }

    // 1. Get authenticated user
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Verify user owns this shop (via supplier relationship)
    const { data: shop, error: shopErr } = await supabase
      .from("shops")
      .select("supplier_id")
      .eq("id", shopId)
      .maybeSingle();

    if (shopErr || !shop) {
      return NextResponse.json(
        { error: "Shop not found" },
        { status: 404 }
      );
    }

    // 3. Verify supplier belongs to user
    const { data: supplier, error: supplierErr } = await supabase
      .from("suppliers")
      .select("id, email")
      .eq("id", (shop as { supplier_id: string }).supplier_id)
      .maybeSingle();

    const sup = supplier as { id: string; email: string } | null;
    if (supplierErr || !sup?.id || sup.email !== user.email) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    // 4. Update shop with vercel_project_id (relax types to avoid TS 'never')
    const { data: updated, error: updateErr } = await (supabase as SupabaseClient<any>)
      .from("shops" as any)
      .update({ vercel_project_id: vercelProjectId } as any)
      .eq("id", shopId)
      .select("id, name, vercel_project_id");

    if (updateErr) {
      console.error("Error updating shop:", updateErr);
      return NextResponse.json(
        { error: "Failed to assign project" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      shop: updated?.[0],
    });

  } catch (error: any) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
