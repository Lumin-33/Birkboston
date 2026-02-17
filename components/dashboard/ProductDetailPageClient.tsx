// components/dashboard/ProductDetailPageClient.tsx
"use client";

import { useState } from "react";
import { ProductGallery } from "@/components/products/product-gallery";
import { ProductInfo } from "@/components/products/product-info";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ProductDetailPageClient({ product, locale }: { product: any; locale: string }) {
  const [productName, setProductName] = useState(product.name);
  const [productDescription, setProductDescription] = useState(product.description);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          className="group flex items-center gap-1 transition-colors hover:text-foreground"
          asChild
        >
          <Link href={`/${locale}/products`}>
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>Retour aux produits</span>
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-16">
        <ProductGallery
          images={[product.image_url]}
          productName={productName}
          setProductName={setProductName}
          productDescription={productDescription}
          setProductDescription={setProductDescription}
        />
        <ProductInfo product={{ ...product, name: productName, description: productDescription }} locale={locale} />
      </div>
    </div>
  );
}
