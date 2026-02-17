// app/api/debug-shop/route.ts
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

function normalizeHost(h?: string | null) {
  if (!h) return null;
  return h
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/:\d+$/, "")
    .trim();
}

function ensureObject<T = any>(v: any): T | undefined {
  if (!v) return undefined;
  if (typeof v === "object") return v as T;
  if (typeof v === "string") {
    try { return JSON.parse(v) as T; } catch {}
  }
  return undefined;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slugParam = (searchParams.get("slug") || "").toLowerCase() || undefined;

  const xfh = req.headers.get("x-forwarded-host");
  const hh  = req.headers.get("host");
  const hostNorm = normalizeHost(searchParams.get("host") || xfh || hh);

  // Domaine TM : acces-concert.fr OU ticketsmaster.fr (et sous-domaines)
  const isTmDomain =
    !!hostNorm &&
    (/(^|\.)acces-concert\.fr$/.test(hostNorm) || /(^|\.)tickets?master\.fr$/.test(hostNorm));

  // ---------- Requêtes ----------
  const queries: any = {
    shop_domains: { input: { domain: hostNorm }, result: null, error: null },
    shops_by_custom_domain: { input: { custom_domain: hostNorm }, result: null, error: null },
    shops_by_tm_slug: { input: { slug: slugParam || (process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "") }, result: null, error: null },
    lastShops: { count: 0, rows: [], error: null },
  };

  // 1) Mapping de domaines personnalisés -> shop_id (si la table existe)
  let byDomain: any = null;
  try {
    if (hostNorm) {
      const { data: viaDomains } = await supabase
        .from("shop_domains")
        .select("shop_id, domain")
        .eq("domain", hostNorm)
        .maybeSingle();

      queries.shop_domains.result = viaDomains || null;

      if (viaDomains?.shop_id) {
        const { data } = await supabase
          .from("shops")
          .select("id, slug, name, custom_domain, template, theme_config, created_at")
          .eq("id", viaDomains.shop_id)
          .maybeSingle();
        byDomain = data || null;
      }
    }
  } catch (e: any) {
    queries.shop_domains.error = String(e?.message || e);
  }

  // 2) shops.custom_domain
  let viaCustom: any = null;
  try {
    if (hostNorm) {
      const { data, error } = await supabase
        .from("shops")
        .select("id, slug, name, custom_domain, template, theme_config, created_at")
        .eq("custom_domain", hostNorm)
        .maybeSingle();
      // normalise theme_config si string (utile en debug)
      const norm = data ? { ...data, theme_config: ensureObject(data.theme_config) ?? data.theme_config } : null;
      queries.shops_by_custom_domain.result = norm;
      if (error) queries.shops_by_custom_domain.error = error.message;
      viaCustom = norm;
    }
  } catch (e: any) {
    queries.shops_by_custom_domain.error = String(e?.message || e);
  }

  // 3) Fallback par slug (query param OU env), **même si host ne matche pas**
  const fallbackSlug = slugParam || (process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "").toLowerCase() || undefined;
  let bySlug: any = null;
  try {
    if (fallbackSlug) {
      const { data, error } = await supabase
        .from("shops")
        .select("id, slug, name, custom_domain, template, theme_config, created_at")
        .eq("slug", fallbackSlug)
        .maybeSingle();
      const norm = data ? { ...data, theme_config: ensureObject(data.theme_config) ?? data.theme_config } : null;
      queries.shops_by_tm_slug.result = norm;
      if (error) queries.shops_by_tm_slug.error = error.message;
      bySlug = norm;
    }
  } catch (e: any) {
    queries.shops_by_tm_slug.error = String(e?.message || e);
  }

  // 4) Petit listing pour debug
  try {
    const { data } = await supabase
      .from("shops")
      .select("id, slug, custom_domain, template, created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    queries.lastShops.rows = data || [];
    queries.lastShops.count = data?.length || 0;
  } catch (e: any) {
    queries.lastShops.error = String(e?.message || e);
  }

  // ---------- Résolution ----------
  let resolved: any = byDomain || viaCustom || bySlug || null;
  const decision =
    byDomain ? "by shop_domains" :
    viaCustom ? "by shops.custom_domain" :
    bySlug ? "by slug" :
    "no match";

  // Assainir theme_config si c'est une string
  if (resolved) {
    const tc = ensureObject(resolved.theme_config);
    if (tc) resolved = { ...resolved, theme_config: tc };
  }

  // Le template effectif : si domaine TM, forcer ticketmaster par défaut,
  // sinon lire depuis la ligne résolue.
  const effectiveTemplateSlug = (
    isTmDomain
      ? "ticketmaster"
      : (resolved?.theme_config?.template || resolved?.template || "minimal")
  ).toString().toLowerCase();

  return NextResponse.json(
    {
      now: new Date().toISOString(),
      path: "/api/debug-shop",
      host: {
        raw: searchParams.get("host") || xfh || hh || "",
        normalized: hostNorm,
        x_forwarded_host: xfh || "",
        host_header: hh || "",
        isTmDomain,
      },
      env: {
        NODE_ENV: process.env.NODE_ENV,
        NEXT_PUBLIC_DEFAULT_SHOP_SLUG: process.env.NEXT_PUBLIC_DEFAULT_SHOP_SLUG ?? null,
        NEXT_PUBLIC_TM_SHOP_SLUG: process.env.NEXT_PUBLIC_TM_SHOP_SLUG ?? null,
      },
      queries,
      resolution: {
        decision,
        resolvedShop: resolved,
        effectiveTemplateSlug,
      },
    },
    { headers: { "content-type": "application/json; charset=utf-8" } }
  );
}
