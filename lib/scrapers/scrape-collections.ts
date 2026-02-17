import * as cheerio from "cheerio";

const BASE_URL = "https://www.cbdmd.com";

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

export async function scrapeCollection(
  url: string
): Promise<ScrapedCategory | null> {
  const productUrls = new Set<string>();

  let page = 1;
  let hasNextPage = true;

  let name = "";
  let slug = url.split("/collections/")[1]?.split("?")[0] ?? "";
  let imageUrl: string | null = null;
  let contextImageUrl: string | null = null;
  let faqs: { question: string; answer: string }[] = [];

  while (hasNextPage) {
    const pageUrl = page === 1 ? url : `${url}?page=${page}`;

    const res = await fetch(pageUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });

    if (!res.ok) break;

    const html = await res.text();
    const $ = cheerio.load(html);

    // NAME
    if (!name) {
      name = $("h1").first().text().trim();
    }

    // IMAGE HERO COLLECTION
    if (!imageUrl) {
      const img =
        $(".caption-image img").attr("src") ||
        $('meta[property="og:image"]').attr("content");

      if (img) {
        imageUrl = img.startsWith("//") ? "https:" + img : img;
      }
    }

    // IMAGE CONTEXTUELLE CATÉGORIE
    if (!contextImageUrl) {
      const ctxImg =
        $(".content .media-wrap img").first().attr("src") ||
        $(".content .media-wrap img").first().attr("data-src");

      if (ctxImg) {
        contextImageUrl = ctxImg.startsWith("//")
          ? "https:" + ctxImg
          : ctxImg;
      }
    }

    // FAQ CATÉGORIE
    if (faqs.length === 0) {
      $("util-accordion .accordion").each((_, el) => {
        const question = $(el)
          .find("button, .accordion-title")
          .first()
          .text()
          .trim();

        const answer = $(el)
          .find(".accordion-panel")
          .text()
          .trim();

        if (question && answer) {
          faqs.push({ question, answer });
        }
      });
    }

    // PRODUITS
    let foundOnPage = 0;
    $('a.product-card-url[href^="/products/"]').each((_, el) => {
      const href = $(el).attr("href");
      if (href) {
        productUrls.add(`${BASE_URL}${href}`);
        foundOnPage++;
      }
    });

    hasNextPage = foundOnPage > 0;
    page++;
  }

  if (!name || productUrls.size === 0) return null;

  return {
    name,
    slug,
    imageUrl,
    contextImageUrl,
    faqs,
    productUrls: Array.from(productUrls),
  };
}
