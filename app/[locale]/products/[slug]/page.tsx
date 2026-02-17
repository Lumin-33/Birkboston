//app/[locale]/products/[slug]/page.tsx
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getProductBySlug, getProducts } from "@/lib/products";
import ProductDetailsPage from "@/components/products/product-details-page";
import FacebookViewProduct from "@/components/tracking/FacebookViewProduct";

export const dynamicParams = true;

type PageProps = {
  params: { slug: string; locale: string };
};

// PATCH : params = Promise !
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Produit introuvable | Luxe" };
  }

  return {
    title: `${product.name} | Luxe`,
    description: product.description?.substring(0, 160),
  };
}

export async function generateStaticParams() {
  const products = await getProducts("all");
  const locales = ["fr", "en"];

  return products.flatMap((product) =>
    locales.map((locale) => ({
      slug: product.slug,
      locale,
    }))
  );
}

export default async function ProductPage({ params }: PageProps) {
  const { slug, locale } = params;
  const product = await getProductBySlug(slug);

  if (!product) return notFound();

  return (
    <div className="bg-luxury-gold min-h-screen w-full">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Composant client-only pour traquer “ViewContent” */}
        <FacebookViewProduct
          productId={product.id}
          productName={product.name}
          price={product.price}
          category={product.category_slug || product.category || product.category_id}
        />

        <div className="py-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-1 lg:gap-16">
            <ProductDetailsPage product={product} locale={locale} />
          </div>
        </div>
      </div>
    </div>
  );
}
