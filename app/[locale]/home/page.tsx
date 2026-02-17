export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

import { headers } from "next/headers";
import supabase from "@/lib/supabase/service-client";
import { locales } from "@/i18n/config";
import { getShopByDomain, getShopBySlug } from "@/lib/shops";
import { getProductsByCategorySlug } from "@/lib/products";
import ShopTemplateRenderer from "@/components/templates/ShopTemplateRenderer";
import type { ProductShowcaseProps, VariantImage } from "@/components/home/ProductShowcase";
import type { ReelItem } from "@/components/home/VideoReels";

/* ===== Helpers ===== */
function parseJSON<T>(val: unknown, fallback: T): T {
  try {
    if (val == null) return fallback;
    if (typeof val === "string") return JSON.parse(val) as T;
    return val as T;
  } catch {
    return fallback;
  }
}

function parseSizes(val: unknown): (string | number)[] {
  if (Array.isArray(val)) return val as (string | number)[];
  if (typeof val === "string") {
    try {
      const j = JSON.parse(val);
      if (Array.isArray(j)) return j as (string | number)[];
    } catch {
      return val.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function toVariantImages(rawImages: any[], rawColors: any[]): VariantImage[] {
  if (!Array.isArray(rawImages)) return [];
  if (rawImages.length && typeof rawImages[0] === "object" && rawImages[0] !== null) {
    return rawImages
      .map((it: any, idx: number) => ({
        id: String(it?.id ?? `var-${idx}`),
        label: it?.label ?? rawColors?.[idx]?.id ?? `Variante ${idx + 1}`,
        url: typeof it?.url === "string" ? it.url : "",
        swatch:
          typeof it?.swatch === "string"
            ? it.swatch
            : (rawColors?.[idx]?.swatch as string | undefined) ?? null,
        isDefault: Boolean(it?.isDefault) || idx === 0,
        stock: typeof it?.stock === "number" ? it.stock : null,
        pairIndex: typeof it?.pairIndex === "number" ? it.pairIndex : idx,
      }))
      .filter((v) => !!v.url);
  }
  return rawImages.map((url: string, idx: number) => ({
    id: `var-${idx}`,
    label: rawColors?.[idx]?.id ?? `Variante ${idx + 1}`,
    url,
    swatch: (rawColors?.[idx]?.swatch as string | undefined) ?? null,
    isDefault: idx === 0,
    stock: null,
    pairIndex: idx,
  }));
}

type ThemeConfig = {
  template?: string;
  colors?: Record<string, string>;
  components?: string[];
};

function normalizeThemeConfig(input: unknown): ThemeConfig {
  const def: ThemeConfig = { template: "minimal", colors: {}, components: [] };
  if (!input || typeof input !== "object" || Array.isArray(input)) return def;
  const obj = input as Record<string, unknown>;
  const out: ThemeConfig = {};
  if (typeof obj.template === "string") out.template = obj.template;
  if (obj.colors && typeof obj.colors === "object" && !Array.isArray(obj.colors))
    out.colors = obj.colors as Record<string, string>;
  if (Array.isArray(obj.components))
    out.components = (obj.components as unknown[]).filter(
      (x): x is string => typeof x === "string"
    );
  return { ...def, ...out };
}

/* ===== Page (SSR) ===== */
export interface ProductsPageProps {
  params: { locale: string };
  searchParams?: Record<string, string | string[] | undefined>;
}

export default async function Home({ params, searchParams }: ProductsPageProps) {
  const { locale } = params;
  const sp = searchParams || {};

  // host override (pour tests locaux: /fr/home?host=acces-concert.fr)
  const hostOverride =
    typeof sp?.host === "string" && sp.host ? sp.host : undefined;

  const hdrs = await headers();
  const rawHost =
    (hdrs.get("x-forwarded-host") || hdrs.get("host") || "").toLowerCase();
  const normalizedHost = (hostOverride || rawHost).replace(/^www\./, "");
  const isTmDomain =
    /(^|\.)acces-concert\.fr$/.test(normalizedHost) ||
    /(^|\.)tickets?master\.fr$/.test(normalizedHost);

  // 1) PRIORITÉ: résolution par domaine (shops.custom_domain / shop_domains)
  let shop = await getShopByDomain(normalizedHost);

  // 2) Si domaine TM ET pas de match → fallback slug env (ou 'acces-concert')
  if (!shop && isTmDomain) {
    const tmEnvSlug = process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "acces-concert";
    shop = await getShopBySlug(tmEnvSlug);
  }

  if (!shop) {
    return (
      <main className="p-10 text-center">
        <h1 className="text-2xl font-bold mb-4">Notre site est en maintenance.</h1>
        <p>
          Impossible de résoudre la boutique pour le domaine “{normalizedHost}”.<br />
          <small style={{ opacity: 0.7 }}>
            (hint: utilisez ?host=acces-concert.fr en local)
          </small>
        </p>
      </main>
    );
  }

  // 3) Template — si domaine TM on force l’UI Ticketsmaster
  const themeConfig = normalizeThemeConfig(shop.theme_config);
  const templateSlug =
    isTmDomain
      ? "ticketmaster"
      : themeConfig.template?.toLowerCase() === "solena"
        ? "birkboston"
        : themeConfig.template || "minimal";

  // 4) Assets hero
  const { data: heroRows } = await supabase
    .from("media_assets")
    .select("url, name")
    .eq("shop_id", shop.id)
    .eq("is_hero", true)
    .limit(5);

  const heroImages = (heroRows || []).map((img) => ({
    url: img.url,
    name: img.name ?? "Visuel",
  }));

  // 5) Produits
  const pourElle = await getProductsByCategorySlug("femme", shop.slug);
  const pourLui = await getProductsByCategorySlug("homme", shop.slug);

  // 6) Produit demandé par ?p=
  const wantedSlug =
    typeof sp?.p === "string" ? sp.p.trim().toLowerCase() : undefined;

  type FP = Omit<ProductShowcaseProps, "onAddToCart"> & { slug?: string };
  let featuredProduct: FP | null = null;

  if (wantedSlug) {
    const { data: row } = await supabase
      .from("products")
      .select("*")
      .eq("shop_id", shop.id)
      .eq("slug", wantedSlug)
      .maybeSingle();

    if (row) {
      const colors = parseJSON<{ id: string; swatch: string }[]>(row.colors, []);
      const bundles = parseJSON<any[]>(row.bundles, []);
      const images = parseJSON<any[]>(
        row.images,
        Array.isArray(row.images) ? (row.images as any[]) : []
      );
      const variants = toVariantImages(images, colors);
      const sizes =
        (Array.isArray(row.sizes_json) && row.sizes_json.length > 0
          ? (row.sizes_json as (string | number)[])
          : parseSizes(row.sizes)) || [];

      const safeMain =
        (typeof row.image_url === "string" && row.image_url) ||
        variants.find((v) => v.isDefault)?.url ||
        variants[0]?.url ||
        "";

      featuredProduct = {
        slug: row.slug,
        title: row.name ?? shop.name ?? "",
        reviewCount: Number.isFinite(Number(row.review_count)) ? Number(row.review_count) : 0,
        stars: Number.isFinite(Number(row.stars)) ? Number(row.stars) : 0,
        basePrice: Number.isFinite(Number(row.price)) ? Number(row.price) : 0,
        oldPrice: row.old_price != null ? Number(row.old_price) : undefined,
        promoBadge: row.promo_badge ?? undefined,
        stockLabel: row.stock_label ?? undefined,
        defaultBundleId: row.default_bundle_id ?? undefined,
        bundleOptions: Array.isArray(bundles) ? bundles : [],
        colors: Array.isArray(colors) ? colors : [],
        sizes: Array.isArray(sizes) ? sizes : [],
        variants: Array.isArray(variants) ? variants : [],
        mainImageUrl: safeMain,
      };
    }
  }

  // 7) ✅ Normalisation settings et reels (évite TS2322)
  const safeSettings: { videoReels?: unknown } | undefined =
    shop?.settings && typeof shop.settings === "object"
      ? { videoReels: (shop.settings as any).videoReels }
      : undefined;

  const reelsData: ReelItem[] = Array.isArray((shop?.settings as any)?.videoReels)
    ? ((shop!.settings as any).videoReels as ReelItem[])
    : [];

  return (
    <ShopTemplateRenderer
      templateSlug={shop?.slug === "acces-concert" ? "acces-concert" : templateSlug}
      themeConfig={themeConfig}
      heroImages={heroImages}
      pourElle={pourElle}
      pourLui={pourLui}
      locale={locale}
      shop={{
        slug: shop.slug,
        id: shop.id,
        name: shop.name,
        template: shop.template ?? undefined,
        theme_config: shop.theme_config ?? undefined,
        settings: safeSettings, // ✅ jamais null, shape conforme
      }}
      featuredProduct={featuredProduct}
      reels={reelsData}
      expectedSlug={wantedSlug ?? null}
    />
  );
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}
