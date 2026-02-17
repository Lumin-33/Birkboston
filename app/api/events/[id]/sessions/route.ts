// app/api/events/[id]/sessions/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/* ---------- Types ---------- */
type SessionRow = {
  id: string;
  event_id: string;
  starts_at: string | null;
  starts_at_label: string | null;
  seatmap_url: string | null;
  categories: any;      // JSON legacy
  is_active: boolean | null;
};

type Cat = {
  id: string;
  name: string;
  price: number;
  is_sold_out?: boolean;
  sold_out_message?: string | null;
};

/* ---------- Supabase (ANON en public) ---------- */
function supabaseAnon() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient<any>(url, key, {
    auth: { persistSession: false },
    global: { headers: { "X-Client-Info": "public-events-sessions-api" } },
  });
}

/* ---------- Utils ---------- */
const S = (v: any) => (v === null || v === undefined ? "" : String(v));

function slugify(x: string) {
  return S(x)
    .normalize("NFD")
    // @ts-ignore
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}
function tinyHash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36).slice(0, 6);
}
function stableCategoryId(name: string, price: number) {
  const base = `${slugify(name)}-${Math.round(Number(price) || 0)}`;
  return `${base}-${tinyHash(base)}`;
}
function normalizeCats(maybe: any): Cat[] {
  let arr = maybe;

  if (!Array.isArray(arr)) return [];
  return arr.map((c: any) => {
    const name = S(c?.name || "Catégorie");
    const price = Number.isFinite(Number(c?.price)) ? Number(c.price) : 0;
    const id = S(c?.id) || stableCategoryId(name, price); // id stable si manquant (sans écrire en DB)
    return {
      id,
      name,
      price,
      is_sold_out: !!c?.is_sold_out,
      sold_out_message:
        c?.sold_out_message !== undefined && c?.sold_out_message !== null
          ? S(c.sold_out_message)
          : null,
    };
  });
}

/* Next 15.3 : params peut être une Promise */
async function getParams(ctx: { params: { id: string } } | { params: Promise<{ id: string }> }) {
  const p: any = (ctx as any)?.params;
  return typeof p?.then === "function" ? await p : p;
}

/* ---------- Handler ---------- */
export async function GET(
  _req: Request,
  ctx: { params: { id: string } } | { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await getParams(ctx);              // ✅ params awaited
    if (!id) return NextResponse.json({ error: "Missing event id" }, { status: 400 });

    const sb = supabaseAnon();
    const { data, error } = await sb
      .from("event_sessions" as any)
      .select("id,event_id,starts_at,starts_at_label,seatmap_url,categories,is_active")
      .eq("event_id", id)
      .order("starts_at", { ascending: true });

    if (error) {
      console.error("[public/events/[id]/sessions] supabase error:", error);
      return NextResponse.json({ error: "Query error" }, { status: 400 });
    }

    const sessions = Array.isArray(data) ? (data as SessionRow[]) : [];
    const out = sessions.map((s) => ({
      id: s.id,
      event_id: s.event_id,
      starts_at: s.starts_at,
      starts_at_label: s.starts_at_label,
      seatmap_url: s.seatmap_url,
      is_active: !!s.is_active,
      categories: normalizeCats(s.categories),
    }));

    return new NextResponse(JSON.stringify(out), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  } catch (e: any) {
    console.error("[public/events/[id]/sessions] fatal:", e);
    return NextResponse.json({ error: e?.message || "Internal error" }, { status: 500 });
  }
}
