//lib/shops.ts
import { NextRequest } from "next/server";
import type { Database } from "@/types/supabase.types";
import supabase from "./supabase/service-client";

// en haut de lib/shops.ts, après les imports
if (process.env.NODE_ENV !== 'production') {
  console.log('[SUPABASE_ENV_CHECK]', {
    url: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
    hasService: !!(process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY),
  });
}


export type ShopRow = Database["public"]["Tables"]["shops"]["Row"];

const normalizeHost = (h?: string | null) =>
  (h || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/:\d+$/, ""); // enlève le port éventuel

/**
 * Cherche un shop par custom_domain (legacy / back-compat)
 */
export async function getShopByDomain(rawHost: string): Promise<ShopRow | null> {
  const host = normalizeHost(rawHost);
  if (!host) return null;

  // 1) table shop_domains (si elle existe)
  try {
    const { data: dom, error: domErr } = await supabase
      .from("shop_domains")
      .select("shop_id")
      .eq("domain", host)
      .maybeSingle();

    if (!domErr && dom?.shop_id) {
      const { data } = await supabase
        .from("shops")
        .select("*")
        .eq("id", dom.shop_id)
        .maybeSingle();
      if (data) return data;
    }
  } catch {
    // ignore si la table n'existe pas dans l'env actuel
  }

  // 2) fallback: shops.custom_domain
  const { data, error } = await supabase
    .from("shops")
    .select("*")
    .eq("custom_domain", host)
    .maybeSingle();

  if (error) {
    console.error("Erreur récupération boutique par domaine:", error.message);
    return null;
  }
  return data ?? null;
}

/**
 * Cherche un shop par slug (routes dynamiques)
 */
export async function getShopBySlug(slug: string): Promise<ShopRow | null> {
  if (!slug) return null;

  const { data, error } = await supabase
    .from("shops")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Erreur récupération boutique par slug:", error.message);
    return null;
  }
  return data ?? null;
}

/**
 * Résout la boutique à partir de la requête :
 * 1) shop_domains.domain == host
 * 2) shops.custom_domain == host (fallback)
 * 3) slug dans l'URL /:locale/:shop/...
 */
export async function resolveShopFromRequest(req: NextRequest): Promise<{
  shopId: string | null;
  domain: string | null;
  slugFromPath: string | null;
}> {
  const url = new URL(req.url);
  const segments = url.pathname.split("/").filter(Boolean);
  const slugFromPath =
    segments.length >= 2 && segments[0]?.length === 2 ? segments[1].toLowerCase() : null;

  const host = normalizeHost(
    req.headers.get("x-forwarded-host") || req.headers.get("host")
  );

  // 1) shop_domains
  if (host) {
    try {
      const { data: dom, error: domErr } = await supabase
        .from("shop_domains")
        .select("shop_id")
        .eq("domain", host)
        .maybeSingle();

      if (!domErr && dom?.shop_id) {
        return { shopId: dom.shop_id, domain: host, slugFromPath };
      }
    } catch {
      // ignore si la table n'existe pas
    }

    // 2) shops.custom_domain
    const { data: shopByCustom } = await supabase
      .from("shops")
      .select("id")
      .eq("custom_domain", host)
      .maybeSingle();

    if (shopByCustom?.id) {
      return { shopId: shopByCustom.id, domain: host, slugFromPath };
    }
  }

  // 3) slug
  if (slugFromPath) {
    const { data: bySlug } = await supabase
      .from("shops")
      .select("id")
      .eq("slug", slugFromPath)
      .maybeSingle();

    if (bySlug?.id) {
      return { shopId: bySlug.id, domain: host || null, slugFromPath };
    }
  }

  return { shopId: null, domain: host || null, slugFromPath };
}

export async function resolveShopIdFromRequest(req: NextRequest): Promise<string | null> {
  const { shopId } = await resolveShopFromRequest(req);
  return shopId;
}

/**
 * Donne le domaine primaire d'une boutique (shop_domains.is_primary) sinon shops.custom_domain.
 */
export async function getPrimaryDomainForShop(shopId: string): Promise<string | null> {
  try {
    const { data: dom } = await supabase
      .from("shop_domains")
      .select("domain, is_primary")
      .eq("shop_id", shopId)
      .order("is_primary", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dom?.domain) return dom.domain;
  } catch {
    // ignore si table absente
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("custom_domain")
    .eq("id", shopId)
    .maybeSingle();

  return shop?.custom_domain ?? null;
}
