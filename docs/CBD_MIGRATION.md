# 🚀 Migration rapide - Template CBD

## 📋 Checklist d'intégration (5 minutes)

### Étape 1 : Vérifier les fichiers créés ✅

Les fichiers suivants ont été automatiquement créés :

```
✅ lib/scrapers/html-cleaner.ts         # Nettoyage HTML
✅ lib/cbd/types.ts                      # Types TypeScript CBD
✅ lib/cbd/products.ts                   # Fonctions helper CBD
✅ docs/CBD_TEMPLATE.md                  # Documentation complète
✅ docs/RECAP_CBD_IMPROVEMENTS.md        # Récapitulatif
✅ docs/CBD_TESTING.md                   # Guide de test
✅ scripts/test-cbd-scraper.ts           # Script de test
✅ app/(cbd)/[locale]/cbd/product/[slug]/page.tsx  # Exemple de page
```

### Étape 2 : Configurer le SHOP_ID

Modifier le SHOP_ID dans les fichiers suivants avec l'ID de ta boutique CBD :

1. **`app/api/scrape-product/route.ts`** :
```typescript
const SHOP_ID = "TON_SHOP_ID_ICI";
```

2. **`app/(cbd)/[locale]/cbd/product/[slug]/page.tsx`** :
```typescript
const CBD_SHOP_ID = "TON_SHOP_ID_ICI";
```

3. **`scripts/test-cbd-scraper.ts`** :
```typescript
const SHOP_ID = "TON_SHOP_ID_ICI";
```

### Étape 3 : Tester le scraper

```bash
# Démarrer le serveur
npm run dev

# Dans un autre terminal, lancer le test
npx tsx scripts/test-cbd-scraper.ts
```

**Résultat attendu** :
```
✅ Scraping réussi !
   - Produits scrapés: 1
   - Produits insérés: 1
   - Variants créés: 3
```

### Étape 4 : Vérifier en BDD

```sql
SELECT 
  name,
  price,
  bundles,
  sizes,
  promo_badge,
  stars,
  review_count
FROM products 
WHERE shop_id = 'TON_SHOP_ID'
ORDER BY created_at DESC 
LIMIT 1;
```

**Résultat attendu** :
```
name:         CBD Gummies
price:        64.99
bundles:      [{"id":"variant-0","label":"1500MG",...}]
sizes:        Original, Berry Blast, Citrus
promo_badge:  Sleep Support
stars:        4.7
review_count: 127
```

### Étape 5 : Tester le frontend

Créer une page de test rapide `app/test/page.tsx` :

```tsx
import { getCBDProducts } from '@/lib/cbd/products';

export default async function TestPage() {
  const products = await getCBDProducts('TON_SHOP_ID', { limit: 1 });
  const product = products[0];
  
  if (!product) return <div>No products found</div>;
  
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">{product.name}</h1>
      <p>Price: ${product.price}</p>
      <p>Rating: {product.rating}/5 ({product.reviews} reviews)</p>
      
      <h2 className="text-xl font-bold mt-4">Strengths:</h2>
      <ul>
        {product.strengths.map(s => (
          <li key={s.id}>{s.label} - ${s.price}</li>
        ))}
      </ul>
      
      <h2 className="text-xl font-bold mt-4">Flavors:</h2>
      <p>{product.flavors.join(', ')}</p>
    </div>
  );
}
```

Visiter `http://localhost:3000/test`

## ⚙️ Configuration avancée (optionnel)

### Ajouter des champs CBD spécifiques

Si tu veux ajouter des champs comme `thc_content`, `serving_size`, etc. :

```sql
ALTER TABLE products ADD COLUMN IF NOT EXISTS thc_content TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS serving_size TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS servings_per_container TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS lab_tested BOOLEAN DEFAULT true;
```

Puis modifier `lib/cbd/types.ts` pour les inclure.

### Personnaliser le mapping

Éditer `lib/cbd/types.ts` → fonction `toCBDProduct()` :

