
export type ScrapedCollection = {
  name: string;
  slug: string;
};

export type ScrapedVariant = {
  name: string;          // ex: "1500MG"
  price: number;         // ex: 64.99
  old_price?: number;    // optionnel
  available: boolean;
};

export type ScrapedProduct = {
  name: string;
  slug: string;
  description: string;
  price: number;
  old_price?: number;
  imageUrl: string | null;
  images: string[];
  color: string | null;
  sizes: string[] | string | null;
  collections?: ScrapedCollection[];
  variants?: ScrapedVariant[];     // 👈 AJOUT (Strength)
  sourceUrl?: string;
  stars?: number;                  // 👈 AJOUT (Rating 0-5)
  reviewCount?: number;            // 👈 AJOUT (Nombre d'avis)
};
