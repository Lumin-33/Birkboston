import { collectAllProductUrls } from "../lib/collector";
import { scrapeProductDetails } from "@/lib/scrapeProductDetails";
import "dotenv/config";
import fs from "fs/promises";

// @ts-ignore
global.fetch = fetch;

const shop_id = "a71800ae-887f-4273-9e21-1c365dddb84a";
const endpoint = "http://localhost:3001/api/scrape-any";
const startUrl = "https://www.goldengoose.com/fr/fr/";

function inferCategorySlugFromUrl(url: string): string {
  const path = new URL(url).pathname;
  const parts = path.split("/").filter(Boolean);
  const slug = parts[2] || "uncategorized";
  return slug.replace(/[?#].*$/, "").toLowerCase();
}

(async () => {
  const urls = await collectAllProductUrls(startUrl);
  if (!urls?.length) {
    console.warn("⚠️ Aucun produit trouvé, arrêt du script.");
    process.exit(0);
  }
  await fs.mkdir("data", { recursive: true });
  await fs.writeFile("data/product-urls.json", JSON.stringify(urls, null, 2), "utf-8");

  console.log(`📦 ${urls.length} produits trouvés`);

  for (const url of urls) {
    try {
      const category_slug = inferCategorySlugFromUrl(url);
      const product = await scrapeProductDetails(url);

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...product,
          url,
          shop_id,
          category_slug,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        console.error(`❌ Échec insertion : ${url}`, json);
      } else {
        console.log(`✅ Produit inséré : ${json.product?.name || "Sans nom"}`);
      }
    } catch (err) {
      console.error(`❌ Exception lors de l'insertion : ${url}`, err);
    }
  }
})();