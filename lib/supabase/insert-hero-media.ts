// lib/supabase/insert-hero-media.ts
import supabase from "./service-client";

export async function insertHeroImage({
  shopId,
  name,
  url,
  type = "image/jpeg",
  size = 123456,
  position = 0,
}: {
  shopId: string;
  name: string;
  url: string;
  type?: string;
  size?: number;
  position?: number;
}) {
  const { error } = await supabase.from("media_assets").insert([
    {
      shop_id: shopId,
      name,
      url,
      type,
      size,
      is_hero: true,
      position,
    },
  ]);

  if (error) {
    console.error("Erreur lors de l'insertion d'une image héro :", error.message);
    return false;
  }

  console.log("✅ Image héro insérée avec succès");
  return true;
}
