//app/dashboard/products/[slug]/page.tsx
import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getProductBySlug, getProducts } from "@/lib/products";
import ProductDetailPageClient from "@/components/dashboard/ProductDetailPageClient"; 

export const dynamicParams = true;

type PageProps = {
  params: Promise<{ slug: string; locale: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Produit introuvable | Luxe",
    };
  }

  return {
    title: `${product.name} | Luxe`,
    description: product.description?.substring(0, 160),
  };
}

export async function generateStaticParams() {
  // Tu veux tous les produits de toutes les boutiques :
  const products = await getProducts("all"); // "all" => retourne tout
  const locales = ["fr", "en"];

  return products.flatMap((product) =>
    locales.map((locale) => ({
      slug: product.slug,
      locale,
    }))
  );
}


export default async function ProductDetailPage({ params }: PageProps) {
  const { slug, locale } = await params;
  const product = await getProductBySlug(slug);

  if (!product) return notFound();

  // Utilise le composant client-only ici !
  return <ProductDetailPageClient product={product} locale={locale} />;
}
