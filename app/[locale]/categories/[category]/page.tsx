// PAS de "use client" ici !

import { HeroCarousel } from "@/components/home/hero-carousel";
import supabase from "@/lib/supabase/service-client";
import { locales } from "@/i18n/config";
import { getShopBySlug } from "@/lib/shops";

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
    const currentShop = await getShopBySlug(shop);
    if (!currentShop) {
      throw new Error("Aucune boutique détectée.");
    }

    // Récupère les images Hero (mêmes que Home)
    const { data } = await supabase
      .from("media_assets")
      .select("url, name")
      .eq("shop_id", currentShop.id)
      .eq("is_hero", true)
      .limit(5);

    const heroImages: HeroMedia[] = (data || []).map((img) => ({
      ...img,
      type: img.url.endsWith(".mp4") ? "video" as const : "image" as const,
    }));

    return (
      <div className="w-full min-h-screen font-sans bg-luxury-gold overflow-x-hidden">
        {/* HERO CAROUSEL - version identique Home (hauteur, fond, style) */}
        <div className="w-full border-b border-gray-200 shadow-2xl overflow-hidden mb-10">
          <HeroCarousel zone={category} images={heroImages} />
        </div>
      </div>
    );
  } catch (error) {
    return (
      <main className="p-10 text-center min-h-screen bg-luxury-gold">
        <h1 className="text-2xl font-bold mb-4">Notre site est en maintenance.</h1>
        <p>Merci de patienter, nous revenons très vite !</p>
      </main>
    );
  }
}

// Génère tous les params statiques (multi-langue, multi-shop, multi-cat)
export function generateStaticParams() {
  const categories = ["femme", "homme"];
  const shops = ["freshmode"]; // ← Ajoute tous tes slugs boutiques ici
  return locales.flatMap((locale) =>
    shops.flatMap((shop) =>
      categories.map((category) => ({ locale, shop, category }))
    )
  );
}
