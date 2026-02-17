import * as cheerio from "cheerio";
import "dotenv/config";

const ZENROWS_API_KEY = process.env.ZENROWS_API_KEY;

export async function fetchWithZenRows(url: string): Promise<string> {
  const encodedUrl = encodeURIComponent(url);
  const zenUrl = `https://api.zenrows.com/v1/?url=${encodedUrl}&apikey=${ZENROWS_API_KEY}&js_render=true&premium_proxy=true`;

  console.log(`🔗 Requête envoyée à ZenRows : ${zenUrl}`);

  const res = await fetch(zenUrl);
  console.log(`🧾 Code retour ZenRows : ${res.status}`);

  if (!res.ok) {
    throw new Error(`ZenRows fetch failed for ${url}`);
  }

  return await res.text();
}

export async function collectAllProductUrls(startUrl: string): Promise<string[]> {
  const visited = new Set<string>();
  const toVisit = [startUrl];
  const productUrls: string[] = [];
  const BATCH_SIZE = 5;

  const validCategoryPatterns = [
    '/femme',
    '/homme',
    '/enfants',
    '/super-star',
    '/collections',
    '/stories',
    '/repair',
    '/ls/',
  ];

  const isValidCategory = (link: string) =>
    validCategoryPatterns.some((pattern) => link.includes(pattern));

  while (toVisit.length > 0) {
    const batch = toVisit.splice(0, BATCH_SIZE);

    const results = await Promise.allSettled(
      batch.map(async (url) => {
        if (!url || visited.has(url)) return null;

        console.log(`🔍 Chargement de : ${url}`);
        visited.add(url);

        try {
          const html = await fetchWithZenRows(url);
          return { url, html };
        } catch (err) {
          console.error(`❌ Erreur lors du chargement de ${url}`, err);
          return null;
        }
      })
    );

    for (const result of results) {
      if (result.status !== "fulfilled" || !result.value) continue;

      const { url, html } = result.value;
      const $ = cheerio.load(html);

      const links = $("a[href]")
        .map((_, a) => {
          const href = $(a).attr("href");
          if (!href || href.startsWith("#") || href.startsWith("mailto:")) return null;
          return href.startsWith("/") ? `https://www.goldengoose.com${href}` : href;
        })
        .get()
        .filter((link): link is string =>
          !!link && link.startsWith("https://www.goldengoose.com/fr/fr/")
        );

      console.log(`🔗 ${links.length} liens trouvés sur ${url}`);

      for (const link of links) {
        if (link.includes("/cod-") && !productUrls.includes(link)) {
          productUrls.push(link);
          console.log(`🛒 Produit collecté : ${link}`);
        } else if (isValidCategory(link) && !visited.has(link)) {
          toVisit.push(link);
        }
      }
    }
  }

  console.log(`📦 Total produits collectés : ${productUrls.length}`);
  return [...new Set(productUrls)];
}
