// components/templates/ShopTemplateRenderer.tsx
"use client";

import { useEffect, useState, ReactNode, useMemo } from "react";
import gsap from "gsap";

// import TicketsMasterHome from "./TicketsMaster/screens/Home"; // legacy (non utilisé en pratique via isTM)
// import TMTemplate from "./TicketsMaster/Template";

import FullScreenHero from "@/components/ui/FullScreenHero";
import ProductShowcase, { ProductShowcaseProps, VariantImage } from "@/components/home/ProductShowcase";
import TrustSection from "@/components/home/TrustSection";
import VideoReels, { ReelItem } from "@/components/home/VideoReels";

import MinimalTemplate from "./MinimalTemplate";
import LuxuryTemplate from "./LuxuryTemplate";
import EditorialTemplate from "./EditorialTemplate";
import BirkBostonTemplate from "./BirkBoston";
import TemplateNewsletterModal from "./TemplateNewsletterModal";
import CartDrawerMount from "../cart/CartDrawerMount";

// ✅ normaliseur thème robuste (string | object | null -> object)
// ✅ normaliseur thème robuste (string | object | null -> object)
function resolveThemeConfig(config: any) {
  if (!config) return {};
  if (typeof config === 'string') {
    try {
      return JSON.parse(config);
    } catch {
      return {};
    }
  }
  return config;
}

export interface ShopTemplateRendererProps {
  templateSlug?: string;
  themeConfig?: any; // ⬅️ élargi: peut être string ou object
  heroImages?: { url: string; name: string }[];
  pourElle?: any[];
  pourLui?: any[];
  hero?: { title?: string; subtitle?: string; images?: string[]; image?: string };
  locale?: string;
  shop?: {
    slug?: string;
    id?: string;
    name?: string;
    template?: string;
    theme_config?: any; // ⬅️ idem: peut être string côté DB
    settings?: { videoReels?: unknown };
  };
  children?: ReactNode;
  featuredProduct?: (Omit<ProductShowcaseProps, "onAddToCart"> & { slug?: string }) | null;
  reels?: ReelItem[];
  expectedSlug?: string | null;
}

const TEMPLATES: Record<string, React.ComponentType<any>> = {
  minimal: MinimalTemplate,
  luxury: LuxuryTemplate,
  editorial: EditorialTemplate,
  birkboston: BirkBostonTemplate,
  solena: BirkBostonTemplate,
  // ticketmaster: TicketsMasterHome, // gardé pour compat
};

export default function ShopTemplateRenderer({
  templateSlug = "minimal",
  themeConfig,
  hero,
  locale = "fr",
  shop: shopIn = {},
  children,
  featuredProduct,
  reels,
  expectedSlug = null,
}: ShopTemplateRendererProps) {
  // ✅ Shop normalisé (shape stable)
  const shop = useMemo(() => {
    const s: any = shopIn || {};
    const normalizedSettings =
      s?.settings && typeof s.settings === "object" ? s.settings : undefined;
    return {
      ...s,
      slug: s?.slug ?? undefined,
      id: s?.id ?? undefined,
      name: s?.name ?? undefined,
      template: s?.template ?? undefined,
      theme_config: s?.theme_config ?? undefined,
      settings: normalizedSettings,
    } as ShopTemplateRendererProps["shop"];
  }, [shopIn]);

  // ✅ Thème résolu une fois pour toutes (string | object | null -> object avec .colors garanti)
  const resolvedTheme = useMemo(
    () => resolveThemeConfig(themeConfig ?? shop?.theme_config),
    [themeConfig, shop?.theme_config]
  );

  // Choix du template (slug)
  const raw =
    (templateSlug ||
      resolvedTheme?.template ||
      shop?.template ||
      (shop as any)?.theme_config?.template ||
      "minimal") + "";
  const normalized = raw.toLowerCase();
  const slug = (normalized === "solena" || normalized === "freshmode" ? "birkboston" : normalized) as keyof typeof TEMPLATES;

  // =============== 🎟️ Cas Ticketmaster (acces-concert) ===============
  // const shopSlug = (shop?.slug || "").toLowerCase();
  // const isTM = shopSlug === "acces-concert" || slug === "ticketmaster";

  // if (isTM) {
  //   // Layout TM: injecte variables CSS + styles; l'écran enfant vient via {children}
  //   return (
  //     <TMTemplate locale={locale} shop={shop} themeConfig={resolvedTheme}>
  //       {children}
  //     </TMTemplate>
  //   );
  // }

  // =============== Templates e-commerce classiques ===============
  const DynamicTemplate = TEMPLATES[slug] || MinimalTemplate;

  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    if (!TEMPLATES[slug] && process.env.NODE_ENV !== "production") {
      console.warn(`[ShopTemplateRenderer] Template "${slug}" introuvable → fallback "minimal"`);
    }
    gsap.fromTo(
      "#shop-template-root",
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }
    );
  }, [slug]);

  return (
    <div id="shop-template-root">
      <DynamicTemplate themeConfig={resolvedTheme} locale={locale} shop={shop} hero={hero}>
        <TemplateNewsletterModal shop={shop} />
        {children}
        <CartDrawerMount />
      </DynamicTemplate>
    </div>
  );
}
