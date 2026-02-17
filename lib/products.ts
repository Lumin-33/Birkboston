// lib/products.ts
import { createClient } from '@supabase/supabase-js';
import type { Product } from '@/types/product';
import type { Category } from '@/types/category';
// lib/products.ts (haut du fichier)
import type { ProductShowcaseProps, BundleOption } from "@/components/home/ProductShowcase";


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const parseArr = (v: any): any[] => {
  try {
    if (Array.isArray(v)) return v;
    if (typeof v === "string" && v.trim()) {
      const j = JSON.parse(v);
      return Array.isArray(j) ? j : [];
    }
    return [];
  } catch {
    return [];
  }
};

// -- Types légers pour la résolution des cadeaux (compat legacy + nouvelle structure)
type GiftItem = { productId: string; qty?: number; quantity?: number };
type BundleWithGifts = {
  id: string;
  label?: string;
  price?: number;
  oldPrice?: number;
  badgeLabel?: string;
  discountLabel?: string;

  // FOMO (déjà existant côté dashboard)
  limitedOffer?: boolean;
  endsAt?: string | null;
  gifts?: string[];       // legacy : libellés libres
  giftsValue?: number;    // legacy : valeur estimée

  // Nouvelle structure (cadeaux = vrais produits)
  giftItems?: GiftItem[];

  // Résolution optionnelle côté serveur :
  giftProductsResolved?: Array<{
    productId: string;
    quantity?: number;
    product: {
      id: string;
      name: string;
      price: number | null;
      stock: number | null;
      image_url: string | null;
      slug: string | null;
    } | null;
  }>;
};

/** ---------- utils ---------- */
function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Résout giftItems[].productId -> product minimal (avec fallback image via images[0]) */
async function resolveBundlesWithGifts(rawBundles: any[]): Promise<BundleWithGifts[]> {
  const bundles = Array.isArray(rawBundles) ? rawBundles : [];
  const giftIds: string[] = [];

  for (const b of bundles) {
    const items = Array.isArray(b?.giftItems) ? (b.giftItems as GiftItem[]) : [];
    for (const it of items) {
      const id = String(it?.productId ?? "").trim();
      if (id && !giftIds.includes(id)) giftIds.push(id);
    }
  }

  let productsById: Record<string, {
    id: string;
    name: string;
    price: number | null;
    stock: number | null;
    image_url: string | null;
    slug: string | null;
  }> = {};

  if (giftIds.length > 0) {
    const { data: gifts, error: giftsErr } = await supabase
      .from('products')
      .select('id, name, price, stock, image_url, slug, images')
      .in('id', giftIds);

    if (!giftsErr && Array.isArray(gifts)) {
      productsById = gifts.reduce((acc, p: any) => {
        // fallback image depuis images[0] si image_url vide
        let img = p.image_url ?? null;
        if (!img) {
          const imgs = parseArr(p.images);
          if (imgs.length) {
            img = typeof imgs[0] === 'string' ? imgs[0] : (imgs[0]?.url ?? null);
          }
        }
        acc[p.id] = {
          id: p.id,
          name: p.name,
          price: p.price ?? null,
          stock: p.stock ?? null,
          image_url: img,
          slug: p.slug ?? null,
        };
        return acc;
      }, {} as Record<string, any>);
    }
  }

  return bundles.map((b) => {
    const items = Array.isArray(b?.giftItems) ? (b.giftItems as GiftItem[]) : [];
    const resolved = items.map((it) => ({
      productId: it.productId,
      quantity: (typeof it.quantity === 'number' ? it.quantity : it.qty) ?? 1,
      product: productsById[it.productId] ?? null,
    }));

    return {
      ...b,
      giftProductsResolved: resolved,
    } as BundleWithGifts;
  });
}

/**
 * Formate un nombre en string monétaire (EUR, fr-FR).
 */
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(price);
}

/* ===========================================================
   PRODUIT VEDETTE (HOME)  →  **résolution des cadeaux ajoutée**
   =========================================================== */
export async function getFeaturedProductShowcaseProps(
  shopSlug: string
): Promise<ProductShowcaseProps | null> {
  // 1) shop
  const { data: shop, error: shopErr } = await supabase
    .from("shops")
    .select("id, slug, name, featured_product_id, settings")
    .eq("slug", shopSlug)
    .single();

  if (shopErr || !shop) return null;

  // 2) produit (vedette si défini, sinon dernier actif)
  let q = supabase
    .from("products")
    .select("*")
    .eq("shop_id", shop.id)
    .eq("is_active", true)
    .limit(1);

  if (shop.featured_product_id) q = q.eq("id", shop.featured_product_id);
  else q = q.order("created_at", { ascending: false });

  const { data: rows, error: prodErr } = await q;
  if (prodErr || !rows || rows.length === 0) return null;

  const p = rows[0];

  const images = parseArr(p.images);
  const colors = parseArr(p.colors);
  const sizesJson = parseArr(p.sizes_json);
  const sizesLegacy = parseArr(p.sizes);
  const sizes = sizesJson.length ? sizesJson : sizesLegacy;

  // 🔎 Résolution des cadeaux pour les bundles
  const rawBundles = parseArr(p.bundles);
  const bundlesResolved = await resolveBundlesWithGifts(rawBundles);

  // lib/products.ts (dans getFeaturedProductShowcaseProps, juste après bundlesResolved)
const bundleOptionsForUI: BundleOption[] = (bundlesResolved ?? []).map((b) => ({
  id: String(b.id),
  label: b.label ?? "Offre",
  price: b.price,
  oldPrice: b.oldPrice,
  badgeLabel: b.badgeLabel,
  discountLabel: b.discountLabel,
  // FOMO
  limitedOffer: b.limitedOffer,
  endsAt: b.endsAt ?? null,
  gifts: Array.isArray(b.gifts) ? b.gifts : undefined,
  giftsValue: typeof b.giftsValue === "number" ? b.giftsValue : undefined,
  // Cadeaux résolus (images/slug)
  giftProductsResolved: b.giftProductsResolved,
}));


  const props: ProductShowcaseProps = {
    title: p.name,
    reviewCount: Number(p.review_count ?? 0),
    stars: Number(p.stars ?? 0),
    basePrice: Number(p.price ?? 0),
    oldPrice: p.old_price != null ? Number(p.old_price) : undefined,
    promoBadge: p.promo_badge ?? undefined,
    stockLabel: p.stock_label ?? undefined,
    mainImageUrl: p.image_url || (images.length ? String(images[0]) : ""),
    colors: colors as { id: string; swatch: string }[],
    sizes: sizes as (number | string)[],
     bundleOptions: bundleOptionsForUI,                
    defaultBundleId: p.default_bundle ?? undefined, 
    // pas de onAddToCart ici
  };

  return props;
}

