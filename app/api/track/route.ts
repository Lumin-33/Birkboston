// app/api/track/route.ts
import { NextResponse } from "next/server";
import type { TrackingEvent } from "@/lib/tracking/types";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

export async function POST(request: Request) {
  try {
    const event: TrackingEvent = await request.json();
    const supabase =  await getRouteSupabaseClient(); // ✅

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const { data, error } = await supabase
      .from("tracking_events")
      .insert([
        {
          ...event,
          user_id: session?.user?.id ?? null,
        },
      ])
      .select();

    if (error) throw error;
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Erreur API tracking:", error);
    return NextResponse.json({ error: "Erreur lors du tracking" }, { status: 500 });
  }
}
