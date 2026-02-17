// app/api/pending-order-item/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function isUuid(v?: string | null) {
  return !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}
function toNum(n: any, d = 0) {
  const v = Number(n);
  return Number.isFinite(v) ? v : d;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const order_id = String(body.order_id || "").trim();
    if (!order_id) {
      return NextResponse.json({ error: "order_id requis" }, { status: 400 });
    }

    const product_id = isUuid(body.product_id) ? body.product_id : null;
    const title_snapshot = body.title_snapshot ?? body.product_name ?? "";
    const product_name = String(body.product_name ?? title_snapshot ?? "");
    const image_url_snapshot = body.image_url_snapshot ?? body.image ?? null;
    const size = body.size != null ? String(body.size) : null;
    const quantity = Math.max(1, toNum(body.quantity, 1));

    // NUMERIC en € (on force number)
    const unit_price =
      body.unit_price != null ? Number(body.unit_price) : null;
    const total_price =
      body.total_price != null
        ? Number(body.total_price)
        : unit_price != null
        ? Number((unit_price * quantity).toFixed(2))
        : null;

    const category = body.category ?? "other";

    // Client typé puis casté localement pour neutraliser les overloads "never"
    const _supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );
    const supabase = _supabase as unknown as SupabaseClient<Database>;

    // Payload souple (certains champs n’existent peut-être pas dans le type généré)
    const insertRow: any = {
      order_id,
      product_id,
      product_name,
      title_snapshot,
      image_url_snapshot,
      size,
      quantity,
      unit_price,
      total_price,
      category,
      // champs optionnels supplémentaires
      variant_id: body.variant_id ?? null,
      variant_label: body.variant_label ?? null,
      color: body.color ?? null,
      pairs: body.pairs ?? null, // JSONB
    };

    const { error } = await (supabase as any)
      .from("pending_order_items" as any)
      .insert([insertRow] as any);

    if (error) {
      console.error("❌ Erreur insert pending_order_items:", error, insertRow);
      return NextResponse.json({ error: "insert failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e) {
    console.error("❌ /api/pending-order-item:", e);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
