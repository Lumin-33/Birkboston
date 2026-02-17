//app/api/products/[id]/route.ts
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { randomUUID } from "crypto";

const toNum = (v: any) =>
  v === undefined || v === null || v === "" || Number.isNaN(Number(v))
    ? undefined
    : Number(v);

const parseJson = <T = any>(v: any): T | undefined => {
  try {
    if (v === undefined || v === null || v === "") return undefined;
    if (typeof v === "string") return JSON.parse(v) as T;
    if (typeof v === "object") return v as T;
  } catch {}
  return undefined;
};

const emptyToNull = (v: any) => (v === "" ? null : v);

/** Normalise vers l'enum DB FR: 'homme' | 'femme' | 'unisexe' */
const normalizeGender = (
  v: any
): "homme" | "femme" | "unisexe" | null => {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return null;

  // Homme
  if (
    ["homme", "h", "masculin", "male", "man", "m", "men"].includes(s)
  ) return "homme";

  // Femme
  if (
    ["femme", "f", "féminin", "feminin", "female", "woman", "w", "women"].includes(s)
  ) return "femme";

  // Unisexe
  if (
    ["unisexe", "mixte", "unisex", "uni-sex", "u", "uni"].includes(s)
  ) return "unisexe";

  return null;
};

async function uploadToStorage(file: File, keyPrefix: string) {
  const ext = (file.name?.split(".").pop() || "jpg").toLowerCase();
  const path = `${keyPrefix}/${randomUUID()}.${ext}`;

  // Upload dans le bucket "media"
  const { error: upErr } = await supabase.storage
    .from("media")
    .upload(path, file, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });

  if (upErr) throw new Error(upErr.message);

  // ✅ Récupère l’URL publique via le SDK (ne dépend plus de l'env)
  const { data } = supabase.storage.from("media").getPublicUrl(path);
  if (!data?.publicUrl) throw new Error("Impossible de générer l'URL publique");
  return data.publicUrl;
}

