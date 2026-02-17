// Test script pour vérifier les scrapers CBDEau
// Usage: npx tsx scripts/test-cbdeau-scraper.ts

import { scrapeCollectionCbdeau } from "@/lib/scrapers/scrape-collections-cbdeau";
import { scrapeProductCbdeau } from "@/lib/scrapers/scrape-product-cbdeau";

async function testCollectionScraper() {
  console.log("🧪 Test scraper collection CBDEau...\n");

  try {
    const url = "https://www.cbdeau.fr/gelule-cbd-full-spectrum";
    console.log(`📍 URL: ${url}\n`);

    const collection = await scrapeCollectionCbdeau(url);

    if (!collection) {
      console.error("❌ Erreur: Collection non scrapée");
      return;
    }

    console.log("✅ Collection scrapée avec succès:");
    console.log(`   Nom: ${collection.name}`);
    console.log(`   Slug: ${collection.slug}`);
    console.log(`   Image hero: ${collection.imageUrl ? "✓" : "✗"}`);
    console.log(`   Image contextuelle: ${collection.contextImageUrl ? "✓" : "✗"}`);
    console.log(`   FAQ trouvées: ${collection.faqs.length}`);
    console.log(`   Produits trouvés: ${collection.productUrls.length}`);

    if (collection.faqs.length > 0) {
      console.log("\n   📋 Premiers FAQs:");
      collection.faqs.slice(0, 2).forEach((faq, i) => {
        console.log(`      ${i + 1}. Q: ${faq.question.substring(0, 50)}...`);
        console.log(`         A: ${faq.answer.substring(0, 50)}...`);
      });
    }

    if (collection.productUrls.length > 0) {
      console.log("\n   🛍️ Premiers produits:");
      collection.productUrls.slice(0, 3).forEach((url, i) => {
        console.log(`      ${i + 1}. ${url}`);
      });
    }
  } catch (err) {
    console.error("❌ Erreur lors du test de collection:", err);
  }
}

async function testProductScraper() {
  console.log("\n\n🧪 Test scraper produit CBDEau...\n");

  try {
    // Exemple de produit réel depuis cbdeau.fr
    const url = "https://www.cbdeau.fr/gelule-cbd-full-spectrum/gelule-cbd-equilibre-elea-2689.html";
    console.log(`📍 URL: ${url}\n`);

    const product = await scrapeProductCbdeau(url);

    if (!product) {
      console.error("❌ Erreur: Produit non scrapé");
      return;
    }

    console.log("✅ Produit scrapé avec succès:");
    console.log(`   Nom: ${product.name}`);
    console.log(`   Slug: ${product.slug}`);
    console.log(`   Prix: ${product.price} €`);
    console.log(`   Prix ancien: ${product.old_price} €`);
    console.log(`   Images: ${product.images.length}`);
    console.log(`   Rating: ${product.stars ? `${product.stars}/5 (${product.reviewCount} avis)` : "Non trouvé"}`);
    console.log(`   Description (caractères): ${product.description?.length || 0}`);

    if (product.images.length > 0) {
      console.log("\n   🖼️ Images trouvées:");
      product.images.slice(0, 3).forEach((img, i) => {
        console.log(`      ${i + 1}. ${img.substring(0, 60)}...`);
      });
    }

    if (product.description && product.description.length > 0) {
      const preview = product.description.replace(/<[^>]*>/g, "").substring(0, 100);
      console.log(`\n   📝 Description aperçu:`);
      console.log(`      ${preview}...`);
    }
  } catch (err) {
    console.error("❌ Erreur lors du test de produit:", err);
  }
}

async function runTests() {
  console.log("═══════════════════════════════════════════════════");
  console.log("   🧪 TESTS SCRAPERS CBDEAU.FR");
  console.log("═══════════════════════════════════════════════════\n");

  await testCollectionScraper();
  await testProductScraper();

  console.log("\n═══════════════════════════════════════════════════");
  console.log("   ✅ Tests terminés");
  console.log("═══════════════════════════════════════════════════");
}

runTests().catch(console.error);
