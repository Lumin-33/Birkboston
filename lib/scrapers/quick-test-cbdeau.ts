// Quick test pour vérifier les nouvelles catégories
import * as cheerio from "cheerio";
import fetch from "node-fetch";

const testUrl = "https://www.cbdeau.fr/fleurs-cbd-23";

async function test() {
  console.log(`Testing: ${testUrl}\n`);

  try {
    const res = await fetch(testUrl);
    const html = await res.text();
    const $ = cheerio.load(html);

    // Test extractions
    console.log("✅ Page chargée");
    
    // Nom catégorie
    const name = $("h1").first().text().trim();
    console.log(`   Nom: ${name || "NOT FOUND"}`);

    // Produits
    const products = $(".product-item, .product-card, .product-miniature, [data-id-product]");
    console.log(`   Produits trouvés: ${products.length}`);

    // Premiers produits
    products.slice(0, 3).each((i, el) => {
      const href = $(el).find("a").first().attr("href");
      const pName = $(el).find(".product-title, .product-name").first().text().trim();
      console.log(`      ${i + 1}. ${pName || href?.substring(0, 40)}`);
    });

  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error("❌ Erreur:", err.message);
    } else {
      console.error("❌ Erreur:", err);
    }
  }
}

test();
