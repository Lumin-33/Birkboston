// app/[locale]/[shop]/categories/[category]/page.tsx
import { HeroCarousel } from "@/components/home/hero-carousel";
import { ProductGrid6 } from "@/components/products/product-grid";
import AvisClientSlider from "@/components/home/AvisClientSlider";
import FAQ from "@/components/FAQ";
import TrustpilotBadge from "@/components/TrustpilotBadge";
import FooterOverlayGlassmorph from "@/components/FooterOverlayGlassmorph";
import { Diamond, Package, Lock, Award, UserCheck } from "lucide-react";
import supabase from "@/lib/supabase/service-client";
import { getProductsByCategorySlug } from "@/lib/products";
import { getShopBySlug } from "@/lib/shops";
import { locales } from "@/i18n/config";

export interface ProductsPageProps {
  params: { locale: string; shop: string; category: string };
}

type HeroMedia = {
  url: string;
  name: string;
  type: "image" | "video";
};

export default async function ProductsList({ params }: ProductsPageProps) {
  const { locale, shop, category } = params;

  try {
    // Récupération du shop et des produits
    const currentShop = await getShopBySlug(shop);
    if (!currentShop) throw new Error("Aucune boutique détectée.");

    // ✅ passer le shop (2e argument requis)
    const products = await getProductsByCategorySlug(category, shop);

    // Images hero pour le carrousel
    const { data } = await supabase
      .from("media_assets")
      .select("url, name")
      .eq("shop_id", currentShop.id)
      .eq("is_hero", true)
      .limit(5);

    const heroImages: HeroMedia[] = (data || []).map((img) => ({
      ...img,
      type: img.url.endsWith(".mp4") ? ("video" as const) : ("image" as const),
    }));

    return (
      <div className="w-full min-h-screen font-sans bg-luxury-gold overflow-x-hidden pb-14">
        {/* HERO CAROUSEL */}
        <div className="w-full border-b border-gray-200 shadow-2xl overflow-hidden mb-10">
          <HeroCarousel zone={category} images={heroImages} />
        </div>
        {/* TAGLINE ÉDITO / HERO */}
        <section className="bg-gradient-to-b from-neutral-50/70 to-transparent py-10 px-4 text-center">
          <div className="mb-3 flex justify-center">
            <span className="inline-block px-4 py-1 rounded-full text-xs tracking-widest font-semibold bg-[#f7e7c1]/80 text-[#a2854b] uppercase shadow-md">
              {category === "femme" ? "Luxe Féminin 2025" : "Luxe Homme 2025"}
            </span>
          </div>
          <h2 className="text-4xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#c7a86a] via-[#fff7c1] to-[#96824a] drop-shadow-xl mb-3 uppercase tracking-tight leading-tight">
            {category === "femme"
              ? "L'Élégance Ne S'éteint Jamais"
              : "L'Attitude Est Un Art"}
          </h2>
          <div className="w-20 h-1 rounded bg-gradient-to-r from-[#d4b483] via-[#fff7e1] to-[#bfa46f] mx-auto mb-8" />
          <p className="max-w-2xl mx-auto text-neutral-700 text-lg md:text-xl mb-7 font-light leading-relaxed">
            Découvrez notre sélection {category} : créations iconiques, nouveautés et pièces exclusives.
            <br />
            Le luxe accessible, conçu pour sublimer chaque instant.
          </p>
        </section>
        {/* AVIS CLIENTS */}
        <section className="w-full flex justify-center my-12">
          <AvisClientSlider />
        </section>
        {/* GRID PRODUITS */}
        <section className="w-full px-2 sm:px-8 py-8">
          <ProductGrid6 products={products} locale={locale} />
        </section>
        {/* PROMESSES */}
        <section className="w-full flex flex-wrap text-[#232526] justify-center items-center gap-6 bg-[#efeae0] py-6 sticky top-0 z-20">
          {[
            { Icon: Package, label: "Livraison gratuite" },
            { Icon: Lock, label: "Paiement sécurisé" },
            { Icon: Award, label: "Satisfait ou remboursé 14 j" },
            { Icon: UserCheck, label: "80 000+ clients" },
          ].map(({ Icon, label }, i) => (
            <div key={i} className="text-center px-3">
              <Icon
                strokeWidth={2.2}
                className="w-8 h-8 md:w-16 md:h-16 mx-auto pb-1 text-[#bfa46f]"
              />
              <span className="text-base font-semibold tracking-wide">
                {label}
              </span>
            </div>
          ))}
        </section>
        {/* TRUSTPILOT + AVIS CLIENTS */}
        <section className="w-full px-2 sm:px-8 py-20">
          <div
            className="w-full text-3xl md:text-4xl font-serif font-extrabold text-center mb-10 text-[#232526]"
            style={{ letterSpacing: "0.08em", lineHeight: 1.5 }}
          >
            Ce que disent nos clients
            <div className="w-full flex justify-center mt-4">
              <div className="w-16 h-1 rounded-xl bg-gradient-to-r from-[#d8b86a] via-[#ffe6a4] to-[#bfa46f]" />
            </div>
          </div>
          <AvisClientSlider />
        </section>
        {/* BADGE TRUSTPILOT + COPYRIGHT */}
        <section className="w-full px-2 sm:px-8 py-20 relative overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: "url('/images/carbon-fiber-light.svg')",
              backgroundSize: "110px",
              opacity: 0.05,
            }}
          />
          <div
            className="relative z-10 w-full text-3xl md:text-4xl font-serif font-extrabold text-center text-[#232526] mb-10"
            style={{ letterSpacing: "0.08em", lineHeight: 1.5 }}
          >
            Apprécié par des milliers de clients dans le monde entier
            <div className="w-full flex justify-center mt-4">
              <div
                className="w-16 h-1 rounded-xl"
                style={{
                  background:
                    "linear-gradient(to right, #d8b86a, #ffe6a4, #bfa46f)",
                }}
              />
            </div>
          </div>
          <div className="relative z-10 flex flex-col items-center justify-center">
            <div className="block md:hidden mt-3 text-xs text-[#bfa46f] text-center font-medium">
              © 2025 Bestshowroom&nbsp;
              <span className="text-[#8d7a48] tracking-widest mr-1">
                powered by
              </span>
              <span
                className="font-extrabold bg-gradient-to-r from-[#ffdc82] via-[#bfa046] to-[#fff2c4] bg-clip-text text-transparent uppercase tracking-wide animate-gold-fade"
                style={{
                  letterSpacing: "0.08em",
                  textShadow: "0 1px 4px rgba(200,180,80,0.12)",
                }}
              >
                33
              </span>
            </div>
            <TrustpilotBadge reviews={[]} />
          </div>
        </section>
        {/* FAQ */}
        <section className="w-full px-2 sm:px-8 py-20 relative overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: "url('/images/carbon-fiber-light.svg')",
              backgroundSize: "110px",
              opacity: 0.05,
            }}
          />
          <div
            className="relative z-10 w-full text-3xl md:text-4xl font-serif font-extrabold text-center mb-10 text-[#232526]"
            style={{ letterSpacing: "0.08em", lineHeight: 1.5 }}
          >
            Questions fréquentes
            <div className="w-full flex justify-center mt-4">
              <div
                className="w-16 h-1 rounded-xl"
                style={{
                  background:
                    "linear-gradient(to right, #d8b86a, #ffe6a4, #bfa46f)",
                }}
              />
            </div>
          </div>
          <div className="relative z-10 bg-white/6 border border-[#bfa46f]/10 shadow-xl p-6 sm:p-8 rounded-none backdrop-blur-md">
            <FAQ className="[&_*]:text-[#232526] [&_*]:font-sans text-[#232526]" />
          </div>
        </section>
        {/* Overlay footer glassmorph */}
        <FooterOverlayGlassmorph />
      </div>
    );
  } catch (error) {
    return (
      <main className="p-10 text-center min-h-screen bg-luxury-gold">
        <h1 className="text-2xl font-bold mb-4">
          Notre site est en maintenance.
        </h1>
        <p>Merci de patienter, nous revenons très vite !</p>
      </main>
    );
  }
}

// Génère tous les params statiques (multi-langue, multi-shop, multi-cat)
export function generateStaticParams() {
  const categories = ["femme", "homme"];
  const shops = ["freshmode"];
  return locales.flatMap((locale) =>
    shops.flatMap((shop) =>
      categories.map((category) => ({ locale, shop, category }))
    )
  );
}