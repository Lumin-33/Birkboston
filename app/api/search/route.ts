// app/api/search/route.ts
// Keep dynamic, but allow CDN to cache identical GETs briefly via Cache-Control headers we set below.
export const dynamic = "force-dynamic";
export const revalidate = 0; // route handler cache disabled; HTTP cache controlled via headers

import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/proxy";

type SearchRow = {
  id: string;
  slug: string;
  title: string | null;
  artist: string | null;
  venue: string | null;
  city: string | null;
  image_url: string | null;
  images: any;
  date_range: string | null;
  from_price_euros: number | null;
  first_session_at: string | null;
  last_session_at: string | null;
  created_at: string | null;
};

function ensureStr(x: any) { return typeof x === "string" ? x : x == null ? "" : String(x); }
// Escape LIKE special chars and backslash: %, _, \
function sqlLike(val: string) { return `%${val.replace(/[\\%_]/g, (m) => `\\${m}`)}%`; }

const MAX_QUERY_LEN = 64;
function isSafeQuery(q: string): boolean {
  // Disallow PostgREST or(...) grammar tokens and control chars to avoid parse issues
  if (q.length > MAX_QUERY_LEN) return false;
  if (/[(),\\]/.test(q)) return false; // comma, parens, backslash
  if (/[\u0000-\u001F\u007F]/.test(q)) return false; // control chars
  return true;
}

function getClientIp(req: NextRequest): string {
  // Prefer standard proxy headers first
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  const xrip = req.headers.get("x-real-ip");
  if (xrip) return xrip.trim();
  // NextRequest may expose ip in some runtimes
  // @ts-ignore
  if ((req as any).ip && typeof (req as any).ip === "string") return (req as any).ip;
  return "unknown";
}

const CACHE_SECONDS = 30; // short-lived cache to protect backend under load
const MAX_EVENTS_SCAN = 1000; // reduced from 5000
const MAX_SESSIONS_SCAN = 3000; // reduced from 20000
const MAX_OFFSET = 1000;

function pickImage(row: any): string | null {
  if (typeof row?.image_url === "string" && row.image_url) return row.image_url;
  if (typeof row?.image === "string" && row.image) return row.image;
  const raw = row?.images;
  if (Array.isArray(raw) && raw.length) return typeof raw[0] === "string" ? raw[0] : raw[0]?.url ?? null;
  if (typeof raw === "string") {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) return typeof arr[0] === "string" ? arr[0] : arr[0]?.url ?? null;
    } catch {}
  }
  return null;
}

