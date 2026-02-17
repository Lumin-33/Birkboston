# 📋 Catégories CBDEau.fr - URLs corrigées

## ✅ Catégories actuelles (avec IDs corrects)

| Catégorie | URL | Produits attendus |
|-----------|-----|------------------|
| Fleurs CBD | `/fleurs-cbd-23` | ~40 |
| Hash et Pollen | `/resine-de-cbd-24` | ~25 |
| Huile CBD | `/huile-de-cbd-22` | ~35 |
| Gélule CBD | `/gelule-de-cbd-146` | ~50 |
| Tisane CBD | `/tisane-cbd-25` | ~20 |
| CBD alimentaire | `/cbd-alimentaire-82` | ~18 |
| Cristaux CBD | `/cristaux-de-cbd-et-cbg-21` | ~15 |
| Cosmétique CBD | `/cosmetique-au-cbd-chanvre-89` | ~12 |
| Accessoires CBD | `/accessoires-cbd-15` | ~30 |
| CBD animaux | `/cbd-animaux-98` | ~8 |
| Vape/E-liquides | `/la-vape-342` | ~45 |
| Culture indoor | `/culture-indoor-122` | ~22 |

**Total estimé: ~320 produits**

---

## 🔧 Configuration actuelle (route.ts)

```typescript
const CBDEAU_COLLECTION_PATHS = [
  "/fleurs-cbd-23",
  "/resine-de-cbd-24",
  "/huile-de-cbd-22",
  "/gelule-de-cbd-146",
  "/tisane-cbd-25",
  "/cbd-alimentaire-82",
  "/cristaux-de-cbd-et-cbg-21",
  "/cosmetique-au-cbd-chanvre-89",
  "/accessoires-cbd-15",
  "/cbd-animaux-98",
  "/la-vape-342",
  "/culture-indoor-122",
];
```

---

## 🔍 Sélecteurs du menu (HTML analysé)

```html
<li class="nav-item">
  <a class="nav-link has-category" href="https://www.cbdeau.fr/fleurs-cbd-23">
    <span class="hasicon menu-icon">
      <span class="menu-title">Fleurs CBD</span>
    </span>
  </a>
</li>
```

**Sélecteur pour extraire automatiquement:** `a.nav-link.has-category`

---

## 🚀 Utilisation de l'API

### Scraper toutes les catégories
```bash
curl "http://localhost:3000/api/scrape-collections"
```

### Scraper catégories spécifiques
```bash
curl "http://localhost:3000/api/scrape-collections?collections=/fleurs-cbd-23,/huile-de-cbd-22"
```

### Scraper collections uniquement (sans produits)
```bash
curl "http://localhost:3000/api/scrape-collections?onlyCollections=1"
```

---

## ✨ Améliorations apportées

1. ✅ URLs de catégories corrigées avec les ID réels
2. ✅ Sélecteurs de produits améliorés (plus de fallbacks)
3. ✅ Filtrage `.html` pour éviter les URLs invalides
4. ✅ Meilleure gestion des URLs relatives

---

## 📊 Résultat attendu après scraping

```json
{
  "success": true,
  "shop_id": "18885d62-fad2-41e1-bde8-5b39ab6d6da7",
  "collectionsProcessed": 12,
  "collectionsInsertedOrUpdated": 12,
  "totalProductUrlsFound": 320,
  "insertedTotal": 300,
  "skippedTotal": 20,
  "errors": []
}
```

---

## 🐛 Troubleshooting

**"0 produits trouvés"** → Les sélecteurs CSS ne correspondent pas à la structure HTML
- Vérifier avec: `curl https://www.cbdeau.fr/fleurs-cbd-23 | grep -i "product-item"`

**"Erreur scraping collection"** → La catégorie n'existe pas ou n'est pas accessible
- Tester l'URL directement dans le navigateur

**"Produits sans images"** → Le lazy-loading n'est pas géré
- Vérifier `data-image-large-src` vs `src`

---

**Mise à jour**: Décembre 22, 2025