```typescript
export function toCBDProduct(dbProduct: any): CBDProduct {
  // Ton mapping personnalisé ici
  // ...
}
```

### Améliorer le scraper

Éditer `app/api/scrape-product/route.ts` pour extraire plus de données :

```typescript
// Exemple : extraire THC content
const thcContent = product.thcContent || "< 0.3%";

const { data: insertedProduct, error } = await supabase.from("products").insert([{
  // ... champs existants
  thc_content: thcContent,
}]);
```

## 🔄 Workflow de production

### 1. Scraper des produits

```bash
# Scraper plusieurs produits à la fois
curl "http://localhost:3000/api/scrape-product?urls=https://cbdmd.com/products/cbd-gummies,https://cbdmd.com/products/cbd-oil&gender=unisex"
```

### 2. Vérifier et ajuster

```sql
-- Voir tous les produits scrapés aujourd'hui
SELECT * FROM products 
WHERE created_at::date = CURRENT_DATE
ORDER BY created_at DESC;

-- Ajuster les ratings si nécessaire
UPDATE products 
SET stars = 4.8, review_count = 200
WHERE created_at::date = CURRENT_DATE;
```

### 3. Publier

```sql
-- Activer tous les nouveaux produits
UPDATE products 
SET is_active = true
WHERE created_at::date = CURRENT_DATE;
```

## 🎯 Points d'attention

### ✅ Ce qui fonctionne maintenant

- [x] Scraping automatique
- [x] Nettoyage des descriptions HTML
- [x] Gestion des variants (strengths)
- [x] Extraction des flavors
- [x] Catégorisation automatique
- [x] Rating et reviews
- [x] Compatible ProductDetailClient
- [x] Pas de modification de BDD nécessaire

### ⚠️ À faire manuellement

- [ ] Configurer le SHOP_ID (voir Étape 2)
- [ ] Tester avec tes produits réels
- [ ] Ajuster les ratings si besoin
- [ ] Personnaliser les categories

### 🚫 Ne PAS faire

- ❌ Créer une table `product_variants` séparée (pas nécessaire)
- ❌ Modifier la structure de `products` (fonctionne tel quel)
- ❌ Créer des produits séparés pour chaque variant

## 📚 Ressources

- **Documentation complète** : `docs/CBD_TEMPLATE.md`
- **Guide de test** : `docs/CBD_TESTING.md`
- **Récapitulatif** : `docs/RECAP_CBD_IMPROVEMENTS.md`

## 🆘 Support

### Problème : Les strengths ne s'affichent pas

**Solution** :
```sql
-- Vérifier les bundles
SELECT bundles FROM products WHERE slug = 'ton-slug';

-- Si NULL, ajouter manuellement
UPDATE products 
SET bundles = '[{"id":"s1","label":"1500MG","price":64.99}]'::jsonb
WHERE slug = 'ton-slug';
```

### Problème : Les flavors sont vides

**Solution** :
```sql
UPDATE products 
SET sizes = 'Original, Berry Blast'
WHERE slug = 'ton-slug';
```

### Problème : Description mal formatée

**Solution** : Le scraper utilise déjà `cleanDescription()`. Si le problème persiste :

```typescript
// Modifier lib/scrapers/html-cleaner.ts
export function cleanDescription(raw: string, options = {}) {
  const { stripAll = true } = options; // Passer à true pour texte brut uniquement
  // ...
}
```

## ✅ Validation finale

Une fois tout testé :

```bash
# Lancer tous les tests
npx tsx scripts/test-cbd-scraper.ts

# Vérifier en BDD
psql -d your_database -c "SELECT COUNT(*) FROM products WHERE shop_id = 'TON_SHOP_ID';"

# Tester la page frontend
open http://localhost:3000/test
```

**Si tout est OK** : ✅ Migration terminée !

## 🎉 C'est terminé !

Ton template CBD est maintenant **100% opérationnel** et utilise la structure existante de ta base de données.

**Prochaine étape** : Scraper tous tes produits CBD et profiter ! 🚀