// === PATCH /api/products/[id]
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = params.id;
    const contentType = req.headers.get("content-type") || "";
    let updates: Record<string, any> = {};
    let touchImages = false;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();

      // Champs de base
      updates.name = emptyToNull(formData.get("name"));
      updates.price = toNum(formData.get("price"));
      updates.old_price = toNum(formData.get("old_price"));
      updates.stock = toNum(formData.get("stock"));
      updates.category_id = emptyToNull(formData.get("category_id"));
      updates.description = emptyToNull(formData.get("description"));
      updates.color = emptyToNull(formData.get("color"));
      updates.sizes = emptyToNull(formData.get("sizes"));
      updates.brand = emptyToNull(formData.get("brand"));
      updates.is_active = formData.get("is_active") === "true";
      updates.source_url = emptyToNull(formData.get("source_url"));
      updates.supplier_price = toNum(formData.get("supplier_price"));
      updates.supplier_name = emptyToNull(formData.get("supplier_name"));
      updates.sub_category = emptyToNull(formData.get("sub_category"));

      // 🔒 Enum-safe
      updates.gender = normalizeGender(formData.get("gender"));

      // Nouveaux champs JSON / vitrines
      const colors = parseJson(formData.get("colors"));
      const sizes_json = parseJson(formData.get("sizes_json"));
      const bundles = parseJson(formData.get("bundles"));
      const default_bundle = emptyToNull(formData.get("default_bundle"));
      const review_count = toNum(formData.get("review_count"));
      const stars = toNum(formData.get("stars"));
      const promo_badge = emptyToNull(formData.get("promo_badge"));
      const stock_label = emptyToNull(formData.get("stock_label"));

      if (colors !== undefined) updates.colors = colors;
      if (sizes_json !== undefined) updates.sizes_json = sizes_json;
      if (bundles !== undefined) updates.bundles = bundles;
      if (default_bundle !== undefined) updates.default_bundle = default_bundle;
      if (review_count !== undefined) updates.review_count = review_count;
      if (stars !== undefined) updates.stars = Math.max(0, Math.min(5, Number(stars)));
      if (promo_badge !== undefined) updates.promo_badge = promo_badge;
      if (stock_label !== undefined) updates.stock_label = stock_label;

      // ===== Variantes (Option B) =====
      const useVariants = (formData.get("use_variants") as string) === "true";
      const variantsJson = parseJson<any[]>(formData.get("variants_json"));

      if (useVariants && Array.isArray(variantsJson)) {
        const nameSafe =
          typeof updates.name === "string" && updates.name
            ? (updates.name as string).toLowerCase().replace(/[^a-z0-9]+/gi, "-")
            : "product";

        const finalVariants = [];
        for (let i = 0; i < variantsJson.length; i++) {
          const v = variantsJson[i] || {};
          const file = formData.get(`variant_image_${i}`) as File | null;
          let url: string | null = v.url || null;
          if (file && file.name) {
            url = await uploadToStorage(file, `${nameSafe}/variants`);
          }
          finalVariants.push({
            id: v.id || `var-${i}`,
            label: v.label || `Variante ${i + 1}`,
            swatch: v.swatch || null,
            url,
            isDefault: !!v.isDefault,
            stock: typeof v.stock === "number" ? v.stock : null,
            pairIndex: typeof v.pairIndex === "number" ? v.pairIndex : i,
          });
        }
        updates.images = finalVariants;
        const def = finalVariants.find((x) => x.isDefault) || finalVariants[0];
        updates.image_url = def?.url || null;
        touchImages = true;
      } else {
        // ===== Legacy (galerie d'URL) =====
        const files = formData.getAll("images") as File[];
        const hasNewFiles = Array.isArray(files) && files.length > 0;

        let oldImagesArr: string[] | undefined = undefined;
        const oldImagesRaw = formData.get("old_images");
        if (typeof oldImagesRaw === "string" && oldImagesRaw.trim().length) {
          try {
            oldImagesArr = JSON.parse(oldImagesRaw);
            if (!Array.isArray(oldImagesArr)) oldImagesArr = [];
          } catch {
            oldImagesArr = [];
          }
        }

        const newImageUrls: string[] = [];
        if (hasNewFiles) {
          const nameSafe =
            typeof updates.name === "string" && updates.name
              ? (updates.name as string).toLowerCase().replace(/[^a-z0-9]+/gi, "-")
              : "product";
          for (const file of files) {
            if (!file || !file.name) continue;
            newImageUrls.push(await uploadToStorage(file, `${nameSafe}`));
          }
        }

        if (hasNewFiles || oldImagesArr !== undefined) {
          touchImages = true;
          const merged = [...(oldImagesArr || []), ...newImageUrls];
          updates.images = merged;
          updates.image_url = merged.length > 0 ? merged[0] : null;
        }
      }
    } else {
      // PATCH JSON
      const body = await req.json();
      const whitelist = [
        "name",
        "price",
        "old_price",
        "stock",
        "category_id",
        "description",
        "color",
        "sizes",
        "brand",
        "is_active",
        "source_url",
        "supplier_price",
        "supplier_name",
        "sub_category",
        "gender",
        "colors",
        "sizes_json",
        "bundles",
        "default_bundle",
        "review_count",
        "stars",
        "promo_badge",
        "stock_label",
        "images",
        "image_url",
      ];
      for (const k of whitelist) if (k in body) updates[k] = body[k];

      // coerce
      if ("price" in updates) updates.price = toNum(updates.price);
      if ("old_price" in updates) updates.old_price = toNum(updates.old_price);
      if ("stock" in updates) updates.stock = toNum(updates.stock);
      if ("supplier_price" in updates) updates.supplier_price = toNum(updates.supplier_price);
      if ("review_count" in updates) updates.review_count = toNum(updates.review_count);
      if ("stars" in updates) updates.stars = Math.max(0, Math.min(5, Number(updates.stars)));
      if ("is_active" in updates) updates.is_active = !!updates.is_active;

      // 🔒 Enum-safe
      if ("gender" in updates) updates.gender = normalizeGender(updates.gender);

      // images JSON: accepte array d'URLs ou d'objets variantes
      if (Array.isArray(updates.images)) {
        touchImages = true;
        if (
          updates.images.length &&
          typeof updates.images[0] === "object" &&
          updates.images[0] !== null &&
          "url" in updates.images[0]
        ) {
          const def =
            updates.images.find((x: any) => x?.isDefault) ||
            updates.images.find((x: any) => x?.url) ||
            null;
          updates.image_url = def?.url || null;
        } else {
          updates.image_url = updates.images.length ? updates.images[0] : null;
        }
      }
    }

    updates.updated_at = new Date();
    Object.keys(updates).forEach((k) => updates[k] === undefined && delete updates[k]);

    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data, touchImages });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}

// === DELETE /api/products/[id]
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = params.id;

    const { data: product, error: getError } = await supabase
      .from("products")
      .select("images")
      .eq("id", id)
      .single();

    if (getError || !product) {
      return NextResponse.json({ success: false, error: "Produit introuvable." }, { status: 404 });
    }

    // Supporte images = [url] OU [{url: ...}]
    const urls: string[] = [];
    try {
      if (Array.isArray(product.images)) {
        for (const it of product.images) {
          if (typeof it === "string") urls.push(it);
          else if (it && typeof it === "object" && "url" in it && it.url) urls.push((it as any).url);
        }
      } else if (typeof product.images === "string") {
        const arr = JSON.parse(product.images);
        if (Array.isArray(arr)) {
          for (const it of arr) {
            if (typeof it === "string") urls.push(it);
            else if (it && typeof it === "object" && "url" in it && it.url) urls.push((it as any).url);
          }
        }
      }
    } catch {}

    if (urls.length) {
      const paths = urls
        .map((url) => url.match(/\/media\/(.+)$/)?.[1])
        .filter(Boolean) as string[];
      if (paths.length) await supabase.storage.from("media").remove(paths);
    }

    const { error: deleteError } = await supabase.from("products").delete().eq("id", id);
    if (deleteError) {
      return NextResponse.json({ success: false, error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
