# Template CBD - Structure de données

## 📦 Vue d'ensemble

Le template CBD utilise la structure de base de données **existante** (`products` table) avec une mapping intelligent vers le format attendu par les composants CBD.

## 🗄️ Mapping des données

### Structure Supabase → CBDProduct

```typescript
{
  // Champs de base (products table)
  id: string
  slug: string
  name: string
  description: string (HTML nettoyé)
  price: number
  old_price: number
  image_url: string
  images: string[] (JSONB)
  
  // CBD Specifics
  bundles → strengths: CBDStrength[]
  sizes → flavors: string[]
  promo_badge → benefit: string
  stars → rating: number
  review_count → reviews: number
  category → details.type: string
  sub_category → details.form: string
  stock > 0 → inStock: boolean
}
```

### Exemple de données insérées par le scraper

```json
{
  "name": "CBD Gummies - Tropical Mix",
  "slug": "cbd-gummies-tropical-mix",
  "description": "<p>Experience the calming power...</p>",
  "price": 64.99,
  "old_price": 79.99,
  "image_url": "https://...",
  "images": ["https://..."],
  
  "bundles": [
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
    }
  ],
  
  "sizes": "Original, Berry Blast, Citrus",
  "promo_badge": "Sleep Support",
  "stars": 4.7,
  "review_count": 127,
  "category": "CBD Gummies",
  "category_slug": "cbd-gummies",
  "stock": 1000
}
```

## 🔧 Utilisation dans les composants

### 1. Récupérer un produit CBD

```typescript
import { getCBDProduct } from '@/lib/cbd/products';

const product = await getCBDProduct('cbd-gummies-tropical-mix', shopId);
```

### 2. Lister les produits CBD

```typescript
import { getCBDProducts } from '@/lib/cbd/products';

const products = await getCBDProducts(shopId, {
  category: 'CBD Gummies',
  limit: 12,
  offset: 0
});
```

### 3. Utiliser dans un composant

```tsx
import { ProductDetailClient } from '@/components/templates/cbd/ProductDetailClient';
import { getCBDProduct } from '@/lib/cbd/products';

export default async function Page({ params }: { params: { slug: string } }) {
  const product = await getCBDProduct(params.slug, SHOP_ID);
  
  if (!product) return <div>Product not found</div>;
  
  return <ProductDetailClient product={product} basePath="/cbd" />;
}
```

## 📊 Champs utilisés

### Champs existants réutilisés

| Champ Supabase | Utilisation CBD | Type |
|----------------|-----------------|------|
| `bundles` | Strengths (dosages) | JSONB Array |
| `sizes` | Flavors (saveurs) | String/Array |
| `promo_badge` | Benefit badge | String |
| `stars` | Rating | Number |
| `review_count` | Reviews count | Number |
| `category` | Product type | String |
| `category_slug` | Category slug | String |

### Nouveaux champs (optionnels)

Si besoin d'ajouter des champs spécifiques CBD :

```sql
ALTER TABLE products ADD COLUMN IF NOT EXISTS thc_content TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS serving_size TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS lab_tested BOOLEAN DEFAULT true;
```

## 🚀 Scraper CBD

Le scraper détecte automatiquement les sites CBD (ex: cbdmd.com) et :

1. ✅ Nettoie les descriptions HTML
2. ✅ Mappe les variants → bundles (strengths)
3. ✅ Extrait les flavors depuis sizes
4. ✅ Ajoute rating/reviews par défaut
5. ✅ Catégorise automatiquement

### Exemple de scraping

```bash
GET /api/scrape-product?urls=https://cbdmd.com/products/cbd-gummies&gender=unisex
```

### Résultat

```json
{
  "success": true,
  "scraped": 1,
  "inserted": 1,
  "variantsCreated": 3,
  "details": [{
    "name": "CBD Gummies",
    "slug": "cbd-gummies",
    "price": 64.99,
    "variants": 3,
    "category": "CBD Products",
    "status": "inserted"
  }]
}
```

## 🎨 Personnalisation

### Modifier le mapping

Éditer `lib/cbd/types.ts` → fonction `toCBDProduct()`

### Ajouter des champs

1. Modifier le scraper : `app/api/scrape-product/route.ts`
2. Mettre à jour le type : `lib/cbd/types.ts`
3. Adapter le composant : `components/templates/cbd/ProductDetailClient.tsx`

## 🔍 Troubleshooting

### Les variants n'apparaissent pas

Vérifier que `bundles` est bien un tableau JSONB :
```sql
SELECT bundles FROM products WHERE slug = 'your-slug';
```

### Les flavors sont vides

Vérifier le champ `sizes` :
```sql
SELECT sizes FROM products WHERE slug = 'your-slug';
```

### Le rating ne s'affiche pas

Vérifier `stars` et `review_count` :
```sql
UPDATE products 
SET stars = 4.7, review_count = 100 
WHERE slug = 'your-slug';
```

## 📚 Ressources

- Types CBD : `lib/cbd/types.ts`
- Fonctions helper : `lib/cbd/products.ts`
- Scraper : `app/api/scrape-product/route.ts`
- Nettoyeur HTML : `lib/scrapers/html-cleaner.ts`
