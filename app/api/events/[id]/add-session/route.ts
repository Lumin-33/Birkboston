export const runtime = "nodejs";

import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { randomUUID } from "crypto";

export async function POST(req: Request, { params }: { params: { eventId: string } }) {
  try {
    const { eventId } = params;
    if (!eventId) return NextResponse.json({ success:false, error:"Missing eventId" }, { status:400 });

    const formData = await req.formData();
    const starts_at = formData.get("starts_at") ? new Date(String(formData.get("starts_at"))).toISOString() : null;
    const starts_at_label = (formData.get("starts_at_label") as string) || null;
    const seatmap_url = (formData.get("seatmap_url") as string) || null;
    const is_active = String(formData.get("is_active") || "true") === "true";

    // categories en JSON, prix attendus en euros -> convertit en cents
    let categories: any[] = [];
    try {
      const raw = formData.get("categories");
      const arr = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : [];
      categories = Array.isArray(arr)
        ? arr.map((c) => ({ ...c, price: Math.round(Number(c?.price || 0) * 100) }))
        : [];
    } catch {}

    const { error } = await supabase.from("event_sessions").insert({
      id: randomUUID(),
      event_id: eventId,
      starts_at,
      starts_at_label,
      seatmap_url,
      categories,
      is_active,
    });

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (e:any) {
    console.error(e);
    return NextResponse.json({ success:false, error: e?.message || "Unexpected error" }, { status:500 });
  }
}
