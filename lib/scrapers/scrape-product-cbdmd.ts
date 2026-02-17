import * as cheerio from "cheerio";
import { ScrapedProduct, ScrapedVariant } from "@/types/scraped-product";

/**
 * Utils
 */
function parsePrice(text: string): number {
  return parseFloat(text.replace(/[^0-9.,]/g, "").replace(",", "."));
}

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_5) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/118.0.0.0 Safari/537.36",
];

function randomUA() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * 🔑 SOURCE FIABLE DES VARIANTS SHOPIFY
 * /products/<handle>.js
 */
async function fetchShopifyVariants(
  productUrl: string
): Promise<ScrapedVariant[]> {
  const jsonUrl = productUrl.endsWith(".js")
    ? productUrl
    : `${productUrl}.js`;

  const res = await fetch(jsonUrl, {
    headers: {
      "User-Agent": randomUA(),
      "Accept": "application/json",
    },
  });

  if (!res.ok) return [];

  const data = await res.json();
  if (!data?.variants || !Array.isArray(data.variants)) return [];

  return data.variants.map((v: any) => ({
    name: String(v.title).trim(),
    price: typeof v.price === "number" ? v.price / 100 : 0,
    old_price: null,
    available: v.available === true,
  }));
}

/**
 * MAIN SCRAPER
 */
export async function scrapeProductCbdmd(
  url: string
): Promise<ScrapedProduct | null> {
  // 🔧 Nettoyage URL (supprime ?variant=...)
  const cleanUrl = url.split("?")[0];

  const res = await fetch(cleanUrl, {
    headers: {
      "User-Agent": randomUA(),
      "Accept-Language": "en-US,en;q=0.9",
    },
  });

  if (!res.ok) return null;

  const html = await res.text();
  const $ = cheerio.load(html);

  // -------------------
  // NAME
  // -------------------
  const name =
    $(".info-inner .title").first().text().trim() ||
    $("h1").first().text().trim();

  if (!name) return null;

  // -------------------
  // SLUG
  // -------------------
  const slug = cleanUrl.split("/products/")[1];
  if (!slug) return null;

  // -------------------
  // IMAGES
  // -------------------
  const images: string[] = [];

  $(".image-wrap img").each((_, el) => {
    let src =
      $(el).attr("src") ||
      $(el).attr("data-file") ||
      $(el).attr("data-src");

    if (src) {
      if (src.startsWith("//")) src = "https:" + src;
      images.push(src.split("&width=")[0]);
    }
  });

  const uniqueImages = Array.from(new Set(images));
  const imageUrl = uniqueImages[0] ?? null;

  // -------------------
  // DESCRIPTION (HTML propre)
  // -------------------
  let description = "";

  $(".module.richtext .metafield-rich_text_field")
    .children()
    .each((_, el) => {
      const tag = (el as any).tagName?.toLowerCase?.() ?? "";

      if (tag === "p") {
        description += `<p>${$(el).text().trim()}</p>`;
      }

      if (tag === "ul") {
        description += "<ul>";
        $(el)
          .find("li")
          .each((_, li) => {
            description += `<li>${$(li).text().trim()}</li>`;
          });
        description += "</ul>";
      }
    });

  // -------------------
  // PRICE PRINCIPAL
  // -------------------
  let price = 0;
  let old_price = 0;

  const finalPriceText = $(".option-price .final").first().text().trim();
  const comparePriceText = $(".option-price .compare").first().text().trim();

  if (finalPriceText) price = parsePrice(finalPriceText);
  if (comparePriceText) old_price = parsePrice(comparePriceText);

  // Fallback JSON-LD
  if (!price) {
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const json = JSON.parse($(el).text());
        if (json?.offers?.price) {
          price = parseFloat(json.offers.price);
          old_price = Math.round(price * 1.1);
          return false;
        }
      } catch { }
    });
  }

  if (!price) return null;

  // -------------------
  // VARIANTS (SOURCE OFFICIELLE SHOPIFY)
  // -------------------
  const variants = await fetchShopifyVariants(cleanUrl);

  // -------------------
  // REVIEWS & RATING (Stamped.io)
  // -------------------
  let stars = 0;
  let reviewCount = 0;

  // Méthode 1: Stamped widget data attributes
  const stampedWidget = $('[data-rating], .stamped-product-reviews-badge');
  if (stampedWidget.length) {
    const ratingAttr = stampedWidget.attr('data-rating') || stampedWidget.attr('data-score');
    const countAttr = stampedWidget.attr('data-count') || stampedWidget.attr('data-number-reviews');

    if (ratingAttr) stars = parseFloat(ratingAttr);
    if (countAttr) reviewCount = parseInt(countAttr, 10);
  }

  // Méthode 2: JSON-LD aggregateRating
  if (stars === 0) {
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const json = JSON.parse($(el).text());
        if (json?.aggregateRating?.ratingValue) {
          stars = parseFloat(json.aggregateRating.ratingValue);
          reviewCount = parseInt(json.aggregateRating.reviewCount || json.aggregateRating.ratingCount || 0, 10);
          return false;
        }
      } catch { }
    });
  }

  // Méthode 3: Texte visible (ex: "4.7 stars (243 reviews)")
  if (stars === 0) {
    const reviewText = $('.stamped-badge-caption, .rating-text, [class*="review"]').text();
    const starsMatch = reviewText.match(/([0-9.]+)\s*(?:stars?|étoiles?)/i);
    const countMatch = reviewText.match(/([0-9]+)\s*(?:reviews?|avis)/i);

    if (starsMatch) stars = parseFloat(starsMatch[1]);
    if (countMatch) reviewCount = parseInt(countMatch[1], 10);
  }

  // -------------------
  // COLLECTIONS (souvent vide sur cbdmd, normal)
  // -------------------
  const collectionsMap = new Map<string, { name: string; slug: string }>();

  $('a[href^="/collections/"]').each((_, el) => {
    const href = $(el).attr("href");
    const label = $(el).attr("aria-label");

    if (href && label) {
      const cslug = href.replace("/collections/", "");
      collectionsMap.set(cslug, { name: label.trim(), slug: cslug });
    }
  });

  // -------------------
  // PRODUCT FAQ (accordion)
  // -------------------
  const faqs: { question: string; answer: string }[] = [];

  $("util-accordion .accordion").each((_, el) => {
    const question = $(el)
      .find(".accordion-title .normal")
      .first()
      .text()
      .trim();

    const answer = $(el)
      .find(".accordion-panel .p4")
      .text()
      .trim();

    if (question && answer) {
      faqs.push({ question, answer });
    }
  });


  // -------------------
  // RETURN NORMALISÉ
  // -------------------
  return {
    name,
    slug,
    description,
    price,
    old_price: old_price || undefined,
    imageUrl,
    images: uniqueImages,
    color: null,
    sizes: null,
    collections: Array.from(collectionsMap.values()),
    variants,
    sourceUrl: cleanUrl,
    stars,
    reviewCount,
  };
}
