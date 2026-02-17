/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/home/best-sellers/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

type Lead = {
  id: string;
  created_at: string;
  status: string;
  shop_id: string | null;
  amount: number | null;
  products: any[] | null; // jsonb[]
};

type EventRow = {
  id: string;
  slug: string;
  artist: string;
  from_price: number | null;
  date_range: string | null;
  venue: string | null;
  city: string | null;
  category: string | null;
  flags: any | null;
  is_on_sale_soon: boolean | null;
  scarcity: number | null;
  created_at: string | null;
  image_url: string | null;
  images: any | null;
  is_active: boolean;
  shop_id: string | null;
};

function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient<any>(url, key, {
    auth: { persistSession: false },
    global: { headers: { "X-Client-Info": "best-sellers-api" } },
  });
}

const toMs = (d: string | number | Date) => new Date(d).getTime();
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** essaie d’extraire un identifiant d’event depuis un item produits */
function extractEventKey(p: any): { slug?: string; id?: string } {
  if (!p) return {};
  const get = (obj: any, ...keys: string[]) =>
    keys.reduce<any>((acc, k) => (acc && acc[k] != null ? acc[k] : undefined), obj);

  // chemins possibles fréquemment rencontrés
  const slug =
    get(p, "slug") ??
    get(p, "event_slug") ??
    get(p, "event", "slug") ??
    get(p, "product", "slug") ??
    undefined;

  const id =
    get(p, "event_id") ??
    get(p, "eventId") ??
    get(p, "event", "id") ??
    get(p, "product", "event_id") ??
    undefined;

  const out: any = {};
  if (typeof slug === "string" && slug.trim()) out.slug = slug.trim();
  if (typeof id === "string" && id.trim()) out.id = id.trim();
  return out;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const shopId = url.searchParams.get("shopId");
    const limit = Math.max(1, Math.min(50, Number(url.searchParams.get("limit") || 10))); // top N
    const days = Math.max(1, Math.min(365, Number(url.searchParams.get("days") || 90)));  // fenêtre
    const now = Date.now();
    const sinceIso = new Date(now - days * 24 * 3600 * 1000).toISOString();

    const supabase = supabaseAdmin();

    // 1) Leads payés récents
    const leadsQuery = supabase
      .from("checkout_leads")
      .select("id, created_at, status, shop_id, amount, products")
      .eq("status", "paid" as any)
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(5000);

    if (shopId) leadsQuery.eq("shop_id", shopId);

    const { data: leads, error: leadErr } = await leadsQuery;
    if (leadErr) {
      return NextResponse.json({ ok: false, error: leadErr.message }, { status: 400 });
    }

    const byKey: Record<
      string,
      { count: number; lastAt: number; amountSum: number; shopId?: string | null }
    > = {};

    const slugs = new Set<string>();
    const ids = new Set<string>();

    for (const l of (leads as Lead[]) || []) {
      const when = toMs(l.created_at);
      const arr = Array.isArray(l.products) ? l.products : [];
      for (const p of arr) {
        const { slug, id } = extractEventKey(p);
        if (!slug && !id) continue;

        const key = slug ? `slug:${slug}` : `id:${id}`;
        const entry = byKey[key] || { count: 0, lastAt: 0, amountSum: 0, shopId: l.shop_id };
        entry.count += 1;
        entry.lastAt = Math.max(entry.lastAt, when);
        // On tente de récupérer un montant de l'item (sinon on s'en fiche — le score prend surtout en compte count/recency)
        const itemAmount =
          Number(p?.amount) ||
          Number(p?.price) ||
          Number(p?.price_cents) / 100 ||
          0;
        entry.amountSum += Number.isFinite(itemAmount) ? itemAmount : 0;
        byKey[key] = entry;

        if (slug) slugs.add(slug);
        if (id) ids.add(id);
      }
    }

    if (!slugs.size && !ids.size) {
      return NextResponse.json({ ok: true, items: [], reason: "no_paid_leads_in_window" });
    }

    // 2) Récupérer les events correspondants (actifs)
    const chunks = <T,>(a: T[], n = 300) =>
      Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n));

    const found: EventRow[] = [];

    // par slug
    if (slugs.size) {
      for (const part of chunks(Array.from(slugs), 300)) {
        const q = supabase
          .from("events")
          .select(
            "id, slug, artist, from_price, date_range, venue, city, category, flags, is_on_sale_soon, scarcity, created_at, image_url, images, is_active, shop_id"
          )
          .in("slug", part)
          .eq("is_active", true as any);
        if (shopId) q.eq("shop_id", shopId);
        const { data, error } = await q;
        if (error) continue;
        found.push(...(data as EventRow[]));
      }
    }

    // par id
    if (ids.size) {
      for (const part of chunks(Array.from(ids), 300)) {
        const q = supabase
          .from("events")
          .select(
            "id, slug, artist, from_price, date_range, venue, city, category, flags, is_on_sale_soon, scarcity, created_at, image_url, images, is_active, shop_id"
          )
          .in("id", part)
          .eq("is_active", true as any);
        if (shopId) q.eq("shop_id", shopId);
        const { data, error } = await q;
        if (error) continue;
        found.push(...(data as EventRow[]));
      }
    }

    // 3) Scoring (count + fraicheur + signaux event)
    const uniq = new Map<string, EventRow>();
    for (const e of found) {
      const key = e.slug || e.id;
      if (!key) continue;
      if (!uniq.has(key)) uniq.set(key, e);
    }

    const scored = Array.from(uniq.values()).map((e) => {
      const kSlug = e.slug ? `slug:${e.slug}` : undefined;
      const kId = e.id ? `id:${e.id}` : undefined;
      const stat = (kSlug && byKey[kSlug]) || (kId && byKey[kId]) || { count: 0, lastAt: 0, amountSum: 0 };

      const nowMs = Date.now();
      const daysSinceLast = (nowMs - (stat.lastAt || nowMs)) / (24 * 3600 * 1000);
      // boost fraicheur: 0..5 points (décroît sur ~60j)
      const freshness = clamp(5 - daysSinceLast / 12, 0, 5);

      // scarcity & “en vente bientôt”
      const scarcityBoost = clamp((Number(e.scarcity || 0) / 10), 0, 5);
      const soonBoost = e.is_on_sale_soon ? 1.5 : 0;

      // score final
      const score = stat.count * 10 + freshness + scarcityBoost + soonBoost;

      return {
        event: e,
        stats: { count: stat.count, lastAt: stat.lastAt, amountSum: stat.amountSum },
        score,
      };
    });

    scored.sort((a, b) => b.score - a.score || (b.stats.lastAt || 0) - (a.stats.lastAt || 0));

    const top = scored.slice(0, limit).map(({ event, stats }) => ({
      ...event,
      _stats: stats,
    }));

    return NextResponse.json({ ok: true, items: top, window_days: days });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "Internal error" }, { status: 500 });
  }
}