// scripts/importProducts.ts

import 'dotenv/config';
import { createAdminClient } from '../lib/supabase/service-client';
import { scrapeProductDetails, ScrapedProduct } from '../lib/scrapeProductDetails';

async function runImport() {
  const supabase = createAdminClient();
  const SHOP_ID = 'a71800ae-887f-4273-9e21-1c365dddb84a';

  const productUrls: string[] = [
    'https://www.goldengoose.com/fr/fr/super-star-ltd-en-nappa-avec--toile-paillet-e-bleue-et-contrefort-rouge-cod-GWF00476.F005945.10317.html',
    'https://www.goldengoose.com/fr/fr/super-star-ltd-avec--toile-en-cuir-argent--et-contrefort-en-cuir-croco-cod-GWF00101.F005979.11367.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-avec-contrefort-argent--et-lettrage-avec-clous-en-m-tal-cod-GWF00102.F000317.10273.html',
    'https://www.goldengoose.com/fr/fr/super-star-en-nappa-avec--toile-en-cuir-fa-on-poulain-et-contrefort-en-daim-cod-GWF00101.F005879.60518.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-argent-e-et-contrefort-paillettes-marron-cod-GWF00102.F003971.11353.html',
    'https://www.goldengoose.com/fr/fr/super-star-pour-femme-avec--toile-et-contrefort-en-daim-gris-cod-GWF00101.F000417.10276.html',
    'https://www.goldengoose.com/fr/fr/super-star-d%E2%80%99origine-biologique-avec--toile-paillettes-rouges-et-contrefort-en-cuir-cod-GWF00102.F005851.82655.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-paillettes-dor-es-et-empi-cements-en-daim-gris-froid-cod-GWF00102.F004664.10417.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-avec-bande-de-renfort-dor--brillant-et-lettrage-avec-clous-cod-GWF00101.F000316.10272.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-avec-bande-argent--brillant-et-lettrage-avec-clous-en-m-tal-cod-GWF00101.F000314.80185.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-en-cuir-argent--et-contrefort-rose-cod-GWF00102.F004662.11531.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-en-daim-et-contrefort-paillettes-rose-p-che-cod-GWF00102.F004489.11471.html',
    'https://www.goldengoose.com/fr/fr/super-star-ltd-en-nappa-avec--toile-platine-et-contrefort-paillettes-bleues-cod-GWF00102.F005847.11859.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-en-cuir-argent--et-contrefort-rose-cod-GWF00102.F004662.11531.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-avec--toile-en-daim-et-contrefort-bleu-cod-GWF00102.F000311.10270.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-avec--toile-grise-et-contrefort-paillettes-gris-fonc--cod-GWF00102.F004108.11166.html',
    'https://www.goldengoose.com/fr/fr/ball-star-blanches-avec--toile-argent-e-et-contrefort-en-cristaux-swarovski-avec-perles-cod-GWF00117.F005962.80185.html',
    'https://www.goldengoose.com/fr/fr/ball-star-avec--toile-paillettes-bleues-et-contrefort-en-daim-gris-tourterelle-cod-GWF00117.F005936.11871.html',
    'https://www.goldengoose.com/fr/fr/running-sole-en-nappa-avec--toile-en-cuir-rose-et-contrefort-en-cuir-bleu-cod-GWF00126.F006057.11895.html',
    'https://www.goldengoose.com/fr/fr/sneakers-purestar-avec-contrefort-paillettes-argent-es-cod-GWF00197.F000538.80185.html',
    'https://www.goldengoose.com/fr/fr/super-star-ltd-avec-languette-en-cristaux-swarovski-argent-s-cod-GWF00101.F004661.82326.html',
    'https://www.goldengoose.com/fr/fr/v-star-en-nappa-beige-avec--toile-en-daim-vieux-rose-cod-GWF00129.F004059.15418.html',
    'https://www.goldengoose.com/fr/fr/purestar-femme-d%E2%80%99origine-biologique-avec--toile-et-contrefort-blancs-cod-GWF00197.F003954.10100.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-paillettes-dor-es-et-empi-cements-en-daim-gris-froid-cod-GWF00102.F004664.10417.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-avec-bande-de-renfort-dor--brillant-et-lettrage-avec-clous-cod-GWF00101.F000316.10272.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-en-nappa-avec--toile-ajour-e-et-contrefort-en-daim-cod-GWF00105.F005832.11853.html',
    'https://www.goldengoose.com/fr/fr/super-star-ltd-en-daim-avec--toile-en-cuir-rose-et-contrefort-vert-cod-GWF00103.F005863.11861.html',
    'https://www.goldengoose.com/fr/fr/super-star-en-daim-rose-clair-avec--toile-en-daim-et-contrefort-platine-cod-GWF00103.F005864.25728.html',
    'https://www.goldengoose.com/fr/fr/super-star-femme-avec--toile-en-daim-et-contrefort-bleu-cod-GWF00102.F000311.10270.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-en-cuir-argent--et-contrefort-rose-cod-GWF00102.F004662.11531.html',
    'https://www.goldengoose.com/fr/fr/super-star-ltd-en-nappa-avec--toile-platine-et-contrefort-paillettes-bleues-cod-GWF00102.F005847.11859.html',
    'https://www.goldengoose.com/fr/fr/super-star-ltd-avec--toile-en-cuir-couleur-cr-me-rehauss-e-de-cristaux-swarovski-et-contrefort-en-cuir-bleu-imprim--l-zard-cod-GWF00101.F005870.10793.html',
    'https://www.goldengoose.com/fr/fr/super-star-homme-avec--toile-imprim--crocodile-et-contrefort-bleu-ciel-argent--cod-GMF00101.F005995.82676.html',
    'https://www.goldengoose.com/fr/fr/super-star-homme-avec--toile-en-daim-et-contrefort-bleu-cod-GMF00102.F000311.10270.html',
    'https://www.goldengoose.com/fr/fr/ball-star-avec--toile-en-cuir-argent--et-contrefort-en-cuir-vert-cod-GMF00117.F006009.82681.html',
    'https://www.goldengoose.com/fr/fr/super-star-en-nappa-noir-avec--toile-et-contrefort-en-daim-noir-cod-GMF00101.F003984.90100.html',
    'https://www.goldengoose.com/fr/fr/super-star-homme-ltd-avec--toile-en-daim-et-contrefort-en-cuir-fa-on-poulain-cod-GMF00101.F006454.81776.html',
    'https://www.goldengoose.com/fr/fr/ball-star-ltd-avec--toile-rouge-et-contrefort-en-cuir-imprim--l-zard-cod-GMF00117.F006016.82686.html',
    'https://www.goldengoose.com/fr/fr/super-star-en-cuir-avec--toile-ajour-e-et-contrefort-en-daim-gris-cod-GMF00172.F006024.15606.html',
    'https://www.goldengoose.com/fr/fr/running-sole-en-nylon-et-nubuck-avec--toile-en-daim-bleu-fonc--cod-GMF00126.F005956.15421.html',
    'https://www.goldengoose.com/fr/fr/purestar-homme-avec--toile-en-cuir-blanc-et-contrefort-orange-cod-GMF00197.F005922.10342.html',
    'https://www.goldengoose.com/fr/fr/running-sole-en-nylon-ivoire-et-daim-couleur-tabac-avec--toile-en-cuir-ivoire-cod-GMF00272.F005265.15537.html',
    'https://www.goldengoose.com/fr/fr/super-star-homme-avec-contrefort-noir-et-lettrage-avec-clous-en-m-tal-cod-GMF00102.F000318.10220.html',
    'https://www.goldengoose.com/fr/fr/super-star-homme-avec--toile-et-contrefort-paillettes-cod-GMF00101.F000314.80185.html',
    'https://www.goldengoose.com/fr/fr/super-star-avec--toile-en-daim-et-contrefort-en-cuir-python-platine-cod-GMF00101.F005710.11816.html',
    'https://www.goldengoose.com/fr/fr/super-star-homme-avec--toile-en-daim-gris-froid-et-contrefort-en-cuir-vert-cod-GMF00101.F005770.10802.html',
    'https://www.goldengoose.com/fr/fr/ball-star-homme-en-cuir-blanc-cod-GMF00117.F000325.10275.html',
    'https://www.goldengoose.com/fr/fr/super-star-homme-avec-contrefort-argent--et-lettrage-cod-GMF00102.F000317.10273.html'

  ];

 for (const url of productUrls) {
    console.log(`→ Scraping ${url}`);
    const scraped: ScrapedProduct | null = await scrapeProductDetails(url);
    if (!scraped) {
      console.warn(`   ⚠️ Le scraping a retourné null pour ${url}`);
      continue;
    }

    // On peut choisir de remplir `image_url` avec la première image du tableau (ou null si aucune)
    const primaryImage = scraped.images.length > 0 ? scraped.images[0] : null;

    // On prépare l’objet d’insertion en respectant le nouveau schéma de la table
    const insertObj: any = {
      shop_id: SHOP_ID,
      name: scraped.name,
      description: scraped.description,
      price: scraped.price,
      stock: 0,
      image_url: primaryImage,     // <— si vous avez encore besoin d’une vignette unique
      images: scraped.images,      // <— le nouveau champ JSONB contenant TOUTES les images
      is_active: true,
      slug: scraped.slug,
      category_id: scraped.categoryId,
      old_price: scraped.oldPrice,
      color: null,
      sizes: scraped.sizes.length > 0 ? scraped.sizes : null,
      is_best_seller: false
      // created_at / updated_at seront gérés automatiquement par leurs DEFAULT
    };

    // Effectuer l’insertion dans Supabase / Postgres
    const { data, error } = await supabase.from('products').insert([insertObj]);
    if (error) {
      console.error(`   ❌ Erreur insertion pour ${scraped.name} :`, error.message);
    } else {
      console.log(`   ✔️ Produit inséré (slug="${scraped.slug}")`);
    }
  }

  console.log('Import terminé.');
}

runImport().catch((err) => {
  console.error('Erreur inattendue :', err);
  process.exit(1);
});