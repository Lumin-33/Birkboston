# 🔄 Migration vers CBDEau.fr (PrestaShop)

## 📝 Résumé des changements

Le code a été complètement réadapté pour scraper **cbdeau.fr** (PrestaShop) à la place de **cbdmd.com**. Tous les extracteurs de données ont été réécrits pour fonctionner avec la structure HTML/CSS de CBDEau.

---

## 📂 Fichiers modifiés/créés

### ✨ Nouveaux fichiers

| Fichier | Description |
|---------|-------------|
| `lib/scrapers/scrape-collections-cbdeau.ts` | Scraper des catégories CBDEau (PrestaShop) |
| `lib/scrapers/scrape-product-cbdeau.ts` | Scraper des produits individuels CBDEau |
| `scripts/test-cbdeau-scraper.ts` | Script de test pour valider les scrapers |
| `SCRAPER_CBDEAU_CONFIG.md` | Documentation de configuration détaillée |

### 🔧 Fichiers modifiés

| Fichier | Changements |
|---------|-------------|
| `app/api/scrape-collections/route.ts` | Import de `scrapeCollectionCbdeau`, URL cbdeau.fr, chemins de collections adaptés |
| `app/api/scrape-product/route.ts` | Import de `scrapeProductCbdeau`, détection cbdeau.fr |

---

## 🎯 Données extraites

### Par collection/catégorie:
- ✅ Nom de la catégorie
- ✅ Slug (URL-friendly)
- ✅ Image héro/bannière
- ✅ Image contextuelle
- ✅ FAQs (question/réponse)
- ✅ URLs de tous les produits

### Par produit:
- ✅ **Nom** du produit
- ✅ **Description complète** (HTML préservé avec tables, listes, etc.)
- ✅ **Images** (toutes les variations - lazy-loaded avec `data-image-large-src`)
- ✅ **Image principale** (`imageUrl`)
- ✅ **Prix** (actuels et anciens)
- ✅ **Rating/Note** (via Trustpilot widget - étoiles)
- ✅ **Nombre d'avis** (`reviewCount`)
- ✅ **Slug** (URL-friendly)
- ✅ **Stock** (détecté)

---

## 🚀 Utilisation

### 1. Tester les scrapers localement

```bash
npx tsx scripts/test-cbdeau-scraper.ts
```

Résultat attendu:
```
═══════════════════════════════════════════════════
   🧪 TESTS SCRAPERS CBDEAU.FR
═══════════════════════════════════════════════════

✅ Collection scrapée avec succès:
   Nom: Gélule CBD full spectrum
   Slug: gelule-cbd-full-spectrum
   Image hero: ✓
   Image contextuelle: ✓
   FAQ trouvées: 3
   Produits trouvés: 45

✅ Produit scrapé avec succès:
   Nom: Gélule CBD équilibre | ELEA
   Slug: gelule-cbd-equilibre-elea
   Prix: 29.9 €
   Images: 3
   Rating: 4.5/5 (28 avis)
```

### 2. Scraper une collection via API

```bash
curl "http://localhost:3000/api/scrape-collections?collections=/gelule-cbd-full-spectrum&onlyCollections=1"
```

### 3. Scraper collections + produits

```bash
curl "http://localhost:3000/api/scrape-collections?collections=/gelule-cbd-full-spectrum,/huiles-cbd-full-spectrum&batchSize=20"
```

---

## 🔍 Sélecteurs CSS utilisés

### Collections (scrape-collections-cbdeau.ts)

| Élément | Sélecteur | Source |
|---------|-----------|--------|
| Nom catégorie | `h1` ou `.page-title` | Page de catégorie |
| Image héro | `.category-cover img` ou `og:image` | Bannière catégorie |
| Produits | `.product-item`, `.product-card` | Grille produits |
| Pagination | `?page=2` | PrestaShop pagination |

### Produits (scrape-product-cbdeau.ts)

| Élément | Sélecteur | Notes |
|---------|-----------|-------|
| Nom | `h1.product-detail-name` | Title principal |
| Description | `#product-description-short-*`, `.description-short` | HTML riche avec tables/listes |
| Images | `.thumb-container img` avec `data-image-large-src` | Lazy-loading PrestaShop |
| Prix | `.price-value[itemprop="price"]` | Format: 29,90 |
| Notes | `.trustpilot-widget .notecbd img` | Compte les étoiles |

