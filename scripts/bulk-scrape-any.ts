//scripts/bulk-scrape-any.ts
import "dotenv/config";
import fs from "fs/promises";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;
const endpoint = `${baseUrl}/api/scrape-any`;
const shop_id = "a71800ae-887f-4273-9e21-1c365dddb84a";

async function run() {
  const raw = await fs.readFile("data/product-urls.json", "utf-8");
  const urls: string[] = JSON.parse(raw)

  for (const url of urls) {
    const pathParts = new URL(url).pathname.split("/").filter(Boolean);
    const category_slug = pathParts.includes("ls") ? pathParts[pathParts.indexOf("ls") + 1] : "uncategorized";
    let category_label = category_slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
    if (!category_label.trim()) category_label = "Sans nom";

    const body = {
      url,
      shop_id,
      category_slug,
      category_name: category_label,
      category_label,
    };

    try {
      console.log("🔍 Requête envoyée avec body :", body);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const text = await res.text();

      if (res.status === 410 || res.status === 422) {
        console.warn(`⚠️ Produit introuvable ou supprimé : ${url}`);
        continue;
      }

      const json = JSON.parse(text);

      if (!res.ok) {
        if (json?.error?.includes("duplicate key value")) {
          console.warn(`⚠️ Produit déjà existant (slug): ${url}`);
          continue;
        }
        console.error("❌ Échec insertion", json);
      } else {
        console.log("✅ Produit inséré :", json.product?.name || "Sans nom");
      }
    } catch (err) {
      console.error("❌ Erreur lors du traitement de", url, err);
    }
  }
}

run();