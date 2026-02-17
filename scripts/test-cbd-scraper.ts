// scripts/test-cbd-scraper.ts
/**
 * Script de test pour vérifier le scraping et l'insertion CBD
 * Usage: npx tsx scripts/test-cbd-scraper.ts
 */

import { createClient } from '@supabase/supabase-js';

const SHOP_ID = "18885d62-fad2-41e1-bde8-5b39ab6d6da7";
const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

async function main() {
  console.log('\n🧪 Test du scraper CBD\n');
  console.log('='.repeat(60));

  // Test 1: Scraper un produit
  console.log('\n📥 Test 1: Scraping d\'un produit CBD...\n');
  
  const testUrl = "https://cbdmd.com/products/cbd-gummies";
  const scrapUrl = `${BASE_URL}/api/scrape-product?urls=${encodeURIComponent(testUrl)}&gender=unisex`;
  
  console.log(`URL: ${scrapUrl}`);
  
  try {
    const res = await fetch(scrapUrl);
    const data = await res.json();
    
    console.log('\n✅ Résultat du scraping:');
    console.log(JSON.stringify(data, null, 2));
    
    if (data.success) {
      console.log('\n✅ Scraping réussi !');
      console.log(`   - Produits scrapés: ${data.scraped}`);
      console.log(`   - Produits insérés: ${data.inserted}`);
      console.log(`   - Variants créés: ${data.variantsCreated}`);
      
      // Test 2: Vérifier en BDD
      if (data.details && data.details[0]) {
        const slug = data.details[0].slug;
        console.log(`\n📊 Test 2: Vérification en base de données (slug: ${slug})...\n`);
        
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { data: product, error } = await supabase
          .from('products')
          .select('*')
          .eq('slug', slug)
          .eq('shop_id', SHOP_ID)
          .single();
        
        if (error) {
          console.error('❌ Erreur BDD:', error);
        } else if (product) {
          console.log('✅ Produit trouvé en BDD:');
          console.log(`   - ID: ${product.id}`);
          console.log(`   - Name: ${product.name}`);
          console.log(`   - Price: $${product.price}`);
          console.log(`   - Bundles: ${product.bundles ? JSON.stringify(product.bundles, null, 2) : 'N/A'}`);
          console.log(`   - Sizes (flavors): ${product.sizes}`);
          console.log(`   - Promo badge: ${product.promo_badge || 'N/A'}`);
          console.log(`   - Stars: ${product.stars || 'N/A'}`);
          console.log(`   - Review count: ${product.review_count || 'N/A'}`);
          console.log(`   - Category: ${product.category || 'N/A'}`);
          
          // Test 3: Convertir en CBDProduct
          console.log('\n🔄 Test 3: Conversion vers CBDProduct...\n');
          
          const bundles = Array.isArray(product.bundles) ? product.bundles : [];
          console.log(`✅ ${bundles.length} strength(s) détecté(s):`);
          bundles.forEach((b: any, idx: number) => {
            console.log(`   ${idx + 1}. ${b.label} - $${b.price} ${b.badgeLabel ? `(${b.badgeLabel})` : ''}`);
          });
          
          const flavors = product.sizes ? product.sizes.split(',').map((s: string) => s.trim()) : [];
          console.log(`\n✅ ${flavors.length} flavor(s) détecté(s):`);
          flavors.forEach((f: string, idx: number) => {
            console.log(`   ${idx + 1}. ${f}`);
          });
        } else {
          console.log('⚠️  Produit non trouvé en BDD');
        }
      }
    } else {
      console.error('\n❌ Scraping échoué');
      if (data.errors && data.errors.length > 0) {
        console.error('Erreurs:');
        data.errors.forEach((err: string) => console.error(`  - ${err}`));
      }
    }
  } catch (err) {
    console.error('\n❌ Exception:', err);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('🏁 Tests terminés\n');
}

main().catch(console.error);
