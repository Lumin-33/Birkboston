// Configuration et utilisation des scrapers CBDEau

## 📋 Vue d'ensemble

Le code a été adapté pour scraper **cbdeau.fr** (PrestaShop) à la place de cbdmd.com.

### Structures principales:

1. **scrape-collections-cbdeau.ts** - Scrape les catégories de produits
2. **scrape-product-cbdeau.ts** - Scrape les détails des produits individuels
3. **route.ts** (scrape-collections) - Orchestration du scraping des collections et produits

---

## 🔧 Configuration actuelle

### Base URL
```
https://www.cbdeau.fr
```

### Collections à scraper (par défaut)
```typescript
const CBDEAU_COLLECTION_PATHS = [
  "/gelule-cbd-full-spectrum",      // Gélules CBD full spectrum
  "/huiles-cbd-full-spectrum",      // Huiles CBD full spectrum
  "/infusion-cbd",                  // Infusions/Tisanes CBD
  "/resines-cbd",                   // Résines CBD
  "/fleur-cbd",                     // Fleurs CBD
  "/produits-cbd-animaux",          // Produits pour animaux
  "/cbd-pour-animaux",              // CBD pour animaux
];
```

---

## 📦 Données extraites par produit

### Champs principaux:
- ✅ **Nom du produit** (`name`)
- ✅ **Description complète** (`description`) - HTML préservé
- ✅ **Images** (`images[]`) - URLs absolues de toutes les images
- ✅ **Image principale** (`imageUrl`)
- ✅ **Prix** (`price`)
- ✅ **Prix ancien** (`old_price`)
- ✅ **Note/Rating** (`stars`) - Rating 0-5 de Trustpilot
- ✅ **Nombre d'avis** (`reviewCount`)
- ✅ **Slug** (`slug`) - URL-friendly identifier
- ✅ **Stock** (détecté mais non retourné)

### Exemple de produit retourné:
```json
{
  "name": "Gélule CBD équilibre | ELEA",
  "slug": "gelule-cbd-equilibre-elea",
  "description": "<p>Une formule innovante à base de CBD et d'huile d'olive...</p>",
  "price": 29.90,
  "old_price": 32.89,
  "images": [
    "https://www.cbdeau.fr/9765-large_default/gelule-cbd-equilibre-elea.jpg",
    "https://www.cbdeau.fr/9767-large_default/gelule-cbd-equilibre-elea.jpg"
  ],
  "imageUrl": "https://www.cbdeau.fr/9765-large_default/gelule-cbd-equilibre-elea.jpg",
  "stars": 4.5,
  "reviewCount": 28
}
```

---

## 🚀 Utilisation

### Via API - Scraper une collection seule
```bash
GET /api/scrape-collections?collections=/gelule-cbd-full-spectrum&onlyCollections=1
```

Response:
```json
{
  "success": true,
  "shop_id": "18885d62-fad2-41e1-bde8-5b39ab6d6da7",
  "collectionsProcessed": 1,
  "collectionsInsertedOrUpdated": 1,
  "totalProductUrlsFound": 45
}
```

### Via API - Scraper collections + produits
```bash
GET /api/scrape-collections?collections=/gelule-cbd-full-spectrum,/huiles-cbd-full-spectrum&batchSize=20
```

Response:
```json
{
  "success": true,
  "shop_id": "18885d62-fad2-41e1-bde8-5b39ab6d6da7",
  "collectionsProcessed": 2,
  "collectionsInsertedOrUpdated": 2,
  "totalProductUrlsFound": 87,
  "insertedTotal": 82,
  "skippedTotal": 5,
  "errors": []
}
```

---

## 🔍 Structure HTML scraped (CBDEau/PrestaShop)

### Images du produit
```html
<img class="thumb js-thumb" 
     data-image-large-src="https://www.cbdeau.fr/9765-large_default/..."
     src="...thumbs_default...">
```

### Notes/Rating (Trustpilot)
```html
<div class="trustpilot-widget">
  <span class="notecbd">
    <ul class="notecbd">
      <li><img src="nocbd.png"></li>
      ...
    </ul>
  </span>
</div>
```

### Description
```html
<div id="product-description-short-2689" class="description-short">
  <p>UNE OASIS DE RELAXATION...</p>
  <ul>
    <li>Enrichie en huile d'olive</li>
    ...
  </ul>
</div>
```

### Prix
```html
<span class="price-value" itemprop="price" content="29.9">29,90 €</span>
```

---

## 🔧 Options de paramétrage

### Query parameters de `/api/scrape-collections`:

| Paramètre | Type | Description | Exemple |
|-----------|------|-------------|---------|
| `collections` | string | Chemin(s) des collections (virgule-séparés) | `/gelule-cbd-full-spectrum,/huiles-cbd-full-spectrum` |
| `onlyCollections` | string | Si "1", scrape SEULEMENT les collections (pas les produits) | `1` |
| `batchSize` | string | Nombre de produits par batch API | `20` (défaut) |

---

## ⚙️ Adaptations futures

Pour scraper d'autres sites:

1. Créer `scrape-collections-[sitename].ts`
2. Créer `scrape-product-[sitename].ts`
3. Adapter les sélecteurs CSS aux structures HTML du site
4. Importer et appeler les nouvelles fonctions dans `route.ts`

### Checkpoints clés:
- URLs de catégories/collections
- Sélecteurs CSS pour nom, prix, images, description, ratings
- Handling de la pagination PrestaShop (`?page=2`)
- Format des images (lazy loading avec `data-*` attributes)
- Gestion des ratings externes (Trustpilot, Google Reviews, etc.)
