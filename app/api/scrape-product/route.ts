import { NextResponse } from "next/server";
import { scrapeProductCbdeau } from "@/lib/scrapers/scrape-product-cbdeau";
import { scrapeProductCbdmd } from "@/lib/scrapers/scrape-product-cbdmd";
import { ScrapedProduct } from "@/types/scraped-product";
import supabase from "@/lib/supabase/service-client";
import { cleanDescription } from "@/lib/scrapers/html-cleaner";

// SHOP luminxcbd
const SHOP_ID = "18885d62-fad2-41e1-bde8-5b39ab6d6da7";

// ENUM gender autorisés
const allowedGenders = ["homme", "femme", "unisex"] as const;

// ⏱️ Augmenter le timeout de la route (300s = 5min)
export const maxDuration = 300;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const urlsParam = searchParams.get("urls");
  const genderParam = searchParams.get("gender");
  const priceParam = searchParams.get("price");

  if (!urlsParam) {
    return NextResponse.json(
      { success: false, error: "URLs manquantes" },
      { status: 400 }
    );
  }

  const urls = urlsParam.split(",");
  const forcedPrice = priceParam ? parseFloat(priceParam) : undefined;

  // ✅ gender safe (ENUM)
  const normalizedGender =
    genderParam && allowedGenders.includes(genderParam as any)
      ? genderParam
      : null;

  const expectedTotal = urls.length;
  console.log(`\n🎯 Début du scraping de ${expectedTotal} produit(s)\n`);

  // ✅ PATCH 2 — Récupérer la collection AVANT la boucle
  const collectionSlug = searchParams.get("collection");
  let collectionId: string | null = null;

  if (collectionSlug) {
    const { data: collection } = await supabase
      .from("collections")
      .select("id")
      .eq("slug", collectionSlug)
      .eq("shop_id", SHOP_ID)
      .maybeSingle();

    if (collection?.id) {
      collectionId = collection.id;
      console.log(`🔗 Collection liée : ${collectionSlug}`);
    } else {
      console.warn(`⚠️ Collection introuvable : ${collectionSlug}`);
    }
  }

  let scraped = 0;
  let inserted = 0;
  let skipped = 0;
  let variantsCreated = 0;

  const errors: string[] = [];
  const detailedResults: any[] = [];
  const scrapedInfo: any[] = [];

  for (const url of urls) {
    try {
      // -------------------
      // SCRAPING
      // -------------------
      const product: ScrapedProduct | null = url.includes("cbdmd.com")
        ? await scrapeProductCbdmd(url)
        : url.includes("cbdeau.fr")
        ? await scrapeProductCbdeau(url)
        : await scrapeProductCbdeau(url); // Par défaut cbdeau

      if (!product) {
        errors.push(`Erreur scraping: ${url}`);
        continue;
      }

      scraped++;

      // -------------------
      // DÉDOUBLONNAGE
      // -------------------
      const { data: existing } = await supabase
        .from("products")
        .select("id")
        .eq("slug", product.slug)
        .eq("shop_id", SHOP_ID)
        .maybeSingle();

      if (existing) {
        skipped++;
        continue;
      }

      // -------------------
      // DESCRIPTION
      // -------------------
      const rawDescription =
        typeof product.description === "string"
          ? product.description.trim()
          : "";

      const description = cleanDescription(rawDescription, {
        keepHTML: true,
      });

      // -------------------
      // IMAGES
      // -------------------
      const imagesArray = Array.isArray(product.images)
        ? product.images
        : [];

      const imageUrl =
        product.imageUrl ?? (imagesArray.length > 0 ? imagesArray[0] : null);

      // -------------------
      // BUNDLES (VARIANTS)
      // 🔥 FORMAT ALIGNÉ DB + FRONT
      // -------------------
      const bundles =
        Array.isArray(product.variants) && product.variants.length > 0
          ? product.variants.map((v, idx) => ({
              label: v.name,
              price: Number(v.price),
              old_price: v.old_price ?? null,
              available: v.available ?? true,
              badge: idx === 0 ? "Best Value" : null,
            }))
          : [];

      const defaultBundle =
        bundles.length > 0 ? bundles[0].label : null;

      // -------------------
      // FLAVORS / SIZES
      // -------------------
      const sizesArray =
        Array.isArray(product.sizes) && product.sizes.length > 0
          ? product.sizes
          : [];

      // -------------------
      // COLORS
      // -------------------
      const colorsArray = product.color ? [product.color] : [];

      // -------------------
      // INSERT DB
      // -------------------
      const payload: any = {
        shop_id: SHOP_ID,
        name: product.name?.trim() ?? "",
        slug: product.slug?.trim() ?? "",
        description,
        price: Number(forcedPrice ?? product.price ?? 0),
        old_price:
          product.old_price !== undefined
            ? Number(product.old_price)
            : null,
        stock: 1000,
        is_active: true,
        collection_id: collectionId,
        image_url: imageUrl,
        images: imagesArray,
        color: product.color ?? null,
        sizes: sizesArray.length > 0 ? sizesArray.join(", ") : null, // Pour compatibilité legacy
        sizes_json: sizesArray, // ✅ Format JSONB
        bundles,
        default_bundle: defaultBundle,
        source_url: product.sourceUrl ?? url,
        gender: normalizedGender,
        review_count: Math.round(Number(product.reviewCount) || 0),
        stars: Math.max(0, Math.min(5, Number(product.stars) || 0)),
        colors: colorsArray, // ✅ Format JSONB
      };

      const { data: insertedProduct, error } = await supabase
        .from("products")
        .insert(payload)
        .select("id")
        .single();

        

      if (error || !insertedProduct) {
        console.error("❌ INSERT ERROR", error);
        errors.push(
          `Erreur insertion: ${product.slug} (${error?.message ?? "unknown"})`
        );
        continue;
      }

      inserted++;
      variantsCreated += bundles.length;

      detailedResults.push({
        name: product.name,
        slug: product.slug,
        bundles: bundles.length,
        status: "inserted",
      });

      scrapedInfo.push({
        url,
        bundles,
      });

      console.log(
        `✅ "${product.name}" inséré (${bundles.length} variant(s))`
      );
    } catch (err: any) {
      console.error("❌ EXCEPTION", err);
      errors.push(`Erreur inconnue ${url}: ${err.message}`);
    }
  }
  

  console.log(`\n============================================================`);
  console.log(`📦 RÉSUMÉ DU SCRAPING`);
  console.log(`============================================================`);
  console.log(`   ✅ Produits scrapés: ${scraped}/${expectedTotal}`);
  console.log(`   💾 Produits principaux insérés: ${inserted}`);
  console.log(`   🔀 Variants créés: ${variantsCreated}`);
  console.log(`   ⏭️  Ignorés: ${skipped}`);
  console.log(`   ❌ Erreurs: ${errors.length}`);
  console.log(`============================================================\n`);

  return NextResponse.json({
    success: errors.length === 0,
    shop_id: SHOP_ID,
    scraped,
    inserted,
    variantsCreated,
    skipped,
    errors,
    expectedTotal,
    completeness: `${scraped}/${expectedTotal}`,
    completenessPercent:
      expectedTotal > 0
        ? Math.round((scraped / expectedTotal) * 100)
        : 0,
    details: detailedResults,
    scrapedInfo,
  });
}
