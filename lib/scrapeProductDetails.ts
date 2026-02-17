// lib/scrapeProductDetails.ts
import * as cheerio from "cheerio";

export interface ScrapedProduct {
  name: string;
  description: string | null;
  price: number;
  images: string[];
  slug: string;
  oldPrice: number | null;
  categoryId: string | null;
  sizes: string[];
  availability: string;
  sku: string | null;
}

export async function scrapeProductDetails(url: string): Promise<ScrapedProduct | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const $ = cheerio.load(html);

    // ========== (1) EXTRAIRE LE NOM, DESCRIPTION, PRICE… ==========

    let name = $("h1[itemprop='name']").first().text().trim() || "";
    if (!name) name = $('meta[property="og:title"]').attr("content")?.trim() || "";
    if (!name) {
      const lastSegment = url.split("/").pop()!;
      name = lastSegment.split(".").shift()?.replace(/[-_]/g, " ") || "";
    }

    // Extrait du JSON-LD pour le prix (comme précédemment)
    let price = 0;
    let jsonLdPrice: number | null = null;
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const raw = $(el).html();
        if (!raw) return;
        const parsed = JSON.parse(raw.trim());
        const candidates = Array.isArray(parsed) ? parsed : [parsed];
        for (const obj of candidates) {
          if (obj?.offers?.price) {
            jsonLdPrice = parseFloat(obj.offers.price.toString());
            break;
          }
          if (obj?.mainEntity?.offers?.price) {
            jsonLdPrice = parseFloat(obj.mainEntity.offers.price.toString());
            break;
          }
        }
        if (jsonLdPrice !== null) return false;
      } catch {
        // ignore parse errors
      }
    });
    if (jsonLdPrice !== null) {
      price = jsonLdPrice;
    } else {
      const priceAttr = $("span[itemprop='price']").attr("content")?.trim();
      if (priceAttr) {
        price = parseFloat(priceAttr.replace(",", "."));
      } else {
        const textPrice = $('[data-qa="product-price"]').first().text().trim() ||
                          $(".product-price .value").first().text().trim();
        if (textPrice) {
          const cleaned = textPrice.replace(/[^\d,\.]/g, "").replace(",", ".");
          price = parseFloat(cleaned) || 0;
        }
      }
    }

    let oldPrice: number | null = null;
    const oldPriceText = $(".product-old-price").first().text().trim();
    if (oldPriceText) {
      const cleanedOld = oldPriceText.replace(/[^\d,\.]/g, "").replace(",", ".");
      oldPrice = parseFloat(cleanedOld) || price*1.1;
    }

    let description = $("div.product-description").first().text().trim() || null;
    if (!description) {
      description = $('meta[name="description"]').attr("content")?.trim() || null;
    }

    const sku = $("span[itemprop='sku']").first().text().trim() || null;

    // ========== (2) EXTRAIRE TOUTES LES IMAGES DU CARROUSEL ==========

    const images: string[] = [];

    // Tentative 1 : si toutes les images du carousel ont itemprop="image"
    $("img[itemprop='image']").each((_, img) => {
      let src = $(img).attr("src") || "";
      if (src.startsWith("//")) src = "https:" + src;
      if (src) images.push(src);
    });

    // Tentative 2 : si un conteneur générique <div class="product-images-gallery">
    if (images.length === 0) {
      $('div.product-images-gallery img').each((_, img) => {
        let src = $(img).attr("src") || "";
        if (src.startsWith("//")) src = "https:" + src;
        if (src) images.push(src);
      });
    }

    // Tentative 3 : si on a un slider type <ul class="swiper-wrapper">
    if (images.length === 0) {
      $('ul.swiper-wrapper li img').each((_, img) => {
        let src = $(img).attr("src") || "";
        if (src.startsWith("//")) src = "https:" + src;
        if (src) images.push(src);
      });
    }

    // Si aucune image n’a été trouvée, fallback sur le meta og:image
    if (images.length === 0) {
      const og = $('meta[property="og:image"]').attr("content");
      if (og) images.push(og);
    }

    // ========== (3) EXTRAIRE TAILLES, DISPONIBILITÉ… ==========

    const sizes = $(".product-size-selector label")
      .map((_, el) => $(el).text().trim())
      .get();

    const availability = $("meta[itemprop='availability']").attr("content") || "";

    // ========== (4) GÉNÉRER UN SLUG UNIQUE ==========
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const uniqueSuffix = sku
      ? sku.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      : Date.now().toString();

    const slug = `${baseSlug}-${uniqueSuffix}`;

    return {
      name,
      description,
      price,
      images,
      slug,
      oldPrice,
      categoryId: null,
      sizes,
      availability,
      sku,
    };
  } catch (error) {
    console.error(`❌ Erreur scraping produit : ${url}`, error);
    return null;
  }
}
