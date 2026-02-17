# 🧪 Guide de test - Template CBD

## 🚀 Tests rapides

### 1. Tester le scraper manuellement

```bash
# Démarrer le serveur local
npm run dev
```

Puis ouvrir dans le navigateur ou avec curl :

```bash
# Scraper un produit CBD
curl "http://localhost:3000/api/scrape-product?urls=https://cbdmd.com/products/cbd-gummies&gender=unisex"
```

### 2. Utiliser le script de test

```bash
# Installer tsx si nécessaire
npm install -D tsx

# Lancer le test
npx tsx scripts/test-cbd-scraper.ts
```

**Ce script va** :
1. ✅ Scraper un produit CBD
2. ✅ Vérifier l'insertion en BDD
3. ✅ Tester la conversion CBDProduct
4. ✅ Afficher toutes les données

### 3. Vérifier manuellement en BDD

```sql
-- Voir les produits scrapés
SELECT 
  id, 
  name, 
  slug, 
  price,
  bundles,
  sizes,
  promo_badge,
  stars,
  review_count,
  category
FROM products 
WHERE shop_id = '18885d62-fad2-41e1-bde8-5b39ab6d6da7'
ORDER BY created_at DESC
LIMIT 10;

-- Vérifier les bundles (strengths)
SELECT 
  name,
  bundles::text as strengths
FROM products 
WHERE shop_id = '18885d62-fad2-41e1-bde8-5b39ab6d6da7'
AND bundles IS NOT NULL;

-- Vérifier les flavors (sizes)
SELECT 
  name,
  sizes as flavors
FROM products 
WHERE shop_id = '18885d62-fad2-41e1-bde8-5b39ab6d6da7'
AND sizes IS NOT NULL;
```

## 📊 Vérifications attendues

### ✅ Description nettoyée

**Avant** (HTML brut) :
```html
<p>Experience the calming power of full-spectrum CBD and THC in a fruity, tropical twist. Clinically studied ingredients work together to promote relaxation, ease stress, and support overall wellness - without any bitter aftertaste.</p><ul><li>Up to 6000mg of CBD + THC</li><li>Supports relaxation, stress relief & sleep</li><li>Vegan & Gluten-Free</li><li>Lab-tested for purity & consistency</li><li>Always U.S. hemp-derived</li></ul>
```

**Après** (HTML propre) :
```html
<p>Experience the calming power of full-spectrum CBD and THC in a fruity, tropical twist. Clinically studied ingredients work together to promote relaxation, ease stress, and support overall wellness - without any bitter aftertaste.</p>
<ul>
<li>Up to 6000mg of CBD + THC</li>
<li>Supports relaxation, stress relief & sleep</li>
<li>Vegan & Gluten-Free</li>
<li>Lab-tested for purity & consistency</li>
<li>Always U.S. hemp-derived</li>
</ul>
```

### ✅ Bundles (Strengths)

```json
[
  {
    "id": "variant-0",
    "label": "1500MG",
    "price": 64.99,
    "badgeLabel": "Best Value"
  },
  {
    "id": "variant-1",
    "label": "3000MG",
    "price": 94.99
  },
  {
    "id": "variant-2",
    "label": "6000MG",
    "price": 124.99
  }
]
```

### ✅ Sizes (Flavors)

```
Original, Berry Blast, Tropical Citrus
```

### ✅ Metadata

```json
{
  "promo_badge": "Sleep Support",
  "stars": 4.7,
  "review_count": 127,
  "category": "CBD Gummies",
  "category_slug": "cbd-gummies"
}
```

## 🎯 Tester le frontend

### 1. Créer une page de test

Créer `app/test-cbd/page.tsx` :

