import * as cheerio from "cheerio";
import { ScrapedProduct } from "@/types/scraped-product";

/**
 * Scrape les détails d'un produit CBDEau (PrestaShop)
 * Récupère: nom, description, images, prix, note/rating
 */
export async function scrapeProductCbdeau(url: string): Promise<ScrapedProduct | null> {
  const cleanUrl = url.split("?")[0];

  try {
    const res = await fetch(cleanUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });

    if (!res.ok) return null;

    const html = await res.text();
    const $ = cheerio.load(html);

    // ==================
    // NOM DU PRODUIT
    // ==================
    let name =
      $("h1.product-detail-name").first().text().trim() ||
      $("h1").first().text().trim() ||
      $('meta[property="og:title"]').attr("content") ||
      "";

    if (!name) return null;

    // ==================
    // SLUG
    // ==================
    const slug = cleanUrl
      .split("/")
      .pop()
      ?.replace(".html", "")
      .replace(/\d+$/, "") || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    // ==================
    // IMAGES
    // ==================
    const images: string[] = [];

    // Images de la galerie produit (avec lazy loading PrestaShop)
    // Sélecteurs: .thumb-container img (thumbnails), .product-thumb-images img
    $(".thumb-container img, .product-thumb-images img, .thumb.js-thumb").each((_, el) => {
      // PrestaShop utilise data-image-large-src pour les images en haute résolution
      const largeUrl = 
        $(el).attr("data-image-large-src") || 
        $(el).attr("data-src") ||
        $(el).attr("src");
      
      if (largeUrl && largeUrl.trim()) {
        let absoluteUrl = largeUrl.trim();
        
        // Convertir URL relative en absolue
        if (!largeUrl.startsWith("http")) {
          absoluteUrl = `https://www.cbdeau.fr${largeUrl.startsWith("/") ? "" : "/"}${largeUrl}`;
        }
        
        // Éviter les doublons
        if (!images.includes(absoluteUrl)) {
          images.push(absoluteUrl);
        }
      }
    });

    // Fallback: image principale (#zoom_product ou .product-cover)
    if (images.length === 0) {
      const mainImg =
        $("#zoom_product").attr("src") ||
        $(".product-cover img").first().attr("src") ||
        $(".js-qv-product-cover").attr("src") ||
        $('meta[property="og:image"]').attr("content");
      
      if (mainImg && mainImg.trim()) {
        let absoluteUrl = mainImg.trim();
        if (!mainImg.startsWith("http")) {
          absoluteUrl = `https://www.cbdeau.fr${mainImg}`;
        }
        images.push(absoluteUrl);
      }
    }

    const imageUrl = images[0] || null;

    // ==================
    // DESCRIPTION
    // ==================
    let description =
      $("#product-description-short-2689, .description-short, .product-description")
        .html() ||
      $('meta[name="description"]').attr("content") ||
      "";

    // Nettoie les balises dangereuses mais conserve la structure HTML valide
    if (description) {
      // Supprime les balises de script/style
      description = description
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
        // Supprime les commentaires HTML
        .replace(/<!--[\s\S]*?-->/g, "")
        .trim();
    }

    // ==================
    // PRIX
    // ==================
    let price = 0;
    let old_price = 0;

    const priceText =
      $(".price-value, .price, span[itemprop='price']")
        .first()
        .text()
        .trim() || "";

    if (priceText) {
      price = parseFloat(
        priceText
          .replace(/[^0-9.,]/g, "")
          .replace(",", ".")
      ) || 0;
    }

    // Récupère ancien prix si disponible
    const oldPriceText = $(".old-price, .price-strike").first().text().trim() || "";
    if (oldPriceText) {
      old_price = parseFloat(
        oldPriceText
          .replace(/[^0-9.,]/g, "")
          .replace(",", ".")
      ) || price * 1.1;
    } else {
      old_price = price > 0 ? price * 1.1 : 0;
    }

    if (!price) return null;

    // Si pas de prix détecté, tenter les métadonnées ou fallback à 0 (on loggue mais on n'abandonne pas)
    if (!price) {
      const metaPrice =
        $('meta[property="product:price:amount"]').attr("content") ||
        $("meta[itemprop='price']").attr("content") ||
        "";

      if (metaPrice) {
        price =
          parseFloat(metaPrice.replace(/[^0-9.,]/g, "").replace(",", ".")) ||
          price;
      }
    }

    if (!price) {
      console.warn(`⚠️ Prix introuvable, insertion à 0 pour ${url}`);
      price = 0;
    }

    // ==================
    // NOTE/RATING (Trustpilot ou notation interne)
    // ==================
    let rating = 0;
    let review_count = 0;

    // Trustpilot rating (cherche les étoiles)
    const trustpilotStars = $(".trustpilot-widget .notecbd img").length;
    if (trustpilotStars > 0) {
      rating = (trustpilotStars / 5) * 5;
    } else {
      // Fallback: cherche micro-data JSON-LD
      $('script[type="application/ld+json"]').each((_, el) => {
        try {
          const json = JSON.parse($(el).html() || "{}");
          if (json.aggregateRating?.ratingValue) {
            rating = parseFloat(json.aggregateRating.ratingValue);
            review_count = json.aggregateRating.reviewCount || 0;
          }
        } catch { }
      });
    }

    // ==================
    // STOCK
    // ==================
    const stockText = $(".stock-value, .stock-info").first().text().trim() || "0";
    const stock = parseInt(stockText.replace(/\D/g, "")) || 0;

    // ==================
    // RÉSUMÉ/SHORT DESCRIPTION
    // ==================
    const shortDescription =
      $(".description-short p").first().text().trim() ||
      $('meta[property="og:description"]').attr("content") ||
      "";

    // ==================
    // VARIANTS (couleurs, tailles, etc.)
    // ==================
    const sizes: string[] = [];
    let color: string | null = null;

    // PrestaShop variants: .product-variants
    $(".product-variants select option, .product-variants input[type='radio']").each((_, el) => {
      const value = $(el).val()?.toString() || $(el).text().trim();
      const attrName = $(el).closest(".product-variants").find("label").text().toLowerCase();
      
      if (value && value !== "0") {
        if (attrName.includes("taille") || attrName.includes("size") || attrName.includes("gramme") || attrName.includes("gr")) {
          if (!sizes.includes(value)) {
            sizes.push(value);
          }
        } else if (attrName.includes("couleur") || attrName.includes("color")) {
          if (!color) color = value;
        }
      }
    });

    return {
      name,
      description,
      price,
      old_price,
      images,
      imageUrl,
      slug,
      sourceUrl: url,
      stars: rating,
      reviewCount: review_count,
      color: color,
      sizes: sizes,
    };
  } catch (err) {
    console.error(`❌ Erreur scraping produit ${url}:`, err instanceof Error ? err.message : String(err));
    return null;
  }
}
