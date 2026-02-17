// app/api/dashboard/all-shops/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function GET(_req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  try {
    const { data, error } = await supabase
      .from("shops" as any)
      .select("id, name, slug, template, custom_domain, is_active")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) {
      console.error("Erreur lecture shops:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      shops: data || [],
      count: data?.length || 0,
    });
  } catch (err) {
    console.error("Erreur GET all-shops:", err);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des boutiques" },
      { status: 500 }
    );
  }
}
