// lib/cbd/types.ts
/**
 * Types pour le template CBD
 * Compatible avec la structure Supabase existante
 */

export interface CBDStrength {
  id: string;
  label: string;        // ex: "1500MG"
  price: number;        // 64.99
  badge?: string;       // ex: "Best Value"
}

export interface CBDProductDetails {
  type?: string;
  form?: string;
  thcContent?: string;
  servingSize?: string;
  servingsPerContainer?: string;
  [key: string]: string | undefined;
}

export interface CBDProduct {
  id: string;
  slug: string;
  name: string;
  description?: string;
  price: number;
  old_price?: number;
  image: string;
  images?: string[];
  
  // CBD specifics
  strengths: CBDStrength[];
  flavors: string[];
  benefit?: string;
  
  // Reviews
  rating?: number;
  reviews?: number;
  
  // Stock
  inStock: boolean;
  
  // Details
  details: CBDProductDetails;
}

/**
 * Fonction helper pour convertir un produit Supabase en CBDProduct
 */
export function toCBDProduct(dbProduct: any): CBDProduct {
  // Parse bundles comme strengths
  const bundles = Array.isArray(dbProduct.bundles) 
    ? dbProduct.bundles 
    : typeof dbProduct.bundles === 'string'
    ? JSON.parse(dbProduct.bundles || '[]')
    : [];

  const strengths: CBDStrength[] = bundles.map((b: any, idx: number) => ({
    id: b.id || `strength-${idx}`,
    label: b.label || `${b.price}`,
    price: parseFloat(b.price || dbProduct.price || 0),
    badge: b.badgeLabel || b.badge,
  }));

  // Si pas de bundles, créer un strength par défaut
  if (strengths.length === 0) {
    strengths.push({
      id: 'default',
      label: 'Standard',
      price: parseFloat(dbProduct.price || 0),
    });
  }

  // Parse sizes comme flavors (ou créer depuis colors)
  let flavors: string[] = [];
  if (dbProduct.sizes) {
    if (typeof dbProduct.sizes === 'string') {
      flavors = dbProduct.sizes.split(',').map((s: string) => s.trim()).filter(Boolean);
    } else if (Array.isArray(dbProduct.sizes)) {
      flavors = dbProduct.sizes.map(String).filter(Boolean);
    }
  }
  
  if (flavors.length === 0 && dbProduct.colors) {
    const colors = Array.isArray(dbProduct.colors) ? dbProduct.colors : [];
    flavors = colors.map((c: any) => c.label || c.id || String(c)).filter(Boolean);
  }

  // Si toujours vide, ajouter "Original"
  if (flavors.length === 0) {
    flavors = ['Original'];
  }

  // Parse images
  let images: string[] = [];
  if (dbProduct.image_url) images.push(dbProduct.image_url);
  if (dbProduct.images) {
    const imgArray = Array.isArray(dbProduct.images) 
      ? dbProduct.images 
      : typeof dbProduct.images === 'string'
      ? JSON.parse(dbProduct.images || '[]')
      : [];
    images = [...images, ...imgArray.filter((i: any) => typeof i === 'string')];
  }
  images = [...new Set(images)]; // Dédupliquer

  // Details depuis description HTML ou category
  const details: CBDProductDetails = {
    type: dbProduct.category || 'CBD Product',
    form: dbProduct.sub_category || 'Supplement',
  };

  return {
    id: dbProduct.id,
    slug: dbProduct.slug,
    name: dbProduct.name,
    description: dbProduct.description || '',
    price: parseFloat(dbProduct.price || 0),
    old_price: dbProduct.old_price ? parseFloat(dbProduct.old_price) : undefined,
    image: images[0] || '/images/error_404.png',
    images,
    
    strengths,
    flavors,
    benefit: dbProduct.promo_badge || dbProduct.stock_label,
    
    rating: dbProduct.stars || dbProduct.rating || 4.5,
    reviews: dbProduct.review_count || dbProduct.reviews || 0,
    
    inStock: (dbProduct.stock || 0) > 0,
    
    details,
  };
}