/* ===========================================================
   PRODUIT PAR SLUG  →  **résolution des cadeaux (déjà présente)**
   =========================================================== */
export async function getProductBySlug(
  slug: string
): Promise<(Product & { category_slug?: string; bundles?: BundleWithGifts[] }) | null> {
  const normalized = normalizeSlug(decodeURIComponent(slug));

  const { data, error } = await supabase
    .from('products')
    .select('*, categories:category_id (slug)')
    .eq('slug', normalized)
    .limit(1);

  if (error) {
    console.error('Erreur récupération produit:', error.message);
    return null;
  }
  if (!data || data.length === 0) {
    console.warn(`Aucun produit trouvé avec le slug "${normalized}"`);
    return null;
  }

  const prod = data[0];

  // parse + résolution bundles
  const rawBundles: any[] = parseArr(prod.bundles);
  const bundlesResolved = await resolveBundlesWithGifts(rawBundles);

  return {
    ...(prod as Product),
    category_slug: (prod as any)?.categories?.slug ?? null,
    bundles: bundlesResolved, // ✅ pour la vitrine produit
  };
}

/* ===========================================================
   LISTES / CATALOGUE
   =========================================================== */

/** Récupère tous les produits actifs. */
export async function getProducts(_p0: string): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur récupération produits:', error.message);
    return [];
  }

  return data || [];
}

/** Récupère toutes les catégories (ordre alphabétique). */
export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error('Erreur récupération catégories:', error.message);
    return [];
  }

  return data || [];
}

/** Catégories racine (parent_id IS NULL). */
export async function getTopLevelCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .is('parent_id', null)
    .order('name', { ascending: true });

  if (error) {
    console.error('Erreur récupération catégories de niveau racine :', error.message);
    return [];
  }

  return data || [];
}

async function lookupCategoryIdBySlug(slug: string): Promise<string | null> {
  const normalized = slug.toLowerCase();
  const { data, error } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', normalized)
    .limit(1)
    .single();

  if (error) {
    console.error(`Erreur récupération catégorie '${slug}':`, error.message);
    return null;
  }
  return data ? (data as any).id : null;
}

async function fetchChildCategoryIds(parentId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id')
    .eq('parent_id', parentId);

  if (error) {
    console.error(`Erreur récupération sous‐catégories pour parent ${parentId}:`, error.message);
    return [];
  }
  return (data || []).map((cat) => (cat as any).id);
}

/** Produits actifs par slug de catégorie (inclut enfants). */
export async function getProductsByCategorySlug(slug: string, _shop: string): Promise<Product[]> {
  const categoryId = await lookupCategoryIdBySlug(slug);
  if (!categoryId) return [];

  const childIds = await fetchChildCategoryIds(categoryId);
  const categoryFilterIds = childIds.length > 0 ? [categoryId, ...childIds] : [categoryId];

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .in('category_id', categoryFilterIds)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur récupération produits par catégorie:', error.message);
    return [];
  }

  return data || [];
}

/** Best sellers. */
export async function getBestSellers(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .eq('is_best_seller', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur récupération best-sellers:', error.message);
    return [];
  }

  return data || [];
}

/** Images de catégories pour une boutique. */
export async function getCategoryImages(shopName: string): Promise<{ name: string; slug: string; url: string }[]> {
  const { data: shop, error: shopError } = await supabase
    .from('shops')
    .select('id')
    .eq('name', shopName)
    .single();

  if (shopError || !shop) {
    console.error("Erreur getCategoryImages → boutique introuvable :", shopError?.message);
    return [];
  }

  const { data, error } = await supabase
    .from('media_assets')
    .select('url, name')
    .eq('shop_id', (shop as any).id)
    .eq('type', 'category')
    .order('position', { ascending: true })
    .limit(10);

  if (error) {
    console.error("Erreur getCategoryImages:", error.message);
    return [];
  }

  type ImgData = { name: string; url: string };
  return (data || []).map((img: ImgData) => ({
    name: img.name,
    slug: img.name.toLowerCase().replace(/\s+/g, '-'),
    url: img.url,
  }));
}

export type { Product };
