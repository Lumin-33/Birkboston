import * as cheerio from "cheerio";

const BASE_URL = "https://www.cbdeau.fr";

export type ScrapedCategory = {
  name: string;
  slug: string;
  imageUrl: string | null;
  contextImageUrl?: string | null;
  contextTitle?: string | null;
  contextCards?: { icon: string; title: string }[];
  faqs: { question: string; answer: string }[];
  productUrls: string[];
};

/**
 * Scrape une catégorie/collection CBDEau (PrestaShop)
 */
export async function scrapeCollectionCbdeau(
  url: string
): Promise<ScrapedCategory | null> {
  const productUrls = new Set<string>();

  let page = 1;
  let hasNextPage = true;
  const MAX_PAGES = 100; // Limite de sécurité
  let consecutiveEmptyPages = 0;

  let name = "";
  let slug = url.split("/").pop()?.replace(".html", "") ?? "";
  let imageUrl: string | null = null;
  let contextImageUrl: string | null = null;
  let contextTitle: string | null = null;
  let contextCards: { icon: string; title: string }[] = [];
  let faqs: { question: string; answer: string }[] = [];

  while (hasNextPage && page <= MAX_PAGES) {
    // PrestaShop pagination: ?page=2
    const pageUrl = page === 1 ? url : `${url}?page=${page}`;

    try {
      const res = await fetch(pageUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
      });

      if (!res.ok) break;

      const html = await res.text();
      const $ = cheerio.load(html);

      // CATEGORY NAME
      if (!name) {
        name =
          $("h1").first().text().trim() ||
          $(".page-title").first().text().trim() ||
          $('meta[property="og:title"]').attr("content") ||
          "";
      }

      // CONTEXT TITLE (sous-titre de la catégorie)
      if (!contextTitle) {
        contextTitle =
          $(".category-description h2").first().text().trim() ||
          $(".category-subtitle").first().text().trim() ||
          $(".page-subtitle").first().text().trim() ||
          null;
      }

      // CONTEXT CARDS (points clés/avantages de la catégorie)
      if (contextCards.length === 0) {
        $(".feature-item, .category-feature, .benefit-card").each((_, el) => {
          const icon = $(el).find("i, .icon").attr("class") || "✓";
          const title = $(el).find("h3, .title, .feature-title").text().trim() ||
                       $(el).text().trim();
          
          if (title) {
            contextCards.push({ icon, title });
          }
        });
      }

      // CATEGORY IMAGE HERO
      if (!imageUrl) {
        imageUrl =
          $(".category-cover img").attr("src") ||
          $(".category-image img").attr("src") ||
          $('meta[property="og:image"]').attr("content") ||
          null;
        
        // Convertir en URL absolue si nécessaire
        if (imageUrl && !imageUrl.startsWith("http")) {
          imageUrl = `${BASE_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
        }
      }

      // CONTEXT IMAGE (bannière contextuelle)
      if (!contextImageUrl) {
        contextImageUrl =
          $(".category-banner img").first().attr("src") ||
          $(".hero-image img").first().attr("src") ||
          null;
        
        // Convertir en URL absolue si nécessaire
        if (contextImageUrl && !contextImageUrl.startsWith("http")) {
          contextImageUrl = `${BASE_URL}${contextImageUrl.startsWith("/") ? "" : "/"}${contextImageUrl}`;
        }
      }

      // FAQ CATÉGORIE (si présent dans la page)
      if (faqs.length === 0) {
        $(".faq-item, .accordion-item").each((_, el) => {
          const question =
            $(el).find(".faq-question, .accordion-title, h4").first().text().trim() ||
            $(el).find("button, [role='button']").first().text().trim();

          const answer =
            $(el).find(".faq-answer, .accordion-body, .accordion-content").text().trim();

          if (question && answer) {
            faqs.push({ question, answer });
          }
        });
      }

      // PRODUITS (PrestaShop: a.product-name ou a.product-title)
      let foundOnPage = 0;
      const productUrlsBefore = productUrls.size;
      
      $(".product-item, .product-card, .product-miniature, [data-id-product]").each((_, el) => {
        let href =
          $(el).find("a.product-name").attr("href") ||
          $(el).find("a.product-title").attr("href") ||
          $(el).find("a.thumbnail").attr("href") ||
          $(el).find("a[href*='-']").first().attr("href") ||
          $(el).find("a").first().attr("href");

        if (href && href.includes(".html")) {
          // Assure que l'URL est absolue
          if (!href.startsWith("http")) {
            href = `${BASE_URL}${href.startsWith("/") ? "" : "/"}${href}`;
          }
          productUrls.add(href);
          foundOnPage++;
        }
      });

      const newProductsAdded = productUrls.size - productUrlsBefore;
      console.log(`📄 Page ${page}: ${foundOnPage} produits trouvés (${newProductsAdded} nouveaux)`);
      
      // Arrêter si aucun nouveau produit n'a été ajouté (doublons = fin de pagination)
      if (newProductsAdded === 0) {
        consecutiveEmptyPages++;
        if (consecutiveEmptyPages >= 2) {
          console.log(`⚠️ Arrêt: ${consecutiveEmptyPages} pages consécutives sans nouveaux produits`);
          hasNextPage = false;
        }
      } else {
        consecutiveEmptyPages = 0;
      }
      
      // Arrêter si moins de produits que d'habitude (dernière page partielle)
      if (foundOnPage > 0 && foundOnPage < 10) {
        console.log(`⚠️ Dernière page détectée (seulement ${foundOnPage} produits)`);
        hasNextPage = false;
      }
      
      if (foundOnPage === 0) {
        hasNextPage = false;
      }
      
      page++;
    } catch (err) {
      console.error(`❌ Erreur scraping page ${page}:`, err instanceof Error ? err.message : String(err));
      break;
    }
  }

  if (!name || productUrls.size === 0) {
    console.warn(`⚠️ Catégorie invalide - name: ${name}, produits: ${productUrls.size}`);
    return null;
  }

  console.log(`✅ Collection "${name}": ${productUrls.size} produits`);

  return {
    name,
    slug,
    imageUrl: imageUrl || null,
    contextImageUrl: contextImageUrl || null,
    contextTitle: contextTitle || null,
    contextCards: contextCards.length > 0 ? contextCards : undefined,
    faqs,
    productUrls: Array.from(productUrls),
  };
}
