//types/category.ts
export type Category = {
  id: string;
  name: string;
  slug: string;
  parent_id?: string | null;
  created_at?: string | null;
  label?: string | null;

  // NEW
  is_sold_out?: boolean;            // default: false
  sold_out_message?: string | null; // optionnel
  image_url?: string | null;
  context_image_url?: string | null;
};
