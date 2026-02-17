// app/api/dashboard/events/[eventId]/sessions/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/* ---------------------------------------------
   TYPES
--------------------------------------------- */
type SessionRow = {
  id: string;
  event_id: string;
  starts_at: string | null;
  starts_at_label: string | null;
  seatmap_url: string | null;
  categories: any;
  is_active: boolean;
};

type Cat = {
  id: string;
  name: string;
  price: number;
  is_sold_out: boolean;
  sold_out_message: string | null;
};

/* ---------------------------------------------
   SUPABASE ADMIN
--------------------------------------------- */
function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createClient(url, key, {
    auth: { persistSession: false },
    global: { headers: { "X-Client-Info": "events-sessions-api" } },
  });
}

/* ---------------------------------------------
   HELPERS
--------------------------------------------- */
const toStr = (v: any) => (v === null || v === undefined ? "" : String(v));

function normalizeCategories(arr: any): Cat[] {
  if (!Array.isArray(arr)) return [];

  return arr.map((c: any) => ({
    id: toStr(c.id),
    name: toStr(c.name),
    price: Number(c.price) || 0,
    is_sold_out: c?.is_sold_out === true,
    sold_out_message:
      c?.sold_out_message !== undefined && c?.sold_out_message !== null
        ? toStr(c.sold_out_message)
        : null,
  }));
}

/* ---------------------------------------------
   SIMPLE CACHE
--------------------------------------------- */
(globalThis as any).__sessionsCache ??= new Map();
const CACHE_TTL = 5000;

function cacheGet(key: string) {
  const entry = (globalThis as any).__sessionsCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) return null;
  return entry.data;
}

function cacheSet(key: string, data: any) {
  (globalThis as any).__sessionsCache.set(key, { ts: Date.now(), data });
}

/* ---------------------------------------------
   GET SESSIONS
--------------------------------------------- */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await ctx.params;
    if (!eventId) {
      return NextResponse.json({ error: "Missing eventId" }, { status: 400 });
    }

    // Cache
    const cached = cacheGet(eventId);
    if (cached) return NextResponse.json(cached);

    const supabase = supabaseAdmin();
    const { data, error } = await supabase
      .from("event_sessions")
      .select(
        "id, event_id, starts_at, starts_at_label, seatmap_url, categories, is_active"
      )
      .eq("event_id", eventId)
      .order("starts_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const sessions = Array.isArray(data) ? (data as SessionRow[]) : [];

    const response = sessions.map((s) => ({
      id: s.id,
      event_id: s.event_id,
      starts_at: s.starts_at,
      starts_at_label: s.starts_at_label,
      seatmap_url: s.seatmap_url,
      is_active: !!s.is_active,
      categories: normalizeCategories(s.categories),
    }));

    cacheSet(eventId, response);

    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Internal error" },
      { status: 500 }
    );
  }
}
