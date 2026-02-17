# 🔧 Guide: Adapter les scrapers à d'autres sites

Ce guide explique comment adapter le code pour scraper d'autres sites e-commerce.

---

## 📋 Prérequis

Avant de commencer, analysez le site cible:

1. **Structure HTML**: Inspectez les sélecteurs CSS
2. **Pagination**: Comment fonctionnent les catégories multi-pages?
3. **Images**: Comment sont chargées les images (lazy-loading)?
4. **Descriptions**: Format HTML ou texte brut?
5. **Ratings**: Où sont les avis/notes (internes, Trustpilot, Google)?

---

## 📂 Structure de fichiers

Pour un nouveau site `exemple-cbd.fr`:

```
lib/scrapers/
├── scrape-collections-exemple.ts    ← Catégories
└── scrape-product-exemple.ts        ← Produits détaillés

app/api/
├── scrape-collections/route.ts      ← Adaptation du router
└── scrape-product/route.ts          ← Adaptation du router

scripts/
└── test-exemple-scraper.ts          ← Tests

EXEMPLE_MIGRATION.md                  ← Documentation
```

---

## 📝 Étape 1: Créer le scraper de catégories

### Fichier: `lib/scrapers/scrape-collections-exemple.ts`

```typescript
import * as cheerio from "cheerio";

const BASE_URL = "https://www.exemple-cbd.fr";

export type ScrapedCategory = {
  name: string;
  slug: string;
  imageUrl: string | null;
  faqs: { question: string; answer: string }[];
  productUrls: string[];
};

export async function scrapeCollectionExemple(
  url: string
): Promise<ScrapedCategory | null> {
  const productUrls = new Set<string>();
  let page = 1;
  let hasNextPage = true;

  let name = "";
  let imageUrl: string | null = null;
  let faqs: { question: string; answer: string }[] = [];

  while (hasNextPage) {
    // Adapter la pagination au site
    const pageUrl = page === 1 ? url : `${url}?page=${page}`;
    
    try {
      const res = await fetch(pageUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
      });

      if (!res.ok) break;

      const html = await res.text();
      const $ = cheerio.load(html);

      // 1. Extraire le nom de la catégorie
      if (!name) {
        // Adapter les sélecteurs à votre site
        name = $("h1").first().text().trim() || "";
      }

      // 2. Extraire l'image de la catégorie
      if (!imageUrl) {
        // Adapter les sélecteurs
        imageUrl = $(".category-image img").attr("src") || null;
      }

      // 3. Extraire les FAQs si présentes
      if (faqs.length === 0) {
        $(".faq-item").each((_, el) => {
          const question = $(el).find(".faq-q").text().trim();
          const answer = $(el).find(".faq-a").text().trim();
          if (question && answer) {
            faqs.push({ question, answer });
          }
        });
      }

      // 4. Extraire les URLs des produits
      let foundOnPage = 0;
      $(".product-item").each((_, el) => {
        // Adapter le sélecteur du lien produit
        let href = $(el).find("a.product-link").attr("href");
        if (href) {
          if (!href.startsWith("http")) {
            href = `${BASE_URL}${href.startsWith("/") ? "" : "/"}${href}`;
          }
          productUrls.add(href);
          foundOnPage++;
        }
      });

      hasNextPage = foundOnPage > 0;
      page++;
    } catch (err) {
      console.error(`Erreur page ${page}:`, err);
      break;
    }
  }

  if (!name || productUrls.size === 0) return null;

  return {
    name,
    slug: url.split("/").pop() || name.toLowerCase().replace(/\s+/g, "-"),
    imageUrl,
    faqs,
    productUrls: Array.from(productUrls),
  };
}
```

### Points d'adaptation clés:

1. **URL de pagination**: Remplacer `?page=` par le format du site
2. **Sélecteurs de nom**: `h1`, `.title`, `.category-name`, etc.
3. **Sélecteurs d'image**: `.hero-image`, `.banner`, `og:image`, etc.
4. **Sélecteurs de produits**: `.product`, `.item`, `[data-product]`, etc.
5. **Sélecteurs d'URL**: `href` attribute dans le bon élément

---

## 📦 Étape 2: Créer le scraper de produits

### Fichier: `lib/scrapers/scrape-product-exemple.ts`