function monthKeyFromISO(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  return `${y}-${String(m).padStart(2, "0")}`; // YYYY-MM
}
function monthLabelFR(key: string) {
  const [y, m] = key.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  const label = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(d);
  return label.toUpperCase();
}
function buildDateRangeFRBounds(firstIso: string | null, lastIso: string | null) {
  if (!firstIso || !lastIso) return null;
  const first = new Date(firstIso);
  const last = new Date(lastIso);
  if (Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) return null;
  const fmt = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
  return first.getTime() === last.getTime()
    ? fmt.format(first)
    : `Du ${fmt.format(first)} au ${fmt.format(last)}`;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const shopSlug = (searchParams.get("shop") || process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "acces-concert").toLowerCase();
    const qRaw   = ensureStr(searchParams.get("q")).trim();
    const city   = ensureStr(searchParams.get("city")).trim();
    const month  = ensureStr(searchParams.get("month")).trim(); // attendu: YYYY-MM
    const limit  = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 24)));
    const offset = Math.min(MAX_OFFSET, Math.max(0, Number(searchParams.get("offset") || 0)));

    // Basic input guardrails: require at least one of q or city; enforce minimal length to avoid massive scans
    if (!qRaw && !city) {
      return NextResponse.json(
        { ok: false, error: "Paramètre requis: q ou city" },
        { status: 400, headers: { "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS * 2}` } }
      );
    }
    if (qRaw && qRaw.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Paramètre q trop court (min 2 caractères)" },
        { status: 400, headers: { "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS * 2}` } }
      );
    }
    if (city && city.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Paramètre city trop court (min 2 caractères)" },
        { status: 400, headers: { "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS * 2}` } }
      );
    }
    if (month) {
      const monthOk = /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
      if (!monthOk) {
        return NextResponse.json(
          { ok: false, error: "Paramètre month invalide (YYYY-MM)" },
          { status: 400, headers: { "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS * 2}` } }
        );
      }
    }

    // Rate limit by IP and shop to prevent uncontrolled resource consumption
    const ip = getClientIp(req);
    const rlKey = `search:${shopSlug}:${ip}`;
    const rl = await checkRateLimit(rlKey);
    if (!rl.success) {
      return NextResponse.json(
        { ok: false, error: "Trop de requêtes, réessayez plus tard" },
        { status: 429, headers: { "Retry-After": "10", "Cache-Control": "no-store" } }
      );
    }

    // 1) shop
    // Use the public/anon Supabase client for public search endpoint to avoid exposing service role capabilities.
    const publicSupabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "");

    // Validate query content against grammar tokens that could break PostgREST .or(...) usage
    if (qRaw && !isSafeQuery(qRaw)) {
      return NextResponse.json({ ok: false, error: "Paramètre q invalide" }, { status: 400 });
    }
    if (city && !isSafeQuery(city)) {
      return NextResponse.json({ ok: false, error: "Paramètre city invalide" }, { status: 400 });
    }

    const { data: shop, error: shopErr } = await publicSupabase
      .from("shops")
      .select("id, slug")
      .eq("slug", shopSlug)
      .maybeSingle();
    if (shopErr) return NextResponse.json({ ok: false, error: shopErr.message }, { status: 500 });
    if (!shop?.id) return NextResponse.json({ ok: false, error: "Shop introuvable" }, { status: 404 });

    // Helpers to apply filters consistently on views
    const applySearchFilters = (q: any) => {
      let qb = q.eq("shop_id", shop.id);
      if (qRaw) {
        const l = sqlLike(qRaw);
        qb = qb.or([
          `artist.ilike.${l}`,
          `title.ilike.${l}`,
          `city.ilike.${l}`,
          `venue.ilike.${l}`,
          `slug.ilike.${l}`,
        ].join(","));
      }
      if (city) qb = qb.ilike("city", sqlLike(city));
      if (month) qb = qb.contains("months", [month]);
      return qb;
    };

    // Total + page rows directly from pre-aggregated view
    const pageQuery = applySearchFilters(
      supabase
        .from("event_search_index")
        .select("id, slug, title, artist, venue, city, image_url, images, date_range, from_price_euros, first_session_at, last_session_at, created_at", { count: "exact" })
        .order("from_price_euros", { ascending: true, nullsFirst: true })
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1)
    );
    const { data: pageRows, count: total, error: pageErr } = await pageQuery as any;
    if (pageErr) return NextResponse.json({ ok: false, error: pageErr.message }, { status: 500 });
    const events = (pageRows || []) as SearchRow[];

    // Fetch minimal metadata (type/category) from events table for the page rows
    // so we can compute an explicit `is_festival` flag for the client.
    const evIds = events.map((r) => r.id).filter(Boolean);
    const metaMap = new Map<string, { type?: string; category?: string; is_festival?: boolean }>();
    if (evIds.length) {
      const { data: metaRows, error: metaErr } = await supabase
        .from("events")
        .select("id, type, category")
        .in("id", evIds)
        .limit(evIds.length);
      if (!metaErr && Array.isArray(metaRows)) {
        for (const m of metaRows) {
          const type = (m as any).type ?? "";
          const category = (m as any).category ?? "";
          const isFestival =
            (typeof type === "string" && type.toLowerCase() === "festival") ||
            (typeof category === "string" && category.toLowerCase().includes("festival"));
          metaMap.set((m as any).id, { type, category, is_festival: isFestival });
        }
      }
    }

    // Facet months via month index view with same filters. If a month is selected, facet reflects that subset.
    let monthsFacet: { key: string; label: string; count: number }[] = [];
    {
      let mfQ = supabase
        .from("event_months_index")
        .select("month, title, artist, venue, city, slug, shop_id");
      // Apply q/city filters by reusing logic (cannot use months contains here)
      let qb: any = mfQ.eq("shop_id", shop.id);
      if (qRaw) {
        const l = sqlLike(qRaw);
        qb = qb.or([
          `artist.ilike.${l}`,
          `title.ilike.${l}`,
          `city.ilike.${l}`,
          `venue.ilike.${l}`,
          `slug.ilike.${l}`,
        ].join(","));
      }
      if (city) qb = qb.ilike("city", sqlLike(city));
      if (month) qb = qb.eq("month", month);
      const { data: monthRows, error: mfErr } = await qb.limit(10000);
      if (mfErr) return NextResponse.json({ ok: false, error: mfErr.message }, { status: 500 });
      const map = new Map<string, number>();
      for (const r of monthRows || []) {
        const k = ensureStr((r as any).month);
        if (!k) continue;
        map.set(k, (map.get(k) || 0) + 1);
      }
      monthsFacet = [...map.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, count]) => ({ key, label: monthLabelFR(key), count }));
    }

    // Facet cities based on filtered events (same filters), limited sample
    let citiesFacet: { name: string; count: number }[] = [];
    {
      const { data: cityRows, error: cfErr } = await applySearchFilters(
        supabase.from("event_search_index").select("city").order("city", { ascending: true }).limit(MAX_EVENTS_SCAN)
      );
      if (cfErr) return NextResponse.json({ ok: false, error: cfErr.message }, { status: 500 });
      const map = new Map<string, number>();
      for (const r of cityRows || []) {
        const c = ensureStr((r as any).city).trim();
        if (!c) continue;
        map.set(c, (map.get(c) || 0) + 1);
      }
      citiesFacet = [...map.entries()]
        .sort(([a], [b]) => a.localeCompare(b, "fr"))
        .map(([name, count]) => ({ name, count }));
    }

    // Normalisation sortie à partir de la vue
    const out = events.map((ev) => {
      const computedDateRange = buildDateRangeFRBounds(ev.first_session_at, ev.last_session_at);
      const min = ev.from_price_euros ?? null;
      return {
        id: ev.id,
        slug: ev.slug,
        artist: ev.artist || ev.title || "Événement",
        name: ev.title || ev.artist || "Événement",
        city: ev.city || null,
        venueName: ev.venue || null,
        image_url: pickImage(ev),
        dateRange: ev.date_range || computedDateRange || null,
        first_session_at: ev.first_session_at || null,
        last_session_at: ev.last_session_at || null,
        min_price: min,
        // explicit festival flag computed from events.type / events.category
        is_festival: metaMap.get(ev.id as string)?.is_festival || false,
      };
    });

    return NextResponse.json({
      ok: true,
      shop: { id: shop.id, slug: shop.slug },
      total: total || 0,
      facets: {
        months: monthsFacet,   // [{ key:"2025-09", label:"SEPTEMBRE 2025", count }]
        cities: citiesFacet,   // [{ name:"Paris", count }]
      },
      events: out,
    }, {
      headers: {
        // CDN-friendly short cache to absorb bursts of identical queries
        "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS * 2}`,
      }
    });
  } catch (e: any) {
    console.error("[/api/search] fatal:", e);
    return NextResponse.json({ ok: false, error: "Unexpected error", events: [] }, { status: 500 });
  }
}
