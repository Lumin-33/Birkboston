"use client";
import { Product } from "@/types/product";
import { ProductGrid } from "@/components/products/product-grid";

type Props = {
  products: Product[];
  locale: string;
};

export default function ProductGridClientWrapper({ products, locale }: Props) {
  return <ProductGrid products={products} locale={locale} />;
}