```typescript
import * as cheerio from "cheerio";
import { ScrapedProduct } from "@/types/scraped-product";

export async function scrapeProductExemple(
  url: string
): Promise<ScrapedProduct | null> {
  const cleanUrl = url.split("?")[0];

  try {
    const res = await fetch(cleanUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });

    if (!res.ok) return null;

    const html = await res.text();
    const $ = cheerio.load(html);

    // 1. NOM DU PRODUIT
    let name = $("h1.product-name").first().text().trim() || "";
    if (!name) return null;

    // 2. SLUG
    const slug = cleanUrl
      .split("/")
      .pop()
      ?.replace(".html", "")
      .replace(/\d+$/, "") || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    // 3. IMAGES
    const images: string[] = [];
    
    // Adapter les sélecteurs d'image
    $(".product-gallery img, .product-image img").each((_, el) => {
      const imageUrl = $(el).attr("data-large") || $(el).attr("src");
      if (imageUrl && !images.includes(imageUrl)) {
        images.push(imageUrl);
      }
    });

    const imageUrl = images[0] || null;

    // 4. DESCRIPTION
    let description = 
      $(".product-description, .description").html() || "";

    // Nettoyer les balises dangereuses
    description = description
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
      .trim();

    // 5. PRIX
    let price = 0;
    const priceText = $(".product-price, .price").first().text().trim();
    if (priceText) {
      price = parseFloat(
        priceText.replace(/[^0-9.,]/g, "").replace(",", ".")
      ) || 0;
    }
    if (!price) return null;

    const old_price = price * 1.1; // Estimation

    // 6. RATING (adapter à votre système)
    let stars = 0;
    let reviewCount = 0;
    
    // Exemple: compter les étoiles
    const starCount = $(".rating .star.filled").length;
    if (starCount > 0) {
      stars = starCount / 5;
    }

    return {
      name,
      slug,
      description: description || "",
      price,
      old_price,
      imageUrl,
      images,
      color: null,
      sizes: [],
      sourceUrl: url,
      stars,
      reviewCount,
    };

  } catch (err) {
    console.error(`Erreur scraping ${url}:`, err);
    return null;
  }
}
```

### Points d'adaptation clés:

1. **Sélecteurs de nom**: `h1`, `.product-title`, etc.
2. **Sélecteurs d'images**: `.gallery img`, `data-*` attributes
3. **Sélecteurs de description**: `.description`, `.details`, etc.
4. **Sélecteurs de prix**: `.price`, `.cost`, `itemprop`, etc.
5. **Ratings**: Étoiles, pourcentage, nombre d'avis

---

## 🔧 Étape 3: Adapter les routes API

### Modification: `app/api/scrape-collections/route.ts`

```typescript
import { scrapeCollectionExemple } from "@/lib/scrapers/scrape-collections-exemple";

const BASE_URL = "https://www.exemple-cbd.fr";

const EXEMPLE_COLLECTION_PATHS = [
  "/categorie-1",
  "/categorie-2",
  "/categorie-3",
];

// Dans la boucle de scraping:
const col = url.includes("exemple-cbd.fr")
  ? await scrapeCollectionExemple(url)
  : await scrapeCollectionCbdeau(url); // Fallback
```

### Modification: `app/api/scrape-product/route.ts`

```typescript
import { scrapeProductExemple } from "@/lib/scrapers/scrape-product-exemple";

// Dans le scraping:
const product: ScrapedProduct | null = url.includes("exemple-cbd.fr")
  ? await scrapeProductExemple(url)
  : url.includes("cbdeau.fr")
  ? await scrapeProductCbdeau(url)
  : await scrapeProductCbdmd(url);
```

---

## 🧪 Étape 4: Créer des tests

### Fichier: `scripts/test-exemple-scraper.ts`

```typescript
import { scrapeCollectionExemple } from "@/lib/scrapers/scrape-collections-exemple";
import { scrapeProductExemple } from "@/lib/scrapers/scrape-product-exemple";

async function testScraper() {
  console.log("🧪 Test scraper Exemple CBD...\n");

  // Tester une catégorie
  const collection = await scrapeCollectionExemple(
    "https://www.exemple-cbd.fr/categorie-1"
  );
  
  if (collection) {
    console.log("✅ Collection scrapée:");
    console.log(`   Nom: ${collection.name}`);
    console.log(`   Produits: ${collection.productUrls.length}`);
    
    // Tester le premier produit
    if (collection.productUrls.length > 0) {
      const product = await scrapeProductExemple(
        collection.productUrls[0]
      );
      
      if (product) {
        console.log("\n✅ Produit scrapé:");
        console.log(`   Nom: ${product.name}`);
        console.log(`   Prix: ${product.price} €`);
        console.log(`   Images: ${product.images.length}`);
      }
    }
  }
}

testScraper().catch(console.error);
```

