// app/api/scrape-collections/route.ts
import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { scrapeCollectionCbdeau } from "@/lib/scrapers/scrape-collections-cbdeau";
import { scrapeProductCbdeau } from "@/lib/scrapers/scrape-product-cbdeau";

// ✅ SHOP jackale
const SHOP_ID = "18885d62-fad2-41e1-bde8-5b39ab6d6da7";

// Base URL CBDEau
const BASE_URL = "https://www.cbdeau.fr";

// Collections CBDEau à parcourir (PrestaShop categories) - URLs réelles avec IDs
const CBDEAU_COLLECTION_PATHS = [
  "/fleurs-cbd-23",
  "/resine-de-cbd-24",
  "/huile-de-cbd-22",
  "/gelule-de-cbd-146",
  "/tisane-cbd-25",
  "/cbd-alimentaire-82",
  "/cristaux-de-cbd-et-cbg-21",
  "/cosmetique-au-cbd-chanvre-89",
  "/cbd-animaux-98",
  "/la-vape-342",
];

// Helper URL absolue
function absUrl(hrefOrUrl: string) {
  if (hrefOrUrl.startsWith("http")) return hrefOrUrl;
  return `${BASE_URL}${hrefOrUrl.startsWith("/") ? "" : "/"}${hrefOrUrl}`;
}

// 🔧 UPSERT COLLECTION (inchangé + AJOUT context_image_url)
async function upsertCollection(params: {
  shopId: string;
  name: string;
  slug: string;
  image_url?: string | null;
  context_image_url?: string | null;
  context_title?: string | null;          // ✅ AJOUT
  context_cards?: any[];
}) {
  const { shopId, name, slug, image_url, context_image_url, context_title, context_cards } = params;

  const { data: existing, error: findErr } = await supabase
    .from("collections")
    .select("id")
    .eq("shop_id", shopId)
    .eq("slug", slug)
    .maybeSingle();

  if (findErr && findErr.code !== "PGRST116") throw findErr;

  if (existing?.id) {
    const { error } = await supabase
      .from("collections")
      .update({
        name,
        image_url: image_url ?? null,
        context_image_url: context_image_url ?? null, // ✅ AJOUT
        context_title: context_title ?? null,        // ✅
        context_cards: context_cards ?? [],          // ✅
      })

      .eq("id", existing.id);

    if (error) throw error;
    return existing.id;
  }

  const { data, error } = await supabase
    .from("collections")
    .insert([
      {
        shop_id: shopId,
        name,
        slug,
        image_url: image_url ?? null,
        context_image_url: context_image_url ?? null, // ✅ AJOUT
        context_title: context_title ?? null,        // ✅
        context_cards: context_cards ?? [],          // ✅
      },
    ])
    .select("id")
    .single();

  if (error) throw error;
  return data.id as string;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const collectionsParam = searchParams.get("collections");
  const onlyScrapeCollections = searchParams.get("onlyCollections") === "1";
  const batchSize = parseInt(searchParams.get("batchSize") ?? "20", 10);

  const collectionPaths = collectionsParam
    ? collectionsParam.split(",").map((p) => p.trim()).filter(Boolean)
    : CBDEAU_COLLECTION_PATHS;

  let collectionsInsertedOrUpdated = 0;
  let totalProductUrlsFound = 0;

  const allProductUrls = new Set<string>();
  const errors: string[] = [];
  let slug = "";

  // ======================================================
  // 1️⃣ SCRAPE COLLECTIONS
  // ======================================================
  for (const path of collectionPaths) {
    try {
      const url = absUrl(path);
      const col = await scrapeCollectionCbdeau(url);

      if (!col) {
        errors.push(`Erreur scraping collection: ${url}`);
        continue;
      }

      slug =
        col.slug?.replace(/^\/?collections\//, "") ??
        path.replace("/collections/", "");

      const name = col.name || slug;

      // ✅ UPSERT COLLECTION + CONTEXT IMAGE
      const collectionId = await upsertCollection({
        shopId: SHOP_ID,
        name,
        slug,
        image_url: col.imageUrl ?? null,
        context_image_url: col.contextImageUrl ?? null,
        context_title: col.contextTitle ?? null,
        context_cards: col.contextCards ?? [],
      });

      collectionsInsertedOrUpdated++;
      console.log("🖼️ Context image:", col.contextImageUrl);
      console.log("🧩 Context cards:", col.contextCards?.length ?? 0);
      console.log("📦 Collection upserted:", {
        slug,
        context_image_url: col.contextImageUrl,
        context_title: col.contextTitle,
        cards: col.contextCards?.length,
      });
      
      // ======================================================
      // ✅ UPSERT FAQ CATÉGORIE
      // ======================================================
      if (collectionId && col.faqs?.length) {
        // Nettoyage ancien FAQ
        await supabase
          .from("collection_faqs")
          .delete()
          .eq("collection_id", collectionId);

        await supabase.from("collection_faqs").insert(
          col.faqs.map((faq, index) => ({
            collection_id: collectionId,
            question: faq.question,
            answer: faq.answer,
            position: index,
          }))
        );

        console.log(`❓ ${col.faqs.length} FAQ insérées pour ${slug}`);
      }

      // ======================================================
      // PRODUITS (DÉPLACÉ EN DEHORS DU IF FAQ)
      // ======================================================
      for (const pUrl of col.productUrls ?? []) {
        allProductUrls.add(absUrl(pUrl));
      }
    } catch (e: any) {
      errors.push(`Erreur collection ${path}: ${e?.message ?? String(e)}`);
    }
  }

  totalProductUrlsFound = allProductUrls.size;

  // ======================================================
  // MODE COLLECTION ONLY
  // ======================================================
  if (onlyScrapeCollections) {
    return NextResponse.json({
      success: errors.length === 0,
      shop_id: SHOP_ID,
      collectionsProcessed: collectionPaths.length,
      collectionsInsertedOrUpdated,
      totalProductUrlsFound,
      errors,
    });
  }

  // ======================================================
  // 2️⃣ SCRAPE PRODUITS PAR LOTS
  // ======================================================
  const urlsArray = Array.from(allProductUrls);
    let insertedTotal = 0;
    let skippedTotal = 0;
  
    const origin = `${new URL(req.url).origin}`;
    const productUrlsByCollection = new Map<string, string[]>();
  
    for (let i = 0; i < urlsArray.length; i += batchSize) {
      const batch = urlsArray.slice(i, i + batchSize);

      try {
        const endpoint = new URL(`${origin}/api/scrape-product`);
        endpoint.searchParams.set("urls", batch.join(","));
        endpoint.searchParams.set("collection", slug); // ✅

        const r = await fetch(endpoint.toString(), {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        const json = await r.json();

        if (!r.ok || json?.success === false) {
          errors.push(
            `Erreur batch produits ${i}-${i + batch.length - 1}: ${Array.isArray(json?.errors)
              ? json.errors.join(" | ")
              : "réponse invalide"
            }`
          );
          continue;
        }

        insertedTotal += json.inserted ?? 0;
        skippedTotal += json.skipped ?? 0;

        if (Array.isArray(json.errors) && json.errors.length) {
          errors.push(...json.errors);
        }
      } catch (e: any) {
        errors.push(`Erreur fetch batch produits ${i}: ${e?.message ?? String(e)}`);
        }
      }
  
    return NextResponse.json({
      success: errors.length === 0,
      shop_id: SHOP_ID,
      collectionsProcessed: collectionPaths.length,
      collectionsInsertedOrUpdated,
      totalProductUrlsFound,
      insertedTotal,
      skippedTotal,
      errors,
    });
  }
