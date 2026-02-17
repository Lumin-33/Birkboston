import "dotenv/config";
import fs from "fs/promises";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;
const endpoint = `${baseUrl}/api/scrape-any`;
const shop_id = "a71800ae-887f-4273-9e21-1c365dddb84a";

async function run() {
  try {
    const urls = [
      "https://www.goldengoose.com/fr/fr/marathon-pour-femme-avec-tige-en-nylon-ripstop-argent--et--toile-dor-e-cod-GWF00683.F005490.70138.html"
    ];
    const url = urls[0];

    if (!url) throw new Error("Aucune URL produit disponible");

    const category_slug = new URL(url).pathname.split("/")[2] || "uncategorized";
    let category_label = category_slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
    if (!category_label.trim()) category_label = "Sans nom";

    const category_name = category_label.trim();
    const body = {
      url,
      shop_id,
      category_slug,
      category_name,
      category_label: category_name
    };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    console.log("🔍 Requête envoyée avec body :", body);

    try {
      const json = JSON.parse(text);
      if (!res.ok) {
        console.error("❌ Échec insertion", json);
      } else {
        console.log("✅ Produit inséré :", json.product?.name || "Sans nom");
      }
    } catch {
      await fs.mkdir("logs", { recursive: true });
      await fs.writeFile("logs/invalid-response.html", text, "utf-8");
      console.error("❌ Réponse non JSON. Contenu enregistré dans logs/invalid-response.html");
    }
  } catch (err) {
    console.error("❌ Erreur script :", err);
  }
}

run();
