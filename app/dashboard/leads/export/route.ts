/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/leads/export/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function serviceSupabase() {
  return createClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const statusParam = (searchParams.get("status") || "").trim();
  const q = (searchParams.get("q") || "").trim();

  const statuses = statusParam
    ? statusParam.split(",").map(s => s.trim()).filter(Boolean)
    : [];

  const supabase = serviceSupabase();
  let query = supabase.from("checkout_leads" as any).select("*").limit(5000); // hard cap export

  if (statuses.length) query = query.in("status", statuses as any);

  if (q) {
    const like = `%${q}%`;
    query = query.or(
      [
        `email.ilike.${like}`,
        `order_id.ilike.${like}`,
        `lead_human_order_id.ilike.${like}`,
      ].join(",")
    );
  }

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = data || [];

  const headers = [
    "id","order_id","lead_human_order_id","status","amount","email",
    "first_name","last_name","created_at","confirmation_sent_at","refunded_at","refund_id","payment_intent","charge_id",
    "shop_id","shop_domain"
  ];

  const esc = (v: any) => {
    if (v == null) return "";
    const s = String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const body =
    [headers.join(",")]
      .concat(
        rows.map((r: any) =>
          headers.map(h => esc(r[h])).join(",")
        )
      )
      .join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads_export.csv"`,
    },
  });
}