//types/product.ts
export type GenderType = 'homme' | 'femme' | 'unisex' | 'bag' | 'kids' | 'other';
export interface Product {
  is_best_seller?: boolean;
  flash_ends_at: string | null;
  price_flash: number | null;
  brand?: string
  category_slug: string;
  offer: any;
  images: string[];
  id: string;
  shop_id: string;
  name: string;
  description?: string;
  price: number;
  old_price?: number;
  slug: string;
  stock: number;
  image_url: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  category_id?: string;
  colors?: (string | { name: string; image?: string })[];
  sizes?: string[];
  category?: string;
  gender?: GenderType;
  sub_category?: string;
}
