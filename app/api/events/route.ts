export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

/**
 * GET /api/events?shopId=... | shop_id=...
 *        &status=all|active
 *        &isActive=true|false
 *        &q=...&limit=200&offset=0
 *
 * Réponse: tableau d'events enrichis:
 * [
 *   {
 *     ...event,
 *     sessions: [{ id, starts_at, ..., categories: [{ id, name, price, ... }] }],
 *     indices: {
 *       months: [...],        // event_months_index (si présent)
 *       search: {...} | null, // event_search_index (si présent)
 *       agg: {...} | null     // event_sessions_agg (si présent)
 *     }
 *   }
 * ]
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const shopId = url.searchParams.get("shopId") || url.searchParams.get("shop_id");
    if (!shopId) {
      return NextResponse.json({ error: "Missing shopId" }, { status: 400 });
    }

    // Compat: status=active ou isActive=1 force le filtre actif
    const status = (url.searchParams.get("status") || "all").toLowerCase();
    const isActiveParam = url.searchParams.get("isActive");
    const onlyActive =
      status === "active" || isActiveParam === "true" || isActiveParam === "1";

    const qRaw = (url.searchParams.get("q") || "").trim();
    const limit = Math.min(1000, Math.max(1, Number(url.searchParams.get("limit") || "50")));
    const offset = Math.max(0, Number(url.searchParams.get("offset") || "0"));

    // ── 1) Base events
    let query = supabase
      .from("events")
      .select("*")
      .eq("shop_id", shopId);

    if (onlyActive) query = query.eq("is_active", true);

    if (qRaw) {
      const term = `%${qRaw.replace(/%/g, "")}%`;
      query = query.or(
        `artist.ilike.${term},city.ilike.${term},venue.ilike.${term},category.ilike.${term},slug.ilike.${term}`
      );
    }

    query = query
      .order("is_active", { ascending: false })
      .order("from_price", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + limit - 1);

    const { data: events, error: evErr } = await query;
    if (evErr) throw evErr;

    const items = Array.isArray(events) ? events : [];
    if (items.length === 0) {
      // On renvoie un tableau vide comme avant (compat UI)
      return NextResponse.json([]);
    }

    // ── 2) Sessions liées
    const eventIds = items.map((e) => e.id);
    const { data: sessions, error: sessErr } = await supabase
      .from("event_sessions")
      .select("id,event_id,starts_at,starts_at_label,seatmap_url,categories,is_active")
      .in("event_id", eventIds);
    if (sessErr) throw sessErr;

    const sessionsArr = Array.isArray(sessions) ? sessions : [];
    const sessionIds = sessionsArr.map((s) => s.id);

    // ── 3) Catégories “tables”
    const { data: catRows, error: catErr } = await supabase
      .from("event_session_categories")
      .select("id,session_id,name,price,is_sold_out,category_code,sold_out_message")
      .in("session_id", sessionIds);
    if (catErr) throw catErr;

    // Groupes catégories par session
    const catsBySession = new Map<string, any[]>();
    for (const c of catRows || []) {
      if (!catsBySession.has(c.session_id)) catsBySession.set(c.session_id, []);
      catsBySession.get(c.session_id)!.push({
        id: c.category_code || c.id,
        name: c.name,
        price: typeof c.price === "number" ? c.price : 0,
        is_sold_out: !!c.is_sold_out,
        sold_out_message: c.sold_out_message ?? null,
      });
    }

    // ── 4) Indices (facultatifs) : months, search, agg
    const [{ data: monthsIdx }, { data: searchIdx }, { data: aggIdx }] = await Promise.all([
      supabase
        .from("event_months_index")
        .select("*")
        .in("event_id", eventIds),
      supabase
        .from("event_search_index")
        .select("*")
        .in("event_id", eventIds),
      supabase
        .from("event_sessions_agg")
        .select("*")
        .in("event_id", eventIds),
    ]);

    const monthsByEvent = new Map<string, any>();
    for (const m of monthsIdx || []) {
      // on stocke tel quel (selon ton schéma, ex: {event_id, months: [...]})
      monthsByEvent.set(m.event_id, m);
    }
    const searchByEvent = new Map<string, any>();
    for (const s of searchIdx || []) searchByEvent.set(s.event_id, s);
    const aggByEvent = new Map<string, any>();
    for (const a of aggIdx || []) aggByEvent.set(a.event_id, a);

    // ── 5) Regrouper sessions (+ cat fallback JSON) par event
    const sessionsByEvent = new Map<string, any[]>();
    for (const s of sessionsArr) {
      // si pas de lignes cat, on retombe sur le JSON legacy de la session
      const cats =
        catsBySession.get(s.id) ||
        (Array.isArray(s.categories)
          ? s.categories.map((j: any) => ({
              id: j?.id || j?.category_code || j?.name,
              name: String(j?.name ?? "Catégorie"),
              price: Number.isFinite(Number(j?.price)) ? Number(j.price) : 0,
              is_sold_out: !!j?.is_sold_out,
              sold_out_message: j?.sold_out_message ?? null,
            }))
          : []);

      const entry = {
        id: s.id,
        starts_at: s.starts_at,
        starts_at_label: s.starts_at_label,
        seatmap_url: s.seatmap_url,
        is_active: !!s.is_active,
        categories: cats,
      };

      if (!sessionsByEvent.has(s.event_id)) sessionsByEvent.set(s.event_id, []);
      sessionsByEvent.get(s.event_id)!.push(entry);
    }

    // ── 6) Réponse enrichie (compat UI existante)
    const enriched = items.map((ev) => ({
      ...ev,
      sessions: sessionsByEvent.get(ev.id) || [],
      indices: {
        months: monthsByEvent.get(ev.id) || null,
        search: searchByEvent.get(ev.id) || null,
        agg: aggByEvent.get(ev.id) || null,
      },
    }));

    return NextResponse.json(enriched);
  } catch (err: any) {
    console.error("GET /api/events failed:", err?.message || err);
    return NextResponse.json({ error: "Internal error fetching events" }, { status: 500 });
  }
}
