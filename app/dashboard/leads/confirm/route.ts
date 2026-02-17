/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/leads/confirm/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function serviceSupabase() {
  return createClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function POST(req: NextRequest) {
  const supabase = serviceSupabase();
  const body = await req.json().catch(() => ({}));
  const order_id = String(body.order_id || "").trim();
  const action = String(body.action || "").trim(); // "cancel" | "restore"

  if (!order_id || !["cancel","restore"].includes(action)) {
    return NextResponse.json({ error: "order_id + action(cancel|restore) requis" }, { status: 400 });
  }

  const confirmation_sent_at =
    action === "cancel" ? null : new Date().toISOString();

  const { error } = await supabase
    .from("checkout_leads" as any)
    .update({ confirmation_sent_at } as any)
    .eq("order_id", order_id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, order_id, action });
}