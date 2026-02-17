// app/[locale]/[shop]/home/page.tsx
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

import supabase from "@/lib/supabase/service-client";
import { getShopBySlug } from "@/lib/shops";
import {
  getProductsByCategorySlug,
  getFeaturedProductShowcaseProps,
} from "@/lib/products";
import ShopTemplateRenderer from "@/components/templates/ShopTemplateRenderer";
import { locales } from "@/i18n/config";
import { notFound } from "next/navigation";

type ThemeConfig = {
  template?: string;
  colors?: Record<string, string>;
  components?: string[];
};

type Params = { locale: string; shop: string };
type SP = { p?: string };

function normalizeThemeConfig(input: unknown): ThemeConfig {
  const def: ThemeConfig = {
    template: "minimal",
    colors: {},
    components: ["fullScreenHero", "productShowcase", "testimonials", "footer"],
  };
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

export default async function Home({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SP;
}) {
  const { locale, shop } = params;
  const sp = searchParams;

  // Normalise les variantes d’URL vers le slug en base
  let shopKey = (shop || "").toLowerCase();
  if (shopKey === "acces-concert" || shopKey === "acces-concerts") {
    shopKey = "acces-concert";
  }

  const pSlug = typeof sp?.p === "string" ? sp.p : undefined;

  const currentShop = await getShopBySlug(shopKey);
  if (!currentShop) return notFound();

  const themeConfig: ThemeConfig = normalizeThemeConfig(currentShop.theme_config);
  const templateSlug =
    currentShop.slug === "solena" ? "birkboston" : themeConfig.template ?? "minimal";

  const { data: heroRows } = await supabase
    .from("media_assets")
    .select("url, name")
    .eq("shop_id", currentShop.id)
    .eq("is_hero", true)
    .order("position", { ascending: true })
    .limit(5);

  const hero = {
    title: currentShop.settings?.tmHero?.title ?? "",
    subtitle: currentShop.settings?.tmHero?.subtitle ?? "",
    images: (heroRows || []).map((img) => img.url),
  };

  const pourElle = await getProductsByCategorySlug("femme", shopKey);
  const pourLui = await getProductsByCategorySlug("homme", shopKey);
  const featuredProduct = await getFeaturedProductShowcaseProps(shopKey);

  const safeShop: {
    slug?: string;
    id?: string;
    name?: string;
    template?: string;
    theme_config?: any;
    settings?: any;
  } = {
    slug: currentShop.slug ?? undefined,
    id: currentShop.id ?? undefined,
    name: currentShop.name ?? undefined,
    template: currentShop.template ?? undefined,
    theme_config: currentShop.theme_config ?? undefined,
    settings: currentShop.settings ? { ...currentShop.settings } : undefined,
  };

  return (
    <ShopTemplateRenderer
      templateSlug={templateSlug}
      themeConfig={themeConfig}
      hero={hero}
      pourElle={pourElle}
      pourLui={pourLui}
      locale={locale}
      shop={safeShop}
      featuredProduct={featuredProduct}
      expectedSlug={pSlug ?? null}
    />
  );
}

// (facultatif ici car on est en dynamic, mais on garde une génération minimale)
export function generateStaticParams() {
  const shops = ["freshmode"]; // pas de ticketmaster ici
  return locales.flatMap((locale) => shops.map((shop) => ({ locale, shop })));
}
