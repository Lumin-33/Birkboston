export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const publicSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function ensureStr(x: any) { return typeof x === "string" ? x : x == null ? "" : String(x); }
function sqlPrefix(val: string) { return `${val.replace(/[\\%_]/g, (m) => `\\${m}`)}%`; }

function isSafeQuery(q: string) {
  if (!q) return true;
  if (q.length > 64) return false;
  // disallow commas, parentheses, backslash and control chars which could be used in PostgREST grammar
  return !/[,()\\\u0000-\u001F]/.test(q);
}

function monthLabelFR(y: number, m: number) {
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" })
    .format(d)
    .toUpperCase();
}
function monthKey(y: number, m: number) {
  return `${y}-${String(m).padStart(2, "0")}`;
}
function parseMonthText(q: string) {
  // map FR -> 1..12
  const map: Record<string, number> = {
    jan:1, fev:2, fév:2, mar:3, avr:4, mai:5, jun:6, juin:6, jui:7, juil:7,
    aou:8, août:8, sep:9, sept:9, oct:10, nov:11, dec:12, déc:12
  };
  const n = q.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  for (const k of Object.keys(map)) if (n.startsWith(k)) return map[k];
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const hostHeader = req.headers.get("host") || "";
    const host = hostHeader.split(":")[0];

    // Determine shop slug: prefer Host -> custom_domain or slug. Only allow ?shop override on localhost for local testing.
    let shopSlug = (process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "acces-concert").toLowerCase();
    const shopParam = ensureStr(searchParams.get("shop")).trim();

    if (host && !host.startsWith("localhost") && host !== "127.0.0.1") {
      // try find shop by custom_domain
      const byDomain = await publicSupabase
        .from("shops")
        .select("id, slug")
        .eq("custom_domain", host)
        .maybeSingle();
      if (byDomain.data?.slug) shopSlug = String(byDomain.data.slug).toLowerCase();
      else {
        const bySlug = await publicSupabase
          .from("shops")
          .select("id, slug")
          .eq("slug", host)
          .maybeSingle();
        if (bySlug.data?.slug) shopSlug = String(bySlug.data.slug).toLowerCase();
      }
    } else if (shopParam) {
      shopSlug = shopParam.toLowerCase();
    }

    const qRaw = ensureStr(searchParams.get("q")).trim();
    const q = qRaw.normalize("NFD").replace(/\p{Diacritic}/gu, "");
    if (!isSafeQuery(q)) return NextResponse.json({ ok:false, error: "Requête invalide" }, { status:400 });
    const limit = Math.min(10, Math.max(3, Number(searchParams.get("limit") || 6)));

    // Shop
    const debug = ensureStr(searchParams.get("debug")) === "1" || ensureStr(searchParams.get("debug")).toLowerCase() === "true";
    const { data: shop, error: shopErr } = await publicSupabase
      .from("shops")
      .select("id, slug")
      .eq("slug", shopSlug)
      .maybeSingle();
    if (shopErr) return NextResponse.json({ ok:false, error: shopErr.message }, { status:500 });
    if (!shop?.id) {
      const defaultShop = (process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "acces-concert").toLowerCase();
      const debugInfo: any = {
        hostHeader,
        host,
        shopParam,
        attemptedShopSlug: shopSlug,
        defaultShop,
      };
      if (debug) {
        console.debug("[/api/search-suggest] shop not found", debugInfo);
        return NextResponse.json({ ok:false, error: "Shop introuvable", debug: debugInfo }, { status:404 });
      }
      return NextResponse.json({ ok:false, error: "Shop introuvable" }, { status:404 });
    }

    // Rien tapé → on renvoie juste les mois disponibles (prochains 12-18 mois) + rien d’autre.
    const wantAllMonthsOnly = q.length === 0;

    // ---- ARTISTES / LIEUX / VILLES (prefix ilike) ----
    // Also fetch festival artists (if any) to include in artist suggestions
    const [artistsRes, venuesRes, citiesRes, festArtistsRes] = await Promise.all([
  q ? publicSupabase.from("events")
    .select("artist")
    .eq("shop_id", shop.id)
    .eq("is_active", true)
    .ilike("artist", sqlPrefix(q))
    .not("artist", "is", null)
    .limit(limit) : Promise.resolve({ data: [] as any[], error: null }),
  q ? publicSupabase.from("events")
    .select("venue")
    .eq("shop_id", shop.id)
    .eq("is_active", true)
    .ilike("venue", sqlPrefix(q))
    .not("venue", "is", null)
    .limit(limit) : Promise.resolve({ data: [] as any[], error: null }),
  q ? publicSupabase.from("events")
    .select("city")
    .eq("shop_id", shop.id)
    .eq("is_active", true)
    .ilike("city", sqlPrefix(q))
    .not("city", "is", null)
    .limit(limit) : Promise.resolve({ data: [] as any[], error: null }),
  // Query festival_artistes table for artist names (column `name`) matching the prefix.
  q ? publicSupabase.from("festival_artistes")
    .select("name")
    .eq("shop_id", shop.id)
    .ilike("name", sqlPrefix(q))
    .not("name", "is", null)
    .limit(limit) : Promise.resolve({ data: [] as any[], error: null }),
    ]);

    // Combine artists from events and festival_artistes, dedupe and trim
    const eventArtists = (artistsRes.data || []).map((r: any) => (r.artist || "").trim()).filter(Boolean);
  const festArtists = (festArtistsRes?.data || []).map((r: any) => (r.name || "").trim()).filter(Boolean);
    const combinedArtists = Array.from(new Set([...eventArtists, ...festArtists]));
    const artists = combinedArtists.slice(0, limit);

    const venues = Array.from(
      new Set((venuesRes.data || []).map((r: any) => (r.venue || "").trim()).filter(Boolean))
    ).slice(0, limit);

    const cities = Array.from(
      new Set((citiesRes.data || []).map((r: any) => (r.city || "").trim()).filter(Boolean))
    ).slice(0, limit);

    // ---- MOIS dispo à partir des sessions actives (prochaines 24 mois) ----
    const now = new Date();
    const fromISO = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    const to = new Date(Date.UTC(now.getUTCFullYear()+2, now.getUTCMonth(), 1)).toISOString();

    // 1) Récupérer IDs events du shop (limite large mais bornée)
    const evIdsRes = await publicSupabase
      .from("events")
      .select("id")
      .eq("shop_id", shop.id)
      .eq("is_active", true)
      .limit(10000);
    const evIds = (evIdsRes.data || []).map((r: any) => r.id as string);
    let months: { key:string; label:string; count:number }[] = [];

    if (evIds.length) {
      const sesRes = await publicSupabase
        .from("event_sessions")
        .select("event_id, starts_at, is_active")
        .in("event_id", evIds)
        .eq("is_active", true)
        .gte("starts_at", fromISO)
        .lt("starts_at", to)
        .limit(20000);

      const counts = new Map<string, number>();
      for (const s of (sesRes.data || [])) {
        const d = s.starts_at ? new Date(s.starts_at) : null;
        if (!d) continue;
        const y = d.getUTCFullYear();
        const m = d.getUTCMonth()+1;
        const key = monthKey(y,m);
        counts.set(key, (counts.get(key)||0)+1);
      }
      months = [...counts.entries()]
        .sort(([a],[b]) => a.localeCompare(b))
        .map(([key,count]) => {
          const [yS,mS] = key.split("-");
          return { key, label: monthLabelFR(Number(yS), Number(mS)), count };
        });

      // Filtrage par texte tapé (si l’utilisateur tape “sept” → ne montrer que les mois correspondants)
      if (!wantAllMonthsOnly && q) {
        const wantedNum = parseMonthText(q) ?? null;
        const nq = q.toLowerCase();
        months = months.filter(m =>
          (wantedNum && Number(m.key.slice(5,7)) === wantedNum) ||
          m.label.toLowerCase().includes(nq)
        );
      }
    }

    return NextResponse.json({
      ok: true,
      artists,
      venues,
      cities,
      months,
    });
  } catch (e:any) {
    console.error("[/api/search-suggest] fatal:", e);
    return NextResponse.json({ ok:false, artists:[], venues:[], cities:[], months:[] }, { status:500 });
  }
}
