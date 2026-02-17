// app/api/admin/stats/route.ts
import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabase.rpc("rpc_admin_stats_from_leads", {
      p_days: 30,
      p_tz: "Europe/Paris",
    });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      stats: data, // déjà au bon format pour ton front
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
