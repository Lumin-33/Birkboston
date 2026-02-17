//app/dashboard/events/[id]/sessions/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { randomUUID } from "crypto";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const { id } = params;
  const { data, error } = await supabase
    .from("event_sessions")
    .select("*")
    .eq("event_id", id)
    .order("starts_at", { ascending: true, nullsFirst: true });
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, items: data || [] });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await req.json();
    const row = {
      id: randomUUID(),
      event_id: id,
      starts_at: body.starts_at ?? null,
      starts_at_label: String(body.starts_at_label || ""),
      seatmap_url: body.seatmap_url || null,
      categories: Array.isArray(body.categories) ? body.categories : [],
    };
    if (!row.starts_at_label) {
      return NextResponse.json({ success: false, error: "starts_at_label is required" }, { status: 400 });
    }
    const { error } = await supabase.from("event_sessions").insert(row);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, id: row.id });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || "Unexpected error" }, { status: 500 });
  }
}
