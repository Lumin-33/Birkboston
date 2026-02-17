"use client";

import { Product } from "@/types/product";
import { ProductCard } from "@/components/products/product-card";

type ProductGridProps = {
  products: Product[];
  locale: string;
};

// Grille “ouverte” et réactive
export function ProductGrid({ products, locale }: ProductGridProps) {
  if (!products.length) {
    return (
      <div className="text-center text-muted-foreground py-8">
        Produit en cours d&apos;importation.
      </div>
    );
  }

  return (
    <div
      className="
        grid
        grid-cols-1
        sm:grid-cols-2
        md:grid-cols-3
        lg:grid-cols-4
        gap-y-10 md:gap-y-14 xl:gap-y-24
        gap-x-6 md:gap-x-12 xl:gap-x-20
        px-2 sm:px-6 xl:px-0
        max-w-7xl
        mx-auto
        justify-items-center
      "
    >
      {products.map((product) => (
        <div
          key={product.id}
          className="w-full max-w-xs md:max-w-sm flex justify-center"
        >
          <ProductCard product={product} locale={locale} />
        </div>
      ))}
    </div>
  );
}

// Version limitée à 8 produits, ultra aérée
export function ProductGrid6({ products, locale }: ProductGridProps) {
  if (!products.length) {
    return (
      <div className="text-center text-muted-foreground py-8">
        Produit en cours d&apos;importation.
      </div>
    );
  }

  return (
    <div
      className="
        grid
        grid-cols-1
        sm:grid-cols-2
        md:grid-cols-3
        lg:grid-cols-4
        gap-y-12 md:gap-y-16 xl:gap-y-24
        gap-x-6 md:gap-x-12 xl:gap-x-20
        px-1 sm:px-6 xl:px-0
        w-full
        max-w-7xl
        mx-auto
        justify-items-center
      "
    >
      {products.slice(0, 8).map((product) => (
        <div
          key={product.id}
          className="w-full max-w-xs md:max-w-sm flex justify-center"
        >
          <ProductCard product={product} locale={locale} />
        </div>
      ))}
    </div>
  );
}