```tsx
import { getCBDProduct, getCBDProducts } from '@/lib/cbd/products';

const SHOP_ID = "18885d62-fad2-41e1-bde8-5b39ab6d6da7";

export default async function TestCBDPage() {
  const products = await getCBDProducts(SHOP_ID, { limit: 3 });
  
  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-6">Test CBD Products</h1>
      
      <div className="grid gap-6">
        {products.map(product => (
          <div key={product.id} className="border rounded-lg p-6">
            <h2 className="text-xl font-bold">{product.name}</h2>
            <p className="text-gray-600 mt-2">${product.price}</p>
            
            <div className="mt-4">
              <strong>Strengths:</strong>
              <ul className="ml-4 mt-2">
                {product.strengths.map(s => (
                  <li key={s.id}>
                    {s.label} - ${s.price} {s.badge && `(${s.badge})`}
                  </li>
                ))}
              </ul>
            </div>
            
            <div className="mt-4">
              <strong>Flavors:</strong>
              <p>{product.flavors.join(', ')}</p>
            </div>
            
            <div className="mt-4">
              <strong>Rating:</strong> {product.rating}/5 ({product.reviews} reviews)
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

Puis visiter : `http://localhost:3000/test-cbd`

### 2. Tester ProductDetailClient

Créer `app/test-cbd/[slug]/page.tsx` :

```tsx
import { getCBDProduct } from '@/lib/cbd/products';
import { ProductDetailClient } from '@/components/templates/cbd/ProductDetailClient';
import { notFound } from 'next/navigation';

const SHOP_ID = "18885d62-fad2-41e1-bde8-5b39ab6d6da7";

export default async function TestProductPage({ params }: { params: { slug: string } }) {
  const product = await getCBDProduct(params.slug, SHOP_ID);
  
  if (!product) notFound();
  
  return <ProductDetailClient product={product} basePath="/test-cbd" />;
}
```

Puis visiter : `http://localhost:3000/test-cbd/cbd-gummies` (slug du produit)

## 🐛 Debugging

### Le produit ne s'affiche pas

1. Vérifier que le produit existe en BDD :
```sql
SELECT * FROM products WHERE slug = 'votre-slug' AND shop_id = 'votre-shop-id';
```

2. Vérifier que `is_active = true` :
```sql
UPDATE products SET is_active = true WHERE slug = 'votre-slug';
```

3. Vérifier la console du serveur pour les erreurs

### Les strengths sont vides

1. Vérifier le champ `bundles` :
```sql
SELECT bundles FROM products WHERE slug = 'votre-slug';
```

2. Si NULL, ajouter manuellement :
```sql
UPDATE products 
SET bundles = '[
  {"id":"s1","label":"1500MG","price":64.99,"badgeLabel":"Best Value"},
  {"id":"s2","label":"3000MG","price":94.99}
]'::jsonb
WHERE slug = 'votre-slug';
```

### Les flavors sont vides

```sql
UPDATE products 
SET sizes = 'Original, Berry Blast, Citrus'
WHERE slug = 'votre-slug';
```

### Le rating ne s'affiche pas

```sql
UPDATE products 
SET stars = 4.7, review_count = 127
WHERE slug = 'votre-slug';
```

## 📸 Résultats attendus

### Console du scraper

```
🎯 Début du scraping de 1 produit(s)

  📦 3 strength(s) ajoutés dans bundles pour "CBD Gummies"
  ✅ "CBD Gummies" inséré (3 strength(s), 3 flavor(s))

============================================================
📦 RÉSUMÉ DU SCRAPING
============================================================
   ✅ Produits scrapés: 1/1
   💾 Produits principaux insérés: 1
   🔀 Variants créés: 3
   ⏭️  Ignorés (déjà existants): 0
   ❌ Erreurs: 0
   ✅ Tous les produits ont été récupérés
============================================================
```

### Page produit

- [x] Titre du produit
- [x] Images
- [x] Prix
- [x] Strengths (boutons sélectionnables)
- [x] Flavors (boutons sélectionnables)
- [x] Rating avec étoiles
- [x] Description HTML propre
- [x] Bouton "Add to Cart"
- [x] Free shipping badge
- [x] 60-Day Guarantee
- [x] Easy Returns

## ✅ Checklist finale

- [ ] Scraper fonctionne
- [ ] Données en BDD correctes
- [ ] Description HTML nettoyée
- [ ] Bundles (strengths) présents
- [ ] Sizes (flavors) présents
- [ ] Rating et reviews affichés
- [ ] ProductDetailClient fonctionne
- [ ] Images s'affichent
- [ ] Add to Cart fonctionne

## 🎉 C'est prêt !

Si tous les tests passent, ton template CBD est **100% fonctionnel** et utilise correctement la structure de base de données existante sans modification !