---

## 📊 Exemple de réponse API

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

## 🔄 Architecture du scraping

```
┌─────────────────────────────────────────┐
│ /api/scrape-collections (route.ts)      │
├─────────────────────────────────────────┤
│                                         │
├─→ scrapeCollectionCbdeau()             │ ← Collections 
│   ├─ Nom, slug, images                 │
│   ├─ FAQs                              │
│   └─ Product URLs []                   │
│                                         │
├─→ Pour chaque product URL:              │
│   └─→ /api/scrape-product              │
│       ├─ scrapeProductCbdeau()         │
│       ├─ Nom, description, prix        │
│       ├─ Images (lazy-loaded)          │
│       ├─ Rating (Trustpilot)           │
│       └─ Insert in Supabase            │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🎨 Gestion des images

CBDEau utilise le lazy-loading PrestaShop avec plusieurs attributs:

```html
<!-- Image principale avec zoom -->
<img id="zoom_product" 
     src="...thumbs_default..."
     data-type-zoom="out">

<!-- Galerie avec lazy-loading -->
<img class="lazy thumb js-thumb"
     src="...thumbs_default..."
     data-image-medium-src="...medium_default..."
     data-image-large-src="...large_default...">
```

**Le scraper:**
1. Préfère `data-image-large-src` (haute résolution)
2. Fallback sur `data-src`
3. Fallback sur `src`
4. Convertit URLs relatives en absolues
5. Élimine les doublons

---

## ⭐ Gestion des ratings (Trustpilot)

CBDEau affiche les reviews via un widget Trustpilot avec des images d'étoiles:

```html
<div class="trustpilot-widget">
  <span class="notecbd">
    <ul class="notecbd">
      <li><img src="https://cbdeau.fr/img/nocbd.png"></li>
      <li><img src="https://cbdeau.fr/img/nocbd.png"></li>
      <li><img src="https://cbdeau.fr/img/filledcbd.png"></li>
      ...
    </ul>
  </span>
</div>
```

**Approche améliorée:**
- Compte les images d'étoiles (0-5)
- Fallback sur JSON-LD si présent
- Récupère `reviewCount` depuis le même widget

---

## 🔧 Configuration personnalisable

### Ajouter/modifier les collections à scraper

Éditer `app/api/scrape-collections/route.ts`:

```typescript
const CBDEAU_COLLECTION_PATHS = [
  "/gelule-cbd-full-spectrum",
  "/huiles-cbd-full-spectrum",
  "/infusion-cbd",
  // Ajouter d'autres catégories ici
];
```

Ou passer via paramètre query:
```
?collections=/nouvelle-categorie,/autre-categorie
```

### Ajuster la taille des batches de produits

```
?batchSize=50  // Au lieu du défaut 20
```

---

## 📈 Améliorations possibles

1. **Scraping avancé**: Utiliser Puppeteer/Playwright pour JavaScript rendu
2. **Pagination**: Gérer les catégories avec >100 produits
3. **Variants**: Scraper les variantes de produit (tailles, forces CBD)
4. **Caching**: Mémoriser les collections/produits déjà scrapés
5. **Rate limiting**: Respecter les termes de service du site
6. **Proxy rotation**: Utiliser ZenRows ou similaire pour éviter les blocages

---

## 🐛 Troubleshooting

### "Collection invalide - name: ..."
- La page de catégorie n'a pas pu être chargée
- Vérifier que l'URL est valide
- Vérifier les sélecteurs CSS

### "Produit incomplet"
- Images, prix ou description manquants
- Vérifier la structure HTML du produit
- Adapter les sélecteurs CSS

### "Erreur request failed: 429"
- Rate limiting du site CBDEau
- Ajouter des délais entre requêtes
- Utiliser un service proxy

---

## 📚 Ressources

- [Documentation CBDEau](https://www.cbdeau.fr)
- [Structure PrestaShop](https://devdocs.prestashop.com)
- [Cheerio (jQuery-like parsing)](https://cheerio.js.org)
- [ZenRows (proxy avec rendering)](https://www.zenrows.com)

---

**Dernière mise à jour**: Décembre 2025  
**Status**: ✅ Production-ready
