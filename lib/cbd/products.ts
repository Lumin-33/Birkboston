// lib/cbd/products.ts
import { createClient } from '@supabase/supabase-js';
import { CBDProduct, toCBDProduct } from './types';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * Récupère un produit CBD par slug
 */
export async function getCBDProduct(slug: string, shopId: string): Promise<CBDProduct | null> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('slug', slug)
      .eq('shop_id', shopId)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      console.error('[getCBDProduct] Error:', error);
      return null;
    }

    return toCBDProduct(data);
  } catch (err) {
    console.error('[getCBDProduct] Exception:', err);
    return null;
  }
}

/**
 * Récupère tous les produits CBD d'une boutique
 */
export async function getCBDProducts(shopId: string, options?: {
  category?: string;
  limit?: number;
  offset?: number;
}): Promise<CBDProduct[]> {
  try {
    let query = supabase
      .from('products')
      .select('*')
      .eq('shop_id', shopId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (options?.category) {
      query = query.eq('category', options.category);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[getCBDProducts] Error:', error);
      return [];
    }

    return (data || []).map(toCBDProduct);
  } catch (err) {
    console.error('[getCBDProducts] Exception:', err);
    return [];
  }
}

/**
 * Récupère les catégories disponibles pour une boutique CBD
 */
export async function getCBDCategories(shopId: string): Promise<{ name: string; slug: string; count: number }[]> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('category, category_slug')
      .eq('shop_id', shopId)
      .eq('is_active', true)
      .not('category', 'is', null);

    if (error) {
      console.error('[getCBDCategories] Error:', error);
      return [];
    }

    // Grouper et compter
    const categoryMap = new Map<string, { name: string; slug: string; count: number }>();
    
    for (const row of data || []) {
      const key = row.category_slug || row.category;
      if (!key) continue;

      if (categoryMap.has(key)) {
        const existing = categoryMap.get(key)!;
        existing.count++;
      } else {
        categoryMap.set(key, {
          name: row.category || key,
          slug: row.category_slug || key,
          count: 1,
        });
      }
    }

    return Array.from(categoryMap.values()).sort((a, b) => b.count - a.count);
  } catch (err) {
    console.error('[getCBDCategories] Exception:', err);
    return [];
  }
}

// Export du type pour utilisation externe
export type { CBDProduct, CBDStrength, CBDProductDetails } from './types';
