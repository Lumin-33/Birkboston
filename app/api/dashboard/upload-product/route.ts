export const runtime = "nodejs";

import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { randomUUID } from "crypto";

const normalizeGender = (v: any): "male" | "female" | "unisex" | null => {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return null;
  if (["male", "homme", "man", "m", "men"].includes(s)) return "male";
  if (["female", "femme", "woman", "w", "women", "f"].includes(s)) return "female";
  if (["unisex", "unisexe", "mixte", "u"].includes(s)) return "unisex";
  return null;
};

const toNum = (v: any) =>
  v === undefined || v === null || v === "" || Number.isNaN(Number(v))
    ? null
    : Number(v);

const parseJson = <T = any>(v: any, fallback: T): T => {
  try {
    if (v === undefined || v === null || v === "") return fallback;
    if (typeof v === "string") return JSON.parse(v) as T;
    if (typeof v === "object") return v as T;
  } catch {}
  return fallback;
};

async function uploadToStorage(file: File, keyPrefix: string) {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${keyPrefix}/${randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, { contentType: file.type || "image/jpeg" });
  if (error) throw new Error(error.message);
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    // Champs obligatoires
    const name = (formData.get("name") as string) || "";
    const slug = (formData.get("slug") as string) || "";
    const price = parseFloat(formData.get("price") as string);
    const stock = parseInt(formData.get("stock") as string);
    const shop_id = (formData.get("shop_id") as string) || "";

    // Optionnels (legacy + divers)
    const description = (formData.get("description") as string) || "";
    const old_price = toNum(formData.get("old_price"));
    const brand = (formData.get("brand") as string) || null;
    const supplier_price = toNum(formData.get("supplier_price"));
    const supplier_name = (formData.get("supplier_name") as string) || null;
    const sub_category = (formData.get("sub_category") as string) || null;
    const gender = normalizeGender(formData.get("gender"));
    let category_id = (formData.get("category_id") as string) || null;
    const colorLegacy = (formData.get("color") as string) || ""; // legacy
    const sizesRaw = (formData.get("sizes") as string) || "";
    const sizes =
      sizesRaw &&
      JSON.stringify(
        sizesRaw
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0)
      );
    const source_url = (formData.get("source_url") as string) || null;
    const is_active = formData.get("is_active") === "true";

    // Nouveaux champs (vitrine)
    const colors = parseJson(formData.get("colors"), [] as any[]);
    const sizes_json = parseJson(formData.get("sizes_json"), [] as any[]);
    const bundles = parseJson(formData.get("bundles"), [] as any[]);
    const default_bundle = (formData.get("default_bundle") as string) || null;
    const review_count = toNum(formData.get("review_count")) ?? 0;
    const stars = Math.max(0, Math.min(5, Number(toNum(formData.get("stars")) ?? 0)));
    const promo_badge = (formData.get("promo_badge") as string) || null;
    const stock_label = (formData.get("stock_label") as string) || null;

    // ===== Variantes (Option B) =====
    const useVariants = (formData.get("use_variants") as string) === "true";
    const variantsJson = parseJson<any[]>(formData.get("variants_json"), []);

    let imagesPayload: any[] | string[] = [];
    let image_url: string | null = null;

    if (useVariants) {
      // Chaque variante peut avoir un fichier `variant_image_{i}`
      const uploadedVariants = [];
      for (let i = 0; i < variantsJson.length; i++) {
        const v = variantsJson[i] || {};
        const file = formData.get(`variant_image_${i}`) as File | null;
        let url: string | null = v.url || null;
        if (file && file.name) {
          url = await uploadToStorage(file, `${slug}/variants`);
        }
        uploadedVariants.push({
          id: v.id || `var-${i}`,
          label: v.label || `Variante ${i + 1}`,
          swatch: v.swatch || null,
          url,
          isDefault: !!v.isDefault,
          stock: typeof v.stock === "number" ? v.stock : null,
          pairIndex: typeof v.pairIndex === "number" ? v.pairIndex : i,
        });
      }
      imagesPayload = uploadedVariants;
      const def = uploadedVariants.find((x) => x.isDefault) || uploadedVariants[0];
      image_url = def?.url || null;
    } else {
      // ===== Mode legacy (galerie d'URL) =====
      const files = formData.getAll("images") as File[];
      const newUrls: string[] = [];
      for (const f of files) {
        if (!f || !f.name) continue;
        newUrls.push(await uploadToStorage(f, `${slug}`));
      }
      let oldImages: string[] = [];
      try {
        if (formData.get("old_images")) oldImages = JSON.parse(formData.get("old_images") as string);
      } catch {}
      imagesPayload = [...oldImages, ...newUrls];
      image_url = (imagesPayload as string[])[0] ?? null;
    }

    // Fallback mapping couleur → catégorie si non envoyé (legacy)
    if (!category_id && colorLegacy && shop_id) {
      const { data: mapping } = await supabase
        .from("color_mappings")
        .select("category_id")
        .ilike("color_name", colorLegacy.trim())
        .eq("shop_id", shop_id)
        .single();
      if (mapping?.category_id) category_id = mapping.category_id;
    }

    const { error: insertError } = await supabase.from("products").insert({
      id: randomUUID(),
      shop_id,
      name,
      slug,
      price,
      old_price,
      stock,
      color: colorLegacy, // on garde pour compat
      description: description.length > 0 ? description : null,
      category_id,
      sizes,
      source_url,
      images: imagesPayload, // ⬅️ objets variantes OU liste d'URLs (legacy)
      image_url,
      is_active,
      brand,
      supplier_price,
      supplier_name,
      sub_category,
      gender,
      review_count,
      stars,
      promo_badge,
      stock_label,
      colors,
      sizes_json,
      bundles,
      default_bundle,
    });

    if (insertError) {
      console.error("Insert error", insertError);
      return NextResponse.json({ success: false, error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API error", error);
    return NextResponse.json({ success: false, error: "Unexpected error" }, { status: 500 });
  }
}