---

## 🔍 Checklist d'inspection du site

Avant de commencer, vérifiez:

```
[ ] Structure HTML du site analysée
[ ] Sélecteurs CSS des catégories identifiés
[ ] Sélecteurs CSS des produits identifiés
[ ] Format de pagination compris
[ ] Format des images compris (lazy-load?)
[ ] Localisation des ratings/avis
[ ] Format des prix (avec/sans TVA)
[ ] Localisation des descriptions
[ ] Robots.txt/Terms of Service vérifiés
[ ] Rate limiting acceptable?
[ ] Proxy nécessaire? (ZenRows, Bright Data, etc.)
```

---

## 🚀 Bonnes pratiques

### 1. **User-Agent**
```typescript
const headers = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
};
```

### 2. **Timeout**
```typescript
const res = await fetch(url, {
  signal: AbortSignal.timeout(10000) // 10 secondes
});
```

### 3. **Retry logic**
```typescript
async function fetchWithRetry(url, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fetch(url);
    } catch (err) {
      if (i === maxRetries - 1) throw err;
      await new Promise(r => setTimeout(r, 1000 * (i + 1))); // Backoff
    }
  }
}
```

### 4. **Validation**
```typescript
if (!name || name.length < 3) return null;
if (!price || price <= 0) return null;
if (!slug || slug.length < 3) return null;
```

### 5. **Logging**
```typescript
console.log(`✅ ${collection.productUrls.length} produits trouvés`);
console.error(`❌ Erreur page ${page}:`, err.message);
```

---

## 🔧 Outils d'inspection

### Inspecteur CSS Browser
```
F12 → Elements → Clic droit → Inspect
```

### Lister les sélecteurs
```javascript
// Dans la console browser:
document.querySelectorAll(".product-item").length  // Compte les produits
document.querySelectorAll("img[data-src]").length   // Images lazy-loaded
```

### Tester les sélecteurs en Node.js
```javascript
const cheerio = require("cheerio");
const html = "<div class='test'>Hello</div>";
const $ = cheerio.load(html);
console.log($(".test").text()); // "Hello"
```

---

## 🐛 Debugging

### Sauvegarder le HTML pour inspection
```typescript
import fs from "fs/promises";

const html = await res.text();
await fs.writeFile("debug.html", html);
// Ouvrir debug.html dans le navigateur
```

### Afficher les données extraites
```typescript
console.log(JSON.stringify(product, null, 2));
```

### Vérifier les sélecteurs
```typescript
const elements = $(".selector");
console.log(`Trouvé ${elements.length} éléments`);
elements.each((i, el) => {
  console.log(`  ${i + 1}. ${$(el).text().substring(0, 50)}`);
});
```

---

## 📊 Template de rapport

Après adaptation, créer un `MIGRATION_[SITE].md` avec:

```markdown
# Migration vers [SITE]

## 🎯 Objectif
Scraper [SITE] (PrestaShop/WooCommerce/Custom) avec extraction:
- Catégories ✓
- Produits ✓
- Images ✓
- Prix ✓
- Avis ✓

## 📂 Fichiers créés
- lib/scrapers/scrape-collections-[site].ts
- lib/scrapers/scrape-product-[site].ts
- scripts/test-[site]-scraper.ts

## 🔍 Sélecteurs CSS utilisés
[Tableau des sélecteurs]

## 📊 Statistiques
- Catégories: X
- Produits: Y
- Temps moyen: Z secondes/page

## ⚠️ Limitations
[Lister les problèmes/limitations]
```

---

## 🎉 Prêt à adapter?

1. Analyser le site cible
2. Créer `scrape-collections-[site].ts`
3. Créer `scrape-product-[site].ts`
4. Adapter les routes
5. Tester avec `test-[site]-scraper.ts`
6. Documenter les changements
7. Vérifier base de données

Bonne chance! 🚀
